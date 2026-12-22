'use strict';
/* NEXO · núcleo de interfaz: navegación entre pantallas, modales, avisos, inspección de imágenes y utilidades de render */
(function () {
  const { $, esc } = NX;
  const ui = (NX.ui = { cur: null, screens: {}, stack: [] });
  const I = (n) => NX.brand.icon(n);
  ui.I = I;

  /* ---------- pantallas ---------- */
  ui.register = (id, def) => { ui.screens[id] = def; };
  ui.go = async function (id, arg, opts = {}) {
    const def = ui.screens[id]; if (!def) return;
    if (ui._going) { ui._next = [id, arg, { ...opts, instant: true }]; return; } ui._going = true;
    const swap = async () => {
      if (ui.cur && ui.screens[ui.cur] && ui.screens[ui.cur].leave) try { ui.screens[ui.cur].leave(); } catch (e) { console.error(e); }
      const el = $('#v-' + id);
      const same = ui.cur === id && el.classList.contains('on') && opts.instant, keep = same ? el.scrollTop : 0;
      document.querySelectorAll('.screen').forEach((s) => { if (!(same && s === el)) s.classList.remove('on', 'enter', 'leaving'); });
      if (same) el.classList.remove('enter');
      ui.prev = ui.cur; ui.cur = id;
      try { await def.show(el, arg); } catch (e) { console.error(e); ui.toast(String(e.message || e)); }
      el.classList.add('on'); el.scrollTop = keep;
      if (!same) { void el.offsetWidth; el.classList.add('enter'); }
      document.body.dataset.screen = id;
      const hud = $('#hud'); if (hud) { hud.classList.toggle('hide', def.hud === false); if (def.hud !== false && NX.shell) NX.shell.renderHud(); }
      if (NX.shell) NX.shell.tint(id);
      if (!opts.noHash) try { history.replaceState(null, '', '#' + id); } catch (e) {}
      if (def.music) NX.audio.music(typeof def.music === 'function' ? def.music(arg) : def.music);
      if (def.amb !== undefined) NX.audio.ambient(typeof def.amb === 'function' ? def.amb(arg) : def.amb);
      const h = !same && el.querySelector('h1,h2'); if (h) { h.setAttribute('tabindex', '-1'); try { h.focus({ preventScroll: true }); } catch (e) {} }
    };
    try {
      const cur = document.querySelector('.screen.on');
      if (cur && !opts.instant && NX.shell) await NX.shell.wipe(swap); else await swap();
    } finally { ui._going = false; if (ui._next) { const n = ui._next; ui._next = null; ui.go(...n); } }
  };
  ui.top = (title, sub, extra = '') => `<header class="shead"><h1 class="stitle">${esc(title)}</h1>${sub ? `<p class="ssub">${esc(sub)}</p>` : ''}${extra ? `<div class="sextra">${extra}</div>` : ''}</header>`;
  ui.wallet = function () {
    const P = NX.profile.get();
    return `<span class="row" style="gap:16px"><span class="chipv" title="${esc(NX.t('coins'))}">${I('coin')}${NX.fmtNum(P.coins)}</span><span class="chipv rift" title="${esc(NX.t('shards'))}">${I('shard')}${NX.fmtNum(P.shards)}</span><span class="chipv" style="color:#c9b8e0" title="${esc(NX.t('dust'))}">${I('dust')}${NX.fmtNum(P.dust)}</span></span>`;
  };
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]');
    if (g) { e.preventDefault(); ui.go(g.dataset.go, g.dataset.arg); }
  });

  /* ---------- modal ---------- */
  ui.modal = function (html, opts = {}) {
    const m = $('#modal');
    m.innerHTML = `<div class="box orn ${opts.wide ? 'wide' : ''} ${opts.cls || ''}" role="dialog" aria-modal="true">${html}</div>`;
    m.classList.remove('hide');
    m.onclick = (e) => { if (e.target === m && !opts.sticky) ui.closeModal(); };
    const f = m.querySelector('[autofocus]') || m.querySelector('button,input,select'); if (f) setTimeout(() => f.focus(), 30);
    return m.firstElementChild;
  };
  ui.closeModal = () => { const m = $('#modal'); m.classList.add('hide'); m.innerHTML = ''; };
  ui.confirm = (title, text, yes = NX.t('confirm')) => new Promise((res) => {
    const b = ui.modal(`<h2>${esc(title)}</h2><p class="muted">${esc(text)}</p><div class="acts"><button class="btn" id="cNo">${NX.t('cancel')}</button><button class="btn pri" id="cYes">${esc(yes)}</button></div>`);
    b.querySelector('#cNo').onclick = () => { ui.closeModal(); res(false); };
    b.querySelector('#cYes').onclick = () => { ui.closeModal(); res(true); };
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#modal').classList.contains('hide')) ui.closeModal(); });

  /* ---------- avisos ---------- */
  ui.toast = function (msg, cls = '', ms = 3200) {
    const t = document.createElement('div'); t.className = 'toast ' + cls; t.textContent = msg; t.setAttribute('role', 'status');
    $('#toasts').appendChild(t);
    while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove();
    setTimeout(() => t.remove(), ms);
  };

  /* ---------- recompensas en texto ---------- */
  ui.gotText = function (got) {
    return (got || []).map((g) => {
      if (g[0] === 'coins') return `+${g[1]} ${NX.t('coins').toLowerCase()}`;
      if (g[0] === 'shards') return `+${g[1]} ${NX.t('shards').toLowerCase()}`;
      if (g[0] === 'xp') return `+${g[1]} XP`;
      if (g[0] === 'dust') return `+${g[1]} ${NX.t('dust').toLowerCase()}`;
      if (g[0] === 'pack') return `${g[2]}× ${NX.L(NX.packs.TYPES[g[1]].name)}`;
      if (g[0] === 'title') return `${NX.L({ es: 'Título', en: 'Title' })}: ${NX.L(NX.profile.TITLES[g[1]])}`;
      if (g[0] === 'card') return NX.L({ es: 'Nueva ilustración', en: 'New illustration' });
      return '';
    }).filter(Boolean).join(' · ');
  };
  ui.celebrate = function (ach, unlocked) {
    for (const a of ach || []) { if (NX.shell) NX.shell.notify('star', NX.L({ es: 'Logro desbloqueado', en: 'Achievement unlocked' }) + ' · ' + NX.L(a.a.name), ui.gotText(a.got), true); else ui.toast(NX.L(a.a.name)); NX.audio.play('level'); }
    for (const c of unlocked || []) { if (NX.shell) NX.shell.notify('custom', NX.L({ es: 'Nuevo objeto', en: 'New item' }), ui.cosName(c), false); else ui.toast(ui.cosName(c)); }
  };
  ui.cosName = (c) => (c.name ? NX.L(c.name) : c.kind === 'skin' ? NX.L(NX.brand.SKINS[c.key].name) : c.kind === 'table' ? NX.L(TABLE_NAMES[c.key] || { es: c.key, en: c.key }) : c.key);
  const TABLE_NAMES = { mundo: { es: 'Tapete de cada mundo', en: 'Each world’s mat' }, nogal: { es: 'Nogal', en: 'Walnut' }, roble: { es: 'Roble claro', en: 'Light oak' }, fieltro: { es: 'Fieltro verde', en: 'Green felt' }, pizarra: { es: 'Pizarra', en: 'Slate' }, lino: { es: 'Lino', en: 'Linen' }, noche: { es: 'Mármol nocturno', en: 'Night marble' }, terracota: { es: 'Baldosa de terracota', en: 'Terracotta tiles' }, cuero: { es: 'Cuero', en: 'Leather' }, terciopelo: { es: 'Terciopelo', en: 'Velvet' }, astral: { es: 'Tapete astral', en: 'Astral cloth' } };
  ui.TABLE_NAMES = TABLE_NAMES;

  /* ---------- cartas ---------- */
  ui.cardHTML = function (c, opts = {}) {
    const P = NX.profile.get(), own = P.cards[c.id], sil = opts.sil != null ? opts.sil : !own;
    const tag = opts.button ? 'button' : 'div';
    const coll = c.world ? NX.L(NX.world(c.world).name) : c.museum ? NX.L({ es: 'Museo', en: 'Museum' }) : c.styles && c.styles[0] ? NX.L(NX.styles.byId(c.styles[0]) || "") : '';
    return `<${tag} class="card r${c.rar} ${sil ? 'sil' : ''}" data-card="${esc(c.id)}" ${opts.button ? 'type="button"' : ''} aria-label="${esc(sil ? NX.t('album.unknown') : NX.L(c.title))}">
      <div class="art" data-thumb="${esc(c.id)}"></div>
      <div class="cn">${sil ? '· · ·' : esc(NX.L(c.title))}</div>
      <div class="cm"><span>${esc(coll)}</span><i class="gem" title="${esc(NX.t('r' + c.rar))}"></i></div>
      ${own && own.n > 1 && !opts.noCount ? `<span class="own">×${own.n}</span>` : ''}
    </${tag}>`;
  };
  /* rellena perezosamente las miniaturas visibles */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((ents) => {
    for (const e of ents) if (e.isIntersecting) { io.unobserve(e.target); paintThumb(e.target); }
  }, { rootMargin: '200px' }) : null;
  function paintThumb(el) {
    const c = NX.catalog.byId.get(el.dataset.thumb); if (!c) return;
    const [w, h] = thumbSize(el);
    el.appendChild(NX.catalog.thumb(c.src, w, h));
  }
  function thumbSize(el) {
    const w = Math.max(120, Math.round(el.clientWidth * Math.min(2, devicePixelRatio || 1))) || 240, h = Math.round(w * (el.clientHeight / Math.max(1, el.clientWidth) || 1.1));
    return [w, h || w];
  }
  ui.thumbs = function (root) {
    root.querySelectorAll('[data-thumb]').forEach((el) => {
      if (el.firstChild) return;
      const c = NX.catalog.byId.get(el.dataset.thumb), sz = c && thumbSize(el);
      if (sz && NX.catalog.thumbCached(c.src, sz[0], sz[1])) return paintThumb(el);
      io ? io.observe(el) : paintThumb(el);
    });
  };

  /* ---------- inspección a pantalla completa ---------- */
  ui.inspect = async function (src, caption) {
    const d = document.createElement('div'); d.className = 'inspect'; d.tabIndex = -1;
    d.innerHTML = `<span class="loader"></span><button class="ibtn x" aria-label="${NX.t('close')}">${I('x')}</button>${caption ? `<div class="cap">${caption}</div>` : ''}`;
    document.body.appendChild(d); d.focus();
    const close = () => d.remove();
    d.querySelector('.x').onclick = close; d.onkeydown = (e) => { if (e.key === 'Escape') close(); };
    try {
      const img = await NX.catalog.image(src);
      const W = Math.min(img.naturalWidth, 2000), H = Math.round(W / (img.naturalWidth / img.naturalHeight));
      const cv = await NX.catalog.render(src, W, H);
      d.querySelector('.loader').replaceWith(cv);
    } catch (e) { d.querySelector('.loader').replaceWith(Object.assign(document.createElement('p'), { textContent: e.message })); }
  };

  /* ---------- fondo con imagen real a pantalla completa (mundos, mapa) ---------- */
  const BGC = new Map();
  ui.bgImage = async function (host, ref, opts = {}) {
    const W = Math.min(1600, innerWidth * (devicePixelRatio > 1 ? 1.4 : 1)), H = Math.round(W * innerHeight / innerWidth);
    const key = JSON.stringify([ref, opts, Math.round(W), H]), hit = BGC.get(key);
    if (hit) { const cv = NX.canvas(hit.width, hit.height); cv.getContext('2d').drawImage(hit, 0, 0); cv.className = 'bgc'; host.replaceChildren(cv); return; }
    try {
      const cv = await NX.catalog.render(NX.catalog.ref(ref), Math.round(W), H);
      const c = cv.getContext('2d');
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(20,15,28,' + (opts.top ?? 0.35) + ')'); g.addColorStop(0.55, 'rgba(20,15,28,' + (opts.mid ?? 0.55) + ')'); g.addColorStop(1, 'rgba(20,15,28,' + (opts.bot ?? 0.92) + ')');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      if (opts.gray) { c.globalCompositeOperation = 'saturation'; c.fillStyle = 'rgba(128,128,128,' + opts.gray + ')'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; }
      host.replaceChildren(cv);
      BGC.set(key, cv); if (BGC.size > 12) BGC.delete(BGC.keys().next().value);
    } catch (e) {}
  };

  ui.fmtMs = (ms) => NX.fmtTime(ms);
  ui.diffName = (n) => NX.t('diff.' + n);
})();
