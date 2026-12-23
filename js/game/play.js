'use strict';
/* NEXO · controlador de partida: prepara la imagen, corta las piezas, HUD, modificadores, guardado automático,
   reloj, tutorial, recompensas, validación con el servidor y vuelta a la pantalla de origen. */
(function () {
  const { $, $$, esc } = NX;
  const G = (NX.game = { active: false, cfg: null, eng: null, st: null, room: null });
  const SAVES = 'nexo.mr.saves';
  const t = NX.t;

  /* ---------- configuración ---------- */
  G.grid = function (n, aspect) {
    const a = NX.clamp(aspect || 4 / 3, 0.55, 2);
    let best = null;
    for (let rows = n < 4 ? 1 : 2; rows <= 130; rows++) for (const cols of [Math.floor(rows * a), Math.ceil(rows * a), n < 4 ? n : 0]) {
      if (cols < 1 || cols * rows < 2 || (rows === 1 && n >= 4)) continue; // 2 piezas (primera oleada de Supervivencia): 2×1
      const err = (Math.abs(cols * rows - n) / n) * 4 + (Math.abs(cols / rows - a) / a) * 0.5;
      if (!best || err < best.err) best = { cols, rows, err };
    }
    return { cols: best.cols, rows: best.rows };
  };
  G.sizeFor = (cols, rows) => { const n = cols * rows, min = n > 3500 ? 34 : n > 1500 ? 40 : 46; return NX.clamp(Math.floor(Math.min(2600 / cols, 1950 / rows)), min, 300); };
  /* Construye una configuración completa a partir de una petición sencilla */
  G.make = async function (req) {
    // nunca más piezas de las que la resolución de la imagen aguanta nítidas
    let n = req.n || 50;
    if (req.src && req.src.t !== 'proc' && req.src.t !== 'hd' && n > 12) {
      const cap = await NX.catalog.maxPieces(req.src), card = req.card && NX.catalog.byId.get(req.card);
      if (n > cap) { const cc = card && card.hd ? await NX.catalog.cardCap(card) : null; if (cc && cc.hd) { req = { ...req, src: NX.catalog.hdSrc(card), aspect: cc.dims[0] / cc.dims[1] }; if (n > cc.cap) n = cc.cap; } else n = cap; }
    }
    let aspect = req.aspect;
    if (!aspect && req.src && req.src.t !== 'proc' && req.src.t !== 'upload') { try { aspect = await NX.catalog.aspect(req.src); } catch (e) { aspect = 4 / 3; } }
    if (!aspect) aspect = 4 / 3;
    const { cols, rows } = G.grid(n, aspect);
    const seed = req.seed != null ? req.seed : Math.floor(Math.random() * 1e7);
    const mods = Object.assign({ rotate: false, noref: false, timed: false, fog: false, nohelp: false, noghost: false }, req.mods || {});
    const id = req.id || [req.mode, req.key || (req.src && (req.src.id || req.src.key)) || 'x', cols + 'x' + rows, seed, Object.keys(mods).filter((k) => mods[k]).join('')].join(':');
    return { v: 2, id, mode: req.mode || 'free', key: req.key || '', n: cols * rows, size: n, cols, rows, s: G.sizeFor(cols, rows), seed, src: req.src, title: req.title || '', card: req.card || null, museum: req.museum || null, world: req.world || null, k: req.k, mods, mech: req.mech || null, daily: req.daily || null, event: req.event || null, start: 'mesa', lockPlaced: true, rotate: !!mods.rotate, back: req.back || null };
  };

  /* ---------- guardado ---------- */
  G.listSaves = () => NX.LS.get(SAVES, []).sort((a, b) => b.updated - a.updated);
  G.deleteSave = (id) => { NX.LS.set(SAVES, NX.LS.get(SAVES, []).filter((s) => s.id !== id)); NX.LS.del('nexo.mr.save.' + id); };
  function writeSave() {
    if (!G.cfg || !G.eng || G.room || !G.active || G.cfg.mode === 'survival') return;
    const cfg = G.cfg, st = G.st;
    if (st.done) { G.deleteSave(cfg.id); return; }
    const data = { v: 2, cfg, state: G.eng.serialize(), elapsed: st.elapsed, moves: st.moves, hints: st.hints, jt: st.jt, ghost: G.eng.ghost, run: G.run || null };
    if (!NX.LS.set('nexo.mr.save.' + cfg.id, data)) { if (!G._warned) { G._warned = true; NX.ui.toast(t('toast.nospace')); } return; }
    const list = NX.LS.get(SAVES, []).filter((s) => s.id !== cfg.id);
    list.unshift({ id: cfg.id, title: cfg.title, mode: cfg.mode, n: cfg.n, pct: G.pct || 0, updated: Date.now(), card: cfg.card, world: cfg.world });
    while (list.length > 10) { const old = list.pop(); NX.LS.del('nexo.mr.save.' + old.id); }
    NX.LS.set(SAVES, list);
  }
  const saveSoon = NX.debounce(writeSave, 700);
  G.saveNow = () => saveSoon.flush();
  G.resume = function (id) {
    const data = NX.LS.get('nexo.mr.save.' + id, null);
    if (!data || !data.cfg) { NX.ui.toast(NX.L({ es: 'No se encontró esa partida.', en: 'That game was not found.' })); G.deleteSave(id); return; }
    G.start(data.cfg, data);
  };

  /* ---------- imagen ---------- */
  async function makeImage(cfg) {
    const W = cfg.cols * cfg.s, H = cfg.rows * cfg.s, src = cfg.src || {};
    if (src.t === 'upload') {
      const blob = await NX.IDB.get(src.key);
      if (!blob) throw new Error(NX.L({ es: 'Esa imagen ya no está guardada en este dispositivo.', en: 'That image is no longer stored on this device.' }));
      const bmp = await createImageBitmap(blob);
      const cv = NX.canvas(W, H), c = cv.getContext('2d'), sc = Math.max(W / bmp.width, H / bmp.height);
      c.imageSmoothingQuality = 'high';
      c.drawImage(bmp, (W - bmp.width * sc) / 2, (H - bmp.height * sc) / 2, bmp.width * sc, bmp.height * sc);
      return cv;
    }
    if (src.t === 'proc') {
      const cv = src.gen && NX.art.GEN[src.gen] ? NX.art.scene(src.gen, cfg.seed, W, H) : NX.art.render(src.cat || 'naturaleza', cfg.seed, W, H);
      return src.fx ? NX.styles.apply(src.fx, cv, cfg.seed) : cv;
    }
    return NX.catalog.render(src, W, H);
  }

  /* ---------- reglas por modificador ---------- */
  const allow = (what) => {
    const m = (G.cfg && G.cfg.mods) || {}, mode = G.cfg && G.cfg.mode;
    if (mode === 'spectate') return what === 'ref';
    if (what === 'ref') return !m.noref;
    if (what === 'ghost') return !m.noref && !m.noghost;
    if (what === 'hint' || what === 'sort') return !m.nohelp && mode !== 'race';
    return true;
  };
  G.allow = allow;

  /* ---------- arranque ---------- */
  G.init = function () {
    if (G.eng && G.eng._ro) G.eng._ro.disconnect(); // el motor anterior deja de vigilar el tablero
    G.eng = new NX.Engine($('#board'), $('#tray'), {
      onPick: () => NX.audio.play('pick'),
      onDrop: (groups, joined) => {
        G.st.moves++;
        if (joined) {
          // racha: uniones seguidas con menos de 8 s entre una y otra; el sonido sube de tono y se celebra a partir de 3
          const now = performance.now(); G.st.streak = now - (G.st.lastJoin || 0) < 8000 ? (G.st.streak || 0) + 1 : 1; G.st.lastJoin = now; G.st.bestStreak = Math.max(G.st.bestStreak || 0, G.st.streak);
          NX.audio.play('snap', joined, G.st.streak);
          if (G.st.streak >= 3 && G.eng) { const k = G.st.streak; G.eng.floatText(NX.L({ es: 'Racha ×', en: 'Streak ×' }) + k, k >= 10 ? '#ff7fc8' : k >= 6 ? '#b88cff' : '#ffd166'); if (k % 5 === 0) NX.audio.play('chime'); }
          G.st.links += joined; NX.profile.links(joined); for (let i = 0; i < joined; i++) G.st.jt.push(Math.round(G.st.elapsed)); } else NX.audio.play('drop');
        if (!G.room) saveSoon();
        tutStep('drop');
      },
      onRotate: () => { NX.audio.play('rotate'); tutStep('rotate'); },
      onMech: (kind) => {
        const S = { crack: 'rotate', thaw: 'place', reveal: 'flip', gust: 'whoosh', storm: 'whoosh', fire: 'whoosh', dragon: 'whoosh', glitch: 'error', echo: 'page', blackout: 'dust', sparkle: 'hover', vines: 'whoosh' };
        if (S[kind]) NX.audio.play(S[kind]);
        const T = {
          storm: { es: 'Se acerca una tormenta de arena…', en: 'A sandstorm is coming…' },
          blackout: { es: 'El farol parpadea…', en: 'The lantern flickers…' },
          vines: { es: '¡La selva vuelve a crecer y ata piezas de dos en dos!', en: 'The jungle grows back and ties pieces in pairs!' },
          dragon: { es: '¡Un dragón sobrevuela la mesa!', en: 'A dragon flies over the table!' },
          glitch: { es: 'Interferencia en la señal', en: 'Signal interference' },
          echo: { es: 'Un eco del pasado…', en: 'An echo of the past…' },
        };
        if (T[kind]) NX.ui.toast(NX.L(T[kind]), 'mech', 2200);
      },
      onProgress: (p) => onProgress(p),
      onComplete: () => { setTimeout(onComplete, 120); setTimeout(renderSkills, 150); },
      onTrays: (counts) => renderTrayTabs(counts),
      trayHover,
      onAction: (ev) => { NX.mp.onAction(ev); if (!G.room) saveSoon(); },
      onDragMove: (gs) => NX.mp.onDrag(gs),
      onPointer: (x, y) => NX.mp.onPointer(x, y),
      onSelect: (n) => { if (n) NX.ui.toast(NX.L({ es: `${n} seleccionadas · arrástralas juntas o pulsa R`, en: `${n} selected · drag them together or press R` })); },
    });
    window.addEventListener('resize', () => { if (G.active) G.eng.resize(); });
    bindHud();
    setInterval(tick, 250);
    document.addEventListener('visibilitychange', () => { if (document.hidden) G.saveNow(); });
    window.addEventListener('pagehide', () => G.saveNow());
  };

  G.start = async function (cfg, saved, room) {
    NX.ui.closeModal();
    G.cfg = cfg; G.room = room || null;
    NX.log && NX.log.event('puzzle_start', { mode: cfg.mode, w: cfg.world || null, k: cfg.k ?? null, n: cfg.n, resume: !!saved, room: room ? room.kind : null });
    G.st = { elapsed: saved ? saved.elapsed || 0 : 0, moves: saved ? saved.moves || 0 : 0, hints: saved ? saved.hints || 0 : 0, links: 0, jt: saved && Array.isArray(saved.jt) ? saved.jt.slice() : [], done: false, last: performance.now(), locked: false };
    G.pct = 0; G.active = true; document.body.dataset.playing = '1';
    const tips = TIPS[NX.i18n.lang] || TIPS.es; $('#loadTip').textContent = tips[Math.floor(Math.random() * tips.length)]; G.run = saved && saved.run ? saved.run : null; G.from = NX.ui.cur;
    if (!room) NX.LS.set('nexo.mr.active', cfg.id); else NX.LS.del('nexo.mr.active');
    const play = $('#play');
    play.classList.remove('hide'); play.classList.toggle('zen', cfg.mode === 'zen'); play.classList.toggle('spect', cfg.mode === 'spectate');
    const fx = cfg.mode === 'spectate' ? null : Enter.open(cfg, saved, tips);
    if (!fx) { $('#loading').classList.remove('hide'); $('#loadBar').style.width = '0%'; $('#loadTxt').textContent = t('game.preparing'); }
    $('#overlay').classList.add('hide'); $('#chat').classList.toggle('hide', !room); $('#players').classList.toggle('hide', !room);
    closeMenus();
    const w = cfg.world && NX.world(cfg.world);
    NX.audio.music(cfg.mode === 'zen' ? 'off' : w ? w.music : cfg.event || (cfg.mode === 'museum' ? 'galeria' : 'santuario'));
    NX.audio.ambient(w ? w.amb : cfg.mode === 'museum' ? 'museo' : cfg.mode === 'zen' ? 'lluvia' : 'santuario');
    await NX.sleep(30);
    let img;
    try { img = await makeImage(cfg); } catch (e) { $('#loading').classList.add('hide'); Enter.abort(); G.exit(true); NX.ui.toast(e.message || 'Error'); return; }
    Enter.art(img);
    $('#loadTxt').textContent = t('game.cutting', { n: NX.fmtNum(cfg.n) });
    G.applyCosmetics();
    G.eng.readOnly = cfg.mode === 'spectate';
    G.eng.fog = !!cfg.mods.fog;
    G.eng.resize();
    await G.eng.load(cfg, img, saved ? saved.state : null, (p) => { $('#loadBar').style.width = (p * 100).toFixed(0) + '%'; Enter.progress(p); });
    G.image = img;
    if (saved && saved.ghost && allow('ghost')) G.eng.ghost = true;
    $('#loading').classList.add('hide');
    setupHud();
    G.eng.start();
    await Enter.close();
    if (G.eng.completed) G.st.done = true;
    if (G.eng.mech && !G.eng.completed) {
      const mi = NX.MECH.infoFor(cfg.world, cfg.k);
      if (mi) setTimeout(() => NX.ui.toast(`${mi.icon}  ${NX.L(mi.name)} · ${NX.L(mi.parts ? { es: mi.parts.map((x) => x.name.es).join(' + '), en: mi.parts.map((x) => x.name.en).join(' + ') } : mi.desc)}`, 'mech big', 6500), 700);
    }
    if (!room) writeSave();
    // inicio de partida en el servidor (para resultados verificables)
    if (!G.run && !room && cfg.mode !== 'zen' && cfg.mode !== 'survival') NX.backend.startRun({ key: cfg.key || cfg.id, n: cfg.n, mode: cfg.mode, daily: cfg.daily }).then((r) => { if (G.cfg === cfg) { G.run = r; writeSave(); } });
    if (room && room.kind === 'race') NX.backend.startRun({ key: cfg.id, n: cfg.n, mode: 'race', room: room.code }).then((r) => { if (G.cfg === cfg) G.run = r; });
    const P = NX.profile.get();
    if (cfg.mode === 'survival') { /* sus propias indicaciones */ }
    else if (!P.tutorial.done && !room && cfg.mode !== 'spectate') tutorial();
    else if (!saved && !room) NX.ui.toast(NX.L({ es: 'Arrastra piezas, júntalas y llévalas al marco. Se quedan donde las sueltes.', en: 'Drag pieces, join them and take them to the frame. They stay where you drop them.' }));
  };
  /* la bandeja de piezas (General, Cálidos, Verdes…) empieza cerrada del todo; se abre desde «Ordenar» */
  G.tray = function (open, instant) {
    const w = $('#trayWrap'); w.classList.toggle('shut', !open); w.classList.remove('closed');
    $('#trayToggle').textContent = NX.L({ es: 'Cerrar', en: 'Close' }) + ' ✕';
    if (instant) G.eng.resize(); else { setTimeout(() => G.active && G.eng.resize(), 280); setTimeout(() => G.active && G.eng.resize(), 650); } // Safari termina la animación más tarde
  };
  G.exit = function (silent, to) {
    if (NX.surv && G.cfg && G.cfg.mode === 'survival') NX.surv.abort();
    if (G.cfg && G.st && !G.st.done && G.active && G.eng) NX.log && NX.log.event('puzzle_quit', { mode: G.cfg.mode, w: G.cfg.world || null, k: G.cfg.k ?? null, n: G.cfg.n, pct: Math.round((G.pct || 0) * 100), s: Math.round(G.st.elapsed / 1000) });
    if (G.cfg && G.cfg.world && NX.screens && NX.screens.markGreeted) NX.screens.markGreeted(G.cfg.world);
    if (G.active && !silent) G.saveNow();
    G.active = false; document.body.dataset.playing = ''; if (G.eng && G.eng._ro) { G.eng._ro.disconnect(); G.eng._ro = null; }
    NX.LS.del('nexo.mr.active');
    if (G.eng) G.eng.stop();
    NX.mp.leave();
    tutEnd(); Enter.abort();
    closeMenus(); NX.ui.closeModal();
    if (document.fullscreenElement) { try { document.exitFullscreen(); } catch (e) {} }
    const back = to || (G.cfg && G.cfg.back) || G.from || 'menu';
    G.cfg = null; G.room = null;
    const go = () => { $('#play').classList.add('hide'); return NX.ui.go(back.split(':')[0], back.split(':')[1], { instant: true }); };
    if (silent || !NX.shell || !NX.shell.wipe) go(); else NX.shell.wipe(go);
  };

  /* ---------- transición de entrada a una partida ----------
     Una cartela con el mundo, el título y las piezas mientras se prepara el puzle; luego la ilustración
     aparece enmarcada y se rompe en fragmentos que vuelan hacia la mesa. Se puede saltar con un clic o una tecla. */
  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const Enter = {
    el: null, t0: 0, skip: false, url: '',
    open(cfg, saved, tips) {
      this.abort();
      if (cfg.quick) return null; // oleadas seguidas de Supervivencia: sin cortinilla
      const L = NX.L, w = cfg.world && NX.world(cfg.world), P = NX.profile.get();
      const reduced = P.settings.motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
      const MODE = { survival: { es: 'Supervivencia', en: 'Survival' }, campaign: { es: 'Campaña', en: 'Campaign' }, free: { es: 'Modo libre', en: 'Free play' }, zen: { es: 'Zen', en: 'Zen' }, timed: { es: 'Contrarreloj', en: 'Time attack' }, museum: { es: 'Museo del Multiverso', en: 'Museum of the Multiverse' }, daily: { es: 'Desafío diario', en: 'Daily challenge' }, coop: { es: 'Cooperativo', en: 'Co-op' }, race: { es: 'Carrera', en: 'Race' }, event: { es: 'Evento de temporada', en: 'Seasonal event' } };
      const kick = w ? (w.event ? `${L(w.tag)} · ${L(w.name)}` : `${L({ es: 'Mundo', en: 'World' })} ${ROMAN[w.index + 1]} · ${L(w.name)}`) : L(MODE[cfg.daily ? 'daily' : cfg.event ? 'event' : cfg.mode] || MODE.free);
      const title = typeof cfg.title === 'object' && cfg.title ? L(cfg.title) : cfg.title || '';
      const diff = cfg.mode === 'campaign' ? ' · ' + t('campaign.' + (P.settings.campaignDiff || 'normal')) : '';
      const d = document.createElement('div'); d.id = 'enterFx'; if (reduced) d.className = 'rm';
      d.style.setProperty('--wc', w ? w.col : '#d4b072');
      d.innerHTML = `<div class="ef-bg"></div><div class="ef-card" role="status">
        <div class="ef-k">${NX.esc(kick)}</div>${title ? `<h2>${NX.esc(title)}</h2>` : ''}
        <div class="ef-orn"><i></i><b>✦</b><i></i></div>
        <div class="ef-meta">${NX.fmtNum(cfg.n)} ${t('pieces')}${NX.esc(diff)}${saved ? ' · ' + NX.L({ es: 'Continuar', en: 'Resume' }) : ''}</div>
        <div class="ef-art"></div>
        <div class="ef-bar"><i></i></div><small class="ef-tip">${NX.esc(tips[Math.floor(Math.random() * tips.length)])}</small></div>`;
      document.body.appendChild(d);
      this.el = d; this.t0 = performance.now(); this.skip = false; this.saved = !!saved; this.reduced = reduced;
      const sk = () => { this.skip = true; };
      d.addEventListener('pointerdown', sk); this._key = (e) => { if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') sk(); }; addEventListener('keydown', this._key);
      requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('on')));
      NX.audio.play('whoosh');
      return d;
    },
    progress(p) { const b = this.el && this.el.querySelector('.ef-bar i'); if (b) b.style.width = Math.round(20 + p * 80) + '%'; },
    art(img) {
      if (!this.el || !img) return;
      try {
        const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = Math.min(1, 720 / Math.max(iw, ih));
        const cv = NX.canvas(Math.round(iw * k), Math.round(ih * k)); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        this.url = cv.toDataURL('image/jpeg', 0.82); this.ar = iw / ih;
        const box = this.el.querySelector('.ef-art'); box.style.aspectRatio = String(this.ar); box.style.backgroundImage = `url(${this.url})`;
        this.el.classList.add('has-art'); const b = this.el.querySelector('.ef-bar i'); if (b && !b.style.width) b.style.width = '20%';
      } catch (e) {}
    },
    async close() {
      const d = this.el; if (!d) return;
      const min = this.reduced ? 300 : this.saved ? 1100 : 2100;
      while (!this.skip && performance.now() - this.t0 < min && this.el === d) await NX.sleep(50);
      if (this.el !== d) return;
      const art = d.querySelector('.ef-art');
      if (!this.reduced && this.url && art) {
        const r = art.getBoundingClientRect(), C = 6, R = Math.max(3, Math.round(C / (this.ar || 1.33)));
        const frag = document.createDocumentFragment();
        for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) {
          const s2 = document.createElement('i'); s2.className = 'ef-shard';
          const ang = Math.atan2(y - (R - 1) / 2, x - (C - 1) / 2) + (Math.random() - 0.5) * 0.8, dist = 260 + Math.random() * 420;
          s2.style.cssText = `left:${r.left + (r.width / C) * x}px;top:${r.top + (r.height / R) * y}px;width:${r.width / C + 1}px;height:${r.height / R + 1}px;background-image:url(${this.url});background-size:${r.width}px ${r.height}px;background-position:${-(r.width / C) * x}px ${-(r.height / R) * y}px;--tx:${(Math.cos(ang) * dist).toFixed(0)}px;--ty:${(Math.sin(ang) * dist + 80).toFixed(0)}px;--rot:${((Math.random() - 0.5) * 140).toFixed(0)}deg;--dl:${(Math.random() * 0.12).toFixed(2)}s`;
          frag.appendChild(s2);
        }
        d.appendChild(frag); art.style.visibility = 'hidden';
        NX.audio.play('start');
      }
      d.classList.add('out');
      await NX.sleep(this.reduced ? 250 : 900);
      if (this.el === d) this.abort();
    },
    abort() { if (this.el) { this.el.remove(); this.el = null; } if (this._key) { removeEventListener('keydown', this._key); this._key = null; } },
  };
  G.applyCosmetics = function () {
    const P = NX.profile.get();
    if (G.eng) { G.eng.setTable(NX.mesas.resolve(P.equip.table, G.cfg && G.cfg.world)); G.eng.fx = P.equip.fx; G.eng.reduced = P.settings.motion || matchMedia('(prefers-reduced-motion: reduce)').matches; }
    NX.audio.set({ snd: P.equip.snd, sfx: P.settings.sfx, amb: P.settings.amb, music: P.settings.music, muted: P.settings.muted });
    G.syncSoundBtn();
  };
  G.syncSoundBtn = function () { const b = $('#gSnd'); if (b) b.classList.toggle('on', !!NX.profile.get().settings.muted); };

  /* ---------- habilidades contra la peculiaridad del mundo ---------- */
  const SKDUR = { apagon: 30, arena: 120, interferencia: 120, corriente: 90, dragon: 120, ecos: 9, gris: 40, ingravidez: 90 };
  const skUntil = {}; let skTimer = 0;
  function renderSkills() {
    const box = $('#gSkills'); if (!box) return;
    const M = G.eng && G.eng.mech, cfg = G.cfg;
    if (!M || G.eng.completed || G.room || !cfg || cfg.mode !== 'campaign') { box.innerHTML = ''; clearInterval(skTimer); skTimer = 0; return; }
    const P = NX.profile.get(), now = Date.now();
    box.innerHTML = M.parts.filter((p) => NX.MECH.SKILLS[p.id]).map((p) => {
      const k = NX.MECH.SKILLS[p.id], n = NX.profile.skillCount(p.id), left = Math.ceil(((skUntil[p.id] || 0) - now) / 1000);
      const badge = left > 0 ? `${left}s` : n ? `×${n}` : `${NX.brand.icon('coin')}${k.price}`;
      return `<button class="skb glass ${left > 0 ? 'act' : ''} ${!n && P.coins < k.price && left <= 0 ? 'poor' : ''}" data-sk="${p.id}" title="${esc(NX.L(k.name))}: ${esc(NX.L(k.desc))}" aria-label="${esc(NX.L(k.name))}"><span class="sk-ic">${k.icon}</span><span class="sk-t">${esc(NX.L(k.name))}</span><span class="sk-b">${badge}</span></button>`;
    }).join('');
    box.querySelectorAll('[data-sk]').forEach((b) => (b.onclick = () => useSkill(b.dataset.sk)));
    if (!skTimer) skTimer = setInterval(() => { if (!G.active) { clearInterval(skTimer); skTimer = 0; return; } if (Object.values(skUntil).some((t) => t > Date.now() - 1500)) renderSkills(); }, 1000);
  }
  async function useSkill(id) {
    const M = G.eng && G.eng.mech, part = M && M.parts.find((p) => p.id === id), k = NX.MECH.SKILLS[id]; if (!part || !k) return;
    if ((skUntil[id] || 0) > Date.now()) return;
    if (!NX.profile.skillCount(id)) {
      if (NX.profile.get().coins < k.price) { NX.audio.play('error'); return NX.ui.toast(NX.L({ es: `Te faltan monedas: ${k.price} para ${NX.L(k.name)}.`, en: `Not enough coins: ${k.price} for ${NX.L(k.name)}.` })); }
      if (!(await NX.ui.confirm(`${k.icon} ${NX.L(k.name)}`, NX.L(k.desc) + ' ' + NX.L({ es: `¿La compras por ${k.price} monedas y la usas ya?`, en: `Buy it for ${k.price} coins and use it now?` }), NX.L({ es: 'Comprar y usar', en: 'Buy and use' })))) return;
      if (!NX.profile.buySkill(id)) return;
    }
    if (!part.power()) { renderSkills(); return NX.ui.toast(NX.L({ es: 'Ahora mismo no hace falta: no hay nada que contrarrestar.', en: 'Not needed right now: there is nothing to counter.' })); }
    NX.profile.useSkill(id); NX.audio.play('restore');
    skUntil[id] = Date.now() + (SKDUR[id] || 2) * 1000; G.eng.dirty = true;
    NX.ui.toast(`${k.icon}  ${NX.L(k.name)}`, 'mech', 2200);
    renderSkills();
  }
  G.useSkill = useSkill;
  function setupHud() {
    const cfg = G.cfg;
    $('#hudR').classList.remove('more');
    for (const k in skUntil) delete skUntil[k];
    renderSkills();
    $('#gMode').textContent = cfg.event && cfg.mode === 'campaign' ? NX.L({ es: 'Evento', en: 'Event' }) : t('mode.' + cfg.mode);
    $('#gName').textContent = NX.L(cfg.title) || '';
    $('#gRef').classList.toggle('hide', !allow('ref'));
    $('#gGhost').classList.toggle('hide', !allow('ghost'));
    $('#gHint').classList.toggle('hide', !allow('hint'));
    $('#gSort').classList.toggle('hide', !allow('sort'));
    $('#gGhost').classList.toggle('on', G.eng.ghost);
    const showRef = allow('ref') && innerWidth > 700 && cfg.mode !== 'zen';
    $('#ref').classList.toggle('hide', !showRef); $('#gRef').classList.toggle('on', showRef);
    drawRef();
    G.eng.setTray(0);
    G.tray(false, true);
    setTimeout(() => G.eng.resize(), 300);
    G.syncSoundBtn();
    updateTimer(true);
  }
  function drawRef() {
    const cv = $('#refCv'), img = G.image; if (!img) return;
    const w = 600, h = Math.round(600 * img.height / img.width);
    cv.width = w; cv.height = h; cv.getContext('2d').drawImage(img, 0, 0, w, h);
  }
  function onProgress(p) {
    // hitos al 25, 50 y 75 %: un pequeño aviso y la barra brilla
    const mk = [0.25, 0.5, 0.75].filter((m) => G.pct < m && p.pct >= m && p.total > 24).pop();
    if (mk && G.st && G.st.elapsed > 1500) { const bar = $('#progBar'); if (bar) { bar.classList.remove('glow'); void bar.offsetWidth; bar.classList.add('glow'); } NX.audio.play('chime'); if (G.eng) G.eng.floatText(Math.round(mk * 100) + ' %', '#7fe0d0'); }
    G.pct = p.pct;
    $('#progTxt').textContent = t('game.links', { n: NX.fmtNum(p.links), m: NX.fmtNum(p.total - 1) });
    $('#progBar').style.width = (p.pct * 100).toFixed(1) + '%';
    NX.mp.onProgress(p);
  }

  /* ---------- reloj ---------- */
  function tick() {
    if (!G.st) return;
    const now = performance.now(), dt = now - G.st.last;
    G.st.last = now;
    if (!G.active || G.st.done || document.hidden || G.st.locked || Enter.el || !$('#modal').classList.contains('hide') || G.cfg.mode === 'spectate') return;
    G.st.elapsed += Math.min(dt, 1000);
    NX.profile.addTime(Math.min(dt, 1000));
    updateTimer();
    if (!G.room && Math.floor(G.st.elapsed / 10000) !== Math.floor((G.st.elapsed - dt) / 10000)) saveSoon();
  }
  function updateTimer(force) {
    const el = $('#timer'), cfg = G.cfg; if (!cfg) return;
    let sub = '';
    if (cfg.mods.timed || cfg.mode === 'timed') { const b = NX.profile.get().stats.best[(cfg.size || cfg.n) + (cfg.mods.rotate ? 'r' : '')]; sub = b ? NX.L({ es: 'récord ', en: 'record ' }) + NX.fmtTime(b) : NX.L({ es: 'sin récord aún', en: 'no record yet' }); }
    if (cfg.mode === 'daily') { const b = NX.profile.get().daily[cfg.daily]; if (b) sub = NX.L({ es: 'tu mejor ', en: 'your best ' }) + NX.fmtTime(b.ms); }
    const txt = NX.fmtTime(G.st.elapsed);
    if (force || el.dataset.v !== txt + sub) { el.dataset.v = txt + sub; el.innerHTML = esc(txt) + (sub ? `<small>${esc(sub)}</small>` : ''); }
  }

  const TIPS = {
    es: ['Las piezas se quedan donde las sueltas: organiza tu mesa como quieras.', 'Empieza por los bordes o por las zonas de color más reconocibles.', 'Usa «Ordenar → Clasificar por color» para repartir las piezas en las bandejas.', 'Mayús + arrastrar selecciona varias piezas a la vez.', 'Los puzles con modificadores dan más experiencia y monedas.', 'Cada ilustración que completas se guarda en tu álbum con su autor y su historia.', 'El desafío diario es el mismo para todos: compara tu tiempo en la clasificación.', 'Los duplicados de los sobres se convierten en polvo para fabricar cartas.'],
    en: ['Pieces stay where you drop them: arrange your table however you like.', 'Start with the edges or the most recognisable colour areas.', 'Use “Sort → By colour” to split pieces into the trays.', 'Shift + drag selects several pieces at once.', 'Puzzles with modifiers give more experience and coins.', 'Every illustration you complete is saved in your album with its author and story.', 'The daily challenge is the same for everyone: compare your time on the leaderboard.', 'Duplicate cards turn into dust you can use to craft cards.'],
  };

  /* ---------- final ---------- */
  async function onComplete() {
    if (!G.cfg || G.st.done) return;
    G.st.done = true;
    NX.log && NX.log.event('puzzle_done', { mode: G.cfg.mode, w: G.cfg.world || null, k: G.cfg.k ?? null, n: G.cfg.n, s: Math.round(G.st.elapsed / 1000), hints: G.st.hints });
    NX.audio.play('complete');
    tutEnd();
    const cfg = G.cfg, ms = Math.round(G.st.elapsed);
    if (cfg.mode === 'spectate') { NX.ui.toast(NX.L({ es: 'El puzle se ha completado.', en: 'The puzzle has been completed.' })); return; }
    if (cfg.mode === 'survival') { NX.surv.cleared(ms); return; } // la recompensa llega al caer
    let race = null;
    if (G.room && G.room.kind === 'race') race = NX.mp.finish(ms);
    const res = NX.profile.complete({
      gameId: G.room ? 'sala:' + G.room.code + ':' + cfg.seed : cfg.id + ':' + (G.run ? G.run.id : 'x'),
      mode: G.room ? (G.room.kind === 'race' ? 'race' : 'coop') : cfg.event && cfg.mode === 'campaign' ? 'event' : cfg.mode, pieces: cfg.n, size: cfg.size || cfg.n, ms, mods: cfg.mods, daily: cfg.daily, title: NX.L(cfg.title), card: cfg.card, museum: cfg.museum, win: race && race.win,
    });
    let camp = null;
    if (cfg.mode === 'campaign' && cfg.world) camp = NX.profile.puzzleDone(cfg.world, cfg.k);
    if (cfg.world && cfg.mode !== 'campaign') sideCheck(cfg);
    if (!G.room) G.deleteSave(cfg.id);
    // verificación en el servidor y clasificación
    let ver = { verified: false };
    if (res && cfg.mode !== 'zen' && !(G.room && G.room.kind === 'coop')) {
      ver = await NX.backend.finishRun(G.run, { moves: G.st.moves, links: G.st.links, jt: G.st.jt, ms, nick: NX.profile.get().name }) || ver;
      if (!ver.verified) NX.backend.submitScore({ points: res.xp, size: cfg.size || cfg.n, ms, daily: cfg.daily, nick: NX.profile.get().name, lvl: res.level });
      NX.backend.pushCard();
    }
    if (G.room && G.room.kind === 'race' && ver.verified) NX.mp.verified(ver);
    setTimeout(() => showDone(res, ms, race, camp, ver), 1300);
  }
  function sideCheck(cfg) {
    // misiones secundarias que dependen del modo en que se juega un puzle del mundo
    const w = NX.world(cfg.world), P = NX.profile.get(); if (!w) return;
    for (const s of w.side) {
      const done = (P.campaign[w.id] || {}).side || {};
      if (done[s.id]) continue;
      let ok = false;
      if (s.id === 'rotateWorld') ok = cfg.mods.rotate;
      if (s.id === 'noHintWorld') ok = G.st.hints === 0 && cfg.mods.nohelp;
      if (s.id === 'zenWorld') ok = cfg.mode === 'zen';
      if (ok) { const got = NX.profile.sideDone(w.id, s.id); if (got) NX.ui.toast(`${NX.L(s.t)} · ${NX.ui.gotText(got)}`, 'gold', 4500); }
    }
  }
  G.sideCheck = sideCheck;
  async function showDone(res, ms, race, camp, ver) {
    const cfg = G.cfg; if (!cfg) return;
    if (res && res.levelUps && NX.shell) for (const l of res.levelUps) await NX.shell.levelUp(l.l, l.got, l.items);
    if (!G.cfg) return;
    document.body.dataset.playing = 'done'; if (NX.shell) NX.shell.renderHud();
    const L = NX.L, thumb = (() => { try { const tc = NX.canvas(720, Math.round(720 * G.image.height / G.image.width)); tc.getContext('2d').drawImage(G.image, 0, 0, tc.width, tc.height); return tc.toDataURL('image/jpeg', 0.85); } catch (e) { return ''; } })();
    G.lastDone = { cfg, ms, res, thumb };
    const w = cfg.world && NX.world(cfg.world), isCamp = cfg.mode === 'campaign';
    const kick = w ? (w.event ? `${L(w.tag)} · ${L(w.name)}` : `${L({ es: 'Mundo', en: 'World' })} ${ROMAN[w.index + 1]} · ${L(w.name)}`) : t('mode.' + (G.room ? (G.room.kind === 'race' ? 'race' : 'coop') : cfg.mode));
    const head = isCamp ? t('done.title') : L({ es: '¡Puzle completado!', en: 'Puzzle complete!' });
    // recompensas: se muestran una a una
    const chips = [];
    if (res) {
      chips.push(['xp', `+${res.xp}`, t('done.xp'), res.xp]);
      if (res.coins) chips.push(['coin', `+${res.coins}`, t('done.coins'), res.coins]);
      if (res.shards) chips.push(['shard', `+${res.shards}`, t('shards'), res.shards]);
      { const w = Object.entries(res.packs || {}).reduce((a, [k, n]) => a + (NX.gacha.WISH[k] || 1) * n, 0); if (w) chips.push(['wish', `+${w}`, L({ es: 'destellos', en: 'wishes' }), w]); }
      if (res.pass && res.pass.pts) chips.push(['pass', `+${res.pass.pts}`, L({ es: 'PT de temporada', en: 'Season points' }), res.pass.pts]);
    }
    const notes = [];
    if (res) {
      for (const b of res.bonus) notes.push(esc(L(b)));
      for (const l of res.levelUps) notes.push(`<b class="gold">${t('done.levelup', { n: l.l, r: esc(L(NX.profile.rank(l.l))) })}</b>`);
      for (const u of (res.pass && res.pass.ups) || []) notes.push(`<b class="gold">${esc(L({ es: 'Pase: nivel ' + u.l, en: 'Pass: level ' + u.l }))}</b> · ${esc(NX.ui.gotText(u.got))}`);
      if (camp && camp.insp && camp.insp.length) notes.push(`<b class="gold">${esc(L({ es: 'Nuevas ilustraciones del mundo', en: 'New world illustrations' }))}:</b> ${camp.insp.map((id) => esc(L(NX.catalog.byId.get(id).title))).join(', ')}`);
      if (camp && camp.restoredNow) notes.push(`<b class="gold">${esc(L(w && w.event ? { es: '¡Evento completado!', en: 'Event complete!' } : { es: '¡Mundo restaurado!', en: 'World restored!' }))}</b> · ${esc(NX.ui.gotText(camp.rewards))}`);
    }
    if (ver && ver.verified) notes.push(`<span class="vbadge">✓ ${t('multi.verified')}</span>`);
    const newCard = res && res.card && res.card.isNew ? NX.catalog.byId.get(res.card.id) : null;
    // tu galería: la primera vez que montas una carta se cuelga sola en el primer gancho libre
    let galRow = '';
    if (res && res.card && NX.profile.get().cards[res.card.id] && NX.profile.get().cards[res.card.id].restored) {
      const cid = res.card.id, st = res.card.stars || [0, 0], hungAt = res.card.first ? NX.profile.hangFree(cid) : NX.profile.where(cid);
      galRow = `<div class="dn-gal" style="--i:${chips.length + 2}">${NX.screens.starsHTML(cid, true)}<div class="sp"><b>${st[1] > st[0] ? esc(L({ es: '¡Nueva estrella de dominio!', en: 'New mastery star!' })) : esc(L({ es: 'Dominio de esta carta', en: 'Mastery of this card' }))}</b><small>${hungAt ? esc(L({ es: 'Colgado en tu galería · ', en: 'Hanging in your gallery · ' }) + NX.screens.roomName(hungAt[0])) : esc(L({ es: 'Está en el almacén de tu galería', en: 'It is in your gallery storage' }))}${st[1] < 3 ? ' · ' + esc(L({ es: `siguiente ★ a ${NX.profile.starTargets(cid)[st[1]]} piezas`, en: `next ★ at ${NX.profile.starTargets(cid)[st[1]]} pieces` })) : ''}</small></div><button class="btn sm" id="dGal">${esc(L({ es: 'Ver en tu galería', en: 'See in your gallery' }))}</button></div>`;
    }
    const li = NX.profile.levelInfo(), gained = res ? res.xp : 0, from = Math.max(0, (li.cur - gained) / li.need), to = li.pct;
    const best = res && res.bonus.some((b) => /récord|record/i.test(L(b)));
    const guest = NX.shell && NX.shell.isGuest();
    const box = NX.ui.modal(`<div class="dn">
      <div class="dn-art">${thumb ? `<div class="dn-frame"><img src="${thumb}" alt=""><i class="dn-shine"></i></div>` : ''}<span class="dn-rib">✦ ${esc(L({ es: 'Restaurado', en: 'Restored' }))}</span></div>
      <div class="dn-side">
        <small class="dn-k">${esc(kick)}</small><h2>${esc(head)}</h2><p class="dn-t">${esc(L(cfg.title))} · ${NX.fmtNum(cfg.n)} ${t('pieces')}</p>
        <div class="dn-time"><b data-count-ms="${ms}">${NX.fmtTime(ms)}</b><span>${t('done.time')}</span>${best ? `<em>${esc(L({ es: 'Nuevo récord', en: 'New record' }))}</em>` : ''}</div>
        ${chips.length ? `<div class="dn-rew">${chips.map(([ic, v, lab, n], i) => `<div class="dn-chip" style="--i:${i}"><span class="ic">${ic === 'xp' ? '✦' : ic === 'wish' ? '<i class="wish-ic"></i>' : ic === 'pack' ? '✉' : ic === 'pass' ? '❖' : NX.brand.icon(ic)}</span><b ${n ? `data-count="${n}"` : ''}>${v}</b><small>${esc(lab)}</small></div>`).join('')}</div>` : `<p class="muted">${t('done.again')}</p>`}
        ${res ? `<div class="dn-lvl" style="--i:${chips.length}"><span>${L({ es: 'Nivel', en: 'Level' })} ${li.L}</span><i><u style="--from:${(from * 100).toFixed(1)}%;--to:${(to * 100).toFixed(1)}%"></u></i></div>` : ''}
        ${newCard ? `<div class="dn-card" style="--i:${chips.length + 1}"><div class="dn-flip">${NX.ui.cardHTML(newCard, { noCount: true })}</div><div><small>${t('done.newcard')}</small><b>${esc(L(newCard.title))}</b><span class="muted">${esc(t('r' + newCard.rar))}</span></div></div>` : ''}
        ${galRow}
        ${notes.length ? `<p class="dn-notes">${notes.join(' · ')}</p>` : ''}
        ${race ? race.html : ''}
        ${guest ? `<div class="gsave">${NX.shell.GLOGO}<span>${L({ es: 'Guarda tu progreso para no perderlo.', en: 'Save your progress so you never lose it.' })}</span><button class="btn sm gbtn" id="dGoogle">${L({ es: 'Continuar con Google', en: 'Continue with Google' })}</button></div>` : ''}
        <div class="acts dn-acts"><button class="btn ic" id="dShare" title="${esc(L({ es: 'Compartir', en: 'Share' }))}" aria-label="${esc(L({ es: 'Compartir', en: 'Share' }))}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg></button><button class="btn" id="dAdmire">${t('done.admire')}</button>${race ? `<button class="btn" id="dAgain">${L({ es: 'Revancha', en: 'Rematch' })}</button>` : ''}<button class="btn" id="dHome">${t('done.home')}</button><button class="btn pri" id="dNext">${t('done.next')}</button></div>
      </div></div>`, { sticky: true, wide: true, cls: 'donebox' });
    NX.ui.thumbs(box);
    // números que cuentan hacia arriba al aparecer cada recompensa
    const reduced = NX.profile.get().settings.motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
    box.querySelectorAll('[data-count]').forEach((b, i) => {
      const n = +b.dataset.count, pre = b.textContent.startsWith('+') ? '+' : ''; if (reduced) return;
      b.textContent = pre + '0'; const t0 = performance.now() + 450 + i * 260;
      const step = (now) => { const k = Math.max(0, Math.min(1, (now - t0) / 700)); b.textContent = pre + NX.fmtNum(Math.round(n * (1 - Math.pow(1 - k, 3)))); if (k < 1 && document.body.contains(b)) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
    if (res && res.coins) { setTimeout(() => NX.audio.play('coin'), 500); const rw = box.querySelector('.dn-rew'); if (NX.shell && rw) setTimeout(() => { NX.shell.fly('coins', res.coins, rw); if (res.shards) NX.shell.fly('shards', res.shards, rw); }, 900); }
    if (newCard) setTimeout(() => NX.audio.play('flip'), 450 + (chips.length + 1) * 260);
    if (res) { if (res.levelUps.length) NX.audio.play('level'); NX.ui.celebrate(res.ach, res.unlocked); }
    box.querySelector('#dShare').onclick = (e) => G.share(e.currentTarget);
    const dgal = box.querySelector('#dGal'); if (dgal) dgal.onclick = () => { NX.screens.galleryFocus(res.card.id); G.exit(true, 'museum'); };
    box.querySelector('#dAdmire').onclick = () => { NX.ui.closeModal(); G.eng.fit(false, true); showAdmireBar(); };
    box.querySelector('#dHome').onclick = () => G.exit(true, 'menu');
    box.querySelector('#dNext').onclick = async () => {
      NX.ui.closeModal();
      if (isCamp) {
        const W = NX.world(cfg.world), p = W.puzzles[cfg.k];
        if (p.post && p.post.length) await NX.story.dialogue(p.post);
        G.exit(true, 'world:' + cfg.world);
        if (camp && camp.restoredNow) setTimeout(() => NX.screens.worldRestored(cfg.world), 700);
      } else G.exit(true);
    };
    const dg = box.querySelector('#dGoogle'); if (dg) dg.onclick = () => NX.shell.googleSignIn(dg);
    const again = box.querySelector('#dAgain'); if (again) again.onclick = () => { NX.ui.closeModal(); NX.mp.rematch(); };
  }

  /* ---------- compartir: una imagen vertical con la ilustración, el tiempo, tu nombre y el enlace ---------- */
  NX.PUBLIC_URL = 'https://alvaro057.github.io/nexo/';
  G.shareImage = async function (d = G.lastDone) {
    if (!d) return null;
    await (document.fonts && document.fonts.ready);
    const W = 1080, H = 1350, cv = NX.canvas(W, H), c = cv.getContext('2d'), L = NX.L, P = NX.profile.get();
    const w = d.cfg.world && NX.world(d.cfg.world), accent = (w && w.col) || '#d4b072';
    const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1c1430'); bg.addColorStop(0.6, '#120d19'); bg.addColorStop(1, '#0b0810'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
    const gl = c.createRadialGradient(W / 2, 560, 60, W / 2, 560, 620); gl.addColorStop(0, accent + '55'); gl.addColorStop(1, 'transparent'); c.fillStyle = gl; c.fillRect(0, 0, W, H);
    const gold = c.createLinearGradient(0, 70, 0, 170); gold.addColorStop(0, '#fff1c6'); gold.addColorStop(0.5, '#d9b26a'); gold.addColorStop(1, '#f0d394');
    c.textAlign = 'center'; c.fillStyle = gold; c.font = '600 112px Fraunces, serif'; c.fillText('NEXO', W / 2, 168);
    c.fillStyle = '#cfc3ae'; c.font = '700 22px "Alegreya Sans", sans-serif'; c.fillText('T H E   M U L T I V E R S E   R E S T O R E R', W / 2, 212);
    const img = await new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = d.thumb; });
    if (img) {
      const mw = 900, mh = 620, k = Math.min(mw / img.width, mh / img.height), iw = img.width * k, ih = img.height * k, x = (W - iw) / 2, y = 270 + (mh - ih) / 2;
      c.save(); c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 50; c.shadowOffsetY = 20; c.fillStyle = '#000'; c.fillRect(x - 14, y - 14, iw + 28, ih + 28); c.restore();
      c.strokeStyle = '#b8883e'; c.lineWidth = 6; c.strokeRect(x - 10, y - 10, iw + 20, ih + 20); c.strokeStyle = 'rgba(243,220,164,.5)'; c.lineWidth = 2; c.strokeRect(x - 18, y - 18, iw + 36, ih + 36);
      c.drawImage(img, x, y, iw, ih);
    }
    c.fillStyle = accent; c.font = '800 24px "Alegreya Sans", sans-serif';
    c.fillText((w ? L(w.name) : t('mode.' + d.cfg.mode)).toUpperCase(), W / 2, 975);
    c.fillStyle = '#f3ead6'; c.font = '600 58px Fraunces, serif'; c.fillText(fitText(c, L(d.cfg.title), 960), W / 2, 1045);
    c.fillStyle = '#e8dcc4'; c.font = '500 34px "Alegreya Sans", sans-serif';
    c.fillText(`${NX.fmtNum(d.cfg.n)} ${t('pieces')} · ${NX.fmtTime(d.ms)}${P.name ? ' · ' + P.name : ''}`, W / 2, 1105);
    c.fillStyle = '#241a33'; c.fillRect(0, H - 150, W, 150); c.fillStyle = '#b8883e'; c.fillRect(0, H - 150, W, 3);
    c.textAlign = 'left'; c.fillStyle = '#63e2d4'; c.font = '800 20px "Alegreya Sans", sans-serif'; c.fillText(L({ es: 'GRATIS · MÓVIL Y ORDENADOR', en: 'FREE · PHONE AND COMPUTER' }), 60, H - 92);
    c.fillStyle = '#f3ead6'; c.font = '600 38px Fraunces, serif'; c.fillText(L({ es: '¿Te atreves con este puzle?', en: 'Can you beat this puzzle?' }), 60, H - 44);
    c.textAlign = 'right'; c.fillStyle = '#f3dca4'; c.font = '800 30px "Alegreya Sans", sans-serif'; c.fillText(NX.PUBLIC_URL.replace(/^https?:\/\//, '').replace(/\/$/, ''), W - 60, H - 62);
    return new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.9));
  };
  function fitText(c, s, max) { if (c.measureText(s).width <= max) return s; while (s.length > 4 && c.measureText(s + '…').width > max) s = s.slice(0, -1); return s + '…'; }
  G.share = async function (btn) {
    if (btn) btn.disabled = true;
    try {
      const blob = await G.shareImage(); if (!blob) return;
      const file = new File([blob], 'nexo-' + Date.now() + '.jpg', { type: 'image/jpeg' });
      const text = NX.L({ es: `He restaurado «${NX.L(G.lastDone.cfg.title)}» en NEXO. ¿Te atreves? `, en: `I restored “${NX.L(G.lastDone.cfg.title)}” in NEXO. Can you beat it? ` }) + NX.PUBLIC_URL;
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
      try { await navigator.clipboard.writeText(text); } catch (e) {}
      NX.ui.toast(NX.L({ es: 'Imagen descargada y texto copiado: pégalo en tu grupo.', en: 'Image downloaded and text copied: paste it in your group.' }));
    } finally { if (btn) btn.disabled = false; }
  };
  function showAdmireBar() {
    const b = document.createElement('div'); b.className = 'glass'; b.style.cssText = 'position:absolute;left:50%;bottom:20px;transform:translateX(-50%);z-index:6;padding:8px;display:flex;gap:8px';
    b.innerHTML = `<button class="btn sm pri">${t('done.next')}</button>`;
    b.querySelector('button').onclick = () => { b.remove(); const isC = G.cfg && G.cfg.mode === 'campaign'; G.exit(true, isC ? 'world:' + G.cfg.world : undefined); };
    $('#stage').appendChild(b);
  }

  /* ---------- bandejas ---------- */
  function renderTrayTabs(counts) {
    const box = $('#trayTabs'), idx = G.eng ? G.eng.trayIdx : 0;
    if (box.childElementCount !== NX.TRAY_NAMES.length) {
      box.innerHTML = NX.TRAY_NAMES.map((n, i) => `<button class="ttab" data-tray="${i}">${esc(t('tray.' + n))} <i>0</i></button>`).join('');
      $$('#trayTabs .ttab').forEach((b) => (b.onclick = () => { G.eng.setTray(+b.dataset.tray); G.tray(true); }));
    }
    $$('#trayTabs .ttab').forEach((b, i) => { b.classList.toggle('on', i === idx); b.querySelector('i').textContent = counts[i]; });
  }
  function trayHover(cx, cy, final) {
    const wrap = $('#trayWrap'), r = wrap.getBoundingClientRect();
    $$('#trayTabs .ttab').forEach((b) => b.classList.remove('hot'));
    const inside = cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom;
    wrap.classList.toggle('drop', inside && !final);
    if (!inside || G.eng.readOnly) return -1;
    const tab = $$('#trayTabs .ttab').find((b) => { const q = b.getBoundingClientRect(); return cx >= q.left && cx <= q.right && cy >= q.top && cy <= q.bottom; });
    if (tab) { if (!final) tab.classList.add('hot'); return +tab.dataset.tray; }
    if (final) wrap.classList.remove('drop');
    return G.eng.trayIdx;
  }

  /* ---------- HUD ---------- */
  function closeMenus() { $$('.menuPop').forEach((m) => m.remove()); }
  function popMenu(anchor, items) {
    closeMenus();
    const m = document.createElement('div'); m.className = 'menuPop glass';
    m.innerHTML = items.map((it, i) => `<button data-i="${i}">${esc(it[0])}</button>`).join('');
    $('#stage').appendChild(m);
    const a = anchor.getBoundingClientRect(), s = $('#stage').getBoundingClientRect();
    const top = a.bottom + 6 - s.top, left = Math.min(a.left - s.left, s.width - m.offsetWidth - 10);
    if (top + m.offsetHeight > s.height) m.style.bottom = (s.bottom - a.top + 6) + 'px'; else m.style.top = top + 'px';
    m.style.left = Math.max(10, left) + 'px';
    m.querySelectorAll('button').forEach((b) => (b.onclick = () => { closeMenus(); items[+b.dataset.i][1](); }));
    setTimeout(() => document.addEventListener('pointerdown', function h(e) { if (!m.contains(e.target)) { closeMenus(); document.removeEventListener('pointerdown', h, true); } }, true), 0);
  }
  function bindHud() {
    const eng = () => G.eng;
    $('#gBack').onclick = () => popMenu($('#gBack'), [
      [G.room ? NX.L({ es: 'Salir de la sala', en: 'Leave the room' }) : t('game.save'), () => G.exit()],
      ...(G.room ? [[`${t('multi.code')}: ${G.room.code}`, () => copy(G.room.code)]] : []),
      [t('game.fit'), () => eng().fit(false, true)],
      [t('set.title'), () => NX.screens.settings()],
      [t('game.help'), help],
      ...(G.room ? [] : [[t('game.restart'), async () => { if (await NX.ui.confirm(t('game.restartQ'), t('game.restartD'), t('game.restart'))) { const c = { ...G.cfg }; G.deleteSave(c.id); G.run = null; G.start(c); } }]]),
    ]);
    $('#gRef').onclick = () => { const r = $('#ref'); r.classList.toggle('hide'); $('#gRef').classList.toggle('on', !r.classList.contains('hide')); drawRef(); };
    $('#refX').onclick = () => { $('#ref').classList.add('hide'); $('#gRef').classList.remove('on'); };
    $('#gGhost').onclick = () => { eng().ghost = !eng().ghost; eng().dirty = true; $('#gGhost').classList.toggle('on', eng().ghost); saveSoon(); };
    $('#gHint').onclick = () => { if (eng().hint()) { G.st.hints++; NX.audio.play('ui'); } else NX.ui.toast(NX.L({ es: 'No hay pistas disponibles ahora.', en: 'No hints available right now.' })); };
    $('#gSort').onclick = () => popMenu($('#gSort'), [
      [NX.L($('#trayWrap').classList.contains('shut') ? { es: 'Mostrar la bandeja de piezas', en: 'Show the piece tray' } : { es: 'Ocultar la bandeja de piezas', en: 'Hide the piece tray' }), () => G.tray($('#trayWrap').classList.contains('shut'))],
      [t('sort.trays'), () => { const n = eng().sortToTrays(); G.tray(true); NX.ui.toast(n ? NX.L({ es: `${n} piezas repartidas por color.`, en: `${n} pieces sorted by colour.` }) : NX.L({ es: 'No hay piezas sueltas en la mesa.', en: 'No loose pieces on the table.' })); setTimeout(() => G.eng.resize(), 260); }],
      [t('sort.color'), () => { eng().arrange(true); NX.audio.play('drop'); }],
      [t('sort.groups'), () => { eng().arrange(false); NX.audio.play('drop'); }],
      [t('sort.out'), () => { const n = trayToTable(); NX.ui.toast(n ? NX.L({ es: `${n} piezas sacadas a la mesa.`, en: `${n} pieces moved to the table.` }) : NX.L({ es: 'La bandeja está vacía.', en: 'The tray is empty.' })); }],
      [t('sort.all'), () => { const n = eng().selectAll(); NX.ui.toast(NX.L({ es: `${n} seleccionadas.`, en: `${n} selected.` })); }],
    ]);
    $('#gRot').onclick = () => { if (eng().sel.size) eng().rotate([...eng().sel].map((i) => eng().groups.get(i)), 1, null); else NX.ui.toast(NX.L({ es: 'Pon el ratón sobre una pieza y pulsa R, o haz clic derecho / doble clic.', en: 'Hover a piece and press R, or right-click / double-click it.' })); };
    $('#gFit').onclick = () => eng().fit(false);
    $('#gZin').onclick = () => eng().zoomAt(1.35);
    $('#gZout').onclick = () => eng().zoomAt(1 / 1.35);
    $('#gSnd').onclick = () => { const m = !NX.profile.get().settings.muted; NX.profile.setting('muted', m); NX.audio.set({ muted: m }); if (!m) NX.audio.unlock(); G.syncSoundBtn(); };
    $('#gFull').onclick = () => NX.screens.fullscreen();
    $('#gHelp').onclick = help;
    $('#gMore').onclick = () => { const r = $('#hudR'), o = r.classList.toggle('more'); $('#gMore').setAttribute('aria-expanded', String(o)); NX.audio.play('ui'); };
    $('#stage').addEventListener('pointerdown', () => { const r = $('#hudR'); if (r.classList.contains('more')) { r.classList.remove('more'); $('#gMore').setAttribute('aria-expanded', 'false'); } });
    $('#trayToggle').onclick = () => G.tray(false);
    const ref = $('#ref'); let rd = null;
    ref.addEventListener('pointerdown', (e) => {
      if (e.target.id === 'refX') return;
      const r = ref.getBoundingClientRect(), s = $('#stage').getBoundingClientRect();
      rd = { id: e.pointerId, x: e.clientX, y: e.clientY, l: r.left - s.left, t: r.top - s.top, w: r.width, rs: e.target.id === 'refRs' };
      ref.setPointerCapture(e.pointerId); e.preventDefault();
    });
    ref.addEventListener('pointermove', (e) => {
      if (!rd || rd.id !== e.pointerId) return;
      if (rd.rs) ref.style.width = NX.clamp(rd.w + e.clientX - rd.x, 140, 900) + 'px';
      else { ref.style.left = rd.l + e.clientX - rd.x + 'px'; ref.style.top = rd.t + e.clientY - rd.y + 'px'; ref.style.right = 'auto'; }
    });
    ref.addEventListener('pointerup', () => (rd = null));
    window.addEventListener('keydown', (e) => {
      if (!G.active || !$('#modal').classList.contains('hide') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement && document.activeElement.tagName)) return;
      const k = e.key.toLowerCase(), E = eng();
      if (k === 'r' || k === ' ') { e.preventDefault(); E.rotateHovered(e.shiftKey ? -1 : 1); }
      else if (k === 'f') E.fit(false);
      else if (k === '0') E.fit(false, true);
      else if (k === 'g' && allow('ghost')) $('#gGhost').click();
      else if (k === 'h' && allow('hint')) $('#gHint').click();
      else if (k === 't') $('#trayToggle').click();
      else if (k === '+' || k === '=') E.zoomAt(1.25);
      else if (k === '-' || k === '_') E.zoomAt(0.8);
      else if (k === 'a' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); E.selectAll(); }
      else if (k === 'escape') { E.clearSel(); closeMenus(); }
      else if (k.startsWith('arrow')) { const d = 60 / E.cam.z; E.cam.x += k === 'arrowleft' ? -d : k === 'arrowright' ? d : 0; E.cam.y += k === 'arrowup' ? -d : k === 'arrowdown' ? d : 0; E.camAnim = null; E.dirty = true; }
    });
  }
  function copy(code) { if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => NX.ui.toast(t('toast.copied')), () => NX.ui.toast(code)); else NX.ui.toast(code); }
  G.copy = copy;
  function trayToTable() {
    const E = G.eng, list = E.trays[E.trayIdx].list.slice();
    if (!list.length) return 0;
    const spots = E._spots(E.groups.size, NX.rng(Date.now() & 0xffff)), used = [];
    for (const g of E.groups.values()) if (g.tray < 0) used.push(E._center(g));
    const free = spots.filter(([x, y]) => !used.some(([a, b]) => Math.abs(a - x) < E.s && Math.abs(b - y) < E.s));
    list.forEach((gid, i) => { const g = E.groups.get(gid); if (!g) return; E._fromTray(g); const p = free[i] || spots[i % spots.length]; E._placeCenter(g, p[0], p[1]); E._toTop(g.id); });
    E._drawTray(); E.dirty = true; E._emit({ type: 'move', ids: list });
    return list.length;
  }
  function help() {
    const k = (a, b) => `<kbd>${a}</kbd><span>${t(b)}</span>`;
    NX.ui.modal(`<h2>${t('game.help')}</h2><div class="keys">${k(NX.L({ es: 'Arrastrar', en: 'Drag' }), 'help.drag')}${k(NX.L({ es: 'Clic derecho · doble clic · R', en: 'Right-click · double-click · R' }), 'help.rot')}${k(NX.L({ es: 'Mayús + arrastrar', en: 'Shift + drag' }), 'help.sel')}${k('Ctrl/⌘ + clic', 'help.ctrl')}${k(NX.L({ es: 'Arrastrar en vacío', en: 'Drag on empty table' }), 'help.pan')}${k(NX.L({ es: 'Rueda · + / −', en: 'Wheel · + / −' }), 'help.zoom')}${k(NX.L({ es: 'Bandeja', en: 'Tray' }), 'help.tray')}${k('G · H', 'help.gh')}${k(NX.L({ es: 'Táctil', en: 'Touch' }), 'help.touch')}</div><div class="acts"><button class="btn pri" id="hOk">${t('ok')}</button></div>`).querySelector('#hOk').onclick = NX.ui.closeModal;
  }
  G.lockBoard = function (on) { if (G.st) G.st.locked = on; if (G.eng) G.eng.completedLock = on; };
  G.restartWith = function (cfg) { G.start(cfg, null, G.room); };

  /* ---------- tutorial interactivo (primera partida) ---------- */
  let tut = null;
  const TUT = [
    { id: 'drag', es: '<b>Arrastra una pieza</b> de la mesa. Se quedará exactamente donde la sueltes: nunca vuelve sola a la bandeja.', en: '<b>Drag a piece</b> on the table. It stays exactly where you drop it: it never jumps back to the tray.', wait: 'drop' },
    { id: 'join', es: 'Acerca dos piezas vecinas: <b>encajan solas</b> con un clic y se mueven juntas desde entonces.', en: 'Bring two neighbouring pieces together: <b>they snap</b> and move as one from then on.', wait: 'drop' },
    { id: 'tray', es: 'Abajo está la <b>bandeja</b>: suelta piezas encima para guardarlas, o usa <b>Ordenar</b> para clasificarlas por color.', en: 'Below is the <b>tray</b>: drop pieces on it to store them, or use <b>Sort</b> to split them by colour.', next: true },
    { id: 'view', es: 'Rueda o pellizco para el <b>zoom</b>; arrastra la mesa vacía para moverte. La <b>imagen de referencia</b> se puede mover y cambiar de tamaño.', en: '<b>Zoom</b> with the wheel or a pinch; drag the empty table to move. The <b>reference image</b> can be moved and resized.', next: true },
    { id: 'end', es: 'Lleva los grupos al <b>marco</b>: cuando una pieza está en su sitio queda fijada. ¡Suerte, Restaurador!', en: 'Take the groups to the <b>frame</b>: when a piece is in place it locks. Good luck, Restorer!', next: true, last: true },
  ];
  function tutorial() { tut = { i: 0 }; showTut(); }
  function showTut() {
    $$('.tut').forEach((x) => x.remove());
    if (!tut) return;
    const s = TUT[tut.i]; if (!s) return tutEnd(true);
    const d = document.createElement('div'); d.className = 'tut glass orn';
    d.style.cssText = 'left:50%;top:84px;transform:translateX(-50%)';
    d.innerHTML = `<div style="font-size:12px;color:var(--dim);margin-bottom:4px">${tut.i + 1} / ${TUT.length}</div><div>${NX.L(s)}</div><div class="row" style="margin-top:10px;justify-content:flex-end"><button class="btn sm" data-x>${t('skip')}</button>${s.next ? `<button class="btn sm pri" data-n>${s.last ? t('ok') : t('next')}</button>` : ''}</div>`;
    d.querySelector('[data-x]').onclick = () => tutEnd(true);
    const n = d.querySelector('[data-n]'); if (n) n.onclick = () => { tut.i++; showTut(); };
    $('#stage').appendChild(d);
  }
  function tutStep(ev) { if (tut && TUT[tut.i] && TUT[tut.i].wait === ev) { tut.i++; setTimeout(showTut, 400); } }
  function tutEnd(done) { $$('.tut').forEach((x) => x.remove()); if (tut && done) { const P = NX.profile.get(); P.tutorial.done = true; NX.profile.save(); } tut = null; }
  G.replayTutorial = () => { const P = NX.profile.get(); P.tutorial.done = false; NX.profile.save(); };
})();
