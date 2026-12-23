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
  // solo: se congela con el menú abierto, un diálogo o la pestaña oculta (en sala no: los demás siguen)
  S.paused = () => { if (!st || st.room || st.dead) return false; if (st.userPaused) return true; const m = document.getElementById('modal'); return document.hidden || !!(m && !m.classList.contains('hide')) || !!document.querySelector('.menuPop'); };
  // durante el tutorial los enemigos los pone el guion, no el ritmo normal
  S.scripted = () => !!(st && st.tut && st.tut.step < 9);
  S.blockPick = () => !!(st && st.tut && st.tut.step === 1);
  S.tutorialSeen = () => !!((NX.profile.get().tutorial.seen || {}).surv);
  // enemigos nuevos que se presentan al llegar a su oleada
  const NEWFOE = {
    4: { es: 'Llegan los <b style="color:#2fd3c9">veloces</b>: rápidos y frágiles.', en: 'Here come the <b style="color:#2fd3c9">swift ones</b>: fast and fragile.' },
    7: { es: 'Llegan los <b style="color:#ff6b6b">brutos</b>: lentos, pegan fuerte y aguantan 3 toques.', en: 'Here come the <b style="color:#ff6b6b">brutes</b>: slow, hit hard and take 3 taps.' },
    10: { es: 'Llegan los <b style="color:#ffd166">ladrones</b>: se llevan una pieza suelta. ¡Tócalos para que la suelten!', en: 'Here come the <b style="color:#ffd166">thieves</b>: they run off with a loose piece. Tap them to make them drop it!' },
  };
  // dificultad de la oleada actual
  S.params = () => {
    const w = st ? st.wave : 1;
    return {
      first: w === 1 ? 3000 : 2400, every: Math.max(850, 5200 - w * 260), cap: Math.min(3 + Math.floor(w * 0.9), 18),
      speed: 0.85 + Math.min(1.3, w * 0.05), dmgMul: 1 + Math.min(1, w * 0.03), bruteBonus: Math.floor(w / 8),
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
    st = { seed: (opts.seed ?? Math.floor(Math.random() * 1e6)) | 0, room: opts.room || null, wave: 1, hp: 100, kills: 0, total: 0, live: !opts.wait, dead: false, t0: Date.now(), steals: 0, combo: 0, comboT: 0, best: 0 };
    // la primera vez en solitario (o al pedirlo) la oleada 1 es un tutorial guiado
    if (!st.room && (opts.tutorial || !S.tutorialSeen())) st.tut = { step: 0 };
    clearInterval(hudT); hudT = setInterval(() => { if (st && document.getElementById('survHud')) hud(); }, 500);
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
    if (st.tut && st.wave === 1) tutorial(1);
    else if (st.live) intro();
    share();
  }
  // salida a la vez en las salas
  S.begin = function () { if (!st || st.live || st.dead) return; st.live = true; st.t0 = Date.now(); NX.game.lockBoard(false); hud(); share(); intro(); };
  // cartela al empezar cada oleada (y presentación de los enemigos nuevos)
  function intro() {
    const play = document.getElementById('play'); if (!play || !st) return;
    document.querySelectorAll('.surv-intro').forEach((x) => x.remove());
    const b = document.createElement('div'); b.className = 'surv-intro';
    const nf = NEWFOE[st.wave];
    b.innerHTML = `<small>${L({ es: 'Oleada', en: 'Wave' })}</small><b>${st.wave}</b><span>${NX.game.eng ? NX.game.eng.pieces.length : S.waveSize(st.wave)} ${NX.t('pieces')}</span>${nf ? `<p>${L(nf)}</p>` : ''}`;
    play.appendChild(b); setTimeout(() => b.remove(), nf ? 3600 : 1900);
  }
  /* ---------- tutorial guiado (oleada 1) ---------- */
  function coach(html, opts = {}) {
    const play = document.getElementById('play'); if (!play) return;
    let c = document.getElementById('survCoach');
    if (!c) { c = document.createElement('div'); c.id = 'survCoach'; c.className = 'glass'; c.setAttribute('role', 'status'); play.appendChild(c); }
    c.innerHTML = `${opts.step ? `<small>${L({ es: 'Tutorial', en: 'Tutorial' })} · ${opts.step}/3</small>` : ''}<p>${html}</p>${opts.btn ? `<button class="btn sm pri" id="scOk">${opts.btn}</button>` : ''}${opts.skip !== false ? `<button class="link" id="scSkip">${L({ es: 'Saltar tutorial', en: 'Skip tutorial' })}</button>` : ''}`;
    const ok = c.querySelector('#scOk'); if (ok) ok.onclick = opts.onOk;
    const sk = c.querySelector('#scSkip'); if (sk) sk.onclick = () => endTutorial(true);
  }
  function tutorial(step) {
    if (!st || !st.tut) return; st.tut.step = step;
    const mech = NX.game.eng && NX.game.eng.mech;
    if (step === 1) {
      coach(L({ es: 'Las <b>sombras de la Fractura</b> quieren romper tu puzle. Ahí viene una: <b>tócala</b> para destruirla.', en: 'The <b>Fracture’s shadows</b> want to break your puzzle. Here comes one: <b>tap it</b> to destroy it.' }), { step: 1 });
      setTimeout(() => { if (st && st.tut && st.tut.step === 1 && mech) mech.summon('sombra'); }, 900);
    } else if (step === 2) {
      coach(L({ es: '¡Bien! Si llegan al marco te quitan vida (la barra roja). Ahora <b>une las dos piezas</b>: cada unión lanza una <b>onda de luz</b> que destruye a las sombras cercanas.', en: 'Nice! If they reach the frame they take your health (the red bar). Now <b>join the two pieces</b>: every join sends out a <b>wave of light</b> that destroys nearby shadows.' }), { step: 2 });
      if (mech) { const ids = NX.game.eng.pieces.map((p) => p.id); setTimeout(() => { if (st && st.tut && st.tut.step === 2) { mech.summon('sombra', ids[0]); mech.summon('sombra', ids[ids.length - 1]); } }, 500); }
    } else if (step === 3) {
      coach(L({ es: 'Al terminar el puzle superas la oleada y te curas <b>+15 ♥</b>. Cada oleada trae un puzle más grande y más sombras, y cada pocas oleadas llega un enemigo nuevo. ¿Cuántas aguantas?', en: 'Finishing the puzzle clears the wave and heals <b>+15 ♥</b>. Each wave brings a bigger puzzle and more shadows, and every few waves a new enemy arrives. How long can you last?' }), { step: 3, btn: L({ es: '¡A jugar!', en: 'Let’s go!' }), skip: false, onOk: () => endTutorial(false) });
    }
  }
  function endTutorial(skipped) {
    const c = document.getElementById('survCoach'); if (c) c.remove();
    const P = NX.profile.get(); P.tutorial.seen = P.tutorial.seen || {}; P.tutorial.seen.surv = 1; NX.profile.save();
    if (!st || !st.tut) return;
    const was = st.tut.step; st.tut = null;
    NX.log && NX.log.event('surv_tutorial', { skipped: !!skipped, step: was });
    if (was === 3 && st.live && !st.dead) { if (NX.game.eng) NX.game.lockBoard(false); intro(); }
  }

  /* ---------- lo que pasa durante la partida ---------- */
  let hurtT = 0;
  S.hit = function (d, type) {
    if (!S.running()) return;
    st.hp = Math.max(0, st.hp - d);
    const now = performance.now();
    if (now - hurtT > 350) { hurtT = now; NX.audio.play('hurt'); const v = document.getElementById('survHurt'); if (v) { v.classList.remove('on'); void v.offsetWidth; v.classList.add('on'); } const h = document.getElementById('survHud'); if (h) { h.classList.remove('shake'); void h.offsetWidth; h.classList.add('shake'); } }
    hud(); share();
    if (st.hp <= 0) die();
  };
  // racha: enemigos destruidos seguidos (menos de 1,6 s entre uno y otro)
  S.onKill = function () {
    if (!st) return; st.kills++;
    const now = performance.now(); st.combo = now - st.comboT < 1600 ? st.combo + 1 : 1; st.comboT = now; st.best = Math.max(st.best, st.combo);
    hud();
    if (st.combo >= 3) { const h = document.getElementById('survHud'), c = h && h.querySelector('.sv-c'); if (c) { c.textContent = L({ es: 'Racha ×', en: 'Streak ×' }) + st.combo; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } }
    if (st.tut && st.tut.step === 1) setTimeout(() => tutorial(2), 500);
  };
  S.onSteal = function () { if (!st) return; st.steals++; NX.ui.toast(L({ es: '¡Un ladrón se lleva una pieza! Tócalo para que la suelte.', en: 'A thief is running off with a piece! Tap it to make it drop it.' }), 'mech', 2200); };
  // puzle terminado: oleada superada
  S.cleared = function (ms) {
    if (!S.running()) return;
    const mech = NX.game.eng && NX.game.eng.mech; if (mech && mech.clear) mech.clear();
    if (st.tut) { st.tut.step = 3; NX.game.lockBoard(true); }
    st.total += ms; st.hp = Math.min(100, st.hp + 15); const done = st.wave; st.wave++;
    NX.audio.play('level'); hud(); share();
    const b = document.createElement('div'); b.className = 'surv-wave';
    b.innerHTML = `<small>${L({ es: 'Oleada superada', en: 'Wave cleared' })}</small><b>${done}</b><span>+15 ♥ · ${L({ es: 'siguiente', en: 'next' })}: ≈ ${S.waveSize(st.wave)} ${NX.t('pieces')}</span>`;
    document.getElementById('play').appendChild(b);
    setTimeout(() => { b.remove(); if (st && !st.dead && NX.game.active) load(true).then(() => { if (st && st.tut && st.tut.step === 3) { NX.game.lockBoard(true); tutorial(3); } }); }, 1900);
  };
  function die() {
    st.dead = true; st.live = false; st.total += Math.round((NX.game.st && NX.game.st.elapsed) || 0);
    NX.game.lockBoard(true); NX.audio.play('error'); hud(); share();
    const waves = st.wave - 1, res = NX.profile.survival({ waves, kills: st.kills, ms: st.total });
    NX.log && NX.log.event('surv_end', { waves, kills: st.kills, s: Math.round(st.total / 1000), room: !!st.room });
    setTimeout(() => results(res), 700);
  }
  let hudT = 0;
  /* pausa manual (solo en solitario): botón del marcador, tecla P o Esc */
  S.pause = function (on = true) {
    if (!st || st.room || st.dead || !st.live) return;
    st.userPaused = !!on; NX.game.lockBoard(!!on || !!(st.tut && st.tut.step === 3));
    let o = document.getElementById('survPause');
    if (on) {
      if (!o) { o = document.createElement('div'); o.id = 'survPause'; document.getElementById('play').appendChild(o); }
      o.innerHTML = `<div class="sp-box glass" role="dialog" aria-modal="true" aria-labelledby="spT"><small>${L({ es: 'Supervivencia', en: 'Survival' })} · ${L({ es: 'Oleada ', en: 'Wave ' })}${st.wave}</small><h2 id="spT">${L({ es: 'En pausa', en: 'Paused' })}</h2>
        <p class="muted">♥ ${Math.ceil(st.hp)} · ☠ ${st.kills}</p>
        <div class="sp-acts"><button class="btn pri" id="spGo">${L({ es: 'Continuar', en: 'Resume' })}</button><button class="btn" id="spHelp">${L({ es: 'Cómo se juega', en: 'How to play' })}</button><button class="btn" id="spOut">${L({ es: 'Rendirse y salir', en: 'Give up and leave' })}</button></div>
        <small class="muted">${L({ es: 'Tecla P o Esc para seguir', en: 'Press P or Esc to resume' })}</small></div>`;
      o.querySelector('#spGo').onclick = () => S.pause(false);
      o.querySelector('#spOut').onclick = () => { S.pause(false); die(); };
      o.querySelector('#spHelp').onclick = () => { o.querySelector('.sp-box').innerHTML = `<h2>${L({ es: 'Cómo se juega', en: 'How to play' })}</h2><ul class="sp-help"><li>${L({ es: '<b>Toca</b> las sombras para destruirlas (los brutos aguantan 3 toques).', en: '<b>Tap</b> shadows to destroy them (brutes take 3 taps).' })}</li><li>${L({ es: 'Cada <b>unión de piezas</b> lanza una onda que daña a las cercanas.', en: 'Every <b>piece join</b> sends out a wave that hurts nearby shadows.' })}</li><li>${L({ es: 'Las <b>flechas</b> del borde señalan las que vienen de fuera de la vista.', en: '<b>Arrows</b> on the edge point to those coming from off-screen.' })}</li><li>${L({ es: 'Si un <b>ladrón</b> se lleva una pieza, tócalo para que la suelte.', en: 'If a <b>thief</b> takes a piece, tap it to make it drop it.' })}</li><li>${L({ es: 'Terminar el puzle te cura <b>+15 ♥</b>.', en: 'Finishing the puzzle heals <b>+15 ♥</b>.' })}</li></ul><div class="sp-acts"><button class="btn pri" id="spGo2">${L({ es: 'Continuar', en: 'Resume' })}</button></div>`; o.querySelector('#spGo2').onclick = () => S.pause(false); };
      setTimeout(() => { const b = o.querySelector('#spGo'); if (b) b.focus(); }, 30);
    } else if (o) o.remove();
    hud();
  };
  document.addEventListener('keydown', (e) => {
    if (!st || st.room || st.dead || !st.live || !NX.game.active || e.target.closest('input,textarea')) return;
    if (e.key === 'p' || e.key === 'P' || (e.key === 'Escape' && st.userPaused)) { e.preventDefault(); e.stopPropagation(); S.pause(!st.userPaused); }
  }, true);
  S.abort = function () { const o = document.getElementById('survPause'); if (o) o.remove(); st = null; clearInterval(hudT); clearInterval(beat); beat = 0; ['survHud', 'survCoach'].forEach((id) => { const h = document.getElementById(id); if (h) h.remove(); }); document.querySelectorAll('.surv-wave,.surv-intro').forEach((x) => x.remove()); };
  // latido con poca vida
  let beat = 0;
  function heartbeat() {
    const low = st && S.running() && st.hp <= 30;
    if (low && !beat) beat = setInterval(() => { if (!st || !S.running() || st.hp > 30) { clearInterval(beat); beat = 0; return; } if (!S.paused()) NX.audio.play('heart'); }, 1100);
  }

  /* ---------- marcador en pantalla ---------- */
  function hud() {
    const play = document.getElementById('play'); if (!play || !st) return;
    let h = document.getElementById('survHud');
    if (!h) { h = document.createElement('div'); h.id = 'survHud'; h.innerHTML = '<div class="sv-hp"><i></i><u></u><b></b></div><span class="sv-w"></span><span class="sv-k"></span><span class="sv-c" aria-live="polite"></span><span class="sv-p"></span><button class="sv-pause" type="button"></button><div id="survHurt"></div>'; play.appendChild(h); h.querySelector('.sv-pause').onclick = () => S.pause(!(st && st.userPaused)); }
    h.querySelector('.sv-p').textContent = S.paused() && S.running() && !st.userPaused ? L({ es: 'En pausa', en: 'Paused' }) : '';
    const pb = h.querySelector('.sv-pause'); pb.hidden = !!st.room || st.dead || !st.live; pb.innerHTML = st.userPaused ? '▶' : '❚❚'; pb.setAttribute('aria-label', st.userPaused ? L({ es: 'Continuar', en: 'Resume' }) : L({ es: 'Pausa (P)', en: 'Pause (P)' })); pb.title = pb.getAttribute('aria-label');
    heartbeat();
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
