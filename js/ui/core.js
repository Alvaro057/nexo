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
      if (ui.cur !== id && NX.story && NX.story.closeDialogue) NX.story.closeDialogue(); // una conversación no sigue en la pantalla siguiente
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
      if (g[0] === 'pack') { const w = ((NX.gacha && NX.gacha.WISH[g[1]]) || 1) * g[2]; return `+${w} ${NX.L(w === 1 ? { es: 'destello', en: 'wish' } : { es: 'destellos', en: 'wishes' })}`; }
      if (g[0] === 'wish') return `+${g[1]} ${NX.L(g[1] === 1 ? { es: 'destello', en: 'wish' } : { es: 'destellos', en: 'wishes' })}`;
      if (g[0] === 'title') return `${NX.L({ es: 'Título', en: 'Title' })}: ${NX.L(NX.profile.TITLES[g[1]])}`;
      if (g[0] === 'card') return NX.L({ es: 'Nueva ilustración', en: 'New illustration' });
      if (g[0] === 'cos') { const c = NX.profile.COSMETICS.find((x) => x.id === g[1]); return c ? ui.cosName(c) : ''; }
      return '';
    }).filter(Boolean).join(' · ');
  };
  ui.celebrate = function (ach, unlocked) {
    for (const a of ach || []) { if (NX.shell) NX.shell.notify('star', NX.L({ es: 'Logro desbloqueado', en: 'Achievement unlocked' }) + ' · ' + NX.L(a.a.name), ui.gotText(a.got), true); else ui.toast(NX.L(a.a.name)); NX.audio.play('level'); }
    for (const c of unlocked || []) { if (NX.shell) NX.shell.notify('custom', NX.L({ es: 'Nuevo objeto', en: 'New item' }), ui.cosName(c), false); else ui.toast(ui.cosName(c)); }
  };
  ui.cosName = (c) => (c.name ? NX.L(c.name) : c.kind === 'skin' ? NX.L(NX.brand.SKINS[c.key].name) : c.kind === 'table' ? NX.L(TABLE_NAMES[c.key] || { es: c.key, en: c.key }) : c.key);
  const TABLE_NAMES = { mundo: { es: 'Tapete de cada mundo', en: 'Each world’s mat' }, nogal: { es: 'Nogal', en: 'Walnut' }, roble: { es: 'Roble claro', en: 'Light oak' }, fieltro: { es: 'Fieltro verde', en: 'Green felt' }, pizarra: { es: 'Pizarra', en: 'Slate' }, lino: { es: 'Lino', en: 'Linen' }, noche: { es: 'Mármol nocturno', en: 'Night marble' }, terracota: { es: 'Baldosa de terracota', en: 'Terracotta tiles' }, cuero: { es: 'Cuero', en: 'Leather' }, terciopelo: { es: 'Terciopelo', en: 'Velvet' }, astral: { es: 'Tapete astral', en: 'Astral cloth' }, glaciar: { es: 'Pizarra glaciar', en: 'Glacier slate' }, arenisca: { es: 'Arenisca de Akharet', en: 'Akharet sandstone' }, neon: { es: 'Neón nocturno', en: 'Night neon' }, abisal: { es: 'Fieltro abisal', en: 'Abyssal felt' }, vacio: { es: 'Terciopelo del Vacío', en: 'Void velvet' }, nevado: { es: 'Lino nevado', en: 'Snowy linen' }, mar: { es: 'Fieltro marino', en: 'Sea felt' }, cerezo: { es: 'Lino de cerezo', en: 'Cherry linen' }, jade: { es: 'Mármol de jade', en: 'Jade marble' }, dorado: { es: 'Terciopelo dorado', en: 'Golden velvet' } };
  ui.TABLE_NAMES = TABLE_NAMES;
  /* vista previa animada de un efecto de encaje: dos piezas se juntan y salta el efecto, en bucle */
  const FXC = { destello: ['#fff3c4', '#ffd166', '#ffb36b'], ondas: ['#9be7ff', '#d6f6ff'], petalos: ['#ffb7c9', '#ffd1dc', '#ff8fab'], luciernagas: ['#e6ff8a', '#c5ff5a'], nieve: ['#ffffff', '#e4f4ff'], burbujas: ['#bff7ff', '#7ff0e0'], chispas: ['#ffd27a', '#ff8a3c', '#ff5a1f'], estrellas: ['#fff1b8', '#ffd166'], confeti: ['#ff5a7a', '#ffd166', '#63e2d4', '#b88cff', '#7cff8a'] };
  const fxCanvases = new Set(); let fxRaf = 0;
  function fxParts(key, x, y, s) {
    const ex = NX.FX_EXTRA && NX.FX_EXTRA[key]; if (ex) key = ex.like;
    const cols = ex ? ex.cols : FXC[key] || FXC.destello, out = [], n = 14;
    if (key === 'ondas') { for (let i = 0; i < 3; i++) out.push({ ring: 1, x, y, d: i * 0.09, dur: 0.6, c: cols[i % 2] }); return out; }
    if (key !== 'burbujas') out.push({ ring: 1, x, y, d: 0, dur: 0.42, c: cols[0] });
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = 0.3 + Math.random() * 0.5;
      if (key === 'petalos') out.push({ sh: 'petal', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5 - 0.2, g: 0.8, dur: 0.9, c: cols[i % 3] });
      else if (key === 'luciernagas') out.push({ x, y, vx: (Math.random() - 0.5) * 0.5, vy: -0.4 - Math.random() * 0.6, dur: 1.2, r: 0.035, c: cols[i % 2] });
      else if (key === 'nieve') out.push({ x: x + (Math.random() - 0.5) * s * 0.8, y: y - s * 0.3, vx: (Math.random() - 0.5) * 0.3, vy: 0.2 + Math.random() * 0.4, dur: 1.1, r: 0.025 + Math.random() * 0.02, c: cols[i % 2] });
      else if (key === 'burbujas') out.push({ ring: 1, x: x + (Math.random() - 0.5) * s * 0.6, y: y - Math.random() * s * 0.6, d: i * 0.04, dur: 0.7, c: cols[i % 2] });
      else if (key === 'chispas') out.push({ x, y, vx: Math.cos(a) * v * 1.4, vy: -0.5 - Math.random() * 0.9, g: 1.4, dur: 0.7, r: 0.018, c: cols[i % 3] });
      else if (key === 'estrellas') out.push({ sh: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dur: 0.8, r: 0.05, c: cols[i % 2] });
      else if (key === 'confeti') out.push({ sh: 'sq', x, y, vx: Math.cos(a) * v * 1.2, vy: Math.sin(a) * v - 0.6, g: 1.2, dur: 0.9, r: 0.05, c: cols[i % 5] });
      else out.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dur: 0.52, r: 0.03, c: cols[i % 3] });
    }
    return out;
  }
  function fxFrame(now) {
    for (const cv of [...fxCanvases]) {
      if (!document.body.contains(cv)) { fxCanvases.delete(cv); continue; }
      const st = cv._fx, c = cv.getContext('2d'), W = cv.width, H = cv.height, s = Math.min(W, H) * 0.36, cyc = 2.2, t = ((now / 1000) - st.t0) % cyc;
      c.clearRect(0, 0, W, H);
      // dos piezas que se acercan y encajan
      const k = Math.min(1, t / 0.6), e = 1 - Math.pow(1 - k, 3), gap = (1 - e) * s * 0.6, y = H * 0.56;
      // dos piezas de puzle con un paisaje: la izquierda lleva la lengüeta que entra en la derecha
      const paint = (x0) => { const g = c.createLinearGradient(0, y - s / 2, 0, y + s / 2); g.addColorStop(0, '#f3b27a'); g.addColorStop(0.45, '#c86a8a'); g.addColorStop(0.46, '#4a3a6a'); g.addColorStop(1, '#2a2440'); return g; };
      const piece = (x, tab) => {
        const r = s * 0.16; c.beginPath(); c.moveTo(x, y - s / 2); c.lineTo(x + s, y - s / 2);
        if (tab) { c.lineTo(x + s, y - r * 0.7); c.arc(x + s + r * 0.6, y, r, Math.PI * 1.2, Math.PI * 0.8, false); c.lineTo(x + s, y + s / 2); }
        else { c.lineTo(x + s, y + s / 2); }
        c.lineTo(x, y + s / 2);
        if (!tab) { c.lineTo(x, y + r * 0.7); c.arc(x + r * 0.6, y, r, Math.PI * 0.8, Math.PI * 1.2, true); }
        c.closePath(); c.fillStyle = paint(x); c.fill(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.2; c.stroke();
      };
      piece(W / 2 - s - gap, true); piece(W / 2 + gap, false);
      if (t >= 0.6 && !st.fired) { st.fired = true; st.parts = fxParts(st.key, W / 2, y, s); st.tb = t; }
      if (t < 0.6) st.fired = false;
      if (st.fired && st.parts) {
        const tt = t - st.tb, S = s * 1.8;
        for (const p of st.parts) {
          const q = (tt - (p.d || 0)) / p.dur; if (q < 0 || q > 1) continue;
          c.globalAlpha = 1 - q; c.fillStyle = p.c; c.strokeStyle = p.c;
          if (p.ring) { c.lineWidth = S * 0.05 * (1 - q); c.beginPath(); c.arc(p.x, p.y, S * (0.1 + q * 0.55), 0, 6.283); c.stroke(); continue; }
          const ee = 1 - Math.pow(1 - q, 2), x = p.x + p.vx * ee * S, yy = p.y + p.vy * ee * S + (p.g || 0) * q * q * S;
          if (p.sh === 'petal') { c.save(); c.translate(x, yy); c.rotate(q * 6 + p.vx); c.beginPath(); c.ellipse(0, 0, S * 0.06, S * 0.03, 0, 0, 6.283); c.fill(); c.restore(); }
          else if (p.sh === 'sq') { const r = S * p.r; c.fillRect(x - r / 2, yy - r / 2, r, r); }
          else if (p.sh === 'star') { const R = S * p.r * (1 - q * 0.4); c.save(); c.translate(x, yy); c.rotate(q * 3); c.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? R * 0.45 : R, aa = (i * Math.PI) / 5; c.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } c.closePath(); c.fill(); c.restore(); }
          else { c.beginPath(); c.arc(x, yy, S * p.r * (1 - q * 0.5), 0, 6.283); c.fill(); }
        }
        c.globalAlpha = 1;
      }
    }
    fxRaf = fxCanvases.size ? requestAnimationFrame(fxFrame) : 0;
  }
  ui.fxPreview = function (cv, key) {
    cv._fx = { key, t0: performance.now() / 1000 - Math.random() * 1.5 };
    fxCanvases.add(cv); if (!fxRaf) fxRaf = requestAnimationFrame(fxFrame);
  };
  /* foto de perfil: el retrato pintado del aspecto que cada jugador ha elegido, con el color de su marco */
  const FRAME_COL = (ui.FRAME_COL = { bronce: '#a0703a', plata: '#c8c8d0', oro: '#f2c45a', arcano: '#b88cff', fractura: '#63e2d4', rubi: '#e0425a', esmeralda: '#3fcf7a', zafiro: '#3f7cff', obsidiana: '#2b2233', cobre: '#c27a4a', cristal: 'linear-gradient(135deg,#e8fbff,#8fd8ff,#ffffff,#7fc8f0)', lava: 'linear-gradient(135deg,#3a0a04,#ff4a1a,#ffb347,#a01e08)', bosque: 'linear-gradient(135deg,#1e3a18,#5aa040,#c8e08a,#2e5a20)', medianoche: 'linear-gradient(135deg,#060a1e,#2a3a8a,#9ab0ff,#0e1430)', sakura: 'linear-gradient(135deg,#ffd6e6,#ff8fb8,#fff0f6,#e06a96)', arcoiris: 'conic-gradient(#ff5a7a,#ffd166,#7cff8a,#63e2d4,#7f9cff,#b88cff,#ff5a7a)', platino: 'linear-gradient(135deg,#f4f7fb,#aab4c2,#f4f7fb)', maestro: 'conic-gradient(#f2c45a,#63e2d4,#f2c45a,#b88cff,#f2c45a)', aurora: 'conic-gradient(#63e2d4,#b88cff,#ff7fc8,#f2c45a,#63e2d4)' });
  for (const th of NX.SEASON.THEMES) FRAME_COL['temp-' + th.id] = th.frame; // marcos del pase de temporada
  ui.avatar = function (o = {}, cls = '') {
    const img = (NX.brand.SKIN_IMG && NX.brand.SKIN_IMG[o.skin]) || 'assets/art/vesper-etapa4.webp';
    return `<span class="pav ${cls}" style="--fr:${FRAME_COL[o.frame] || FRAME_COL.bronce}"><span style="background-image:url('${img}')"></span></span>`;
  };

  /* ---------- cartas ---------- */
  ui.cardHTML = function (c, opts = {}) {
    const P = NX.profile.get(), own = P.cards[c.id], sil = opts.sil != null ? opts.sil : !own;
    const tag = opts.button ? 'button' : 'div';
    const coll = c.nexo && NX.catalog.NEXO_COLLS[c.nexo] ? NX.L(NX.catalog.NEXO_COLLS[c.nexo].name) : c.vista ? NX.L(NX.world(c.vista).name) : c.world ? NX.L(NX.world(c.world).name) : c.museum ? NX.L({ es: 'Museo', en: 'Museum' }) : c.styles && c.styles[0] ? NX.L(NX.styles.byId(c.styles[0]) || "") : '';
    return `<${tag} class="card r${c.rar} ${sil ? 'sil' : ''}" data-card="${esc(c.id)}" ${opts.button ? 'type="button"' : ''} aria-label="${esc(sil ? NX.t('album.unknown') : NX.L(c.title))}">
      <div class="art" data-thumb="${esc(c.id)}"></div>
      <div class="cn">${sil ? esc(NX.t('r' + c.rar)) : esc(NX.L(c.title))}</div>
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
      const iw = src.crop ? src.crop[2] : img.naturalWidth, ih = src.crop ? src.crop[3] : img.naturalHeight, W = Math.min(iw, 2000), H = Math.round(W / (iw / ih));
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
