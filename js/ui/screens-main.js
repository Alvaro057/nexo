'use strict';
/* NEXO · pantallas principales: menú del Santuario, mapa del multiverso, mundo, ajustes */
(function () {
  const { $, $$, esc } = NX;
  const ui = NX.ui, t = NX.t, L = NX.L, I = (n) => NX.brand.icon(n);
  const S = (NX.screens = {});

  /* ======================= MENÚ PRINCIPAL ======================= */
  /* El menú es un «hub» de videojuego: mosaico principal para seguir jugando + mosaicos de modos con imágenes reales */
  ui.register('menu', {
    music: () => (S.menuMusic ? S.menuMusic() : 'menu'), amb: 'santuario',
    async show(el) {
      const P = NX.profile.get(), saves = NX.game.listSaves();
      const started = P.seenPrologue || saves.length > 0 || Object.keys(P.campaign).some((k) => (P.campaign[k].done || []).length);
      const packsN = Object.values(P.packs).reduce((a, b) => a + b, 0);
      const w = nextCampaign() || NX.WORLDS[0], wc = P.campaign[w.id] || { done: [] };
      const save = saves[0];
      let hero;
      if (!started) hero = { k: 'newgame', ref: 'cosmos-hubble-1', over: L({ es: 'Nueva partida', en: 'New game' }), title: t('menu.newgame'), sub: t('menu.newgame.sub'), pct: 0 };
      else if (save) { const c = save.card && NX.catalog.byId.get(save.card); hero = { k: 'continue', ref: c ? (c.museum ? 'm:' + c.src.id : c.src.t === 'lib' ? c.src.id : NX.catalog.HERO[w.id]) : NX.catalog.HERO[w.id], over: t('menu.continue'), title: NX.L(save.title) || L({ es: 'Partida guardada', en: 'Saved game' }), sub: `${save.n} ${t('pieces')} · ${t('mode.' + save.mode)}`, pct: save.pct || 0 }; }
      else hero = { k: 'continue', ref: NX.catalog.HERO[w.id], over: `${t('menu.continue')} · ${L({ es: 'Mundo', en: 'World' })} ${w.index + 1}`, title: L(w.name), sub: t('world.progress', { n: wc.done.length, m: 5 }), pct: wc.done.length / 5 };
      const dc = NX.screens.dailyCard ? NX.screens.dailyCard() : null, dailyDone = !!P.daily[NX.dayKey()];
      const owned = Object.keys(P.cards).length;
      const tiles = [
        ['campaign', 'cosmos-hubble-4', `${Object.values(P.campaign).filter((x) => x.restored).length}/12`],
        ['free', 'impres-monet-2', ''],
        ['multi', 'neon-tokio-3', NX.mp.available() ? L({ es: 'En línea', en: 'Online' }) : ''],
        ['challenges', dc ? (dc.museum ? 'm:' + dc.src.id : dc.src.t === 'lib' ? dc.src.id : 'japones-hiroshige-1') : 'japones-hiroshige-1', dailyDone ? '✓' : L({ es: 'Diario', en: 'Daily' })],
        ['album', 'japones-hiroshige-1', `${owned}/${NX.catalog.cards.length}`],
        ['museum', 'm:gran-ola', `${Object.keys(P.museum).length}/14`],
        ['packs', null, packsN ? String(packsN) : ''],
        ['custom', null, ''],
      ];
      el.innerHTML = `<div class="hub">
        <div class="hub-l">
          <div id="logoBox">${NX.brand.logo()}</div>
          <button class="tile hero-tile lead" data-mi="${hero.k}"><span class="ti-img" data-ref="${esc(hero.ref)}"></span><span class="sheen"></span>
            <span class="ti-body"><small>${esc(hero.over)}</small><b>${esc(hero.title)}</b><em>${esc(hero.sub)}</em>${hero.pct ? `<i class="ti-bar"><u style="width:${(hero.pct * 100).toFixed(0)}%"></u></i>` : ''}<span class="ti-cta">${I('play')} ${esc(L({ es: 'Jugar', en: 'Play' }))}</span></span></button>
          <div class="tiles">${tiles.map(([k, ref, badge]) => `<button class="tile" data-mi="${k}"><span class="ti-img" ${ref ? `data-ref="${esc(ref)}"` : ''}>${k === 'packs' ? `<span class="ti-art">${NX.brand.envelope('legendario')}</span>` : k === 'custom' ? `<span class="ti-art vesper">${NX.brand.restorer({ skin: P.equip.skin, stage: NX.profile.stage(), aura: P.equip.aura, still: true })}</span>` : ''}</span><span class="sheen"></span>
            <span class="ti-ic">${I(k === 'challenges' ? 'challenges' : k)}</span>${badge ? `<span class="ti-badge ${k === 'packs' || (k === 'challenges' && !dailyDone) ? 'hot' : ''}">${esc(badge)}</span>` : ''}
            <span class="ti-body"><b>${t('menu.' + k)}</b><em>${t('menu.' + k + '.sub')}</em></span></button>`).join('')}</div>
        </div>
        <div id="hero">${NX.brand.restorer({ skin: P.equip.skin, stage: NX.profile.stage(), acc: Object.fromEntries(P.equip.acc.map((a) => [a, 1])), aura: P.equip.aura })}</div>
      </div>
      <div id="menuFoot"><span id="svcState"></span><span>·</span><button class="link" id="langBtn">${NX.i18n.lang === 'es' ? 'English' : 'Español'}</button><span>·</span><button class="link" id="credBtn">${L({ es: 'Créditos y licencias', en: 'Credits & licences' })}</button></div>
      <div class="hints"><span><kbd>←↑→↓</kbd> ${L({ es: 'Navegar', en: 'Navigate' })}</span><span><kbd>↵</kbd> ${L({ es: 'Elegir', en: 'Select' })}</span><span class="padonly"><kbd>A</kbd>/<kbd>B</kbd> ${L({ es: 'Mando', en: 'Controller' })}</span></div>`;
      svcState();
      el.querySelectorAll('[data-mi]').forEach((b) => (b.onclick = () => menuAction(b.dataset.mi)));
      el.querySelector('#langBtn').onclick = () => { NX.profile.setting('lang', NX.i18n.lang === 'es' ? 'en' : 'es'); NX.i18n.set(NX.profile.get().settings.lang); ui.go('menu', null, { instant: true }); };
      el.querySelector('#credBtn').onclick = credits;
      paintTiles(el);
    },
  });
  async function paintTiles(el) {
    for (const h of el.querySelectorAll('.ti-img[data-ref]')) {
      const r = h.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), W = Math.max(160, Math.round(r.width * d)), H = Math.max(120, Math.round(r.height * d));
      try { const cv = await NX.catalog.render(NX.catalog.ref(h.dataset.ref), W, H); h.prepend(cv); } catch (e) {}
    }
  }
  function svcState() {
    const el = $('#svcState'); if (!el) return;
    const B = NX.backend;
    const txt = B.kind === 'supabase' ? L({ es: 'Conectado a Supabase', en: 'Connected to Supabase' }) : B.kind === 'platform' ? (B.can('rooms') ? L({ es: 'En línea en claude.ai', en: 'Online on claude.ai' }) : L({ es: 'claude.ai · sin salas', en: 'claude.ai · no rooms' })) : L({ es: 'Sin conexión: progreso solo en este dispositivo', en: 'Offline: progress on this device only' });
    el.textContent = txt;
  }
  NX.backend.onChange(svcState);
  function nextCampaign() {
    for (const w of NX.WORLDS) { const c = NX.profile.get().campaign[w.id]; if (!c || !c.restored) return NX.profile.worldUnlocked(w.index) ? w : null; }
    return null;
  }
  async function menuAction(k) {
    NX.audio.unlock();
    if (k === 'newgame') { await NX.story.prologue(); const P = NX.profile.get(); P.seenPrologue = true; NX.profile.save(); if (!P.name) await askName(); return ui.go('map'); }
    if (k === 'continue') {
      const act = NX.LS.get('nexo.mr.active', null), saves = NX.game.listSaves();
      const s = saves.find((x) => x.id === act) || saves[0];
      if (s) return NX.game.resume(s.id);
      const w = nextCampaign(); return ui.go(w ? 'world' : 'map', w && w.id);
    }
    const map = { campaign: 'map', free: 'free', multi: 'multi', album: 'album', museum: 'museum', packs: 'packs', custom: 'custom', challenges: 'chal' };
    if (k === 'settings') return S.settings();
    ui.go(map[k]);
  }
  function askName() {
    return new Promise((res) => {
      const b = ui.modal(`<h2>${L({ es: '¿Cómo te llamas, Restaurador?', en: 'What is your name, Restorer?' })}</h2><p class="muted">${L({ es: 'Lo verán los demás jugadores en salas y clasificaciones. Puedes cambiarlo en Ajustes.', en: 'Other players will see it in rooms and leaderboards. You can change it in Settings.' })}</p><div class="field"><input id="nmIn" class="inp" maxlength="24" autofocus placeholder="Vesper"></div><div class="acts"><button class="btn pri" id="nmOk">${t('confirm')}</button></div>`, { sticky: true });
      const ok = () => { const v = NX.backend.moderate(b.querySelector('#nmIn').value).replace(/•/g, '').trim().slice(0, 24); const P = NX.profile.get(); P.name = v; NX.profile.save(); NX.backend.pushCard(); ui.closeModal(); res(); };
      b.querySelector('#nmOk').onclick = ok; b.querySelector('#nmIn').onkeydown = (e) => e.key === 'Enter' && ok();
    });
  }
  S.askName = askName;
  function credits() {
    ui.modal(`<h2>${L({ es: 'Créditos y licencias', en: 'Credits & licences' })}</h2>
      <p>${L({ es: 'Diseño, código, música y sonido de NEXO son originales y se generan en el propio juego (música sintetizada con Web Audio, ilustraciones de Vesper y personajes dibujadas en SVG por código).', en: 'NEXO design, code, music and sound are original and generated in-game (music synthesised with Web Audio, Vesper and character art drawn in SVG by code).' })}</p>
      <p>${L({ es: 'Las ilustraciones de los puzles son fotografías y obras reales de dominio público o CC0 de The Metropolitan Museum of Art, Art Institute of Chicago, Library of Congress, NASA/ESA/STScI y Wikimedia Commons. Cada carta indica su autor, fecha, fuente y licencia.', en: 'The puzzle illustrations are real photographs and artworks in the public domain or CC0 from The Metropolitan Museum of Art, the Art Institute of Chicago, the Library of Congress, NASA/ESA/STScI and Wikimedia Commons. Every card shows its author, date, source and licence.' })}</p>
      <p>${L({ es: 'Tipografías: Fraunces y Alegreya Sans (SIL Open Font License 1.1).', en: 'Typefaces: Fraunces and Alegreya Sans (SIL Open Font License 1.1).' })}</p>
      <p class="muted">${L({ es: 'El inventario completo está en LICENSES.md del proyecto.', en: 'The full inventory is in the project\'s LICENSES.md.' })}</p>
      <div class="acts"><button class="btn pri" id="cOk">${t('close')}</button></div>`).querySelector('#cOk').onclick = ui.closeModal;
  }

  /* ======================= MAPA DEL MULTIVERSO ======================= */
  const VW = 1600, VH = 1000;
  let mapAnim = 0;
  ui.register('map', {
    music: 'menu', amb: 'espacio',
    async show(el) {
      const P = NX.profile.get(), done = NX.WORLDS.filter((w) => (P.campaign[w.id] || {}).restored).length;
      el.innerHTML = `<div id="mapStage"><canvas id="mapCv"></canvas><div id="mapNodes"></div></div>
        <div id="mapHud"><span class="chip">${I('map')} ${done}/12 ${L({ es: 'mundos restaurados', en: 'worlds restored' })}</span></div>
        <div id="mapTitle"><h1>${t('campaign.title')}</h1><p>${t('campaign.sub')}</p></div>
        <div class="mapcard glass orn">
          <div class="row" style="align-items:flex-start;gap:14px"><div style="width:84px;height:120px;flex:none">${NX.brand.restorer({ skin: P.equip.skin, stage: NX.profile.stage(), aura: P.equip.aura, acc: Object.fromEntries(P.equip.acc.map((a) => [a, 1])), still: true })}</div>
          <div class="sp"><b style="font-family:var(--hd);font-size:20px">Vesper</b><div class="muted" style="font-size:14px">${L({ es: 'Etapa', en: 'Stage' })} ${NX.profile.stage()}/4 · ${done}/12</div><div class="bar" style="margin:8px 0"><i style="width:${(done / 12) * 100}%"></i></div>
          <label class="muted" style="font-size:13px">${t('campaign.diff')}</label><div class="pills" style="margin-top:4px">${['relaxed', 'normal', 'epic'].map((d) => `<button class="pill ${P.settings.campaignDiff === d ? 'on' : ''}" data-cd="${d}">${t('campaign.' + d)}</button>`).join('')}</div></div></div>
        </div>`;
      el.querySelectorAll('[data-cd]').forEach((b) => (b.onclick = () => { NX.profile.setting('campaignDiff', b.dataset.cd); el.querySelectorAll('[data-cd]').forEach((x) => x.classList.toggle('on', x === b)); }));
      const nodes = el.querySelector('#mapNodes');
      nodes.style.width = VW + 'px'; nodes.style.height = VH + 'px';
      nodes.innerHTML = NX.WORLDS.map((w) => {
        const c = P.campaign[w.id] || {}, unl = NX.profile.worldUnlocked(w.index), n = (c.done || []).length;
        const isNext = unl && !c.restored && !NX.WORLDS.slice(0, w.index).some((x) => !(P.campaign[x.id] || {}).restored) ;
        return `<button class="wnode ${unl ? '' : 'locked'} ${isNext ? 'next' : ''}" data-w="${w.id}" style="left:${w.pos[0] * VW}px;top:${w.pos[1] * VH + 80}px" aria-label="${esc(L(w.name))}">
          ${isNext ? `<span class="token">${NX.brand.restorer({ skin: P.equip.skin, stage: NX.profile.stage(), aura: P.equip.aura, still: true })}</span>` : ''}<span class="isle ${c.restored ? 'restored-glow' : ''}" style="border-radius:50%"><canvas width="236" height="236" data-isle="${w.id}"></canvas>${c.restored ? `<svg class="seal" viewBox="0 0 34 34"><circle cx="17" cy="17" r="15" fill="#d4b072" stroke="#6a4c1a" stroke-width="2"/><path d="M10 17l5 5 9-10" stroke="#2a1a08" stroke-width="3" fill="none"/></svg>` : ''}</span>
          <span class="wn">${esc(L(w.name))}</span><span class="ws">${unl ? (c.restored ? t('world.restored') : t('world.progress', { n, m: 5 })) : t('locked')}</span></button>`;
      }).join('');
      nodes.querySelectorAll('[data-isle]').forEach(async (cv) => {
        const w = NX.world(cv.dataset.isle), c = P.campaign[w.id] || {};
        try {
          const img = await NX.catalog.render(NX.catalog.ref(NX.catalog.HERO[w.id]), 236, 236), x = cv.getContext('2d');
          x.save(); x.beginPath(); x.arc(118, 118, 116, 0, 6.283); x.clip(); x.drawImage(img, 0, 0);
          if (!c.restored) { x.globalCompositeOperation = 'saturation'; x.fillStyle = 'rgba(128,128,128,.85)'; x.fillRect(0, 0, 236, 236); x.globalCompositeOperation = 'source-over'; x.fillStyle = 'rgba(20,15,28,.35)'; x.fillRect(0, 0, 236, 236); drawCracks(x, NX.hash(w.id), 236, 1 - (c.done || []).length / 5); }
          x.restore(); x.lineWidth = 4; x.strokeStyle = c.restored ? '#f2c45a' : w.col; x.beginPath(); x.arc(118, 118, 115, 0, 6.283); x.stroke();
        } catch (e) {}
      });
      nodes.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => {
        const w = NX.world(b.dataset.w);
        if (!NX.profile.worldUnlocked(w.index)) { NX.audio.play('error'); return ui.toast(t('world.locked')); }
        ui.go('world', w.id);
      }));
      layoutMap(el);
      paintMap(el.querySelector('#mapCv'));
      el.onresize = () => layoutMap(el);
      bindMapPan(el);
    },
    leave() { cancelAnimationFrame(mapAnim); },
  });
  let mapT = { k: 1, x: 0, y: 0 };
  function layoutMap(el) {
    const st = el.querySelector('#mapStage'), W = st.clientWidth, H = st.clientHeight;
    const k = Math.max(0.42, Math.min(W / VW, H / (VH + 160)));
    mapT = { k, x: (W - VW * k) / 2, y: Math.max(0, (H - (VH + 160) * k) / 2) };
    applyMap(el);
  }
  function applyMap(el) { const n = el.querySelector('#mapNodes'); if (n) n.style.transform = `translate(${mapT.x}px,${mapT.y}px) scale(${mapT.k})`; }
  function bindMapPan(el) {
    const st = el.querySelector('#mapStage'); let d = null;
    st.onpointerdown = (e) => { if (e.target.closest('.wnode')) return; d = { x: e.clientX, y: e.clientY, ox: mapT.x, oy: mapT.y }; st.setPointerCapture(e.pointerId); };
    st.onpointermove = (e) => { if (!d) return; mapT.x = d.ox + e.clientX - d.x; mapT.y = d.oy + e.clientY - d.y; applyMap(el); };
    st.onpointerup = () => (d = null);
    st.onwheel = (e) => { e.preventDefault(); const f = e.deltaY < 0 ? 1.1 : 1 / 1.1, r = st.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; const k = NX.clamp(mapT.k * f, 0.35, 1.6); mapT.x = mx - (mx - mapT.x) * (k / mapT.k); mapT.y = my - (my - mapT.y) * (k / mapT.k); mapT.k = k; applyMap(el); };
    window.addEventListener('resize', () => { if (ui.cur === 'map') layoutMap(el); });
  }
  function drawCracks(x, seed, S, amt) {
    if (amt <= 0) return;
    const r = NX.rng(seed); x.strokeStyle = 'rgba(99,226,212,.75)'; x.lineWidth = 1.6;
    for (let i = 0; i < Math.ceil(6 * amt); i++) { let px = S / 2 + (r() - 0.5) * S * 0.3, py = S / 2 + (r() - 0.5) * S * 0.3; const a = r() * 6.28; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += Math.cos(a + (r() - 0.5)) * S * 0.09; py += Math.sin(a + (r() - 0.5)) * S * 0.09; x.lineTo(px, py); } x.stroke(); }
  }
  async function paintMap(cv) {
    const dpr = Math.min(1.5, devicePixelRatio || 1), W = (cv.width = Math.round(innerWidth * dpr)), H = (cv.height = Math.round(innerHeight * dpr));
    let bg; try { bg = await NX.catalog.render(NX.catalog.ref('cosmos-hubble-4'), W, H); } catch (e) {}
    const c = cv.getContext('2d'), P = NX.profile.get(), r = NX.rng(3), stars = Array.from({ length: 120 }, () => [r() * W, r() * H, r() * 1.6 + 0.3, r() * 6.28]);
    const reduced = P.settings.motion;
    cancelAnimationFrame(mapAnim);
    const frame = (now) => {
      c.fillStyle = '#0a0712'; c.fillRect(0, 0, W, H);
      if (bg) { c.globalAlpha = 0.55; c.drawImage(bg, 0, 0); c.globalAlpha = 1; }
      c.fillStyle = 'rgba(20,15,28,.45)'; c.fillRect(0, 0, W, H);
      for (const s of stars) { c.fillStyle = `rgba(255,248,230,${0.35 + 0.35 * Math.sin(now / 900 + s[3])})`; c.fillRect(s[0], s[1], s[2] * dpr, s[2] * dpr); }
      // hilos dorados entre mundos (sólidos si ya se recorrieron)
      const pt = (w) => [(mapT.x + w.pos[0] * VW * mapT.k) * dpr, (mapT.y + (w.pos[1] * VH + 80) * mapT.k) * dpr];
      for (let i = 1; i < NX.WORLDS.length; i++) {
        const a = pt(NX.WORLDS[i - 1]), b = pt(NX.WORLDS[i]), ok = (P.campaign[NX.WORLDS[i - 1].id] || {}).restored;
        c.strokeStyle = ok ? 'rgba(242,196,90,.85)' : 'rgba(212,176,114,.25)'; c.lineWidth = (ok ? 2.5 : 1.5) * dpr;
        c.setLineDash(ok ? [] : [6 * dpr, 8 * dpr]); c.lineDashOffset = reduced ? 0 : -now / 60;
        c.beginPath(); c.moveTo(a[0], a[1]); const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - 40 * dpr; c.quadraticCurveTo(mx, my, b[0], b[1]); c.stroke();
      }
      c.setLineDash([]);
      if (!reduced) mapAnim = requestAnimationFrame(frame);
    };
    mapAnim = requestAnimationFrame(frame);
    window.addEventListener('pointermove', () => { if (reduced && ui.cur === 'map') frame(performance.now()); });
  }

  /* ======================= MUNDO ======================= */
  ui.register('world', {
    music: (id) => (NX.world(id) || {}).music || 'menu',
    amb: (id) => (NX.world(id) || {}).amb || 'santuario',
    async show(el, id) {
      const w = NX.world(id) || NX.WORLDS[0];
      if (!NX.profile.worldUnlocked(w.index)) return ui.go('map');
      const P = NX.profile.get(), c = NX.profile.world(w.id);
      if (!c.seenIntro) { c.seenIntro = 1; NX.profile.save(); setTimeout(() => NX.story.worldIntro(w), 400); }
      const next = w.puzzles.findIndex((p, k) => !c.done.includes(k));
      const cards = NX.catalog.cards.filter((x) => x.world === w.id), have = cards.filter((x) => P.cards[x.id]).length;
      el.innerHTML = `<div id="worldBg"></div><div class="wrap">
        <div class="wtop"><div><span class="chip" style="color:${w.col}">${esc(L(w.tag))}</span><h1>${esc(L(w.name))}</h1>
          <p class="ssub" style="color:var(--bone2)">${c.restored ? `<span class="gold">✦ ${t('world.restored')}</span> · ` : ''}${t('world.progress', { n: c.done.length, m: w.puzzles.length })}</p></div></div>
        <div class="wgrid"><div class="trail">${w.puzzles.map((p, k) => {
          const done = c.done.includes(k), open = k === 0 || c.done.includes(k - 1) || done, n = NX.profile.campaignPieces(p.n);
          const cls = [done ? 'done' : '', !done && open ? 'next' : '', !open ? 'locked' : '', p.final ? 'final' : ''].join(' ');
          return `<div class="step ${cls}"><div class="th">${open ? `<div data-thumb="${esc(NX.catalog.CAMPAIGN[w.id][k])}" style="width:100%;height:100%"></div>` : ''}</div>
            <div><h3>${p.final ? '✦ ' : ''}${esc(L(p.title))}</h3><p>${n} ${t('pieces')} · ${esc(t('r' + p.rar))}${p.final ? ' · ' + t('world.final') : ''}${done ? ' · ✓' : ''}</p></div>
            <div class="row" style="flex-direction:column;gap:6px">${open ? `<button class="btn ${done ? 'sm' : 'pri'}" data-play="${k}">${done ? L({ es: 'Rejugar', en: 'Replay' }) : t('restore')}</button>${done ? `<button class="btn sm" data-opts="${k}">${L({ es: 'Con opciones', en: 'With options' })}</button>` : ''}` : `<span class="muted">${I('lock')}</span>`}</div></div>`;
        }).join('')}</div>
        <div>
          <div class="side orn"><h3>${t('world.cast')}</h3><div class="cast">${w.chars.map((id) => { const ch = NX.CHARS[id]; return `<div class="who"><div class="face">${NX.brand.portrait(ch.p)}</div><div><b>${esc(L(ch.name))}</b><span class="muted" style="font-size:14px">${esc(L(ch.role))}</span></div></div>`; }).join('')}</div></div>
          <div class="side orn"><h3>${t('world.side')}</h3>${w.side.map((s) => { const st = sideState(w, s); return `<div class="qrow ${st.ok ? 'ok' : ''}"><i></i><div class="sp">${esc(L(s.t))}${st.prog ? `<div class="muted" style="font-size:13px">${st.prog}</div>` : ''}</div>${st.ok && !c.side[s.id] ? `<button class="btn sm pri" data-side="${s.id}">${t('chal.claim')}</button>` : c.side[s.id] ? `<span class="gold" style="font-size:13px">${t('chal.claimed')}</span>` : ''}</div>`; }).join('')}</div>
          <div class="side orn"><h3>${t('world.collect')}</h3><p class="muted" style="margin:0 0 8px">${have}/${cards.length} ${L({ es: 'ilustraciones de este mundo en tu álbum', en: 'illustrations from this world in your album' })}</p><div class="bar"><i style="width:${cards.length ? (have / cards.length) * 100 : 0}%"></i></div><div class="acts" style="justify-content:flex-start"><button class="btn sm" data-go="album" data-arg="w:${w.id}">${t('menu.album')}</button></div></div>
          <div class="side orn"><h3>${t('world.secret')}</h3><p class="muted" style="margin:0">${c.secret ? `<span class="gold">${t('world.secretFound')}:</span> ${esc(L(w.secret.t))}` : c.restored ? t('world.secretHint') : L({ es: 'Restaura el mundo para buscarlo.', en: 'Restore the world to look for it.' })}</p></div>
        </div></div></div>`;
      ui.thumbs(el);
      await ui.bgImage(el.querySelector('#worldBg'), NX.catalog.HERO[w.id], { gray: c.restored ? 0 : 0.8 - c.done.length * 0.14, mid: 0.5 });
      if (c.restored && !c.secret) placeSecret(el, w);
      el.querySelectorAll('[data-play]').forEach((b) => (b.onclick = () => playCampaign(w, +b.dataset.play)));
      el.querySelectorAll('[data-opts]').forEach((b) => (b.onclick = () => NX.screens.freeSetup({ card: NX.catalog.CAMPAIGN[w.id][+b.dataset.opts], world: w.id, back: 'world:' + w.id })));
      el.querySelectorAll('[data-side]').forEach((b) => (b.onclick = () => { const got = NX.profile.sideDone(w.id, b.dataset.side); if (got) { NX.audio.play('coin'); ui.toast(ui.gotText(got), 'gold'); NX.shell.flyGot(got, b); } ui.go('world', w.id, { instant: true }); }));
      if (next < 0 && !c.restored) {} // todos hechos y restaurado se marca en puzzleDone
    },
  });
  function sideState(w, s) {
    const P = NX.profile.get(), own = (f) => Object.keys(P.cards).filter((id) => { const c = NX.catalog.byId.get(id); return c && f(c); }).length;
    let ok = false, prog = '';
    const pr = (a, b) => { prog = `${Math.min(a, b)}/${b}`; return a >= b; };
    switch (s.id) {
      case 'albumAny': ok = pr(Object.keys(P.cards).length, s.n); break;
      case 'packOpen': ok = pr(P.stats.packsOpened || 0, s.n || 1); break;
      case 'albumWorld': ok = pr(own((c) => c.world === w.id), s.n); break;
      case 'albumStyle': ok = pr(own((c) => c.styles && c.styles.length), s.n); break;
      case 'museumAny': ok = pr(Object.keys(P.museum).length, s.n || 1); break;
      case 'coopAny': ok = (P.stats.byMode.coop || 0) > 0; break;
      case 'timedAny': ok = (P.stats.mods.timed || 0) > 0; break;
      case 'bigAny': ok = (P.stats.maxPieces || 0) >= s.n; break;
      case 'allWorlds': ok = pr(NX.WORLDS.slice(0, 11).filter((x) => (P.campaign[x.id] || {}).restored).length, 11); break;
      case 'fastFinal': { const id = NX.catalog.CAMPAIGN[w.id][4], c = P.cards[id]; const b = c ? Math.min(...Object.values(c.best || {}), Infinity) : Infinity; ok = b <= s.ms; prog = (b < Infinity ? NX.fmtTime(b) : '—') + ' / ' + NX.fmtTime(s.ms); break; }
      default: { // rotateWorld, noHintWorld, zenWorld: se cumplen al jugar un puzle del mundo «con opciones»
        ok = !!(P.campaign[w.id] || {}).side?.[s.id];
        prog = L({ es: 'Rejuega un puzle de este mundo con «Con opciones».', en: 'Replay a puzzle of this world using "With options".' });
      }
    }
    return { ok, prog };
  }
  async function playCampaign(w, k) {
    const p = w.puzzles[k], ref = NX.catalog.CAMPAIGN[w.id][k], src = NX.catalog.ref(ref);
    if (p.pre && p.pre.length) await NX.story.dialogue(p.pre);
    const cfg = await NX.game.make({ mode: 'campaign', key: p.id, n: NX.profile.campaignPieces(p.n), src, seed: p.seed, title: p.title, card: ref, world: w.id, k, back: 'world:' + w.id, museum: ref.startsWith('m:') ? ref.slice(2) : null, id: 'campaign:' + p.id + ':' + NX.profile.get().settings.campaignDiff });
    const saved = NX.LS.get('nexo.mr.save.' + cfg.id, null);
    NX.game.start(cfg, saved && saved.cfg ? saved : null);
  }
  function placeSecret(el, w) {
    const r = NX.rng(NX.hash('secret' + w.id)), b = document.createElement('button');
    b.setAttribute('aria-label', t('world.secret'));
    b.style.cssText = `position:fixed;left:${8 + r() * 80}vw;top:${20 + r() * 65}vh;width:26px;height:26px;background:var(--shard) center/contain no-repeat;filter:drop-shadow(0 0 8px #63e2d4);animation:glint 1.6s ease-in-out infinite alternate;z-index:5`;
    b.onclick = async () => { b.remove(); const got = NX.profile.findSecret(w.id); NX.audio.play('restore'); await NX.story.cine([{ ref: NX.catalog.HERO[w.id], t: w.secret.t, gold: true }]); if (got) ui.toast(ui.gotText(got), 'gold', 5000); ui.go('world', w.id, { instant: true }); };
    el.appendChild(b);
  }
  /* Transformación visual al restaurar un mundo: de gris agrietado a color, con costuras doradas */
  S.worldRestored = async function (id) {
    const w = NX.world(id); if (!w) return;
    const d = document.createElement('div'); d.className = 'inspect'; d.style.zIndex = 75;
    const cv = document.createElement('canvas'); d.appendChild(cv); document.body.appendChild(d);
    const dpr = Math.min(1.5, devicePixelRatio || 1), W = (cv.width = Math.round(innerWidth * dpr)), H = (cv.height = Math.round(innerHeight * dpr));
    cv.style.cssText = 'width:100vw;height:100vh';
    NX.audio.play('restore');
    let img; try { img = await NX.catalog.render(NX.catalog.ref(NX.catalog.HERO[w.id]), W, H); } catch (e) { d.remove(); return; }
    const gray = NX.canvas(W, H), g = gray.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(20,15,28,.45)'; g.fillRect(0, 0, W, H);
    const r = NX.rng(NX.hash(id)), cracks = Array.from({ length: 14 }, () => { let x = r() * W, y = r() * H; const a = r() * 6.28, pts = [[x, y]]; for (let k = 0; k < 9; k++) { x += Math.cos(a + (r() - 0.5) * 1.2) * W * 0.05; y += Math.sin(a + (r() - 0.5) * 1.2) * W * 0.05; pts.push([x, y]); } return pts; });
    const c = cv.getContext('2d'), t0 = performance.now(), dur = NX.profile.get().settings.motion ? 1200 : 4200;
    await new Promise((res) => {
      const f = (now) => {
        const k = Math.min(1, (now - t0) / dur), e = k * k * (3 - 2 * k), R = Math.hypot(W, H) * e;
        c.drawImage(gray, 0, 0);
        c.save(); c.beginPath(); c.arc(W / 2, H / 2, R, 0, 6.283); c.clip(); c.drawImage(img, 0, 0); c.restore();
        c.strokeStyle = `rgba(242,196,90,${0.4 + 0.6 * e})`; c.lineWidth = 2.5 * dpr; c.shadowColor = '#f2c45a'; c.shadowBlur = 12 * e;
        for (const p of cracks) { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }
        c.shadowBlur = 0;
        if (k < 1) requestAnimationFrame(f); else res();
      };
      requestAnimationFrame(f);
    });
    const cap = document.createElement('div'); cap.className = 'cap'; cap.style.cssText = 'left:50%;transform:translateX(-50%);bottom:12vh;text-align:center;font:600 calc(34px*var(--fs)) var(--hd);color:var(--goldhi)';
    cap.textContent = `${L(w.name)} · ${t('world.restored')}`; d.appendChild(cap);
    await NX.sleep(1800);
    d.remove();
    await NX.story.worldOutro(w);
    if (w.id === 'vacio') await NX.story.epilogue();
    ui.go('world', id, { instant: true });
  };

  /* ======================= AJUSTES ======================= */
  S.settings = function () {
    const P = NX.profile.get(), s = P.settings, B = NX.backend;
    const rng = (k, label) => `<div class="setRow"><label for="s_${k}">${label}</label><input type="range" id="s_${k}" min="0" max="1" step="0.05" value="${s[k]}"></div>`;
    const chk = (k, label) => `<div class="setRow"><label for="s_${k}">${label}</label><input type="checkbox" id="s_${k}" ${s[k] ? 'checked' : ''}></div>`;
    const svc = B.kind === 'supabase' ? `Supabase · ${B.anonymous ? L({ es: 'cuenta anónima en este dispositivo', en: 'anonymous account on this device' }) : esc(B.email)}` : B.kind === 'platform' ? L({ es: 'claude.ai (cuenta de Claude)', en: 'claude.ai (Claude account)' }) : L({ es: 'Sin servidor: todo se guarda solo en este navegador', en: 'No server: everything is stored in this browser only' });
    const b = ui.modal(`<h2>${t('set.title')}</h2>
      <div class="setRow"><label for="s_name">${t('set.name')}</label><input id="s_name" class="inp" maxlength="24" value="${esc(P.name || '')}" style="max-width:220px"></div>
      <div class="setRow"><label for="s_lang">${t('set.lang')}</label><select id="s_lang"><option value="es" ${NX.i18n.lang === 'es' ? 'selected' : ''}>Español</option><option value="en" ${NX.i18n.lang === 'en' ? 'selected' : ''}>English</option></select></div>
      ${rng('music', t('set.music'))}${rng('sfx', t('set.sfx'))}${rng('amb', t('set.amb'))}${chk('muted', t('set.mute'))}
      ${chk('motion', t('set.motion'))}${chk('contrast', t('set.contrast'))}
      <div class="setRow"><label for="s_text">${t('set.text')}</label><select id="s_text">${[0.9, 1, 1.15, 1.3].map((v) => `<option value="${v}" ${+s.text === v ? 'selected' : ''}>${Math.round(v * 100)} %</option>`).join('')}</select></div>
      <div class="setRow"><label for="s_theme">${t('set.theme')}</label><select id="s_theme"><option value="dark" ${s.theme !== 'light' ? 'selected' : ''}>${L({ es: 'Oscuro', en: 'Dark' })}</option><option value="light" ${s.theme === 'light' ? 'selected' : ''}>${L({ es: 'Claro', en: 'Light' })}</option></select></div>
      <div class="setRow"><span>${t('set.full')}</span><button class="btn sm" id="s_full">${t('set.full')}</button></div>
      <div class="setRow"><span>${t('set.tutorial')}</span><button class="btn sm" id="s_tut">${t('set.tutorial')}</button></div>
      <div class="setRow"><span>${t('set.services')}</span><span class="muted" style="text-align:right;font-size:14px">${svc}${B.status.sync === 'ok' ? ' · ' + t('set.sync') + ' ✓' : ''}</span></div>
      ${B.kind === 'supabase' && B.anonymous ? `<div class="setRow"><label for="s_mail">${L({ es: 'Guardar la cuenta con tu correo (enlace mágico)', en: 'Save your account with your email (magic link)' })}</label><span class="row"><input id="s_mail" class="inp" type="email" style="max-width:200px" placeholder="tu@correo.com"><button class="btn sm" id="s_mailGo">OK</button></span></div>` : ''}
      ${B.kind === 'supabase' && !B.anonymous ? `<div class="setRow"><span>${t('set.account')}</span><button class="btn sm" id="s_out">${L({ es: 'Cerrar sesión', en: 'Sign out' })}</button></div>` : ''}
      <div class="setRow"><span>${t('set.reset')}</span><button class="btn sm" id="s_reset" style="color:var(--bad)">${t('set.reset')}</button></div>
      <div class="acts"><button class="btn pri" id="s_ok">${t('close')}</button></div>`);
    const apply = () => S.applySettings();
    ['music', 'sfx', 'amb'].forEach((k) => (b.querySelector('#s_' + k).oninput = (e) => { NX.profile.setting(k, +e.target.value); apply(); if (k === 'sfx') NX.audio.play('snap'); }));
    ['muted', 'motion', 'contrast'].forEach((k) => (b.querySelector('#s_' + k).onchange = (e) => { NX.profile.setting(k, e.target.checked); apply(); }));
    b.querySelector('#s_text').onchange = (e) => { NX.profile.setting('text', +e.target.value); apply(); };
    b.querySelector('#s_theme').onchange = (e) => { NX.profile.setting('theme', e.target.value); apply(); };
    b.querySelector('#s_lang').onchange = (e) => { NX.profile.setting('lang', e.target.value); NX.i18n.set(e.target.value); ui.closeModal(); if (!NX.game.active) ui.go(ui.cur || 'menu', null, { instant: true }); };
    b.querySelector('#s_name').onchange = (e) => { const P2 = NX.profile.get(); P2.name = NX.backend.moderate(e.target.value).replace(/•/g, '').trim().slice(0, 24); NX.profile.save(); NX.backend.pushCard(); };
    b.querySelector('#s_full').onclick = S.fullscreen;
    b.querySelector('#s_tut').onclick = () => { NX.game.replayTutorial(); ui.toast(L({ es: 'El tutorial aparecerá en tu próxima partida.', en: 'The tutorial will appear in your next game.' })); };
    const mg = b.querySelector('#s_mailGo'); if (mg) mg.onclick = async () => { try { await NX.backend.signInEmail(b.querySelector('#s_mail').value.trim()); ui.toast(L({ es: 'Revisa tu correo para confirmar.', en: 'Check your email to confirm.' })); } catch (e) { ui.toast(String(e.message || e)); } };
    const so = b.querySelector('#s_out'); if (so) so.onclick = () => NX.backend.signOut();
    b.querySelector('#s_reset').onclick = async () => { if (await ui.confirm(t('set.resetQ'), t('set.resetD'), t('set.reset'))) { NX.profile.reset(); location.reload(); } };
    b.querySelector('#s_ok').onclick = ui.closeModal;
  };
  S.applySettings = function () {
    const s = NX.profile.get().settings, r = document.documentElement;
    r.dataset.motion = s.motion ? 'reduced' : ''; r.dataset.contrast = s.contrast ? 'high' : ''; r.dataset.theme = s.theme === 'light' ? 'light' : '';
    r.style.setProperty('--fs', s.text || 1);
    NX.audio.set({ music: s.music, sfx: s.sfx, amb: s.amb, muted: s.muted, snd: NX.profile.get().equip.snd });
    if (NX.game.active) NX.game.applyCosmetics();
  };
  S.fullscreen = function () {
    const d = document.documentElement;
    try { if (document.fullscreenElement) document.exitFullscreen(); else (d.requestFullscreen || d.webkitRequestFullscreen).call(d).catch(() => ui.toast(t('toast.fullscreen'))); } catch (e) { ui.toast(t('toast.fullscreen')); }
  };
})();
