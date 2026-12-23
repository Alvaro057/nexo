/* NEXO · modo Supervivencia.
   Oleadas de puzles cada vez más grandes (2, 4, 6, 9… piezas) mientras las sombras de la Fractura atacan el marco.
   Empiezas con 100 de vida; tocar un enemigo lo daña, cada unión de piezas lanza una onda que daña a los cercanos
   y terminar el puzle limpia la mesa y cura 15. Se juega solo o en una sala (mismas oleadas e imágenes para todos;
   cada uno defiende su puzle y gana el último en pie). Los enemigos son la mecánica «oleada» (js/engine/mechanics.js). */
(() => {
  const S = (NX.surv = {}), L = (o) => NX.L(o), esc = NX.esc;
  const SIZES = [2, 4, 6, 9, 12, 16, 20, 25, 30, 36, 42, 49];
  S.waveSize = (w) => (w <= SIZES.length ? SIZES[w - 1] : 49 + (w - SIZES.length) * 8);
  let st = null;
  S.state = () => st;
  S.running = () => !!(st && st.live && !st.dead);
  // dificultad de la oleada actual
  S.params = () => {
    const w = st ? st.wave : 1;
    return {
      first: w === 1 ? 3000 : 1800, every: Math.max(850, 5200 - w * 260), cap: Math.min(3 + Math.floor(w * 0.9), 18),
      speed: 1 + Math.min(1.2, w * 0.045), dmgMul: 1 + Math.min(1, w * 0.03), bruteBonus: Math.floor(w / 8),
      types: [['sombra', 6], ...(w >= 4 ? [['veloz', 3 + w * 0.1]] : []), ...(w >= 7 ? [['bruto', 1.5 + w * 0.08]] : []), ...(w >= 10 ? [['ladron', 1.3]] : [])],
    };
  };
  // la imagen de cada oleada sale de la semilla: la misma para todos los de la sala
  function cardFor(seed, wave) {
    const pool = NX.catalog.cards.filter((c) => !NX.catalog.isLocked(c) && !c.derived && !c.event && !c.daily);
    return pool[NX.hash('surv' + seed + ':' + wave) % pool.length];
  }

  /* opts: { seed, room: {code, kind:'surv'} | null, wait: espera a la salida de la sala } */
  S.start = async function (opts = {}) {
    st = { seed: (opts.seed ?? Math.floor(Math.random() * 1e6)) | 0, room: opts.room || null, wave: 1, hp: 100, kills: 0, total: 0, live: !opts.wait, dead: false, t0: Date.now(), steals: 0 };
    NX.log && NX.log.event('surv_start', { room: !!st.room });
    await load(false);
  };
  async function load(quick) {
    const my = st, c = cardFor(st.seed, st.wave);
    // la rejilla se ajusta a la forma de la imagen: se garantiza que cada oleada tenga más piezas que la anterior
    let aspect = 4 / 3; if (c.src && c.src.t !== 'proc') { try { aspect = await NX.catalog.aspect(c.src); } catch (e) {} }
    if (st !== my) return;
    let n = S.waveSize(st.wave); const cnt = (k) => { const g = NX.game.grid(k, aspect); return g.cols * g.rows; };
    while (cnt(n) <= (st.last || 0) && n < S.waveSize(st.wave) + 20) n++;
    st.last = cnt(n);
    const cfg = await NX.game.make({ mode: 'survival', key: 'surv', n, aspect, src: c.src, seed: (st.seed * 31 + st.wave * 7919) % 1e7, title: c.title, card: c.id, mods: { nohelp: true }, id: 'surv:' + st.seed + ':' + st.wave, back: st.room ? 'multi' : 'chal' });
    if (st !== my) return;
    cfg.mech = ['oleada']; cfg.quick = quick; cfg.wave = st.wave;
    await NX.game.start(cfg, null, st.room);
    if (st !== my) return;
    if (!st.live) NX.game.lockBoard(true);
    hud();
    if (st.wave === 1 && st.live) NX.ui.toast(L({ es: '¡Que no lleguen al marco! Toca a los enemigos y une piezas: cada unión lanza una onda de luz.', en: 'Keep them away from the frame! Tap enemies and join pieces: every join sends out a wave of light.' }), 'mech big', 5000);
    share();
  }
  // salida a la vez en las salas
  S.begin = function () { if (!st || st.live || st.dead) return; st.live = true; st.t0 = Date.now(); NX.game.lockBoard(false); hud(); share(); };

  /* ---------- lo que pasa durante la partida ---------- */
  let hurtT = 0;
  S.hit = function (d, type) {
    if (!S.running()) return;
    st.hp = Math.max(0, st.hp - d);
    const now = performance.now();
    if (now - hurtT > 350) { hurtT = now; NX.audio.play('error'); const v = document.getElementById('survHurt'); if (v) { v.classList.remove('on'); void v.offsetWidth; v.classList.add('on'); } }
    hud(); share();
    if (st.hp <= 0) die();
  };
  S.onKill = function () { if (!st) return; st.kills++; NX.audio.play('place'); hud(); };
  S.onSteal = function () { if (!st) return; st.steals++; NX.ui.toast(L({ es: '¡Un ladrón se lleva una pieza! Tócalo para que la suelte.', en: 'A thief is running off with a piece! Tap it to make it drop it.' }), 'mech', 2200); };
  // puzle terminado: oleada superada
  S.cleared = function (ms) {
    if (!S.running()) return;
    const mech = NX.game.eng && NX.game.eng.mech; if (mech && mech.clear) mech.clear();
    st.total += ms; st.hp = Math.min(100, st.hp + 15); const done = st.wave; st.wave++;
    NX.audio.play('level'); hud(); share();
    const b = document.createElement('div'); b.className = 'surv-wave';
    b.innerHTML = `<small>${L({ es: 'Oleada superada', en: 'Wave cleared' })}</small><b>${done}</b><span>+15 ♥ · ${L({ es: 'siguiente', en: 'next' })}: ≈ ${S.waveSize(st.wave)} ${NX.t('pieces')}</span>`;
    document.getElementById('play').appendChild(b);
    setTimeout(() => { b.remove(); if (st && !st.dead && NX.game.active) load(true); }, 1900);
  };
  function die() {
    st.dead = true; st.live = false; st.total += Math.round((NX.game.st && NX.game.st.elapsed) || 0);
    NX.game.lockBoard(true); NX.audio.play('error'); hud(); share();
    const waves = st.wave - 1, res = NX.profile.survival({ waves, kills: st.kills, ms: st.total });
    NX.log && NX.log.event('surv_end', { waves, kills: st.kills, s: Math.round(st.total / 1000), room: !!st.room });
    setTimeout(() => results(res), 700);
  }
  S.abort = function () { st = null; const h = document.getElementById('survHud'); if (h) h.remove(); document.querySelectorAll('.surv-wave').forEach((x) => x.remove()); };

  /* ---------- marcador en pantalla ---------- */
  function hud() {
    const play = document.getElementById('play'); if (!play || !st) return;
    let h = document.getElementById('survHud');
    if (!h) { h = document.createElement('div'); h.id = 'survHud'; h.innerHTML = '<div class="sv-hp"><i></i><u></u><b></b></div><span class="sv-w"></span><span class="sv-k"></span><div id="survHurt"></div>'; play.appendChild(h); }
    h.querySelector('.sv-hp u').style.width = st.hp + '%'; h.querySelector('.sv-hp').classList.toggle('low', st.hp <= 30);
    h.querySelector('.sv-hp b').textContent = '♥ ' + Math.ceil(st.hp);
    h.querySelector('.sv-w').textContent = L({ es: 'Oleada ', en: 'Wave ' }) + st.wave;
    h.querySelector('.sv-k').textContent = '☠ ' + st.kills;
  }
  // a los demás de la sala: oleada, vida, si ha caído y enemigos destruidos
  function share() { if (st && st.room && NX.mp.survState) NX.mp.survState({ w: st.wave, hp: Math.ceil(st.hp), dead: st.dead ? 1 : 0, k: st.kills }); }

  /* ---------- final ---------- */
  function results(res) {
    if (!st) return;
    const waves = st.wave - 1, room = st.room, P = NX.profile.get();
    const stand = room && NX.mp.survStandings ? NX.mp.survStandings() : null;
    const b = NX.ui.modal(`<div class="sv-end"><small class="kick">${L({ es: 'Supervivencia', en: 'Survival' })}</small><h2>${L({ es: 'Has caído en la oleada ', en: 'You fell on wave ' })}${st.wave}</h2>
      <div class="sv-stats"><div><b>${waves}</b><small>${L({ es: 'oleadas superadas', en: 'waves cleared' })}</small></div><div><b>${st.kills}</b><small>${L({ es: 'enemigos', en: 'enemies' })}</small></div><div><b>${NX.fmtTime(st.total)}</b><small>${L({ es: 'tiempo', en: 'time' })}</small></div><div><b>${P.surv.best}</b><small>${res.record ? L({ es: '¡nuevo récord!', en: 'new record!' }) : L({ es: 'tu récord', en: 'your record' })}</small></div></div>
      <p class="gold">${esc(NX.ui.gotText(res.got))}</p>
      ${stand ? `<h3>${L({ es: 'La sala', en: 'The room' })}</h3><div id="svStand">${stand}</div>` : ''}</div>
      <div class="acts"><button class="btn" id="svOut">${L({ es: 'Salir', en: 'Leave' })}</button>${room ? (NX.mp.isHost && NX.mp.isHost() ? `<button class="btn pri" id="svRe">${L({ es: 'Revancha', en: 'Rematch' })}</button>` : `<span class="muted" style="align-self:center;font-size:14px">${L({ es: 'El anfitrión puede pedir revancha', en: 'The host can call a rematch' })}</span>`) : `<button class="btn pri" id="svRe">${L({ es: 'Otra vez', en: 'Play again' })}</button>`}</div>`, { sticky: true, cls: 'svbox' });
    b.querySelector('#svOut').onclick = () => { NX.ui.closeModal(); NX.game.exit(true, room ? 'multi:rooms' : 'chal'); };
    const re = b.querySelector('#svRe'); if (re) re.onclick = () => { NX.ui.closeModal(); if (room) NX.mp.survRematch(); else S.start({}); };
  }
  S.refreshStandings = function () { const el = document.getElementById('svStand'); if (el && NX.mp.survStandings) el.innerHTML = NX.mp.survStandings(); };
})();
