'use strict';
/* NEXO · multijugador real (sin jugadores simulados).
   Una sala = canal en tiempo real (movimientos, presencia, chat) + un documento persistente con la
   configuración y el estado completo del tablero, para quien llega tarde, se reconecta o mira como espectador.
   Cooperativo: todos mueven el mismo tablero y comparten la recompensa.
   Competitivo: mismo puzle y misma salida para todos; gana quien termina antes. Con Supabase, el tiempo de
   cada jugador lo valida el servidor (run-start / run-finish). */
(function () {
  const { $, esc } = NX;
  const COLORS = ['#ff8a5c', '#4fbfae', '#f6c85f', '#b48cff', '#ff6fa8', '#6fb7ff', '#9be36f', '#ffa94d'];
  const mp = (NX.mp = { s: null });
  const t = NX.t, L = NX.L;
  mp.available = () => NX.backend.can('rooms') && NX.backend.can('db');
  const MUTE = 'nexo.mr.muted';
  const muted = () => new Set(NX.LS.get(MUTE, []));

  const myName = () => (NX.profile.get().name || '').trim().slice(0, 24) || L({ es: 'Restaurador', en: 'Restorer' });
  const colorFor = (peer) => COLORS[NX.hash(peer || 'x') % COLORS.length];

  /* la configuración de la sala viene de otros jugadores: se valida antes de usarla */
  async function cfgFrom(c, code, spectate) {
    if (!c || typeof c !== 'object') return null;
    const n = (NX.profile.SIZES_STD || NX.profile.SIZES).includes(c.n | 0) ? c.n | 0 : 50;
    let src = null, title = '';
    if (typeof c.card === 'string' && NX.catalog.byId.has(c.card)) { const card = NX.catalog.byId.get(c.card); src = card.src; title = card.title; }
    else if (c.gen && NX.art.GEN[c.gen]) { src = { t: 'proc', gen: c.gen }; title = { es: 'Ilustración del Nexo', en: 'Nexus illustration' }; }
    else return null;
    const mods = { rotate: !!(c.mods && c.mods.rotate), noref: !!(c.mods && c.mods.noref), fog: !!(c.mods && c.mods.fog), nohelp: !!(c.mods && c.mods.nohelp), timed: false };
    return NX.game.make({ mode: spectate ? 'spectate' : c.kind === 'race' ? 'race' : 'coop', n, src, seed: Math.abs(c.seed | 0) % 1e7, mods, title, card: c.card || null, id: 'sala:' + code + ':' + (c.seed | 0), back: 'multi' });
  }

  mp.create = async function (kind, cardId, n, mods) {
    // los puzles de la campaña no se juegan en multijugador
    { const c0 = NX.catalog.byId.get(cardId); if (!c0 || !NX.catalog.canPlay(c0)) cardId = (NX.catalog.cards.find((c) => NX.profile.get().cards[c.id] && !NX.catalog.isCampaign(c)) || NX.catalog.cards.find((c) => !NX.catalog.isLocked(c))).id; }
    if (!mp.available()) return NX.ui.toast(t('multi.unavailable'));
    const code = makeCode();
    const cfg = kind === 'surv' ? { kind, seed: Math.floor(Math.random() * 1e6), card: cardId, n: 25 } : { kind, card: cardId, n, seed: Math.floor(Math.random() * 1e6), mods: mods || {} };
    try { await NX.backend.createRoom(code, { kind, cfg, rev: 0, state: null, startAt: 0, results: {}, host: NX.backend.uid }); }
    catch (e) { return NX.ui.toast(L({ es: 'No se pudo crear la sala. ', en: 'Could not create the room. ' }) + (e && e.code === 'invalid_argument' ? L({ es: 'Tu acceso es de solo lectura: pide permiso de Colaborador.', en: 'Your access is read-only: ask for Contributor permission.' }) : '')); }
    mp.join(code, { created: true });
  };
  function makeCode() { const a = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = ''; for (let i = 0; i < 6; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }

  mp.join = async function (code, opts = {}) {
    code = String(code || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8);
    if (!code) return;
    if (!mp.available()) return NX.ui.toast(t('multi.unavailable'));
    if (mp.s) await mp.leave();
    const spect = !!opts.spectate;
    const s = (mp.s = { code, rev: 0, kind: null, doc: null, peers: [], dirty: false, pres: {}, fast: {}, live: new Map(), spect, chat: [], loaded: false });
    let resolveFirst; const first = new Promise((r) => (resolveFirst = r));
    NX.ui.toast(opts.created ? L({ es: `Sala ${code} creada.`, en: `Room ${code} created.` }) : L({ es: `Entrando en la sala ${code}…`, en: `Joining room ${code}…` }));
    try {
      s.conn = await NX.backend.joinRoom(code, {
        onDoc: (d) => { if (mp.s !== s) return; if (!s.loaded) { if (d.fromCache && !d.exists) return; s.loaded = true; resolveFirst(d); return; } onDoc(s, d); },
        onDocError: () => { if (!s.loaded) resolveFirst(null); },
        onMsg: (m) => { if (mp.s === s) onMsg(s, m); },
        onPeers: (list) => { if (mp.s === s) onPeers(s, list); },
        onConn: (c) => { if (mp.s !== s) return; if (c && s.wasDown) { requestSync(s); sys(s, L({ es: 'Reconectado.', en: 'Reconnected.' })); } else if (!c) sys(s, L({ es: 'Conexión perdida; reintentando…', en: 'Connection lost; retrying…' })); s.wasDown = !c; },
        onChat: (m) => { if (mp.s === s) addChat(s, m); },
        onError: (e) => { if (e && e.code === 'not_permitted') warnRO(s); },
      });
    } catch (e) { mp.s = null; return NX.ui.toast(L({ es: 'No se pudo conectar con la sala.', en: 'Could not connect to the room.' })); }
    const timer = setTimeout(() => resolveFirst(null), 10000);
    const d = await first; clearTimeout(timer);
    if (mp.s !== s) return;
    if (!d || !d.exists) { await mp.leave(); return NX.ui.toast(d ? L({ es: 'No existe ninguna sala con ese código.', en: 'No room with that code.' }) : L({ es: 'La sala no responde.', en: 'The room is not responding.' })); }
    s.doc = d.data; s.kind = d.data.kind === 'race' || d.data.kind === 'surv' ? d.data.kind : 'coop'; s.rev = d.data.rev | 0;
    if (s.kind === 'surv') { // supervivencia: cada uno defiende su puzle con las mismas oleadas (semilla de la sala)
      s.spect = false; s.cfgKey = JSON.stringify(d.data.cfg); NX.LS.set('nexo.mr.lastRoom', code); s.me = { col: colorFor(NX.backend.uid || code) };
      await NX.surv.start({ seed: Math.abs((d.data.cfg && d.data.cfg.seed) | 0) % 1e7, room: { code, kind: 'surv', spect: false }, wait: true });
      if (mp.s !== s) return;
      setPresence(s, { nm: myName(), sk: NX.profile.get().equip.skin, fr: NX.profile.get().equip.frame, col: s.me.col, pct: 0, done: false, cur: null, dr: null, spec: false, uid: NX.backend.uid || null, sv: [1, 100, 0, 0] });
      renderChat(s); raceLobby(s); renderPlayers(s);
      if (opts.created) setTimeout(() => { if (mp.s === s) NX.ui.toast(L({ es: 'Sala lista. Pulsa «Invitar» y, cuando estéis todos, «Empezar».', en: 'Room ready. Tap “Invite” and, when everyone is in, “Start”.' }), 'gold', 5000); }, 900);
      return;
    }
    const cfg = await cfgFrom({ ...d.data.cfg, kind: s.kind }, code, spect);
    if (!cfg) { await mp.leave(); return NX.ui.toast(L({ es: 'La sala tiene una configuración no válida.', en: 'The room has an invalid setup.' })); }
    s.cfgKey = JSON.stringify(d.data.cfg);
    NX.LS.set('nexo.mr.lastRoom', code);
    s.me = { col: colorFor(NX.backend.uid || code) };
    const saved = s.kind === 'coop' && d.data.state && d.data.state.groups ? { state: d.data.state } : null;
    await NX.game.start(cfg, saved, { code, kind: s.kind, spect });
    if (mp.s !== s) return;
    setPresence(s, { nm: myName(), sk: NX.profile.get().equip.skin, fr: NX.profile.get().equip.frame, col: s.me.col, pct: NX.game.pct || 0, done: false, cur: null, dr: null, spec: spect, uid: NX.backend.uid || null });
    renderChat(s);
    if (s.kind === 'race') raceLobby(s);
    renderPlayers(s);
    if (opts.created) setTimeout(() => { if (mp.s === s) NX.ui.toast(L({ es: 'Sala lista. Pulsa «Invitar» para mandar el enlace a tus amigos.', en: 'Room ready. Tap “Invite” to send the link to your friends.' }), 'gold', 5000); }, 900);
  };

  mp.leave = async function () {
    const s = mp.s; mp.s = null;
    if (!s) return;
    clearInterval(s.cdT); clearTimeout(s.presT); clearTimeout(s.fastT);
    if (s.writeT) { clearTimeout(s.writeT); if (s.dirty) await writeState(s).catch(() => {}); }
    if (s.conn) await s.conn.leave();
    $('#players').innerHTML = ''; $('#chatLog').innerHTML = '';
    if (NX.game.eng) { NX.game.eng.remoteCursors = null; NX.game.eng.setHeld(new Map()); }
  };

  function warnRO(s) { if (s.warned) return; s.warned = true; NX.ui.toast(L({ es: 'Tu acceso es de solo lectura: tus movimientos no llegan a los demás. Pide permiso de Colaborador.', en: 'Your access is read-only: your moves do not reach others. Ask for Contributor permission.' }), '', 6000); }
  function emit(s, data) { if (!s.conn) return; Promise.resolve(s.conn.emit(data)).catch((e) => { if (e && e.code === 'not_permitted') warnRO(s); }); }

  /* ---------- estado compartido (cooperativo) ---------- */
  async function writeState(s) {
    if (!s.conn || s.kind !== 'coop' || !NX.game.eng || s.spect) return;
    s.dirty = false; s.rev = (s.rev | 0) + 1;
    try { await s.conn.update({ state: NX.game.eng.serialize(), rev: s.rev }); } catch (e) { if (e && e.code === 'invalid_argument') warnRO(s); }
  }
  function scheduleWrite(s, ms = 1200) { s.dirty = true; clearTimeout(s.writeT); s.writeT = setTimeout(() => { s.writeT = 0; writeState(s); }, ms); }
  function requestSync(s) { if (s.kind === 'coop') emit(s, { t: 'req' }); }
  async function onDoc(s, d) {
    if (!d.exists) { // el anfitrión eliminó la sala
      if (s.closing) return;
      NX.ui.toast(L({ es: 'El anfitrión ha cerrado la sala.', en: 'The host closed the room.' }));
      if (NX.game.cfg) NX.game.exit(true, 'multi:rooms'); else await mp.leave();
      return;
    }
    s.doc = d.data;
    if (s.kind === 'coop') {
      if (d.pending) return;
      const rev = d.data.rev | 0;
      if (rev > s.rev) { s.rev = rev; const E = NX.game.eng; if (!s.dirty && !(E && E.drag) && d.data.state && d.data.state.groups) { E.applyState(d.data.state); E._progress(); } }
    } else if (s.kind === 'surv') {
      const key = JSON.stringify(d.data.cfg);
      if (key !== s.cfgKey) { s.cfgKey = key; s.started = false; s.fallen = {}; NX.ui.closeModal(); await NX.surv.start({ seed: Math.abs((d.data.cfg && d.data.cfg.seed) | 0) % 1e7, room: { code: s.code, kind: 'surv', spect: false }, wait: true }); setTimeout(() => raceLobby(s), 300); return; }
      raceLobby(s); renderPlayers(s);
    } else {
      const key = JSON.stringify(d.data.cfg);
      if (key !== s.cfgKey) { s.cfgKey = key; const cfg = await cfgFrom({ ...d.data.cfg, kind: 'race' }, s.code, s.spect); if (cfg) { s.started = false; NX.game.restartWith(cfg); setTimeout(() => raceLobby(s), 500); } return; }
      raceLobby(s); renderPlayers(s);
    }
  }
  function onMsg(s, m) {
    const d = m.data; if (!d || typeof d !== 'object' || m.sameTab) return;
    if (d.t === 'closed') { if (s.doc && m.by && m.by === s.doc.host) onDoc(s, { exists: false }); return; } // solo cuenta si lo manda el anfitrión
    if (d.t === 'cur' && s.kind === 'coop') { const v = { cur: Array.isArray(d.cur) ? d.cur : null, dr: Array.isArray(d.dr) ? d.dr : null }; s.live.set(m.peer || m.by, v); if (m.by) s.live.set(m.by, v); drawRemote(s); return; }
    if (d.t === 'emo') { const p = s.peers.find((x) => x.peer === m.peer || x.by === m.by); showEmo(s, d.e, p && p.presence && p.presence.nm); return; }
    if (d.t === 'mv' && s.kind === 'coop') { const ok = NX.game.eng.applyRemote({ g: Array.isArray(d.g) ? d.g : [], m: Array.isArray(d.m) ? d.m : [] }); if (!ok) requestSync(s); }
    else if (d.t === 'req' && s.kind === 'coop' && !s.spect) { clearTimeout(s.writeT); s.writeT = 0; writeState(s); }
    else if (d.t === 'start' && (s.kind === 'race' || s.kind === 'surv') && +d.at > 0 && !(s.doc && s.doc.startAt)) { s.doc = { ...(s.doc || {}), startAt: +d.at }; raceLobby(s); }
    else if (d.t === 'fin' && s.kind === 'race') {
      const p = s.peers.find((x) => x.peer === m.peer), k = m.by || m.peer, ms = +d.ms;
      if (k && ms > 0) { s.doc = s.doc || {}; s.doc.results = { ...(s.doc.results || {}) }; if (!s.doc.results[k]) s.doc.results[k] = { ms, nm: String((p && p.presence.nm) || 'Jugador').slice(0, 24), v: !!d.v, at: Date.now() }; else if (d.v) s.doc.results[k].v = true; renderPlayers(s); }
      if (!d.v) NX.ui.toast(L({ es: `${(p && p.presence.nm) || 'Un jugador'} ha terminado en ${NX.fmtTime(ms)}.`, en: `${(p && p.presence.nm) || 'A player'} finished in ${NX.fmtTime(ms)}.` }));
    } else if (d.t === 'chat' && !s.conn.supa) addChat(s, { id: String(d.id || ''), by: m.by || m.peer, nm: String(d.nm || '').slice(0, 24), text: String(d.text || ''), at: Date.now() });
  }
  mp.onAction = function (ev) {
    const s = mp.s; if (!s || s.kind !== 'coop' || !NX.game.eng || s.spect) return;
    setPresence(s, { dr: null });
    const rows = NX.game.eng.describe(ev.ids || []), merges = (ev.merges || []).filter((x) => x[2] !== 'lock');
    for (let i = 0; i < Math.max(1, Math.ceil(rows.length / 60)); i++) emit(s, { t: 'mv', g: rows.slice(i * 60, i * 60 + 60), m: i === 0 ? merges : [] });
    scheduleWrite(s);
  };

  /* ---------- presencia ---------- */
  // Lo que cambia a cada momento (puntero y pieza en la mano) viaja por mensajes efímeros; la presencia solo lleva
  // lo lento (nombre, aspecto, progreso…) y como mucho cada 2 s: el servidor corta a quien actualiza la presencia sin parar.
  const FAST = ['cur', 'dr'];
  function setPresence(s, patch) {
    let fast = false, slow = false;
    for (const [k, v] of Object.entries(patch)) { if (FAST.includes(k)) { s.fast[k] = v; fast = true; } else { s.pres[k] = v; slow = true; } }
    if (fast && !s.fastT) s.fastT = setTimeout(() => { s.fastT = 0; emit(s, { t: 'cur', cur: s.fast.cur || null, dr: s.fast.dr || null }); }, 70);
    if (!slow) return;
    const js = JSON.stringify(s.pres);
    if (js === s.presSent || s.presT) return;
    const wait = Math.max(0, 2000 - (Date.now() - (s.presAt || 0)));
    s.presT = setTimeout(() => { s.presT = 0; const j = JSON.stringify(s.pres); if (!s.conn || j === s.presSent) return; s.presSent = j; s.presAt = Date.now(); s.conn.presence({ ...s.pres }); }, wait);
  }
  function drawRemote(s) {
    const E = NX.game.eng; if (s.kind !== 'coop' || !E) return;
    const held = new Map(), cursors = [];
    for (const p of s.peers) {
      if (p.me || p.presence.spec) continue;
      const pr = p.presence, f = s.live.get(p.peer) || s.live.get(p.by) || {}, col = /^#[0-9a-f]{6}$/i.test(pr.col) ? pr.col : colorFor(p.peer), nm = typeof pr.nm === 'string' && pr.nm ? pr.nm.slice(0, 24) : 'Jugador';
      if (Array.isArray(f.dr) && f.dr.length === 4) held.set(f.dr[0] | 0, { color: col, name: nm, x: +f.dr[1], y: +f.dr[2], r: f.dr[3] | 0 });
      if (Array.isArray(f.cur) && f.cur.length === 2) cursors.push({ x: +f.cur[0], y: +f.cur[1], color: col, name: nm });
    }
    E.setHeld(held); E.remoteCursors = cursors; E.dirty = true;
  }
  mp.onPointer = (x, y) => { const s = mp.s; if (s && s.kind === 'coop' && !s.spect) setPresence(s, { cur: [Math.round(x), Math.round(y)] }); };
  mp.onDrag = (gs) => { const s = mp.s; if (!s || s.kind !== 'coop' || !gs.length || s.spect) return; const g = gs[0]; setPresence(s, { dr: [g.id, Math.round(g.x), Math.round(g.y), g.rot] }); };
  mp.onProgress = (p) => { const s = mp.s; if (s) setPresence(s, { pct: Math.round(p.pct * 1000) / 1000, dr: null }); };
  function onPeers(s, peers) {
    const before = new Set(s.peers.map((p) => p.peer));
    s.peers = (peers || []).filter((p) => p.live);
    for (const p of s.peers) if (!before.has(p.peer) && !p.me && s.loaded) sys(s, L({ es: `${p.presence.nm || 'Alguien'} ha entrado${p.presence.spec ? ' como espectador' : ''}.`, en: `${p.presence.nm || 'Someone'} joined${p.presence.spec ? ' as a spectator' : ''}.` }));
    drawRemote(s);
    renderPlayers(s);
    if ((s.kind === 'race' || s.kind === 'surv') && !(s.doc && s.doc.startAt)) raceLobby(s);
    if (s.kind === 'surv') { // avisa cuando alguien cae
      s.fallen = s.fallen || {};
      for (const p of s.peers) { const sv = Array.isArray(p.presence.sv) ? p.presence.sv : null; if (!sv || p.me) continue; const k = p.by || p.peer; if (sv[2] && !s.fallen[k]) { s.fallen[k] = 1; NX.ui.toast(L({ es: `${p.presence.nm || 'Un jugador'} ha caído en la oleada ${sv[0] | 0}.`, en: `${p.presence.nm || 'A player'} fell on wave ${sv[0] | 0}.` })); } }
      NX.surv.refreshStandings();
    }
  }
  /* ---------- invitar con un enlace y reacciones rápidas ---------- */
  const EMO = ['👏', '🔥', '😂', '😮', '❤️', '🎉'];
  /* eliminar una sala propia: pide confirmación, expulsa a quien siga dentro (le llega el borrado en tiempo real) */
  mp.remove = function (code, done) {
    NX.ui.confirm(L({ es: `¿Eliminar la sala ${code}?`, en: `Delete room ${code}?` }), L({ es: 'Quien esté dentro saldrá de ella. No se puede deshacer.', en: 'Anyone inside will be removed. This cannot be undone.' }), L({ es: 'Eliminar', en: 'Delete' })).then(async (yes) => {
      if (!yes) return;
      try {
        if (mp.s && mp.s.code === code) { mp.s.closing = true; emit(mp.s, { t: 'closed' }); await new Promise((r) => setTimeout(r, 250)); await mp.leave(); }
        const ok = await NX.backend.deleteRoom(code);
        NX.ui.toast(ok ? L({ es: 'Sala eliminada.', en: 'Room deleted.' }) : L({ es: 'Solo quien creó la sala puede eliminarla.', en: 'Only the room creator can delete it.' }));
        if (done) done(ok);
      } catch (e) { NX.ui.toast(L({ es: 'No se pudo eliminar la sala.', en: 'Could not delete the room.' })); }
    });
  };
  mp.link = (code) => (location.protocol === 'https:' && !window.claude ? location.origin + location.pathname : NX.PUBLIC_URL || 'https://alvaro057.github.io/nexo/') + '#sala=' + code;
  mp.invite = async function (code, kind) {
    const url = mp.link(code), text = L(kind === 'surv' ? { es: `¿Aguantas más oleadas que yo? Supervivencia en NEXO, sala ${code}: `, en: `Can you survive more waves than me? NEXO Survival, room ${code}: ` } : kind === 'race' ? { es: `¡Te reto a una carrera de puzles en NEXO! Sala ${code}: `, en: `I challenge you to a puzzle race in NEXO! Room ${code}: ` } : { es: `¡Ven a montar un puzle conmigo en NEXO! Sala ${code}: `, en: `Come build a puzzle with me in NEXO! Room ${code}: ` }) + url;
    if (navigator.share) { try { await navigator.share({ text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); NX.ui.toast(L({ es: 'Enlace copiado: pégalo en tu grupo y entrarán directos a la sala.', en: 'Link copied: paste it in your group and they will join the room directly.' }), 'gold'); }
    catch (e) { NX.ui.modal(`<h2>${L({ es: 'Invitar a la sala', en: 'Invite to the room' })}</h2><p>${L({ es: 'Copia este enlace y mándalo:', en: 'Copy this link and send it:' })}</p><input class="inp" readonly value="${esc(url)}" onclick="this.select()"><div class="acts"><button class="btn pri" id="ivOk">OK</button></div>`).querySelector('#ivOk').onclick = () => NX.ui.closeModal(); }
  };
  function showEmo(s, e, who, mine) {
    if (!EMO.includes(e)) return;
    const d = document.createElement('div'); d.className = 'emo-fly'; d.style.left = (12 + Math.random() * 60) + '%';
    d.innerHTML = `<b>${e}</b><small>${esc(String(who || '').slice(0, 16))}</small>`;
    ($('#stage') || document.body).appendChild(d); setTimeout(() => d.remove(), 2600);
    if (!mine) NX.audio.play('ui');
  }
  function renderPlayers(s) {
    const box = $('#players'); if (!box) return;
    const res = (s.doc && s.doc.results) || {};
    const players = s.peers.filter((p) => !p.presence.spec), specs = s.peers.length - players.length;
    const rows = players.map((p) => {
      const pr = p.presence, col = /^#[0-9a-f]{6}$/i.test(pr.col) ? pr.col : colorFor(p.peer);
      const nm = (typeof pr.nm === 'string' && pr.nm) || 'Jugador', r = res[p.by || p.peer];
      const sv = Array.isArray(pr.sv) ? pr.sv : null;
      const right = s.kind === 'surv' ? (sv ? (sv[2] ? '☠ ' + L({ es: 'oleada ', en: 'wave ' }) + (sv[0] | 0) : L({ es: 'Oleada ', en: 'Wave ' }) + (sv[0] | 0) + ' · ♥' + (sv[1] | 0)) : '') : s.kind === 'race' ? (r ? NX.fmtTime(r.ms) + (r.v ? ' ✓' : '') : Math.round((+pr.pct || 0) * 100) + '%') : '';
      const sk = typeof pr.sk === 'string' && /^[a-z]{2,12}$/.test(pr.sk) ? pr.sk : 'indigo', fr = typeof pr.fr === 'string' && /^[a-z]{2,12}$/.test(pr.fr) ? pr.fr : 'bronce';
      return `<div class="pl glass"><span class="pl-av" style="--pc:${col}">${NX.ui.avatar({ skin: sk, frame: fr })}</span>${!p.me && /^[0-9a-f-]{36}$/i.test(p.by || '') ? `<button class="link pc-name" data-pcn="${esc(p.by)}">${esc(nm)}</button>` : `<span>${esc(nm)}${p.me ? ' (tú)' : ''}</span>`}<small>${esc(right)}</small></div>`;
    });
    box.innerHTML = `<div class="pl glass rm-head"><span>${s.kind === 'surv' ? t('multi.surv') : s.kind === 'race' ? t('multi.race') : t('multi.coop')} · <b>${esc(s.code)}</b>${specs ? ` · ${specs} 👁` : ''}</span><button class="btn sm pri" id="mpInvite">${L({ es: 'Invitar', en: 'Invite' })}</button>${s.doc && s.doc.host && s.doc.host === NX.backend.uid ? `<button class="ibtn" id="mpClose" title="${L({ es: 'Eliminar la sala', en: 'Delete the room' })}" aria-label="${L({ es: 'Eliminar la sala', en: 'Delete the room' })}">${NX.brand.icon('trash')}</button>` : ''}</div>` + rows.join('') +
      (s.spect ? '' : `<div class="emo-bar glass">${EMO.map((e) => `<button data-emo="${e}" aria-label="${e}">${e}</button>`).join('')}</div>`);
    box.querySelector('#mpInvite').onclick = () => mp.invite(s.code, s.kind);
    const cl = box.querySelector('#mpClose'); if (cl) cl.onclick = () => mp.remove(s.code, () => { if (NX.game.cfg) NX.game.exit(true, 'multi:rooms'); });
    box.querySelectorAll('[data-emo]').forEach((b) => (b.onclick = () => { const now = Date.now(); if (now - (s.lastEmo || 0) < 900) return; s.lastEmo = now; emit(s, { t: 'emo', e: b.dataset.emo }); showEmo(s, b.dataset.emo, myName(), true); }));
  }

  /* ---------- chat moderado ---------- */
  function sys(s, text) { s.chat.push({ sys: true, text, at: Date.now() }); renderChat(s); }
  function addChat(s, m) {
    if (!m || !m.text) return;
    if (m.id && s.chat.some((x) => x.id === m.id)) return;
    if (muted().has(m.by)) return;
    m.text = NX.backend.moderate(m.text); if (!m.text) return;
    s.chat.push(m); if (s.chat.length > 80) s.chat.shift();
    if (m.by !== NX.backend.uid) NX.audio.play('chat');
    renderChat(s);
  }
  function renderChat(s) {
    const log = $('#chatLog'); if (!log) return;
    log.innerHTML = s.chat.map((m, i) => m.sys ? `<div class="m sys">${esc(m.text)}</div>` : `<div class="m"><b>${esc(m.nm || 'Jugador')}</b>${esc(m.text)}${m.by && m.by !== NX.backend.uid ? `<button data-mute="${i}" title="${t('multi.mute')}">${t('multi.mute')}</button><button data-rep="${i}" title="${t('multi.report')}">${t('multi.report')}</button>` : ''}</div>`).join('');
    log.scrollTop = log.scrollHeight;
    log.querySelectorAll('[data-mute]').forEach((b) => (b.onclick = () => { const m = s.chat[+b.dataset.mute]; const set = muted(); set.add(m.by); NX.LS.set(MUTE, [...set].slice(-200)); s.chat = s.chat.filter((x) => x.by !== m.by); renderChat(s); NX.ui.toast(L({ es: 'Jugador silenciado en este dispositivo.', en: 'Player muted on this device.' })); }));
    log.querySelectorAll('[data-rep]').forEach((b) => (b.onclick = async () => { const m = s.chat[+b.dataset.rep]; const ok = await NX.backend.report({ target: m.by, room: s.code, text: m.text, reason: 'chat' }); NX.ui.toast(ok ? L({ es: 'Denuncia enviada al propietario del juego.', en: 'Report sent to the game owner.' }) : L({ es: 'No se pudo enviar la denuncia.', en: 'Could not send the report.' })); }));
  }
  mp.sendChat = async function (text) {
    const s = mp.s; if (!s) return;
    const clean = NX.backend.moderate(text); if (!clean) return;
    if (!NX.backend.chatAllowed()) return NX.ui.toast(L({ es: 'Espera un momento antes de enviar otro mensaje.', en: 'Wait a moment before sending another message.' }));
    if (s.conn.chat) { try { await s.conn.chat(clean); } catch (e) { NX.ui.toast(L({ es: 'El servidor rechazó el mensaje.', en: 'The server rejected the message.' })); } return; }
    const m = { t: 'chat', id: Math.random().toString(36).slice(2, 10), nm: myName(), text: clean };
    emit(s, m); addChat(s, { id: m.id, by: NX.backend.uid, nm: m.nm, text: clean, at: Date.now() });
  };

  /* ---------- competitivo ---------- */
  function raceLobby(s) {
    if ((s.kind !== 'race' && s.kind !== 'surv') || !NX.game.active) return;
    const d = s.doc || {}, at = +d.startAt || 0, ov = $('#overlay'), box = $('#ovBox');
    if (at && Date.now() >= at) {
      if (!s.started && s.kind === 'surv') { s.started = true; ov.classList.add('hide'); NX.surv.begin(); return; }
      if (!s.started) { s.started = true; ov.classList.add('hide'); NX.game.lockBoard(s.spect); if (NX.game.st) NX.game.st.elapsed = Math.max(0, Date.now() - at); if (Date.now() - at > 4000 && !s.spect) NX.ui.toast(L({ es: 'La carrera ya había empezado: tu reloj cuenta desde la salida.', en: 'The race had already started: your clock counts from the start.' })); }
      return;
    }
    NX.game.lockBoard(true);
    ov.classList.remove('hide');
    if (at) {
      clearInterval(s.cdT);
      const step = () => { const left = Math.ceil((at - Date.now()) / 1000); if (left <= 0) { clearInterval(s.cdT); NX.audio.play('place'); raceLobby(s); return; } box.innerHTML = `<div id="count">${left}</div>`; NX.audio.play('ui'); };
      step(); s.cdT = setInterval(step, 1000);
      return;
    }
    const n = s.peers.filter((p) => !p.presence.spec).length || 1;
    box.innerHTML = `<h2>${t('multi.code')} <span class="code">${esc(s.code)}</span></h2><p class="muted">${s.kind === 'surv' ? L({ es: 'Supervivencia: cada uno defiende su puzle de las sombras, con las mismas oleadas. Cada oleada es un puzle más grande. Gana el último en pie.', en: 'Survival: everyone defends their own puzzle from the shadows, with the same waves. Each wave is a bigger puzzle. Last one standing wins.' }) : L({ es: 'Comparte el código. Cuando estéis todos, pulsad Empezar: el puzle aparece a la vez para todos y gana quien lo termine antes.', en: 'Share the code. When everyone is in, press Start: the puzzle appears for all at once and whoever finishes first wins.' })}</p><p style="font-weight:700">${n} ${L({ es: n === 1 ? 'jugador' : 'jugadores', en: n === 1 ? 'player' : 'players' })}</p><div class="acts" style="justify-content:center"><button class="btn" id="rcCopy">${t('multi.copy')}</button>${s.spect ? '' : `<button class="btn pri" id="rcGo">${t('multi.start')}</button>`}</div>`;
    $('#rcCopy').onclick = () => NX.game.copy(s.code);
    const go = $('#rcGo'); if (go) go.onclick = async () => {
      const at2 = Date.now() + 3500;
      try { await s.conn.update({ startAt: at2, results: {} }); } catch (e) { return NX.ui.toast(L({ es: 'No tienes permiso para iniciar la carrera.', en: 'You are not allowed to start the race.' })); }
      emit(s, { t: 'start', at: at2 });
      s.doc = { ...(s.doc || {}), startAt: at2 }; raceLobby(s);
    };
  }
  mp.finish = function (ms) {
    const s = mp.s; if (!s || s.kind !== 'race') return null;
    const key = NX.backend.uid || (s.peers.find((p) => p.me) || {}).peer || 'yo';
    const res = { ...((s.doc && s.doc.results) || {}) };
    const win = !Object.entries(res).some(([k, v]) => k !== key && v && +v.ms < ms);
    res[key] = { ms, nm: myName(), at: Date.now() };
    if (!s.conn.supa) s.conn.update({ results: { ...res } }).catch(() => {});
    emit(s, { t: 'fin', ms });
    setPresence(s, { done: true, pct: 1 });
    s.doc = { ...(s.doc || {}), results: res };
    const list = Object.entries(res).sort((a, b) => a[1].ms - b[1].ms);
    const html = `<table class="tbl" style="margin-top:12px"><thead><tr><th>#</th><th>${L({ es: 'Jugador', en: 'Player' })}</th><th>${t('done.time')}</th></tr></thead><tbody>${list.map(([k, v], i) => `<tr class="${k === key ? 'me' : ''}"><td class="n">${i + 1}</td><td>${esc(v.nm || 'Jugador')}</td><td class="n">${NX.fmtTime(v.ms)} ${v.v ? '<span class="vbadge">✓</span>' : ''}</td></tr>`).join('')}</tbody></table><p class="muted" style="font-size:14px">${win ? L({ es: '¡Has sido el primero en terminar!', en: 'You finished first!' }) : L({ es: 'Alguien terminó antes que tú.', en: 'Someone finished before you.' })} ${NX.backend.verifies() ? L({ es: 'Los tiempos con ✓ los ha validado el servidor.', en: 'Times with ✓ were validated by the server.' }) : L({ es: 'En esta versión los tiempos los informa cada jugador; la versión con Supabase los valida en el servidor.', en: 'In this version each player reports their time; the Supabase version validates them on the server.' })}</p>`;
    return { win, html };
  };
  /* ---------- supervivencia ---------- */
  mp.survState = (v) => { const s = mp.s; if (s && s.kind === 'surv') setPresence(s, { sv: [v.w | 0, v.hp | 0, v.dead ? 1 : 0, v.k | 0] }); };
  mp.isHost = () => !!(mp.s && mp.s.doc && mp.s.doc.host && mp.s.doc.host === NX.backend.uid);
  mp.survStandings = function () {
    const s = mp.s; if (!s) return '';
    const rows = s.peers.filter((p) => !p.presence.spec).map((p) => { const sv = Array.isArray(p.presence.sv) ? p.presence.sv : [1, 100, 0, 0]; return { nm: String(p.presence.nm || 'Jugador').slice(0, 24), me: p.me, w: sv[0] | 0, hp: sv[1] | 0, dead: !!sv[2], k: sv[3] | 0 }; })
      .sort((a, b) => (a.dead - b.dead) || (b.w - a.w) || (b.hp - a.hp) || (b.k - a.k));
    const alive = rows.filter((r) => !r.dead).length;
    const head = rows.length > 1 && alive === 0 ? `<p class="gold" style="font-weight:700">${L({ es: '🏆 Gana ', en: '🏆 Winner: ' })}${esc(rows[0].nm)}</p>` : rows.length > 1 && alive === 1 && !rows[0].me ? `<p class="muted">${L({ es: 'Queda uno en pie: ', en: 'One left standing: ' })}${esc(rows[0].nm)}</p>` : '';
    return head + `<table class="tbl"><thead><tr><th>#</th><th>${L({ es: 'Jugador', en: 'Player' })}</th><th>${L({ es: 'Oleada', en: 'Wave' })}</th><th>☠</th></tr></thead><tbody>${rows.map((r, i) => `<tr class="${r.me ? 'me' : ''}"><td class="n">${i + 1}</td><td>${esc(r.nm)}${r.dead ? '' : ' · ♥' + r.hp}</td><td class="n">${r.dead ? r.w + ' ☠' : r.w}</td><td class="n">${r.k}</td></tr>`).join('')}</tbody></table>`;
  };
  mp.survRematch = async function () {
    const s = mp.s; if (!s || s.kind !== 'surv' || !mp.isHost()) return;
    const cfg = { ...(s.doc.cfg || {}), kind: 'surv', seed: Math.floor(Math.random() * 1e6) };
    try { await s.conn.update({ cfg, startAt: 0, results: {} }); } catch (e) { return NX.ui.toast(L({ es: 'No se pudo preparar la revancha.', en: 'Could not set up the rematch.' })); }
    s.doc = { ...s.doc, cfg, startAt: 0 }; onDoc(s, { exists: true, data: s.doc });
  };
  mp.verified = function (ver) { const s = mp.s; if (s) emit(s, { t: 'fin', ms: ver.ms, v: true }); };
  mp.rematch = async function () {
    const s = mp.s; if (!s || !s.doc) return;
    const cfg = { ...s.doc.cfg, seed: Math.floor(Math.random() * 1e6) };
    try { await s.conn.set({ kind: 'race', cfg, rev: 0, state: null, startAt: 0, results: {}, host: NX.backend.uid }); } catch (e) { NX.ui.toast(L({ es: 'No se pudo preparar la revancha.', en: 'Could not set up the rematch.' })); }
  };
})();
