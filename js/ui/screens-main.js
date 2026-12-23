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
      const packsN = Object.values(P.packs).reduce((a, b) => a + b, 0) + (NX.gacha ? NX.gacha.wishes() : 0);
      const w = nextCampaign() || NX.WORLDS[0], wc = P.campaign[w.id] || { done: [] };
      const save = saves[0];
      let hero;
      if (!started) hero = { k: 'newgame', ref: 'a:vesper-espalda.jpg#380,60,1150,700', over: L({ es: 'Nueva partida', en: 'New game' }), title: t('menu.newgame'), sub: t('menu.newgame.sub'), pct: 0 };
      else if (save) { const c = save.card && NX.catalog.byId.get(save.card); hero = { k: 'continue', ref: c ? (c.museum ? 'm:' + c.src.id : c.src.t === 'lib' || c.src.t === 'art' ? c.id : NX.catalog.HERO[w.id]) : NX.catalog.HERO[w.id], over: t('menu.continue'), title: NX.L(save.title) || L({ es: 'Partida guardada', en: 'Saved game' }), sub: `${save.n} ${t('pieces')} · ${t('mode.' + save.mode)}`, pct: save.pct || 0 }; }
      else hero = { k: 'continue', ref: NX.catalog.HERO[w.id], over: `${t('menu.continue')} · ${L({ es: 'Mundo', en: 'World' })} ${w.index + 1}`, title: L(w.name), sub: t('world.progress', { n: wc.done.length, m: 5 }), pct: wc.done.length / 5 };
      const dc = NX.screens.dailyCard ? NX.screens.dailyCard() : null, dailyDone = !!P.daily[NX.dayKey()];
      const owned = Object.keys(P.cards).length;
      const tiles = [
        ['campaign', 'a:tile-campana.jpg', `${NX.WORLDS.filter((w) => (P.campaign[w.id] || {}).restored).length}/12`],
        ['free', 'a:tile-libre.jpg', ''],
        ['multi', 'a:tile-multijugador.jpg', NX.mp.available() ? L({ es: 'En línea', en: 'Online' }) : ''],
        ['challenges', 'a:tile-desafios.jpg', dailyDone ? '✓' : L({ es: 'Diario', en: 'Daily' })],
        ['museum', 'a:tile-museo.jpg#0,60,1000,880', `${Object.values(P.cards).filter((c) => c.restored).length}`],
      ];
      const ps = NX.profile.pass(), dock = [['album', `${owned}/${NX.catalog.cards.length}`], ['packs', packsN ? String(packsN) : ''], ['custom', ''], ['pass', (L({ es: 'Nv ', en: 'Lv ' })) + ps.lv]];
      el.innerHTML = `<div class="hub">
        <div class="hub-l">
          <div id="logoBox">${NX.brand.logo()}</div>
          ${(() => { const ev = NX.catalog.activeEvent(); if (!ev) return ''; const e = NX.catalog.EVENTS[ev], art = (NX.catalog.EVENT_ART[ev] || [])[1]; const n = NX.catalog.cards.filter((c) => c.event === ev).length, have = NX.catalog.cards.filter((c) => c.event === ev && P.cards[c.id]).length;
            const evw = NX.eventWorld(ev), ec = evw ? NX.profile.get().campaign[evw.id] || {} : {}, ed = evw && ec.season === ev + ':' + new Date(NX.catalog.eventEnds(ev)).getFullYear() ? (ec.done || []).length : 0;
            return `<button class="evbanner" ${evw ? `data-go="world" data-arg="${evw.id}"` : 'data-mi="challenges"'} style="${art ? `background-image:linear-gradient(90deg,rgba(50,8,14,.82) 0%,rgba(50,8,14,.45) 55%,rgba(10,10,20,.1) 100%),url('assets/art/${art[0]}')` : ''}"><span class="eb-t"><small>${L({ es: 'Evento de temporada', en: 'Seasonal event' })}</small><b>${esc(L(e.name))}</b><em>${evw ? L({ es: `Mundo de invierno · ${ed}/${evw.puzzles.length} restaurados`, en: `Winter world · ${ed}/${evw.puzzles.length} restored` }) : L({ es: `${n} puzles de temporada · tienes ${have}`, en: `${n} seasonal puzzles · you have ${have}` })}</em></span><span class="eb-go">›</span></button>`; })()}
          ${NX.shell.isGuest() ? `<button class="gbanner" id="gBanner">${NX.shell.GLOGO}<span class="gb-t"><b>${L({ es: 'Juegas como invitado', en: 'You are playing as a guest' })}</b><em>${L({ es: 'Guarda tu progreso y recupéralo en cualquier dispositivo', en: 'Save your progress and get it back on any device' })}</em></span><span class="gb-cta">${L({ es: 'Continuar con Google', en: 'Continue with Google' })}</span></button>` : ''}
          <button class="tile hero-tile lead" data-mi="${hero.k}"><span class="ti-img" data-ref="${esc(hero.ref)}"></span><span class="sheen"></span>
            <span class="ti-body"><small>${esc(hero.over)}</small><b>${esc(hero.title)}</b><em>${esc(hero.sub)}</em>${hero.pct ? `<i class="ti-bar"><u style="width:${(hero.pct * 100).toFixed(0)}%"></u></i>` : ''}<span class="ti-cta">${I('play')} ${esc(L({ es: 'Jugar', en: 'Play' }))}</span></span></button>
          <div class="tiles">${tiles.map(([k, ref, badge]) => `<button class="tile" data-mi="${k}"><span class="ti-img" data-ref="${esc(ref)}"></span><span class="sheen"></span>
            <span class="ti-ic">${I(k)}</span>${badge ? `<span class="ti-badge ${k === 'challenges' && !dailyDone ? 'hot' : ''}">${esc(badge)}</span>` : ''}
            <span class="ti-body"><b>${t('menu.' + k)}</b><em>${t('menu.' + k + '.sub')}</em></span></button>`).join('')}</div>
          <div class="dock">${dock.map(([k, badge]) => `<button class="dk" data-mi="${k}"><span class="dk-ic">${I(k)}</span><span class="dk-t"><b>${t('menu.' + k)}</b><em>${t('menu.' + k + '.sub')}</em></span>${badge ? `<span class="ti-badge ${k === 'packs' ? 'hot' : ''}">${esc(badge)}</span>` : ''}</button>`).join('')}</div>
        </div>
        <div id="hero"><span class="backlight"></span><span class="pflare"></span><span class="ground"></span><span class="vbody">${NX.shell.vesperFigure(P)}<span class="orb"><i></i><i></i><i></i><i></i></span></span></div>
      </div>
      <div id="menuFoot">${NX.install && !NX.install.standalone && (NX.install.prompt || NX.install.ios) && location.protocol === 'https:' && !window.claude ? `<button class="link" id="instBtn">${L({ es: 'Instalar app', en: 'Install app' })}</button><span>·</span>` : ''}<button class="link" id="langBtn">${NX.i18n.lang === 'es' ? 'English' : 'Español'}</button><span>·</span><button class="link" id="credBtn">${L({ es: 'Créditos y licencias', en: 'Credits & licences' })}</button></div>
      <div class="hints"><span><kbd>←↑→↓</kbd> ${L({ es: 'Navegar', en: 'Navigate' })}</span><span><kbd>↵</kbd> ${L({ es: 'Elegir', en: 'Select' })}</span><span class="padonly"><kbd>A</kbd>/<kbd>B</kbd> ${L({ es: 'Mando', en: 'Controller' })}</span></div>`;
      svcState();
      // el menú se va abriendo: lo primero es la campaña; lo demás aparece tras los primeros puzles
      const LK = menuLocks(P), seen = P.seenTiles || (P.seenTiles = {});
      el.querySelectorAll('[data-mi]').forEach((b) => {
        const k = b.dataset.mi, lk = LK[k];
        if (lk) { b.classList.add('lockd'); b.insertAdjacentHTML('beforeend', `<span class="lk-over">${I('lock')}<em>${esc(lk)}</em></span>`); b.onclick = () => { NX.audio.play('error'); ui.toast(lk); }; return; }
        if (k in LOCKS && !seen[k] && (P.stats.completed || 0) > 0) b.insertAdjacentHTML('beforeend', `<span class="nw-badge">${L({ es: 'Nuevo', en: 'New' })}</span>`);
        b.onclick = () => { if (k in LOCKS && !seen[k]) { seen[k] = 1; NX.profile.save(); } menuAction(k); };
      });
      const gbn = el.querySelector('#gBanner'); if (gbn) gbn.onclick = () => NX.shell.googleSignIn(gbn);
      el.querySelector('#langBtn').onclick = () => { NX.profile.setting('lang', NX.i18n.lang === 'es' ? 'en' : 'es'); NX.i18n.set(NX.profile.get().settings.lang); ui.go('menu', null, { instant: true }); };
      el.querySelector('#credBtn').onclick = credits;
      const ib = el.querySelector('#instBtn'); if (ib) ib.onclick = async () => {
        const I2 = NX.install;
        if (I2.prompt) { I2.prompt.prompt(); try { await I2.prompt.userChoice; } catch (e) {} I2.prompt = null; ui.go('menu', null, { instant: true }); }
        else ui.modal(`<h2>${L({ es: 'Instalar NEXO', en: 'Install NEXO' })}</h2><p>${L({ es: 'En Safari, pulsa el botón Compartir (el cuadrado con la flecha) y elige «Añadir a pantalla de inicio». Se abrirá como una app, a pantalla completa.', en: 'In Safari, tap the Share button (the square with the arrow) and choose “Add to Home Screen”. It will open like an app, full screen.' })}</p><div class="acts"><button class="btn pri" onclick="NX.ui.closeModal()">${L({ es: 'Entendido', en: 'Got it' })}</button></div>`);
      };
      paintTiles(el);
      // Vesper se materializa desde el portal cuando su imagen ya está lista
      const heroEl = el.querySelector('#hero'), him = heroEl && heroEl.querySelector('img');
      if (heroEl) { const show = () => heroEl.classList.add('in'); if (him && him.decode) him.decode().then(show, show); else show(); setTimeout(show, 1500); }
    },
  });
  async function paintTiles(el) {
    for (const h of el.querySelectorAll('.ti-img[data-ref]')) {
      const r = h.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), W = Math.max(160, Math.round(r.width * d)), H = Math.max(120, Math.round(r.height * d));
      try { const cv = await NX.catalog.render(NX.catalog.ref(h.dataset.ref), W, H); h.prepend(cv); } catch (e) {}
    }
  }
  /* tienda de habilidades del mundo (contrarrestan su peculiaridad) */
  S.skillIds = (w) => { const ids = w.id === 'vacio' ? [...new Set(NX.MECH.VACIO.flat())] : [].concat(NX.MECH.WORLD[w.id] || []); return ids.filter((m) => NX.MECH.SKILLS[m]); };
  S.skillShop = (w) => {
    const P = NX.profile.get(), ids = S.skillIds(w); if (!ids.length) return '';
    return `<div class="skshop"><h4>${L({ es: 'Habilidades', en: 'Skills' })}</h4>${ids.map((m) => { const k = NX.MECH.SKILLS[m], n = NX.profile.skillCount(m); return `<div class="skrow"><span class="sk-ic">${k.icon}</span><div class="sp"><b>${esc(L(k.name))}</b>${n ? ` <span class="sk-n">×${n}</span>` : ''}<small>${esc(L(k.desc))}</small></div><button class="btn sm" data-skbuy="${m}" ${P.coins < k.price ? 'disabled' : ''}>${I('coin')} ${k.price}</button></div>`; }).join('')}</div>`;
  };
  S.bindSkillShop = (el, w) => el.querySelectorAll('[data-skbuy]').forEach((b) => (b.onclick = () => {
    const m = b.dataset.skbuy;
    if (!NX.profile.buySkill(m)) { NX.audio.play('error'); return ui.toast(L({ es: 'No tienes monedas suficientes.', en: 'Not enough coins.' })); }
    NX.audio.play('coin'); ui.toast(`${NX.MECH.SKILLS[m].icon} ${L(NX.MECH.SKILLS[m].name)} ×${NX.profile.skillCount(m)}`, 'gold');
    const box = b.closest('.skshop'); if (box) { box.outerHTML = S.skillShop(w); S.bindSkillShop(el, w); }
  }));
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
  const LOCKS = { free: 1, challenges: 1, album: 1, packs: 1, custom: 1, museum: 2, pass: 1 };
  function menuLocks(P) {
    const n = P.stats.completed || 0, out = {};
    for (const [k, need] of Object.entries(LOCKS)) if (n < need) out[k] = need === 1 ? L({ es: 'Se abre al completar tu primer puzle', en: 'Unlocks after your first puzzle' }) : L({ es: `Se abre al completar ${need} puzles`, en: `Unlocks after ${need} puzzles` });
    return out;
  }
  async function menuAction(k) {
    NX.audio.unlock();
    if (k === 'newgame') { await NX.story.prologue(); const P = NX.profile.get(); P.seenPrologue = true; NX.profile.save(); if (!P.name) await askName(); return ui.go('world', 'santuario'); }
    if (k === 'continue') {
      const act = NX.LS.get('nexo.mr.active', null), saves = NX.game.listSaves();
      const s = saves.find((x) => x.id === act) || saves[0];
      if (s) return NX.game.resume(s.id);
      const w = nextCampaign(); return ui.go(w ? 'world' : 'map', w && w.id);
    }
    const map = { campaign: 'map', free: 'free', multi: 'multi', album: 'album', museum: 'museum', packs: 'packs', custom: 'custom', challenges: 'chal', pass: 'pass' };
    if (k === 'settings') return S.settings();
    ui.go(map[k]);
  }
  function askName() {
    return new Promise((res) => {
      const b = ui.modal(`<h2>${L({ es: '¿Cómo te llamas, Restaurador?', en: 'What is your name, Restorer?' })}</h2><p class="muted">${L({ es: 'Lo verán los demás jugadores en salas y clasificaciones. Puedes cambiarlo en Ajustes.', en: 'Other players will see it in rooms and leaderboards. You can change it in Settings.' })}</p><div class="field"><input id="nmIn" class="inp" maxlength="24" autofocus placeholder="Vesper"></div><div class="acts"><button class="btn pri" id="nmOk">${t('confirm')}</button></div>`, { sticky: true });
      const ok = () => { const v = NX.backend.moderate(b.querySelector('#nmIn').value).replace(/•/g, '').trim().slice(0, 24); const P = NX.profile.get(); P.name = v; NX.profile.save(); NX.backend.pushCard(); ui.closeModal(); res(); };
      b.querySelector('#nmOk').onclick = ok; b.querySelector('#nmIn').onkeydown = (e) => { if (e.key === 'Enter') ok(); };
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
  /* Ilustración pintada del multiverso (ui-mapa-multiverso). Cada isla es un mundo; las coordenadas están en
     píxeles de la imagen (1536×1024). Los mundos sin restaurar se pintan en gris y recuperan el color al restaurarlos. */
  const VW = 1536, VH = 1024;
  const ISLE = { santuario: [765, 470, 230], frostheim: [270, 150, 140], nocturnia: [540, 175, 120], akharet: [985, 185, 140], sylvaria: [1270, 215, 150], neon: [1345, 405, 140], abismo: [1310, 585, 140], eldoria: [1185, 790, 160], cronopolis: [745, 815, 160], galeria: [320, 775, 150], cosmos: [210, 580, 140], vacio: [195, 395, 130] };
  let mapImg = null;
  ui.register('map', {
    music: 'menu', amb: 'espacio',
    async show(el) {
      const P = NX.profile.get(), done = NX.WORLDS.filter((w) => (P.campaign[w.id] || {}).restored).length;
      el.innerHTML = `<div id="mapStage"><div id="mapNodes"><canvas id="mapPaint" width="${VW}" height="${VH}"></canvas></div></div>
        <div id="mapHud"><span class="chip">${I('map')} ${done}/12 ${L({ es: 'mundos restaurados', en: 'worlds restored' })}</span></div>
        <div id="mapTitle"><h1>${t('campaign.title')}</h1><p>${t('campaign.sub')}</p></div>
        <div class="mapcard glass orn">
          <div class="row" style="align-items:flex-start;gap:14px"><div style="width:96px;height:96px;flex:none;border-radius:50%;overflow:hidden;border:2px solid var(--gold);background:#1d1628">${NX.shell.vesperBust()}</div>
          <div class="sp"><b style="font-family:var(--hd);font-size:20px">Vesper</b><div class="muted" style="font-size:14px">${L({ es: 'Etapa', en: 'Stage' })} ${NX.profile.stage()}/4 · ${done}/12</div><div class="bar" style="margin:8px 0"><i style="width:${(done / 12) * 100}%"></i></div>
          <label class="muted" style="font-size:13px">${t('campaign.diff')}</label><div class="pills" style="margin-top:4px">${['relaxed', 'normal', 'epic'].map((d) => `<button class="pill ${P.settings.campaignDiff === d ? 'on' : ''}" data-cd="${d}">${t('campaign.' + d)}</button>`).join('')}</div><p class="muted" id="cdInfo" style="font-size:12.5px;margin:6px 0 0;line-height:1.4">${esc(t('campaign.' + P.settings.campaignDiff + '.d'))}</p></div></div>
        </div>`;
      el.querySelectorAll('[data-cd]').forEach((b) => (b.onclick = () => { NX.profile.setting('campaignDiff', b.dataset.cd); el.querySelectorAll('[data-cd]').forEach((x) => x.classList.toggle('on', x === b)); el.querySelector('#cdInfo').textContent = t('campaign.' + b.dataset.cd + '.d'); }));
      const nodes = el.querySelector('#mapNodes');
      nodes.style.width = VW + 'px'; nodes.style.height = VH + 'px';
      nodes.insertAdjacentHTML('beforeend', NX.WORLDS.map((w) => {
        const c = P.campaign[w.id] || {}, unl = NX.profile.worldUnlocked(w.index), n = (c.done || []).length, [x, y, r] = ISLE[w.id];
        const isNext = unl && !c.restored && !NX.WORLDS.slice(0, w.index).some((q) => !(P.campaign[q.id] || {}).restored);
        return `<button class="wnode hot ${unl ? '' : 'locked'} ${isNext ? 'next' : ''} ${c.restored ? 'restored' : ''}" data-w="${w.id}" style="left:${x}px;top:${y}px;--r:${r}px" aria-label="${esc(L(w.name))}">
          <span class="ring"></span>${isNext ? `<span class="token">${NX.shell.vesperBust()}</span>` : ''}
          <span class="lab"><span class="num"><i style="transform:rotate(-45deg);font-style:normal">${w.index + 1}</i></span><span class="wn">${esc(L(w.name))}</span><span class="ws">${unl ? (c.restored ? '✦ ' + t('world.restored') : t('world.progress', { n, m: 5 })) : I('lock') + ' ' + t('locked')}</span></span></button>`;
      }).join(''));
      nodes.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => {
        const w = NX.world(b.dataset.w);
        if (!NX.profile.worldUnlocked(w.index)) { NX.audio.play('error'); return ui.toast(t('world.locked')); }
        ui.go('world', w.id);
      }));
      layoutMap(el);
      paintMap(el.querySelector('#mapPaint'), P);
      bindMapPan(el);
    },
  });
  async function paintMap(cv, P) {
    if (!mapImg) mapImg = await new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = 'assets/art/ui-mapa-multiverso.jpg'; });
    if (!mapImg) return;
    const c = cv.getContext('2d');
    // todo el multiverso empieza apagado; solo recuperan el color los mundos restaurados
    // (el mundo en curso, a medias, según su progreso)
    // gris y algo más oscuro, con modos de fusión: ctx.filter no existe en Safari (iPad/iPhone)
    c.globalCompositeOperation = 'source-over'; c.drawImage(mapImg, 0, 0, VW, VH);
    c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(0, 0, VW, VH);
    c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgb(168,168,168)'; c.fillRect(0, 0, VW, VH);
    c.globalCompositeOperation = 'source-over';
    const mask = NX.canvas(VW, VH), m = mask.getContext('2d');
    let any = false;
    for (const w of NX.WORLDS) {
      const cw = P.campaign[w.id] || {}, a = cw.restored ? 1 : NX.profile.worldUnlocked(w.index) ? 0.12 + 0.12 * (cw.done || []).length : 0;
      if (!a) continue; any = true;
      const [x, y, r] = ISLE[w.id], g = m.createRadialGradient(x, y, r * 0.5, x, y, r * 1.25);
      g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      m.fillStyle = g; m.fillRect(x - r * 1.3, y - r * 1.3, r * 2.6, r * 2.6);
    }
    if (!any) return;
    const col = NX.canvas(VW, VH), cc = col.getContext('2d');
    cc.drawImage(mapImg, 0, 0, VW, VH); cc.globalCompositeOperation = 'destination-in'; cc.drawImage(mask, 0, 0);
    c.drawImage(col, 0, 0);
  }
  let mapT = { k: 1, x: 0, y: 0 };
  function layoutMap(el) {
    const st = el.querySelector('#mapStage'), W = st.clientWidth, H = st.clientHeight;
    const k = Math.max(W / VW, H / VH);
    mapT = { k, x: (W - VW * k) / 2, y: (H - VH * k) / 2 };
    const nw = nextCampaign(), is = nw && ISLE[nw.id];
    if (is) { mapT.x = W / 2 - is[0] * k; mapT.y = H * 0.45 - is[1] * k; }
    applyMap(el);
  }
  function clampMap(el) {
    const st = el.querySelector('#mapStage'), W = st.clientWidth, H = st.clientHeight;
    mapT.x = NX.clamp(mapT.x, Math.min(0, W - VW * mapT.k), Math.max(0, W - VW * mapT.k));
    mapT.y = NX.clamp(mapT.y, Math.min(0, H - VH * mapT.k), Math.max(0, H - VH * mapT.k));
  }
  function applyMap(el) { clampMap(el); const n = el.querySelector('#mapNodes'); if (n) n.style.transform = `translate(${mapT.x}px,${mapT.y}px) scale(${mapT.k})`; }
  function bindMapPan(el) {
    const st = el.querySelector('#mapStage'); let d = null, moved = false;
    st.onpointerdown = (e) => { d = { x: e.clientX, y: e.clientY, ox: mapT.x, oy: mapT.y }; moved = false; };
    st.onpointermove = (e) => { if (!d) return; if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) moved = true; if (moved) { mapT.x = d.ox + e.clientX - d.x; mapT.y = d.oy + e.clientY - d.y; applyMap(el); } };
    st.onpointerup = () => (d = null);
    st.addEventListener('click', (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
    st.onwheel = (e) => { e.preventDefault(); const f = e.deltaY < 0 ? 1.1 : 1 / 1.1, r = st.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; const W = st.clientWidth, H = st.clientHeight, min = Math.min(W / VW, H / VH); const k = NX.clamp(mapT.k * f, min, min * 2.4); mapT.x = mx - (mx - mapT.x) * (k / mapT.k); mapT.y = my - (my - mapT.y) * (k / mapT.k); mapT.k = k; applyMap(el); };
    window.addEventListener('resize', () => { if (ui.cur === 'map') layoutMap(el); });
  }
  /* ======================= MUNDO ======================= */
  const greeted = {};
  S.markGreeted = (id) => { greeted[id] = Date.now(); };
  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  ui.register('world', {
    leave() { if (fxStop) fxStop(); },
    music: (id) => (NX.world(id) || {}).music || 'menu',
    amb: (id) => (NX.world(id) || {}).amb || 'santuario',
    async show(el, id) {
      const w = NX.world(id) || NX.WORLDS[0];
      if (w.event ? NX.catalog.activeEvent() !== w.event : !NX.profile.worldUnlocked(w.index)) return ui.go('map');
      const prevW = S.curWorld; S.curWorld = w;
      if (prevW !== w) NX.log && NX.log.event('world', { w: w.id });
      const P = NX.profile.get(), c = NX.profile.world(w.id);
      if (w.event) { const sk = w.event + ':' + new Date(NX.catalog.eventEnds(w.event)).getFullYear(); if (c.season !== sk) { Object.assign(c, { done: [], side: {}, secret: false, restored: 0, season: sk }); NX.profile.save(); } }
      const firstVisit = !c.seenIntro, arriving = ui.prev !== 'world' || prevW !== w;
      if (firstVisit) { c.seenIntro = 1; NX.profile.save(); greeted[w.id] = Date.now(); setTimeout(async () => { await NX.story.worldIntro(w); if (ui.cur === 'world' && S.curWorld === w && P.settings.worldTalk !== false) { const tk = worldTalk(w, c, w.puzzles.findIndex((p, k) => !c.done.includes(k))); c.heard = NX.L(tk.text); NX.profile.save(); NX.story.dialogue([[tk.who, tk.text]]); } }, 400); }
      const next = w.puzzles.findIndex((p, k) => !c.done.includes(k));
      const cards = NX.catalog.cards.filter((x) => (w.event ? x.event === w.event : x.world === w.id)), have = cards.filter((x) => P.cards[x.id]).length;
      const talk = worldTalk(w, c, next), spk = NX.CHARS[talk.who] || NX.CHARS[w.chars[0]];
      const other = w.chars.find((id) => id !== talk.who);
      const sides = w.side.map((x) => ({ x, st: sideState(w, x) })), sideOk = sides.filter((o) => o.st.ok).length;
      const ring = (v, m, lab, sub, cls = '') => { const f = m ? Math.min(1, v / m) : 0; return `<div class="xring ${cls} ${f >= 1 ? 'full' : ''}"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18"/><circle class="v" cx="22" cy="22" r="18" style="stroke-dasharray:${(f * 113.1).toFixed(1)} 113.1"/></svg><span>${lab}</span><small>${sub}</small></div>`; };
      const mi = NX.MECH.infoFor(w.id, next < 0 ? 4 : next);
      const castHtml = (where) => `<div class="wcast ${where}">${w.chars.filter((id) => where === 'desk' || id === talk.who).map((id) => { const ch = NX.CHARS[id], me = id === talk.who; return `<button class="wcc ${me ? 'me' : ''}" ${me ? 'data-talkme="1"' : `data-talkto="${id}"`} aria-label="${esc(L({ es: 'Hablar con', en: 'Talk to' }) + ' ' + L(ch.name))}"><span class="wcc-img">${NX.brand.face(id)}</span><span class="wcc-t"><b>${esc(L(ch.name))}</b><em>${esc(L(ch.role))}</em>${me ? `<q>${esc(L(talk.text))}</q>` : ''}<small>${L({ es: 'Hablar', en: 'Talk' })} ›</small></span></button>`; }).join('')}</div>`;
      el.innerHTML = `<div id="worldBg"></div><canvas id="wfx" aria-hidden="true"></canvas><div class="wrap wscene" style="--wc:${w.col}">
        <header class="whero">
          ${w.isleImg ? `<button class="wisle" data-talkme="1" aria-label="${esc(L(w.name))}"><span class="wi-glow"></span><img src="${w.isleImg}" alt="" draggable="false"><span class="wi-mist"></span></button>` : ''}
          <div class="whead"><span class="wkick">${w.event ? `${esc(L(w.tag))} · ${L({ es: 'termina en', en: 'ends in' })} <b id="evWClock">—</b>` : `${L({ es: 'Mundo', en: 'World' })} ${ROMAN[w.index + 1]} · ${esc(L(w.tag))}`}</span><h1>${esc(L(w.name))}</h1>
            <div class="wprog" title="${esc(t('world.progress', { n: c.done.length, m: w.puzzles.length }))}">${w.puzzles.map((p, k) => `<i class="${c.done.includes(k) ? 'on' : ''}" style="--d:${k * 0.08}s"></i>`).join('')}<span>${c.restored ? `<b class="gold">✦ ${t('world.restored')}</b>` : `${c.done.length}/${w.puzzles.length}`}</span></div></div>
          ${castHtml('mob')}
        </header>
        <div class="wgrid"><div class="trail" style="--tp:${Math.round(Math.min(1, c.done.length / Math.max(1, w.puzzles.length - 1)) * 100)}%">${w.puzzles.map((p, k) => {
          const done = c.done.includes(k), open = k === 0 || c.done.includes(k - 1) || done, n = (w.event ? NX.profile.eventPieces(p.n) : NX.profile.campaignPieces(p.n));
          const cls = [done ? 'done' : '', !done && open ? 'next' : '', !open ? 'locked' : '', p.final ? 'final' : ''].join(' ');
          const who = ((p.pre || []).find((l) => l[0] !== 'vesper') || (p.pre || [])[0] || [])[0];
          return `<div class="step ${cls}" data-n="${ROMAN[k + 1]}"><div class="th ${open ? '' : 'th-lock'}">${open ? `<div data-thumb="${esc(NX.catalog.CAMPAIGN[w.id][k])}" style="width:100%;height:100%"></div>` : I('lock')}${who && open ? `<span class="spk" title="${esc(L(NX.CHARS[who].name))}">${NX.brand.face(who)}</span>` : ''}</div>
            <div><h3>${p.final ? '✦ ' : ''}${esc(L(p.title))}</h3><p>${n} ${t('pieces')} · <span class="rr r${p.rar}">${esc(t('r' + p.rar))}</span>${p.final ? ' · ' + t('world.final') : ''}${done ? ` <span class="okmark" title="${esc(t('world.restored'))}">✓</span>` : ''}</p>${w.id === 'vacio' ? `<p class="mech-tag">${NX.MECH.forPuzzle('vacio', k).map((m) => NX.MECH.INFO[m].icon + ' ' + esc(L(NX.MECH.INFO[m].name))).join(' · ')}</p>` : ''}${w.event && k >= 5 && P.settings.campaignDiff !== 'epic' ? `<p class="epic-tag">⟳ ${esc(t('mod.rotate'))}</p>` : ''}${P.settings.campaignDiff === 'epic' ? `<p class="epic-tag">⚔ ${esc(t('campaign.epic'))}: ${esc([t('mod.rotate'), t('mod.nohelp'), t('mod.noghost')].concat(p.final ? [t('mod.fog')] : []).join(' · '))}</p>` : ''}</div>
            <div class="row sacts">${open ? (done ? `<button class="btn sm ic" data-play="${k}" title="${esc(L({ es: 'Rejugar', en: 'Replay' }))}" aria-label="${esc(L({ es: 'Rejugar', en: 'Replay' }))}">↻</button><button class="btn sm ic" data-opts="${k}" title="${esc(L({ es: 'Jugar con opciones', en: 'Play with options' }))}" aria-label="${esc(L({ es: 'Jugar con opciones', en: 'Play with options' }))}">⚙</button>` : `<button class="btn pri" data-play="${k}">${t('restore')}</button>`) : ''}</div></div>`;
        }).join('')}</div>
        <aside class="wside">
          ${castHtml('desk')}
          ${mi ? `<div class="side orn mechcard"><h3>${L({ es: 'Cómo se juega aquí', en: 'How it plays here' })}</h3><div class="row" style="gap:12px;align-items:flex-start"><span class="mech-ic">${mi.icon}</span><div class="sp"><b>${esc(L(mi.name))}</b><p class="muted" style="margin:4px 0 0;font-size:14px">${esc(L(mi.desc))}</p><button class="link" id="mechTalk" style="margin-top:6px">${L({ es: '¿Cómo funciona?', en: 'How does it work?' })} ›</button></div></div>${S.skillShop(w)}</div>` : ''}
          <div class="side orn xtras"><h3>${L({ es: 'Extras del mundo', en: 'World extras' })}</h3>
            <div class="xrings">${ring(sideOk, sides.length, `${sideOk}/${sides.length}`, t('world.side'))}${ring(have, cards.length, `${have}/${cards.length}`, t('world.collect'))}${ring(c.secret ? 1 : 0, 1, c.secret ? '✦' : '?', t('world.secret'), 'sec')}</div>
            ${sides.map(({ x, st }) => `<div class="qrow ${st.ok ? 'ok' : ''}"><i></i><div class="sp">${esc(L(x.t))}${st.prog ? ` <span class="muted" style="font-size:13px">· ${st.prog}</span>` : ''}</div>${st.ok && !c.side[x.id] ? `<button class="btn sm pri" data-side="${x.id}">${t('chal.claim')}</button>` : c.side[x.id] ? `<span class="gold" style="font-size:13px">${t('chal.claimed')}</span>` : ''}</div>`).join('')}
            <p class="muted xsec">${c.secret ? `<span class="gold">${t('world.secretFound')}:</span> ${esc(L(w.secret.t))}` : c.restored ? t('world.secretHint') : L({ es: 'El secreto aparece al restaurar el mundo.', en: 'The secret appears once the world is restored.' })}</p>
            <button class="link" data-go="album" data-arg="w:${w.id}">${L({ es: 'Ver ilustraciones en el álbum', en: 'See illustrations in the album' })} ›</button>
          </div>
        </aside></div></div>`;
      ui.thumbs(el);
      if (w.isleImg) el.querySelector('#worldBg').classList.add('evsky');
      else await ui.bgImage(el.querySelector('#worldBg'), NX.catalog.HERO[w.id], { gray: c.restored ? 0 : 0.8 - c.done.length * 0.14, mid: 0.5 });
      if (c.restored && !c.secret) placeSecret(el, w);
      el.querySelectorAll('[data-play]').forEach((b) => (b.onclick = () => playCampaign(w, +b.dataset.play)));
      S.bindSkillShop(el, w);
      el.querySelectorAll('[data-talkto]').forEach((b) => (b.onclick = () => NX.story.dialogue([[b.dataset.talkto, (w.puzzles.flatMap((p) => p.pre.concat(p.post)).find((l) => l[0] === b.dataset.talkto) || [0, w.intro])[1]]])));
      if (w.event) evClock(el.querySelector('#evWClock'), w.event);
      // al llegar a un mundo, su personaje te habla directamente (no al volver de un puzle ni al redibujar)
      // solo cuando tiene algo nuevo que decir: si ya te contó esta parte, no vuelve a salir en grande
      if (!firstVisit && arriving && P.settings.worldTalk !== false && c.heard !== NX.L(talk.text) && Date.now() - (greeted[w.id] || 0) > 4000 && !(NX.game && NX.game.active)) {
        greeted[w.id] = Date.now();
        const t0 = setTimeout(() => { if (ui.cur === 'world' && S.curWorld === w && !document.querySelector('#dlg.on,#cine.on,#modal:not(.hide),#enterFx')) { c.heard = NX.L(talk.text); NX.profile.save(); NX.story.dialogue([[talk.who, talk.text]]); } }, 650);
        el.addEventListener('pointerdown', () => clearTimeout(t0), { once: true });
      }
      el.querySelectorAll('[data-talkme]').forEach((b) => (b.onclick = () => NX.story.dialogue(talk.lines)));
      startWorldFx(el, w);
      const mt = el.querySelector('#mechTalk'); if (mt) mt.onclick = () => NX.story.dialogue(NX.MECH.talk(w.id, next < 0 ? 0 : next));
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
      case 'albumEvent': ok = pr(own((c) => c.event === w.event), s.n); break;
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
    if (p.pre && p.pre.length) { const cw0 = NX.profile.world(w.id), first = p.pre.find((l) => l[0] !== 'vesper') || p.pre[0]; cw0.heard = NX.L(first[1]); NX.profile.save(); await NX.story.dialogue(p.pre); }
    // la primera vez en cada mundo (y antes de cada puzle de El Vacío) un personaje explica la peculiaridad
    const cw = NX.profile.world(w.id), seenK = w.id === 'vacio' ? 'mech' + k : 'mech';
    if (!(cw.seen || {})[seenK]) { const lines = NX.MECH.talk(w.id, k); if (lines.length) await NX.story.dialogue(lines); cw.seen = Object.assign(cw.seen || {}, { [seenK]: 1 }); NX.profile.save(); }
    const cfg = await NX.game.make({ mode: 'campaign', key: p.id, n: (w.event ? NX.profile.eventPieces(p.n) : NX.profile.campaignPieces(p.n)), mods: Object.assign({}, NX.profile.campaignMods(p.final), w.event && k >= 5 ? { rotate: true } : {}), mech: NX.MECH.forPuzzle(w.id, k), src, seed: p.seed, title: p.title, card: ref, world: w.id, k, event: w.event || null, back: 'world:' + w.id, museum: ref.startsWith('m:') ? ref.slice(2) : null, id: 'campaign:' + p.id + ':' + NX.profile.get().settings.campaignDiff });
    const saved = NX.LS.get('nexo.mr.save.' + cfg.id, null);
    NX.game.start(cfg, saved && saved.cfg ? saved : null);
  }
  /* Lo que dice el personaje del mundo según el avance: la primera frase del siguiente puzle o la despedida. */
  function worldTalk(w, c, next) {
    const lines = next >= 0 ? w.puzzles[next].pre : w.puzzles[w.puzzles.length - 1].post;
    const pick = (next >= 0 ? lines.find((l) => l[0] !== 'vesper') : [...lines].reverse().find((l) => l[0] !== 'vesper')) || lines[0] || [w.chars[0], w.intro];
    return { who: NX.CHARS[pick[0]] && pick[0] !== 'vesper' ? pick[0] : w.chars[0], text: pick[1], lines };
  }
  /* Ambiente de cada mundo: partículas sobre el fondo y un leve paralaje con el ratón. */
  const FX = {
    santuario: { n: 40, c: ['#f3dca4', '#63e2d4'], vy: -0.25, vx: 0.05, r: [1, 2.4], glow: 1 },
    frostheim: { n: 90, c: ['#ffffff', '#dff4ff'], vy: 0.6, vx: 0.25, r: [1, 3], sway: 1 },
    nocturnia: { n: 35, c: ['#c9b8e0', '#7a6a9a'], vy: 0.12, vx: -0.1, r: [1, 2.2], glow: 1, blink: 1 },
    akharet: { n: 80, c: ['#e8c890', '#c89a5a'], vy: 0.05, vx: 0.9, r: [0.6, 1.8] },
    sylvaria: { n: 34, c: ['#e8ff8a', '#a0fff0'], vy: -0.05, vx: 0.05, r: [1.2, 2.6], glow: 1, blink: 1, wander: 1 },
    neon: { n: 50, c: ['#ff3dd0', '#3ff0ff'], vy: -0.5, vx: 0, r: [0.8, 2], glow: 1 },
    abismo: { n: 45, c: ['#bff7ff', '#7ff0e0'], vy: -0.55, vx: 0, r: [1.5, 4], ring: 1, sway: 1 },
    eldoria: { n: 50, c: ['#ffb04a', '#ff7a2a'], vy: -0.6, vx: 0.1, r: [0.8, 2.2], glow: 1, sway: 1 },
    cronopolis: { n: 40, c: ['#d4b072', '#a88a5a'], vy: 0.15, vx: 0.15, r: [0.8, 2], blink: 1 },
    galeria: { n: 40, c: ['#f3dca4', '#fff4d8'], vy: -0.12, vx: 0.04, r: [0.8, 2], glow: 1, blink: 1 },
    cosmos: { n: 90, c: ['#ffffff', '#ffe08a', '#a8b8ff'], vy: 0, vx: 0.03, r: [0.5, 1.8], blink: 1, glow: 1 },
    vacio: { n: 40, c: ['#ff7fc8', '#9a7aff'], vy: -0.18, vx: -0.08, r: [1, 2.6], glow: 1, blink: 1 },
  };
  let fxStop = null;
  function startWorldFx(el, w) {
    if (fxStop) fxStop();
    const cv = el.querySelector('#wfx'), bg = el.querySelector('#worldBg'), cfg = FX[w.id];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || NX.profile.get().settings.motion;
    if (!cv || !cfg || reduced) { fxStop = null; return; }
    const ctx = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
    let W = 0, H = 0, raf = 0, mx = 0, my = 0, px = 0, py = 0;
    const size = () => { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size();
    const rnd = (a, b) => a + Math.random() * (b - a);
    const n = Math.round(cfg.n * Math.min(1, (W * H) / (1440 * 900)) + 8);
    const ps = Array.from({ length: n }, () => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(cfg.r[0], cfg.r[1]), s: rnd(0.5, 1.4), ph: rnd(0, 6.28), c: cfg.c[(Math.random() * cfg.c.length) | 0] }));
    const move = (e) => { mx = e.clientX / W - 0.5; my = e.clientY / H - 0.5; };
    addEventListener('mousemove', move); addEventListener('resize', size);
    let tm = 0;
    const tick = () => {
      tm += 1; ctx.clearRect(0, 0, W, H);
      px += (mx - px) * 0.05; py += (my - py) * 0.05;
      if (bg) bg.style.transform = `scale(1.06) translate(${(-px * 16).toFixed(1)}px,${(-py * 12).toFixed(1)}px)`;
      for (const p of ps) {
        p.x += (cfg.vx + (cfg.sway ? Math.sin(tm * 0.01 + p.ph) * 0.3 : 0) + (cfg.wander ? Math.cos(tm * 0.013 + p.ph * 3) * 0.35 : 0)) * p.s;
        p.y += (cfg.vy + (cfg.wander ? Math.sin(tm * 0.011 + p.ph * 2) * 0.3 : 0)) * p.s;
        if (p.y > H + 10) p.y = -10; if (p.y < -10) p.y = H + 10; if (p.x > W + 10) p.x = -10; if (p.x < -10) p.x = W + 10;
        const a = cfg.blink ? 0.35 + 0.65 * Math.abs(Math.sin(tm * 0.02 * p.s + p.ph)) : 0.85;
        const x = p.x - px * 30 * p.s, y = p.y - py * 20 * p.s;
        ctx.globalAlpha = a;
        if (cfg.ring) { ctx.strokeStyle = p.c; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.283); ctx.stroke(); continue; }
        if (cfg.glow) { ctx.globalAlpha = a * 0.25; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(x, y, p.r * 3.2, 0, 6.283); ctx.fill(); ctx.globalAlpha = a; }
        ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    fxStop = () => { cancelAnimationFrame(raf); removeEventListener('mousemove', move); removeEventListener('resize', size); fxStop = null; };
  }
  function evClock(ck, ev) {
    if (!ck) return; const end = NX.catalog.eventEnds(ev);
    const tick = () => { if (!document.body.contains(ck)) return clearInterval(tm); let x = Math.max(0, Math.floor((end - Date.now()) / 1000)); const d = Math.floor(x / 86400); x %= 86400; const h = Math.floor(x / 3600), m = Math.floor((x % 3600) / 60); ck.textContent = d ? `${d} d ${h} h` : `${h} h ${m} min`; };
    const tm = setInterval(tick, 30000); tick();
  }
  S.evClock = evClock;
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
    const svc = B.kind === 'supabase' ? (B.anonymous ? L({ es: 'Invitado', en: 'Guest' }) : esc(B.account || B.email)) : B.kind === 'platform' ? L({ es: 'Cuenta de Claude', en: 'Claude account' }) : L({ es: 'Solo en este navegador', en: 'This browser only' });
    const GLOGO = NX.shell.GLOGO;
    const b = ui.modal(`<h2>${t('set.title')}</h2>
      <div class="setRow"><label for="s_name">${t('set.name')}</label><input id="s_name" class="inp" maxlength="24" value="${esc(P.name || '')}" style="max-width:220px"></div>
      <div class="setRow"><label for="s_lang">${t('set.lang')}</label><select id="s_lang"><option value="es" ${NX.i18n.lang === 'es' ? 'selected' : ''}>Español</option><option value="en" ${NX.i18n.lang === 'en' ? 'selected' : ''}>English</option></select></div>
      ${rng('music', t('set.music'))}${rng('sfx', t('set.sfx'))}${rng('amb', t('set.amb'))}${chk('muted', t('set.mute'))}
      ${chk('motion', t('set.motion'))}${chk('contrast', t('set.contrast'))}
      <div class="setRow"><label for="s_text">${t('set.text')}</label><select id="s_text">${[0.9, 1, 1.15, 1.3].map((v) => `<option value="${v}" ${+s.text === v ? 'selected' : ''}>${Math.round(v * 100)} %</option>`).join('')}</select></div>
      <div class="setRow"><label for="s_theme">${t('set.theme')}</label><select id="s_theme"><option value="dark" ${s.theme !== 'light' ? 'selected' : ''}>${L({ es: 'Oscuro', en: 'Dark' })}</option><option value="light" ${s.theme === 'light' ? 'selected' : ''}>${L({ es: 'Claro', en: 'Light' })}</option></select></div>
      <div class="setRow"><span>${t('set.full')}</span><button class="btn sm" id="s_full">${t('set.full')}</button></div>
      <div class="setRow"><span>${t('set.tutorial')}</span><button class="btn sm" id="s_tut">${t('set.tutorial')}</button></div>
      ${B.kind === 'supabase' && !B.anonymous ? '' : `<div class="setRow"><span>${L({ es: 'Cuenta', en: 'Account' })}</span><span class="muted" style="text-align:right;font-size:14px">${svc}${B.status.sync === 'ok' ? ' · ' + L({ es: 'guardado en la nube', en: 'saved in the cloud' }) + ' ✓' : ''}</span></div>`}
      ${B.canLogin && (B.kind !== 'supabase' || B.anonymous) ? `<div class="setRow"><span>${L({ es: 'Guarda tu progreso en la nube y recupéralo en cualquier dispositivo', en: 'Save your progress in the cloud and get it back on any device' })}</span><button class="btn sm gbtn" id="s_google">${GLOGO}${L({ es: 'Continuar con Google', en: 'Continue with Google' })}</button></div>` : ''}
      ${B.kind === 'supabase' && !B.anonymous ? `<div class="setRow"><span>${L({ es: 'Cuenta', en: 'Account' })}: <b>${esc(B.account || B.email || '')}</b></span><button class="btn sm" id="s_out">${L({ es: 'Cerrar sesión', en: 'Sign out' })}</button></div>` : ''}
      <h3 class="set-h">${L({ es: 'Avisos', en: 'Notifications' })}</h3><div id="s_push"><span class="loader"></span></div>
      <div class="setRow"><label for="s_telemetry">${L({ es: 'Enviar informes de errores y de uso (sin datos personales) para mejorar el juego', en: 'Send error and usage reports (no personal data) to improve the game' })}</label><input type="checkbox" id="s_telemetry" ${s.telemetry !== false ? 'checked' : ''}></div>
      <div class="setRow"><span>${t('set.reset')}</span><button class="btn sm" id="s_reset" style="color:var(--bad)">${t('set.reset')}</button></div>
      <div class="acts"><button class="btn pri" id="s_ok">${t('close')}</button></div>`);
    const apply = () => S.applySettings();
    ['music', 'sfx', 'amb'].forEach((k) => (b.querySelector('#s_' + k).oninput = (e) => { NX.profile.setting(k, +e.target.value); apply(); if (k === 'sfx') NX.audio.play('snap'); }));
    ['muted', 'motion', 'contrast'].forEach((k) => (b.querySelector('#s_' + k).onchange = (e) => { NX.profile.setting(k, e.target.checked); apply(); }));
    b.querySelector('#s_text').onchange = (e) => { NX.profile.setting('text', +e.target.value); apply(); };
    b.querySelector('#s_theme').onchange = (e) => { NX.profile.setting('theme', e.target.value); apply(); };
    b.querySelector('#s_lang').onchange = (e) => { NX.profile.setting('lang', e.target.value); NX.i18n.set(e.target.value); NX.push && NX.push.refresh(); ui.closeModal(); if (!NX.game.active) ui.go(ui.cur || 'menu', null, { instant: true }); };
    b.querySelector('#s_name').onchange = (e) => { const P2 = NX.profile.get(); P2.name = NX.backend.moderate(e.target.value).replace(/•/g, '').trim().slice(0, 24); NX.profile.save(); NX.backend.pushCard(); };
    b.querySelector('#s_full').onclick = S.fullscreen;
    b.querySelector('#s_tut').onclick = () => { NX.game.replayTutorial(); ui.toast(L({ es: 'El tutorial aparecerá en tu próxima partida.', en: 'The tutorial will appear in your next game.' })); };
    const gg = b.querySelector('#s_google'); if (gg) gg.onclick = () => NX.shell.googleSignIn(gg);
    const so = b.querySelector('#s_out'); if (so) so.onclick = () => NX.backend.signOut();
    b.querySelector('#s_reset').onclick = async () => { if (await ui.confirm(t('set.resetQ'), t('set.resetD'), t('set.reset'))) { NX.profile.reset(); location.reload(); } };
    b.querySelector('#s_ok').onclick = ui.closeModal;
    b.querySelector('#s_telemetry').onchange = (e) => NX.profile.setting('telemetry', e.target.checked);
    pushSettings(b.querySelector('#s_push'));
  };
  /* bloque «Avisos» de Ajustes: activar, elegir qué avisos y probar */
  async function pushSettings(box) {
    const Pu = NX.push; if (!box || !Pu) return;
    const st = await Pu.state(), pr = Pu.prefs();
    if (st === 'unsupported') { box.innerHTML = `<p class="muted set-note">${esc(Pu.errText('unsupported'))}</p>`; return; }
    if (!NX.backend.sb()) { box.innerHTML = `<p class="muted set-note">${esc(Pu.errText('auth'))}</p>`; return; }
    if (st === 'denied') { box.innerHTML = `<p class="muted set-note">${esc(Pu.errText('denied'))}</p>`; return; }
    const row = (k, label) => `<div class="setRow"><label for="sp_${k}">${label}</label><input type="checkbox" id="sp_${k}" data-pp="${k}" ${pr[k] ? 'checked' : ''} ${st === 'on' ? '' : 'disabled'}></div>`;
    box.innerHTML = `<div class="setRow"><span>${st === 'on' ? L({ es: 'Los avisos están activados en este dispositivo.', en: 'Notifications are on for this device.' }) : L({ es: 'Te avisamos de invitaciones, del desafío diario y del final de cada evento.', en: 'Get notified about invitations, the daily challenge and when an event is ending.' })}</span>
        <span class="row" style="gap:6px;flex-wrap:nowrap">${st === 'on' ? `<button class="btn sm" id="sp_test">${L({ es: 'Probar', en: 'Test' })}</button><button class="btn sm" id="sp_off">${L({ es: 'Desactivar', en: 'Turn off' })}</button>` : `<button class="btn sm pri" id="sp_on">${L({ es: 'Activar avisos', en: 'Turn on' })}</button>`}</span></div>
      ${row('invites', L({ es: 'Cuando un amigo te invita a una sala', en: 'When a friend invites you to a room' }))}
      ${row('daily', L({ es: 'Recordatorio del desafío diario (a las 19:00, si aún no lo has hecho)', en: 'Daily challenge reminder (at 7 pm, if you have not played it yet)' }))}
      ${row('event', L({ es: 'Cuando quedan 2 días de evento', en: 'When an event has 2 days left' }))}`;
    const on = box.querySelector('#sp_on'), off = box.querySelector('#sp_off'), test = box.querySelector('#sp_test');
    if (on) on.onclick = async () => { on.disabled = true; try { await Pu.enable(); ui.toast(L({ es: 'Avisos activados.', en: 'Notifications on.' }), 'gold'); } catch (e) { ui.toast(Pu.errText(e)); } pushSettings(box); };
    if (off) off.onclick = async () => { await Pu.disable().catch(() => {}); pushSettings(box); };
    if (test) test.onclick = async () => { test.disabled = true; try { const r = await Pu.test(); ui.toast(r && r.sent ? L({ es: 'Aviso de prueba enviado.', en: 'Test notification sent.' }) : L({ es: 'No se pudo entregar el aviso de prueba.', en: 'The test notification could not be delivered.' })); } catch (e) { ui.toast(Pu.errText(e)); } test.disabled = false; };
    box.querySelectorAll('[data-pp]').forEach((x) => (x.onchange = () => Pu.setPref(x.dataset.pp, x.checked)));
  }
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
