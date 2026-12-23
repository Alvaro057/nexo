'use strict';
/* NEXO · capa de videojuego: fondo vivo persistente, HUD superior, pantalla de título, transiciones con esquirlas,
   aparición escalonada, recompensas que vuelan al contador, subida de nivel, notificaciones de logro y
   navegación con flechas / mando. */
(function () {
  const { $, $$, esc } = NX;
  const ui = NX.ui, L = NX.L, t = NX.t, I = (n) => NX.brand.icon(n);
  const sh = (NX.shell = {});
  /* Vesper pintado (imágenes de ChatGPT del usuario). Con un aspecto distinto del original se usa la versión vectorial, que sí cambia de colores. */
  sh.auraColor = (k) => { const a = NX.brand.AURAS[k]; return a === 'prism' ? '#ff7fc8' : a || 'transparent'; };
  sh.vesperFigure = function (P = NX.profile.get(), cls = '') {
    const img = NX.brand.SKIN_IMG[P.equip.skin];
    if (img) return `<img class="vfig ${cls}" src="${img}" alt="Vesper" draggable="false" style="--aura:${sh.auraColor(P.equip.aura)}">`;
    return NX.brand.restorer({ skin: P.equip.skin, stage: NX.profile.stage(), acc: Object.fromEntries(P.equip.acc.map((a) => [a, 1])), aura: P.equip.aura });
  };
  sh.vesperBust = (cls = '') => `<img class="vbust ${cls}" src="assets/art/vesper-busto.webp" alt="Vesper" draggable="false">`;
  const reduced = () => NX.profile.get().settings.motion || matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ======================= fondo vivo ======================= */
  const TINT = { menu: [99, 226, 212], title: [99, 226, 212], map: [140, 110, 230], world: [212, 176, 114], free: [99, 226, 212], album: [184, 140, 255], packs: [242, 196, 90], museum: [212, 176, 114], custom: [99, 226, 212], chal: [255, 138, 92], multi: [111, 179, 255] };
  let bg = null;
  sh.initBg = function () {
    const cv = $('#bgfx'); if (!cv) return;
    const c = cv.getContext('2d'), r = NX.rng(11);
    const S = { cv, c, tint: [99, 226, 212], target: [99, 226, 212], motes: [], shards: [], last: 0, run: true };
    const fit = () => { const d = Math.min(1.5, devicePixelRatio || 1); cv.width = Math.round(innerWidth * d); cv.height = Math.round(innerHeight * d); S.d = d; };
    fit(); addEventListener('resize', fit);
    for (let i = 0; i < 90; i++) S.motes.push({ x: r(), y: r(), v: 0.00015 + r() * 0.0005, s: 0.5 + r() * 1.8, p: r() * 6.28 });
    for (let i = 0; i < 12; i++) S.shards.push({ x: r(), y: r(), s: 8 + r() * 26, a: r() * 6.28, va: (r() - 0.5) * 0.006, p: r() * 6.28, z: 0.3 + r() * 0.7 });
    S.blobs = [[0.15, 0.25, 0.55], [0.85, 0.7, 0.6], [0.6, 0.1, 0.4]];
    bg = S;
    const frame = (now) => {
      requestAnimationFrame(frame);
      if (document.hidden || (NX.game && NX.game.active)) return;
      if (now - S.last < 33) return; // ~30 fps
      S.last = now;
      const W = cv.width, H = cv.height, tt = now / 1000, red = reduced();
      for (let k = 0; k < 3; k++) S.tint[k] += (S.target[k] - S.tint[k]) * 0.05;
      const [tr, tg, tb] = S.tint.map(Math.round);
      c.fillStyle = '#120d19'; c.fillRect(0, 0, W, H);
      S.blobs.forEach(([bx, by, rad], i) => {
        const x = (bx + (red ? 0 : Math.sin(tt * 0.07 + i * 2) * 0.05)) * W, y = (by + (red ? 0 : Math.cos(tt * 0.06 + i) * 0.05)) * H, R = rad * Math.max(W, H);
        const g = c.createRadialGradient(x, y, 0, x, y, R);
        const col = i === 1 ? `${tr},${tg},${tb}` : i === 0 ? '120,80,190' : '212,176,114';
        g.addColorStop(0, `rgba(${col},${i === 1 ? 0.16 : 0.12})`); g.addColorStop(1, `rgba(${col},0)`);
        c.fillStyle = g; c.fillRect(0, 0, W, H);
      });
      for (const m of S.motes) {
        if (!red) { m.y -= m.v; if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); } }
        c.fillStyle = `rgba(243,220,164,${0.15 + 0.25 * Math.sin(tt * 1.2 + m.p) ** 2})`;
        c.beginPath(); c.arc((m.x + Math.sin(tt * 0.3 + m.p) * 0.004) * W, m.y * H, m.s * S.d, 0, 6.283); c.fill();
      }
      for (const s of S.shards) {
        if (!red) s.a += s.va;
        const x = s.x * W, y = s.y * H + Math.sin(tt * 0.5 + s.p) * 12 * S.d, z = s.s * S.d;
        c.save(); c.translate(x, y); c.rotate(s.a); c.globalAlpha = 0.25 + s.z * 0.4;
        c.fillStyle = `rgba(${tr},${tg},${tb},.08)`; c.strokeStyle = `rgba(${tr},${tg},${tb},.6)`; c.lineWidth = S.d;
        c.beginPath(); c.moveTo(0, -z); c.lineTo(z * 0.55, -z * 0.1); c.lineTo(z * 0.2, z); c.lineTo(-z * 0.5, z * 0.3); c.closePath(); c.fill(); c.stroke();
        c.restore();
      }
      c.globalAlpha = 1;
      const v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
    };
    requestAnimationFrame(frame);
  };
  sh.tint = (id) => { if (bg) bg.target = (TINT[id] || TINT.menu).slice(); };

  /* ======================= HUD superior ======================= */
  const BACK = { map: 'menu', world: 'map' };
  const NAMES = { map: 'menu.campaign', world: 'menu.campaign', free: 'menu.free', album: 'menu.album', packs: 'menu.packs', museum: 'menu.museum', custom: 'menu.custom', chal: 'menu.challenges', multi: 'menu.multi', pass: 'menu.pass' };
  /* ---------- cuenta: acceso con Google bien visible para invitados ---------- */
  sh.GLOGO = '<svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true" style="vertical-align:-3px;margin-right:6px"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  sh.isGuest = () => { const B = NX.backend; return !!B.canLogin && !(B.kind === 'supabase' && !B.anonymous); };
  sh.googleSignIn = async (btn) => {
    if (btn) btn.disabled = true;
    try { if (NX.backend.flush) await NX.backend.flush(); await NX.backend.signInGoogle(); }
    catch (e) { if (btn) btn.disabled = false; ui.toast(L({ es: 'No se pudo abrir Google: ', en: 'Could not open Google: ' }) + String(e.message || e)); }
  };
  sh.renderHud = function () {
    const h = $('#hud'); if (!h) return;
    const P = NX.profile.get(), li = NX.profile.levelInfo(), id = ui.cur, packs = Object.values(P.packs).reduce((a, b) => a + b, 0) + (NX.gacha ? NX.gacha.wishes() : 0);
    const back = id && id !== 'menu' && id !== 'title';
    h.innerHTML = `<div class="hl">${back ? `<button class="hbtn back" id="hBack" aria-label="${esc(t('back'))}">${I('back')}<kbd>Esc</kbd></button><span class="crumb">${esc(id === 'world' && NX.screens.curWorld && NX.screens.curWorld.event ? NX.L({ es: 'Evento', en: 'Event' }) : t(NAMES[id] || 'menu.campaign'))}</span>` : ''}</div>
      <div class="hr">
        <button class="lvl" id="hLvl" title="${esc(L(li.rank))}"><span class="hav">${ui.avatar(P.equip)}</span><span class="badge rk">${NX.brand.rankImg(li.L)}<b>${li.L}</b></span><span class="who"><b>${esc(P.name || L({ es: 'Restaurador', en: 'Restorer' }))}</b><i><em style="width:${(li.pct * 100).toFixed(1)}%"></em></i><small>${esc(L(li.rank))}</small></span></button>
        <span class="cur" data-cur="coins" title="${esc(t('coins'))}">${I('coin')}<b>${NX.fmtNum(P.coins)}</b></span>
        <span class="cur rift" data-cur="shards" title="${esc(t('shards'))}">${I('shard')}<b>${NX.fmtNum(P.shards)}</b></span>
        <span class="cur dust" data-cur="dust" title="${esc(t('dust'))}">${I('dust')}<b>${NX.fmtNum(P.dust)}</b></span>
        ${sh.isGuest() ? `<button class="gpill" id="hGoogle" title="${esc(L({ es: 'Guarda tu progreso con tu cuenta de Google', en: 'Save your progress with your Google account' }))}">${sh.GLOGO}<span>${L({ es: 'Guardar progreso', en: 'Save progress' })}</span></button>` : ''}
        <button class="hbtn" id="hPacks" aria-label="${esc(t('menu.packs'))}">${I('packs')}${packs ? `<span class="dot">${packs}</span>` : ''}</button>
        <button class="hbtn" id="hSet" aria-label="${esc(t('menu.settings'))}">${I('settings')}</button>
      </div>`;
    const b = $('#hBack'); if (b) b.onclick = sh.back;
    $('#hLvl').onclick = () => sh.pathView();
    $('#hPacks').onclick = () => ui.go('packs');
    $('#hSet').onclick = () => NX.screens.settings();
    const hg = $('#hGoogle'); if (hg) hg.onclick = () => sh.googleSignIn(hg);
    shown = { coins: P.coins, shards: P.shards, dust: P.dust };
  };
  let shown = {};
  sh.back = () => { if (!$('#modal').classList.contains('hide')) return ui.closeModal(); const to = ui.cur === 'world' && NX.screens.curWorld && NX.screens.curWorld.event ? 'menu' : BACK[ui.cur] || 'menu'; ui.go(to); };
  /* el HUD sigue los cambios del perfil con un contador animado */
  NX.profile.on(NX.debounce(() => { if (!$('#hud')) return; const P = NX.profile.get(); let changed = false; for (const k of ['coins', 'shards', 'dust']) if (P[k] !== shown[k]) { countTo(k, P[k]); changed = true; } if (!changed) sh.renderHud(); }, 120));
  function countTo(k, to) {
    const el = $(`#hud [data-cur="${k}"]`); if (!el) return;
    const b = el.querySelector('b'), from = shown[k] || 0; shown[k] = to;
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add(to > from ? 'bump' : 'spend');
    const t0 = performance.now(), dur = reduced() ? 1 : 700;
    const step = (now) => { const p = Math.min(1, (now - t0) / dur), e = 1 - (1 - p) ** 3; b.textContent = NX.fmtNum(Math.round(from + (to - from) * e)); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  /* ======================= monedas que vuelan ======================= */
  sh.fly = function (kind, amount, from) {
    if (!amount || reduced()) return;
    const target = $(`#hud [data-cur="${kind}"]`); if (!target) return;
    const tr = target.getBoundingClientRect(), fr = from ? from.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    const n = Math.min(14, 4 + Math.floor(Math.log2(amount + 1)));
    for (let i = 0; i < n; i++) {
      const d = document.createElement('div'); d.className = 'flyer ' + kind; d.innerHTML = I(kind === 'coins' ? 'coin' : kind === 'shards' ? 'shard' : 'dust');
      const x0 = fr.left + fr.width / 2 + (Math.random() - 0.5) * 80, y0 = fr.top + fr.height / 2 + (Math.random() - 0.5) * 40;
      d.style.left = x0 + 'px'; d.style.top = y0 + 'px';
      document.body.appendChild(d);
      const dx = tr.left + tr.width / 2 - x0, dy = tr.top + tr.height / 2 - y0, delay = i * 45;
      d.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 }, { transform: `translate(calc(-50% + ${(Math.random() - 0.5) * 120}px), calc(-50% - ${40 + Math.random() * 60}px)) scale(1.1)`, opacity: 1, offset: 0.35 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.6)`, opacity: 0.9 }], { duration: 800, delay, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }).onfinish = () => { d.remove(); if (i % 3 === 0) NX.audio.play('coin'); };
    }
  };
  sh.flyGot = function (got, from) { for (const g of got || []) if (['coins', 'shards', 'dust'].includes(g[0])) sh.fly(g[0], g[1], from); };

  /* ======================= subida de nivel y logros ======================= */
  sh.levelUp = function (lv, got, items) {
    return new Promise((res) => {
      const d = document.createElement('div'); d.className = 'lvup';
      d.innerHTML = `<div class="rays"></div><div class="in"><small>${esc(L({ es: '¡Subes de nivel!', en: 'Level up!' }))}</small><div class="num em"><img src="assets/art/emblema-nivel.webp" alt=""><b>${lv}</b></div><h2 class="rkh">${NX.brand.rankImg(lv, 'rankimg sm')}${esc(L(NX.profile.rank(lv)))}</h2><p>${esc(ui.gotText(got))}</p>${items && items.length ? `<div class="lv-prizes">${items.map(sh.prizeHtml).join('')}</div>` : ''}<span class="tap">${esc(L({ es: 'Toca para continuar', en: 'Tap to continue' }))}</span></div>`;
      document.body.appendChild(d); sh.paintPrizes(d); NX.audio.play('level'); setTimeout(() => NX.audio.play('restore'), 250);
      const close = () => { d.classList.add('out'); setTimeout(() => { d.remove(); res(); }, 350); window.removeEventListener('keydown', k); };
      const k = (e) => { if (['Enter', ' ', 'Escape'].includes(e.key)) { e.preventDefault(); close(); } };
      setTimeout(() => { d.onclick = close; window.addEventListener('keydown', k); }, 600);
    });
  };
  /* vista previa pequeña de un premio del camino (cosmético o título) */
  sh.prizeHtml = function (id) {
    if (id.startsWith('title:')) return `<span class="pz pz-title"><span class="pzs"><img src="assets/art/emblema-logro.webp" alt=""></span><b>${esc(L(NX.profile.TITLES[id]))}</b><small>${esc(L({ es: 'Título', en: 'Title' }))}</small></span>`;
    const c = NX.profile.COSMETICS.find((x) => x.id === id); if (!c) return '';
    let sw = '';
    if (c.kind === 'table') sw = `<canvas data-mesa="${c.key}" width="96" height="96"></canvas>`;
    else if (c.kind === 'fx') sw = `<canvas data-fxp="${c.key}" width="96" height="96"></canvas>`;
    else if (c.kind === 'frame') sw = `<i class="pzf" style="--fr:${NX.ui.FRAME_COL[c.key] || '#a0703a'}"></i>`;
    else if (c.kind === 'aura') { const a = NX.brand.AURAS[c.key]; sw = `<i class="pza" style="background:${a === 'prism' ? 'conic-gradient(#ff7fc8,#ffe08a,#63e2d4,#b88cff,#ff7fc8)' : a};box-shadow:0 0 18px ${a}"></i>`; }
    const kind = { table: { es: 'Mesa', en: 'Table' }, fx: { es: 'Efecto de unión', en: 'Join effect' }, frame: { es: 'Marco', en: 'Frame' }, aura: { es: 'Aura', en: 'Aura' } }[c.kind] || { es: '', en: '' };
    return `<span class="pz pz-${c.kind}"><span class="pzs">${sw}</span><b>${esc(NX.ui.cosName(c))}</b><small>${esc(L(kind))}</small></span>`;
  };
  sh.paintPrizes = function (root) {
    root.querySelectorAll('canvas[data-mesa]').forEach((cv, i) => setTimeout(() => NX.mesas.preview(cv, cv.dataset.mesa), 20 * i));
    root.querySelectorAll('canvas[data-fxp]').forEach((cv) => NX.ui.fxPreview(cv, cv.dataset.fxp));
  };
  /* Camino del restaurador: todos los premios del nivel 2 al 60, con los ya conseguidos marcados */
  sh.pathView = function () {
    const li = NX.profile.levelInfo(), P = NX.profile.get(), rows = NX.profile.path();
    const rwTxt = (rw) => {
      const w = Object.entries(rw.packs || {}).reduce((a, [k, n]) => a + ((NX.gacha && NX.gacha.WISH[k]) || 1) * n, 0);
      return `<span class="pr-w">${NX.brand.icon('star')}${w}</span>${rw.shards ? `<span class="pr-s">${NX.brand.icon('shard')}${rw.shards}</span>` : ''}`;
    };
    const nextBig = rows.find((r) => r.l > li.L && r.items.length);
    const b = ui.modal(`<div class="pathv">
      <header class="pv-h"><div class="pv-lv">${NX.brand.rankImg(li.L, 'rankimg')}<b>${li.L}</b></div>
        <div class="sp"><small class="eyebrow">${esc(L({ es: 'Camino del restaurador', en: 'Restorer’s path' }))}</small><h2>${esc(L(li.rank))}</h2>
        <div class="bar"><i style="width:${Math.min(100, li.pct * 100)}%"></i></div>
        <small class="muted">${li.L >= NX.profile.PATH_MAX ? esc(L({ es: 'Camino completado. Cada nivel más sigue dando destellos.', en: 'Path complete. Every extra level still gives wishes.' })) : `${NX.fmtNum(li.cur)} / ${NX.fmtNum(li.need)} XP${nextBig ? ' · ' + esc(L({ es: 'Próximo gran premio: nivel ', en: 'Next big prize: level ' })) + nextBig.l : ''}`}</small></div>
        <button class="btn ghost sm" id="pvClose" aria-label="${esc(L({ es: 'Cerrar', en: 'Close' }))}">${NX.brand.icon('x')}</button></header>
      <div class="pv-track" tabindex="0" aria-label="${esc(L({ es: 'Premios por nivel', en: 'Rewards by level' }))}">${rows.map((r) => `<div class="pv-n ${r.l <= li.L ? 'done' : ''} ${r.l === li.L + 1 ? 'next' : ''} ${r.items.length ? 'big' : ''}" data-l="${r.l}">
        <span class="pv-num">${r.l}</span>${r.items.length ? `<div class="pv-its">${r.items.map(sh.prizeHtml).join('')}</div>` : ''}<span class="pv-rw">${rwTxt(r.rw)}</span>${r.l <= li.L ? `<span class="pv-ok">${NX.brand.icon('star')}</span>` : ''}</div>`).join('')}</div>
      <p class="muted pv-foot">${esc(L({ es: 'Los premios se guardan solos al subir de nivel. Los títulos y objetos se equipan en Personalizar.', en: 'Rewards are added automatically when you level up. Equip titles and items in Customize.' }))}</p>
      <div class="acts"><button class="btn" data-go="custom" id="pvCustom">${esc(NX.t('menu.custom'))}</button><button class="btn pri" id="pvProfile">${esc(L({ es: 'Ver mi perfil', en: 'View my profile' }))}</button></div></div>`, { wide: true, cls: 'pv-box' });
    b.querySelector('#pvClose').onclick = ui.closeModal;
    b.querySelector('#pvCustom').addEventListener('click', ui.closeModal);
    b.querySelector('#pvProfile').onclick = () => { ui.closeModal(); ui.go('multi', 'profile'); };
    sh.paintPrizes(b);
    const tr = b.querySelector('.pv-track'), cur = tr.querySelector('.next') || tr.querySelector('.pv-n:last-child');
    if (cur) tr.scrollLeft = cur.offsetLeft - tr.clientWidth / 2 + cur.offsetWidth / 2;
    tr.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { tr.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    return b;
  };
  sh.notify = function (icon, title, sub, gold) {
    const box = $('#notes'); if (!box) return;
    const n = document.createElement('div'); n.className = 'note' + (gold ? ' gold' : ''); n.setAttribute('role', 'status');
    n.innerHTML = `<span class="ic${icon === 'star' ? ' emb' : ''}">${icon === 'star' ? '<img src="assets/art/emblema-logro.webp" alt="">' : I(icon)}</span><span><b>${esc(title)}</b><small>${esc(sub || '')}</small></span>`;
    box.appendChild(n); while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => n.classList.add('out'), 4200); setTimeout(() => n.remove(), 4700);
  };

  /* ======================= transición con esquirlas ======================= */
  sh.wipe = async function (fn) {
    const w = $('#wipe');
    if (!w || reduced()) { await fn(); return; }
    NX.audio.play('whoosh');
    w.classList.remove('out'); w.classList.add('in');
    await NX.sleep(300);
    await fn();
    w.classList.remove('in'); w.classList.add('out');
    setTimeout(() => w.classList.remove('out'), 450);
  };

  /* ======================= pantalla de título ======================= */
  ui.register('title', {
    music: 'menu', amb: 'santuario', hud: false,
    show(el) {
      const P = NX.profile.get();
      // con el aspecto de serie, la ilustración completa; con otro, el santuario vacío y Vesper con su aspecto equipado delante
      const skinImg = P.equip.skin !== 'indigo' && NX.brand.SKIN_IMG[P.equip.skin];
      el.innerHTML = `<div class="tt-bg"><img src="${skinImg ? 'assets/art/fondo-titulo.jpg' : 'assets/art/vesper-heroe.jpg'}" alt="" draggable="false"></div>${skinImg ? `<img class="tt-skin" src="${skinImg}" alt="Vesper" draggable="false">` : ''}
        <div class="tt-center"><div class="tt-logo">${NX.brand.logo()}</div>
        <button class="tt-press" id="ttGo">${esc(L({ es: 'Pulsa cualquier tecla para empezar', en: 'Press any key to start' }))}</button>
        <p class="tt-sub">${esc(L({ es: 'Un multiverso roto. Millones de piezas. Un solo Restaurador.', en: 'A broken multiverse. Millions of pieces. One Restorer.' }))}</p></div>
        <div class="tt-foot">© NEXO · ${esc(L({ es: 'Obras y fotografías reales de dominio público', en: 'Real public-domain artworks and photographs' }))}</div>`;
      el.insertAdjacentHTML('afterbegin', '<div class="tt-veil"></div><div class="tt-flare"></div>');
      // la secuencia de entrada empieza cuando la ilustración está decodificada (nunca aparece «de golpe»)
      const im = el.querySelector('.tt-bg img'); let started = false;
      const start = () => { if (started) return; started = true; el.classList.add('ready'); };
      (im.decode ? im.decode() : Promise.resolve()).then(start, start); setTimeout(start, 1800);
      let gone = false;
      const go = (e) => {
        if (ui.cur !== 'title') { window.removeEventListener('keydown', go); el.removeEventListener('pointerdown', go); return; }
        if (gone || (e && e.key && ['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key))) return;
        // primera pulsación durante la intro: la completa al instante; la siguiente entra al menú
        if (!el.classList.contains('done') && (Date.now() - t0) < 2600) { start(); el.classList.add('done'); return; }
        gone = true; window.removeEventListener('keydown', go); el.removeEventListener('pointerdown', go);
        NX.audio.unlock(); NX.audio.play('start');
        el.classList.add('leaving');
        setTimeout(() => ui.go('menu'), 550);
      };
      const t0 = Date.now(); setTimeout(() => el.classList.add('done'), 3400);
      setTimeout(() => { if (ui.cur === 'title' && !gone) { window.addEventListener('keydown', go); el.addEventListener('pointerdown', go); } }, 300);
      sh._titleGo = go;
    },
  });

  /* ======================= navegación con flechas y mando ======================= */
  const focusables = () => {
    if (!$('#modal').classList.contains('hide')) return $$('#modal button:not([disabled]),#modal input,#modal select,#modal a[href]');
    const scr = $('.screen.on'); if (!scr) return [];
    return [...scr.querySelectorAll('button:not([disabled]),a[href],input,select,[tabindex="0"]'), ...$$('#hud button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight + 400 && getComputedStyle(e).visibility !== 'hidden'; });
  };
  function move(dir) {
    const list = focusables(); if (!list.length) return;
    const cur = document.activeElement && list.includes(document.activeElement) ? document.activeElement : null;
    if (!cur) { (list.find((e) => e.classList.contains('lead') || e.classList.contains('hero-tile')) || list[0]).focus(); return; }
    const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, bs = Infinity;
    for (const e of list) {
      if (e === cur) continue;
      const b = e.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2, dx = bx - ax, dy = by - ay;
      const main = dir === 'left' ? -dx : dir === 'right' ? dx : dir === 'up' ? -dy : dy, side = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx);
      if (main <= 4) continue;
      const s = main + side * 2.2;
      if (s < bs) { bs = s; best = e; }
    }
    if (best) { best.focus({ preventScroll: false }); best.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' }); NX.audio.play('hover'); }
  }
  window.addEventListener('keydown', (e) => {
    if (NX.game && NX.game.active) return;
    if ($('#cine').classList.contains('on') || $('#dlg').classList.contains('on') || $('#opening').classList.contains('on') || document.querySelector('.lvup')) return;
    const tag = document.activeElement && document.activeElement.tagName;
    if (/INPUT|TEXTAREA|SELECT/.test(tag) && !['Escape'].includes(e.key)) return;
    const k = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key];
    if (k) { e.preventDefault(); move(k); return; }
    if (e.key === 'Escape' && $('#modal').classList.contains('hide') && ui.cur && ui.cur !== 'menu' && ui.cur !== 'title') { e.preventDefault(); sh.back(); }
  });
  /* mando: cruceta/stick = flechas · A = aceptar · B = atrás · Start = menú */
  let pad = null, padPrev = {};
  addEventListener('gamepadconnected', () => { document.documentElement.dataset.pad = '1'; if (!pad) { pad = true; requestAnimationFrame(pollPad); } ui.toast(L({ es: 'Mando conectado', en: 'Controller connected' })); });
  addEventListener('gamepaddisconnected', () => { document.documentElement.dataset.pad = ''; });
  function pollPad() {
    const gp = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean);
    if (!gp) { pad = null; return; }
    const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, B = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
    const st = { up: B(12) || ay < -0.6, down: B(13) || ay > 0.6, left: B(14) || ax < -0.6, right: B(15) || ax > 0.6, a: B(0), b: B(1), start: B(9) };
    const now = performance.now();
    for (const d of ['up', 'down', 'left', 'right']) if (st[d] && (!padPrev[d] || now - padPrev[d + 't'] > 220)) { padPrev[d + 't'] = now; if (!(NX.game && NX.game.active)) move(d); }
    if (st.a && !padPrev.a) { if (ui.cur === 'title' && sh._titleGo) sh._titleGo(); else if (document.activeElement && document.activeElement.click) document.activeElement.click(); }
    if (st.b && !padPrev.b) { if (!(NX.game && NX.game.active)) sh.back(); }
    if (st.start && !padPrev.start && ui.cur === 'title' && sh._titleGo) sh._titleGo();
    for (const k of ['up', 'down', 'left', 'right', 'a', 'b', 'start']) padPrev[k] = st[k] ? padPrev[k] || now : 0;
    requestAnimationFrame(pollPad);
  }

  /* ======================= tacto de botones ======================= */
  let lastHover = 0;
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return; // en tabletas el «pasar por encima» no existe: sin sonido doble
    const b = e.target.closest('.tile,.btn,.mi,.hbtn,.wnode,.pack,.card[data-card],.pickc');
    if (!b || b.contains(e.relatedTarget)) return;
    const now = performance.now(); if (now - lastHover > 70) { lastHover = now; NX.audio.play('hover'); }
  });
  document.addEventListener('pointerdown', (e) => { if (e.target.closest('.tile,.btn,.hbtn')) NX.audio.play('ui'); });
  /* inclinación 3D de los mosaicos del menú */
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return; // con el dedo, la inclinación se quedaba torcida
    const tl = e.target.closest && e.target.closest('.tile'); if (!tl || reduced()) return;
    const r = tl.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    tl.style.setProperty('--rx', (-y * 7).toFixed(2) + 'deg'); tl.style.setProperty('--ry', (x * 9).toFixed(2) + 'deg'); tl.style.setProperty('--mx', ((x + 0.5) * 100).toFixed(1) + '%'); tl.style.setProperty('--my', ((y + 0.5) * 100).toFixed(1) + '%');
  });
  document.addEventListener('pointerout', (e) => { const tl = e.target.closest && e.target.closest('.tile'); if (tl && !tl.contains(e.relatedTarget)) { tl.style.removeProperty('--rx'); tl.style.removeProperty('--ry'); } });
})();
