'use strict';
/* NEXO · modo libre (álbum, infinitos, fotos propias), álbum de colecciones, sobres y museo */
(function () {
  const { $, esc } = NX;
  const ui = NX.ui, t = NX.t, L = NX.L, I = (n) => NX.brand.icon(n), S = NX.screens;
  const safeUrl = (u) => (typeof u === 'string' && /^https:\/\//.test(u) ? u : '');

  /* ======================= MODO LIBRE ======================= */
  const FS = { tab: 'album', mode: 'free', n: 100, mods: {}, card: null, gen: null, seed: 0, upload: null, world: null, back: 'free' };
  S.freeSetup = (o) => { Object.assign(FS, { tab: 'album', filter: 'all', q: '', card: o.card && NX.profile.get().cards[o.card] ? o.card : null, world: o.world || null, back: o.back || 'free' }); ui.go('free', null); };
  ui.register('free', {
    music: 'santuario', amb: 'santuario',
    async show(el) {
      const P = NX.profile.get();
      if (!FS.card && FS.tab === 'album') { const own = Object.keys(P.cards); FS.card = own[0] || null; if (!FS.card) FS.tab = 'photos'; }
      el.innerHTML = `<div class="wrap">${ui.top(t('free.title'))}
        <div class="grid2 g14">
          <section class="orn box"><div class="tabs" style="margin-bottom:12px">${['album', 'photos'].map((k) => `<button class="tab ${FS.tab === k ? 'on' : ''}" data-tab="${k}">${t(k === 'album' ? 'free.album' : k === 'infinite' ? 'free.infinite' : 'free.myphotos')}</button>`).join('')}</div><div id="fsPick"></div></section>
          <section class="orn box"><h3>${t('free.mode')}</h3><div class="pills">${['free', 'zen', 'timed'].map((m) => `<button class="pill ${FS.mode === m ? 'on' : ''}" data-mode="${m}">${t('mode.' + m)}</button>`).join('')}</div>
            <h3 style="margin-top:18px">${t('free.size')}</h3><div class="pills">${NX.profile.SIZES.map((n) => `<button class="pill ${FS.n === n ? 'on' : ''}" data-n="${n}">${n}<small>${t('diff.' + n)}</small></button>`).join('')}</div><p class="muted" id="bigHint" style="font-size:13px;margin:6px 0 0;${FS.n >= 2000 ? '' : 'display:none'}">${t('free.bigHint')}</p><p class="cap-note" id="capNote" hidden></p>
            <h3 style="margin-top:18px">${t('free.mods')}</h3><div class="mods">${Object.keys(NX.profile.MODS).map((k) => `<button class="mod ${FS.mods[k] ? 'on' : ''}" data-mod="${k}"><i></i><span><b>${t('mod.' + k)}</b><small>${t('mod.' + k + '.d')} · ×${NX.profile.MODS[k]} XP</small></span></button>`).join('')}</div>
            ${FS.world ? `<p class="muted" style="font-size:14px">${L({ es: 'Este puzle cuenta para las misiones secundarias de', en: 'This puzzle counts towards the side missions of' })} ${esc(L(NX.world(FS.world).name))}.</p>` : ''}
            <div class="acts"><button class="btn pri" id="fsGo">${t('free.start')}</button></div></section>
        </div></div>`;
      el.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { FS.tab = b.dataset.tab; el.querySelectorAll('[data-tab]').forEach((x) => x.classList.toggle('on', x === b)); renderPick(el); }));
      el.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => { FS.mode = b.dataset.mode; el.querySelectorAll('[data-mode]').forEach((x) => x.classList.toggle('on', x === b)); }));
      el.querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => { if (b.classList.contains('off')) return; FS.n = +b.dataset.n; el.querySelectorAll('[data-n]').forEach((x) => x.classList.toggle('on', x === b)); const bh = el.querySelector('#bigHint'); if (bh) bh.style.display = FS.n >= 2000 ? '' : 'none'; }));
      el.querySelectorAll('[data-mod]').forEach((b) => (b.onclick = () => { FS.mods[b.dataset.mod] = !FS.mods[b.dataset.mod]; b.classList.toggle('on', FS.mods[b.dataset.mod]); }));
      el.querySelector('#fsGo').onclick = startFree;
      renderPick(el);
    },
    leave() { FS.world = null; FS.back = 'free'; },
  });
  async function renderPick(el) {
    const box = el.querySelector('#fsPick'), P = NX.profile.get();
    if (FS.tab === 'album') {
      // solo se juega con las ilustraciones que tienes: las demás se ven en silueta con cómo conseguirlas
      const all = NX.catalog.cards.filter((c) => P.cards[c.id]), q = (FS.q || '').trim().toLowerCase();
      const ST = NX.profile.starsOf, f = FS.filter || 'all';
      let own = all.filter((c) => (f === 'new' ? !P.cards[c.id].restored : f === 'master' ? ST(c.id) < 3 : f === 'rare' ? c.rar >= 3 : true) && (!q || L(c.title).toLowerCase().includes(q)));
      own.sort((a, b) => (FS.sort === 'rar' ? b.rar - a.rar : 0) || (P.cards[b.id].at || 0) - (P.cards[a.id].at || 0));
      const missing = NX.catalog.cards.filter((c) => !P.cards[c.id] && !c.derived && !c.retired && (!c.event || c.event === NX.catalog.activeEvent())).sort((a, b) => NX.catalog.isLocked(a) - NX.catalog.isLocked(b) || a.rar - b.rar); // primero las que salen en el Portal
      const chips = [['all', L({ es: 'Todas', en: 'All' }) + ' · ' + all.length], ['new', L({ es: 'Sin montar', en: 'Not completed' }) + ' · ' + all.filter((c) => !P.cards[c.id].restored).length], ['master', L({ es: 'Por dominar', en: 'To master' })], ['rare', L({ es: 'Épicas o mejores', en: 'Epic or better' })]];
      const star = (c) => { const n = ST(c.id); return `<em class="pk-st" aria-label="${n} ${L({ es: 'estrellas', en: 'stars' })}">${'★'.repeat(n)}<b>${'★'.repeat(3 - n)}</b></em>`; };
      box.innerHTML = `${all.length ? `<div class="pk-tools"><input type="search" id="pkQ" placeholder="${esc(L({ es: 'Buscar por título', en: 'Search by title' }))}" value="${esc(FS.q || '')}" aria-label="${esc(L({ es: 'Buscar por título', en: 'Search by title' }))}"><select id="pkSort" aria-label="${esc(L({ es: 'Orden', en: 'Order' }))}"><option value="new" ${FS.sort !== 'rar' ? 'selected' : ''}>${L({ es: 'Más recientes', en: 'Newest' })}</option><option value="rar" ${FS.sort === 'rar' ? 'selected' : ''}>${L({ es: 'Más raras', en: 'Rarest' })}</option></select></div>
        <div class="pills pk-f">${chips.map(([k, n]) => `<button class="pill sm ${f === k ? 'on' : ''}" data-pf="${k}">${n}</button>`).join('')}</div>` : ''}
        ${own.length ? `<div class="picks">${own.map((c) => `<button class="pickc r${c.rar} ${FS.card === c.id ? 'on' : ''}" data-pc="${esc(c.id)}"><div data-thumb="${esc(c.id)}" style="width:100%;height:100%"></div>${P.cards[c.id].restored ? star(c) : `<em class="pk-new">${L({ es: 'Sin montar', en: 'New' })}</em>`}<span>${esc(L(c.title))}</span></button>`).join('')}</div>`
          : `<p class="empty">${all.length ? L({ es: 'Ninguna ilustración cumple el filtro.', en: 'No illustration matches the filter.' }) : L({ es: 'Todavía no tienes ilustraciones. Consíguelas en el Portal de Vesper, gánalas en el desafío diario o restaura fragmentos de la campaña.', en: 'You have no illustrations yet. Open packs, beat the daily challenge or restore campaign fragments.' })}</p>`}
        <div class="pk-miss"><div class="row"><div class="sp"><b>${L({ es: `Te faltan ${missing.length} ilustraciones`, en: `${missing.length} illustrations missing` })}</b><small class="muted">${L({ es: 'Para jugar una ilustración tienes que tenerla. Toca una silueta para ver cómo conseguirla.', en: 'You need an illustration to play it. Tap a silhouette to see how to get it.' })}</small></div><button class="btn sm" id="pkMiss">${FS.miss ? L({ es: 'Ocultar', en: 'Hide' }) : L({ es: 'Ver cuáles', en: 'Show them' })}</button><button class="btn sm pri" data-go="packs">${L({ es: 'Portal', en: 'Portal' })} ›</button></div>
          ${FS.miss ? `<div class="picks pk-sil">${missing.slice(0, FS.missN || 48).map((c) => `<button class="pickc sil r${c.rar}" data-miss="${esc(c.id)}" aria-label="${esc(L(c.title))}"><div data-thumb="${esc(c.id)}" style="width:100%;height:100%"></div><span>${esc(L(c.title))}</span></button>`).join('')}</div>${missing.length > (FS.missN || 48) ? `<button class="btn sm" id="pkMore" style="margin-top:10px">${L({ es: 'Ver más', en: 'Show more' })}</button>` : ''}` : ''}</div>`;
      ui.thumbs(box);
      box.querySelectorAll('[data-pc]').forEach((b) => (b.onclick = () => { FS.card = b.dataset.pc; box.querySelectorAll('[data-pc]').forEach((x) => x.classList.toggle('on', x === b)); NX.audio.play('ui'); applyCap(el); }));
      box.querySelectorAll('[data-pf]').forEach((b) => (b.onclick = () => { FS.filter = b.dataset.pf; renderPick(el); }));
      box.querySelectorAll('[data-miss]').forEach((b) => (b.onclick = () => S.cardDetail(b.dataset.miss)));
      const qi = box.querySelector('#pkQ'); if (qi) { let tm = 0; qi.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { FS.q = qi.value; renderPick(el).then(() => { const n = el.querySelector('#pkQ'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }); }, 220); }; }
      const so = box.querySelector('#pkSort'); if (so) so.onchange = () => { FS.sort = so.value; renderPick(el); };
      box.querySelector('#pkMiss').onclick = () => { FS.miss = !FS.miss; renderPick(el); };
      const mo = box.querySelector('#pkMore'); if (mo) mo.onclick = () => { FS.missN = (FS.missN || 48) + 48; renderPick(el); };
      if (!own.some((c) => c.id === FS.card) && own[0] && !q && f === 'all') FS.card = own[0].id;
      const on = box.querySelector('.pickc.on'); if (on) on.scrollIntoView({ block: 'nearest' });
    } else if (FS.tab === 'infinite') {
      if (!FS.gen) newGen();
      box.innerHTML = `<div style="aspect-ratio:4/3;background:#000;border-radius:2px;overflow:hidden" id="infPrev"></div><div class="row" style="margin-top:10px"><span class="muted" id="infName"></span><span class="sp"></span><button class="btn sm" id="infNew">${t('free.generate')}</button></div>`;
      const draw = () => { const cv = NX.art.render(FS.gen, FS.seed, 640, 480); cv.style.cssText = 'width:100%;height:100%;display:block'; const h = box.querySelector('#infPrev'); h.innerHTML = ''; h.appendChild(cv); box.querySelector('#infName').textContent = NX.art.title(FS.gen, FS.seed); };
      draw();
      box.querySelector('#infNew').onclick = () => { newGen(); draw(); };
    } else {
      const ups = NX.LS.get('nexo.mr.uploads', []);
      box.innerHTML = `<p class="muted" style="margin-top:0">${t('free.uploadHint')}</p><label class="btn" style="cursor:pointer">${t('free.upload')}<input type="file" accept="image/*" id="upIn" class="sr"></label>
        <div class="picks" style="margin-top:12px">${ups.map((u) => `<button class="pickc ${FS.upload === u.key ? 'on' : ''}" data-up="${esc(u.key)}"><img src="${u.thumb}" alt="" style="width:100%;height:100%;object-fit:cover"><span>${esc(u.name)}</span></button>`).join('')}</div>`;
      box.querySelector('#upIn').onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        if (f.size > 25e6) return ui.toast(L({ es: 'La imagen es demasiado grande (máx. 25 MB).', en: 'The image is too large (max 25 MB).' }));
        try {
          const bmp = await createImageBitmap(f), tc = NX.canvas(240, 180), x = tc.getContext('2d'), sc = Math.max(240 / bmp.width, 180 / bmp.height);
          x.drawImage(bmp, (240 - bmp.width * sc) / 2, (180 - bmp.height * sc) / 2, bmp.width * sc, bmp.height * sc);
          const key = 'up' + Date.now(); await NX.IDB.set(key, f);
          const list = [{ key, name: f.name.slice(0, 40), thumb: tc.toDataURL('image/jpeg', 0.7), aspect: bmp.width / bmp.height }, ...ups].slice(0, 24);
          for (const old of ups.slice(23)) NX.IDB.del && NX.IDB.del(old.key);
          NX.LS.set('nexo.mr.uploads', list); FS.upload = key; renderPick(el);
        } catch (err) { ui.toast(L({ es: 'No se pudo leer esa imagen.', en: 'Could not read that image.' })); }
      };
      box.querySelectorAll('[data-up]').forEach((b) => (b.onclick = () => { FS.upload = b.dataset.up; box.querySelectorAll('[data-up]').forEach((x) => x.classList.toggle('on', x === b)); applyCap(el); }));
    }
    applyCap(el);
  }
  /* tamaños disponibles según la resolución de la imagen elegida */
  let capTok = 0;
  async function applyCap(el) {
    const tok = ++capTok, card = FS.tab === 'album' ? NX.catalog.byId.get(FS.card) : null, src = card ? card.src : FS.tab === 'photos' && FS.upload ? { t: 'upload', key: FS.upload } : null;
    let cap = Infinity, dims = null, hd = false;
    if (card) ({ cap, dims, hd } = await NX.catalog.cardCap(card));
    else if (src) { try { dims = await NX.catalog.dims(src); cap = NX.catalog.capFor(dims[0], dims[1]); } catch (e) {} }
    if (tok !== capTok || !document.body.contains(el)) return;
    el.querySelectorAll('[data-n]').forEach((b) => { const off = +b.dataset.n > cap; b.classList.toggle('off', off); b.disabled = off; b.title = off ? L({ es: 'Esta imagen no tiene resolución suficiente para tantas piezas', en: 'This image is not sharp enough for that many pieces' }) : ''; });
    if (FS.n > cap) { FS.n = cap; el.querySelectorAll('[data-n]').forEach((x) => x.classList.toggle('on', +x.dataset.n === FS.n)); }
    const note = el.querySelector('#capNote'); if (!note) return;
    note.hidden = !(cap < NX.profile.SIZES[NX.profile.SIZES.length - 1] && dims) && !hd;
    if (hd) { note.innerHTML = L({ es: `En los tamaños grandes se usa una versión ampliada con IA (${dims[0]} × ${dims[1]} px), con nitidez para hasta <b>${NX.fmtNum(cap)} piezas</b>.`, en: `Large sizes use an AI-enhanced version (${dims[0]} × ${dims[1]} px), sharp enough for up to <b>${NX.fmtNum(cap)} pieces</b>.` }); return; }
    if (dims) note.innerHTML = L({ es: `Esta imagen mide ${dims[0]} × ${dims[1]} píxeles: da para puzles nítidos de hasta <b>${NX.fmtNum(cap)} piezas</b>.`, en: `This image is ${dims[0]} × ${dims[1]} pixels: it makes sharp puzzles of up to <b>${NX.fmtNum(cap)} pieces</b>.` });
  }
  function newGen() { const cats = NX.art.CATS; FS.gen = cats[Math.floor(Math.random() * cats.length)].id; FS.seed = Math.floor(Math.random() * 1e6); }
  async function startFree() {
    const mods = { ...FS.mods }; if (FS.mode === 'timed') mods.timed = true;
    let req = { mode: FS.mode, n: FS.n, mods, world: FS.world, back: FS.back };
    if (FS.tab === 'album') {
      const c = NX.catalog.byId.get(FS.card); if (!c) return ui.toast(L({ es: 'Elige una ilustración.', en: 'Pick an illustration.' }));
      if (!NX.profile.get().cards[c.id]) return ui.toast(L({ es: 'Solo puedes jugar con ilustraciones que tengas.', en: 'You can only play illustrations you own.' }));
      Object.assign(req, { key: c.id, src: c.src, title: c.title, card: c.id, museum: c.museum ? c.id.slice(2) : null });
    } else if (FS.tab === 'infinite') Object.assign(req, { mode: FS.mode === 'free' ? 'infinite' : FS.mode, key: 'inf:' + FS.gen, src: { t: 'proc', cat: FS.gen }, seed: FS.seed, title: NX.art.title(FS.gen, FS.seed), aspect: 4 / 3 });
    else {
      const u = NX.LS.get('nexo.mr.uploads', []).find((x) => x.key === FS.upload); if (!u) return ui.toast(L({ es: 'Importa o elige una imagen.', en: 'Import or pick an image.' }));
      Object.assign(req, { mode: FS.mode === 'free' ? 'custom' : FS.mode, key: 'up:' + u.key, src: { t: 'upload', key: u.key }, title: u.name, aspect: u.aspect });
    }
    const cfg = await NX.game.make(req);
    NX.game.start(cfg);
    if (FS.tab === 'infinite') newGen();
  }

  /* ======================= ÁLBUM ======================= */
  let albumSel = null;
  ui.register('album', {
    music: 'galeria', amb: 'museo',
    show(el, arg) {
      const P = NX.profile.get(), cols = NX.catalog.collections();
      if (arg) albumSel = arg;
      if (!albumSel || !cols.find((c) => c.id === albumSel)) albumSel = cols[0].id;
      const total = NX.catalog.cards.length, own = Object.keys(P.cards).filter((id) => NX.catalog.byId.has(id)).length;
      const groups = [['world', L({ es: 'Mundos', en: 'Worlds' })], ['inspo', L({ es: 'Inspiraciones reales', en: 'Real-world inspirations' })], ['nexo', L({ es: 'Colecciones NEXO', en: 'NEXO collections' })], ['vista', L({ es: 'Vistas de los mundos', en: 'Views of the worlds' })], ['legacy', L({ es: 'Legado', en: 'Legacy' })], ['daily', L({ es: 'Desafío diario', en: 'Daily challenge' })], ['museum', L({ es: 'Museo', en: 'Museum' })], ['style', L({ es: 'Estilos artísticos', en: 'Art styles' })], ['event', t('chal.events')]];
      const cnt = (c) => c.cards.filter((x) => P.cards[x.id]).length;
      el.innerHTML = `<div class="wrap">${ui.top(t('album.title'), `${own} / ${total}`)}
        <div class="album"><nav class="toc orn">${groups.map(([g, name]) => `<h4>${esc(name.toUpperCase())}</h4>` + cols.filter((c) => c.group === g).map((c) => `<button class="${c.id === albumSel ? 'on' : ''}" data-col="${esc(c.id)}"><span>${esc(L(c.name))}</span><span class="muted">${cnt(c)}/${c.cards.length}</span></button>`).join('')).join('')}</nav>
        <section class="page" id="albPage"></section></div></div>`;
      el.querySelectorAll('[data-col]').forEach((b) => (b.onclick = () => { albumSel = b.dataset.col; el.querySelectorAll('[data-col]').forEach((x) => x.classList.toggle('on', x === b)); renderPage(el, cols.find((c) => c.id === albumSel)); NX.audio.play('page'); }));
      renderPage(el, cols.find((c) => c.id === albumSel));
    },
  });
  function collReward(col) { const n = col.cards.length; return { coins: 50 + n * 25, shards: n * 10, packs: { epico: n >= 8 ? 1 : 0, restaurador: 1 } }; }
  function renderPage(el, col) {
    const P = NX.profile.get(), box = el.querySelector('#albPage'), have = col.cards.filter((x) => P.cards[x.id]).length, done = have === col.cards.length;
    const claimed = (P.collRew || {})[col.id];
    const rw = collReward(col);
    box.innerHTML = `<div class="row"><h2 style="font-size:32px">${col.group === 'inspo' ? `<small class="muted" style="display:block;font:600 14px var(--bd);letter-spacing:.06em">${L({ es: 'INSPIRACIONES REALES DE', en: 'REAL-WORLD INSPIRATIONS OF' })}</small>` : ''}${esc(L(col.name))}</h2><span class="sp"></span><span class="chip">${have}/${col.cards.length}</span></div>${col.group === 'inspo' ? `<p class="muted" style="margin:6px 0 0">${L({ es: 'Obras y fotografías reales de dominio público que inspiraron este mundo. Se consiguen en la campaña.', en: 'Real public-domain works and photographs that inspired this world. Found in packs.' })}</p>` : ''}
      <div class="bar" style="margin:10px 0"><i style="width:${(have / col.cards.length) * 100}%"></i></div>
      <p class="muted" style="margin:0">${t('album.reward')}: ${esc(ui.gotText([['coins', rw.coins], ['shards', rw.shards], ...Object.entries(rw.packs).filter(([, n]) => n).map(([k, n]) => ['pack', k, n])]))} ${claimed ? `· <span class="gold">${t('chal.claimed')}</span>` : done ? `<button class="btn sm pri" id="colClaim">${t('chal.claim')}</button>` : ''}</p>
      ${col.group === 'legacy' ? `<p class="muted legacy-note">${L({ es: 'Colección retirada: ya no sale en el Portal, pero tus cartas, su galería y su premio son tuyos para siempre.', en: 'Retired collection: it no longer appears in the Portal, but your cards, their gallery and their prize are yours to keep.' })}</p>` : ''}${col.group === 'nexo' || col.group === 'legacy' ? collPrizeHTML(col, have, claimed) : ''}
      <div class="cards">${col.cards.slice().sort((a, b) => a.rar - b.rar).map((c) => ui.cardHTML(c, { button: true })).join('')}</div>`;
    ui.thumbs(box);
    box.querySelectorAll('[data-card]').forEach((b) => (b.onclick = () => cardDetail(b.dataset.card)));
    const cl = box.querySelector('#colClaim'); if (cl) cl.onclick = () => {
      P.collRew = P.collRew || {}; P.collRew[col.id] = Date.now();
      const nk = (col.group === 'nexo' || col.group === 'legacy') && NX.catalog.COLL_PRIZE[col.id.slice(2)] ? col.id.slice(2) : null;
      const got = NX.profile.grant(nk ? { ...rw, title: 'title:col-' + nk } : rw); NX.profile.save(); NX.audio.play('coin'); NX.shell.flyGot(got, cl); NX.backend.pushCard && NX.backend.pushCard();
      if (nk) collCelebrate(nk, got); else ui.toast(ui.gotText(got), 'gold');
      renderPage(el, col);
    };
  }
  /* premio de una colección NEXO: título, marco y ambiente, con su vista previa */
  function collPrizeTiles(k) {
    const v = NX.catalog.COLL_PRIZE[k];
    return `<div class="cpz"><span class="cpz-t"><span class="pzs"><img src="assets/art/emblema-logro.webp" alt=""></span><b>${esc(L(v.title))}</b><small>${L({ es: 'Título', en: 'Title' })}</small></span>
      <span class="cpz-t"><span class="pzs"><span class="mframe fr-col-${k} cpz-fr"><i></i></span></span><b>${esc(L(NX.catalog.NEXO_COLLS[k].name))}</b><small>${L({ es: 'Marco de galería', en: 'Gallery frame' })}</small></span>
      <span class="cpz-t"><span class="pzs"><span class="thw th-col-${k}"></span></span><b>${esc(S.themeName('col-' + k))}</b><small>${L({ es: 'Ambiente de sala', en: 'Room theme' })}</small></span></div>`;
  }
  function collPrizeHTML(col, have, claimed) {
    const k = col.id.slice(2); if (!NX.catalog.COLL_PRIZE[k]) return '';
    const left = col.cards.length - have;
    const wd = col.world && NX.world(col.world);
    return `${wd ? `<p class="coll-world">${L({ es: 'Recuerdos de', en: 'Memories of' })} <b>${esc(L(wd.name))}</b></p>` : ''}<div class="collprize ${claimed ? 'got' : left ? '' : 'ready'}"><div class="cp-h"><b>${L({ es: 'Premio de colección completa', en: 'Full collection prize' })}</b><span class="muted">${claimed ? L({ es: 'Conseguido · lo tienes en tu galería y en Personalizar', en: 'Earned · find it in your gallery and in Customize' }) : left ? L({ es: `Te faltan ${left} carta${left > 1 ? 's' : ''}. Salen en el Portal de Vesper.`, en: `${left} card${left > 1 ? 's' : ''} to go. They come from Vesper’s Portal.` }) : L({ es: '¡Completa! Reclama el premio.', en: 'Complete! Claim the prize.' })}</span></div>${collPrizeTiles(k)}</div>`;
  }
  function collCelebrate(k, got) {
    const b = ui.modal(`<div class="ccel"><small class="eyebrow">${L({ es: 'Colección completa', en: 'Collection complete' })}</small><h2>${esc(L(NX.catalog.NEXO_COLLS[k].name))}</h2>${collPrizeTiles(k)}<p class="muted">${esc(ui.gotText(got.filter((g) => g[0] !== 'title')))}</p>
      <div class="acts"><button class="btn" id="ccX">${t('close')}</button><button class="btn pri" id="ccGo">${L({ es: 'Ir a mi galería', en: 'Go to my gallery' })}</button></div></div>`, { wide: true, cls: 'ccel-box' });
    NX.audio.play('restore');
    b.querySelector('#ccX').onclick = ui.closeModal;
    b.querySelector('#ccGo').onclick = () => { ui.closeModal(); ui.go('museum'); };
  }
  function cardDetail(id) {
    const c = NX.catalog.byId.get(id), P = NX.profile.get(), own = P.cards[id];
    if (!c) return;
    if (!own && NX.catalog.isCampaign(c)) {
      const w = NX.world(c.world), src = NX.catalog.inspSource(c), frag = src ? NX.world(src.world).puzzles[src.k] : null, b = ui.modal(`<div class="row" style="align-items:flex-start;gap:20px"><div style="width:180px">${ui.cardHTML(c, { sil: true })}</div><div class="sp"><h2>${t('album.unknown')}</h2><p class="muted">${c.story ? L({ es: 'Es una ilustración de la historia: se consigue restaurando este fragmento en la campaña, en', en: 'This is a story illustration: you get it by restoring this fragment in the campaign, in' }) : L({ es: 'Es una inspiración real de este mundo: se consigue en la campaña al restaurar', en: 'This is a real inspiration for this world: you get it in the campaign by restoring' }) + (frag ? ` «${esc(L(frag.title))}», ` : ' ') + L({ es: 'en', en: 'in' })} <b>${esc(L(w.name))}</b>. ${L({ es: 'No sale en el Portal ni se puede fabricar.', en: 'It never appears in packs and cannot be crafted.' })}</p></div></div><div class="acts"><button class="btn" id="cdX">${t('close')}</button><button class="btn pri" id="cdGo">${L({ es: 'Ir al mundo', en: 'Go to the world' })}</button></div>`);
      ui.thumbs(b);
      b.querySelector('#cdX').onclick = ui.closeModal;
      b.querySelector('#cdGo').onclick = () => { ui.closeModal(); ui.go(NX.profile.worldUnlocked(w.index) ? 'world' : 'map', w.id); };
      return;
    }
    if (!own && c.daily) {
      const b = ui.modal(`<div class="row" style="align-items:flex-start;gap:20px"><div style="width:180px">${ui.cardHTML(c, { sil: true })}</div><div class="sp"><h2>${t('album.unknown')}</h2><p class="muted">${L({ es: 'Es una ilustración exclusiva del desafío diario. Cada día toca una distinta, y solo se consigue superando el desafío de ese día. No sale en el Portal ni se puede fabricar.', en: 'This is an illustration exclusive to the daily challenge. Each day has a different one, and you only get it by beating that day’s challenge. It never appears in packs and cannot be crafted.' })}</p></div></div><div class="acts"><button class="btn" id="cdX">${t('close')}</button><button class="btn pri" id="cdGo">${L({ es: 'Ir a Desafíos', en: 'Go to Challenges' })}</button></div>`);
      ui.thumbs(b);
      b.querySelector('#cdX').onclick = ui.closeModal;
      b.querySelector('#cdGo').onclick = () => { ui.closeModal(); ui.go('chal'); };
      return;
    }
    if (!own) {
      const cost = NX.packs.CRAFT[c.rar];
      const b = ui.modal(`<div class="row" style="align-items:flex-start;gap:20px"><div style="width:180px">${ui.cardHTML(c, { sil: true })}</div><div class="sp"><h2>${t('album.unknown')}</h2><p class="muted">${t('album.rarity')}: <b style="color:var(--r-${['common', 'uncommon', 'rare', 'epic', 'legend', 'myth'][c.rar]})">${t('r' + c.rar)}</b></p><p class="muted">${L({ es: 'Para jugarla tienes que tenerla. Sale en el Portal de Vesper:', en: 'You need it to play it. It comes out of Vesper’s Portal:' })}</p><p><span class="chip">${L({ es: 'Multiverso', en: 'Multiverse' })}</span>${(() => { const F = NX.gacha.featured(); return F.cards.some((x) => x.id === c.id) ? ` <span class="chip gold">${F.star.id === c.id ? '★ ' + L({ es: 'Estrella del destacado', en: 'Featured star' }) : L({ es: 'Destacado: más probable ahora', en: 'Featured: more likely now' })}</span>` : ''; })()}</p><p class="muted">${L({ es: 'O fabrícala con polvo de restauración (sale de las cartas repetidas):', en: 'Or craft it with restoration dust (from duplicate cards):' })}</p><p>${I('dust')} ${NX.fmtNum(P.dust)} / ${NX.fmtNum(cost)}</p></div></div><div class="acts"><button class="btn" id="cdX">${t('close')}</button><button class="btn" id="cdPk">${L({ es: 'Ir al Portal', en: 'Go to the Portal' })}</button><button class="btn pri" id="cdCraft" ${P.dust < cost ? 'disabled' : ''}>${t('album.craft')} · ${NX.fmtNum(cost)}</button></div>`);
      b.querySelector('#cdPk').onclick = () => { ui.closeModal(); ui.go('packs'); };
      ui.thumbs(b);
      b.querySelector('#cdX').onclick = ui.closeModal;
      b.querySelector('#cdCraft').onclick = () => { if (NX.packs.craft(id)) { NX.audio.play('flip', c.rar); ui.toast(`${t('album.craft')}: ${L(c.title)}`, 'gold'); ui.closeModal(); ui.go(ui.cur, undefined, { instant: true }); } };
      return;
    }
    const best = Object.entries(own.best || {}).sort((a, b) => a[0] - b[0]);
    const page = safeUrl(c.page);
    const b = ui.modal(`<div class="ficha" style="margin:0"><div><div style="background:#000;border-radius:2px;overflow:hidden" id="cdImg"></div></div>
      <div><span class="tag" style="background:var(--r-${['common', 'uncommon', 'rare', 'epic', 'legend', 'myth'][c.rar]});color:#140f1c">${t('r' + c.rar)}</span><h2 style="margin-top:8px">${esc(L(c.title))}</h2>
      ${c.fullTitle ? `<p class="muted" style="margin:0 0 8px;font-size:13.5px">${esc(c.fullTitle)}</p>` : ''}
      ${c.original && L(c.original) !== L(c.title) ? `<p class="muted" style="margin:0 0 8px">${L({ es: 'Obra original', en: 'Original work' })}: «${esc(L(c.original))}»</p>` : ''}
      <dl><dt>${t('museum.author')}</dt><dd>${esc(c.artist || '—')}</dd><dt>${t('museum.date')}</dt><dd>${esc(c.date || '—')}</dd>
      <dt>${t('museum.source')}</dt><dd>${page ? `<a class="link" href="${esc(page)}" target="_blank" rel="noopener">${esc(c.source || page)}</a>` : esc(c.source || '—')}</dd><dt>${t('museum.license')}</dt><dd>${esc(c.license || '—')}${c.derived ? ' · ' + L({ es: 'técnica aplicada por NEXO', en: 'technique applied by NEXO' }) : ''}</dd>
      <dt>${t('album.copies')}</dt><dd>${own.n}</dd><dt>${t('album.date')}</dt><dd>${own.restored ? new Date(own.restored).toLocaleDateString(NX.i18n.lang) : t('album.never')}</dd>
      <dt>${L({ es: 'Dominio', en: 'Mastery' })}</dt><dd>${S.starsHTML(id)}</dd>${own.restored ? `<dt>${L({ es: 'Tu galería', en: 'Your gallery' })}</dt><dd>${(() => { const w = NX.profile.where(id); return w ? S.roomName(w[0]) : L({ es: 'En el almacén (sin colgar)', en: 'In storage (not hung)' }); })()}</dd>` : ''}
      <dt>${t('album.diffs')}</dt><dd>${(own.diffs || []).sort((a, b) => a - b).join(', ') || '—'}</dd><dt>${t('album.best')}</dt><dd>${best.map(([n, ms]) => `${n}: ${NX.fmtTime(ms)}`).join(' · ') || '—'}</dd></dl></div></div>
      <div class="acts"><button class="btn" id="cdX">${t('close')}</button><button class="btn" id="cdIns">${t('album.inspect')}</button><button class="btn pri" id="cdPlay">${t('album.play')}</button></div>`, { wide: true });
    NX.catalog.render(c.src, 720, Math.round(720 / ((c.w && c.h) ? c.w / c.h : 4 / 3))).then((cv) => { cv.style.cssText = 'width:100%;display:block'; b.querySelector('#cdImg').appendChild(cv); }).catch(() => {});
    b.querySelector('#cdX').onclick = ui.closeModal;
    b.querySelector('#cdIns').onclick = () => ui.inspect(c.src, `<b>${esc(L(c.title))}</b> · ${esc(c.artist || '')} · ${esc(c.date || '')}`);
    b.querySelector('#cdPlay').onclick = () => { ui.closeModal(); S.freeSetup({ card: id, world: null, back: 'album' }); };
  }
  S.cardDetail = cardDetail;

  /* ======================= SOBRES ======================= */
  /* ======================= TIENDA ======================= */
  /* Todo se paga con monedas o fragmentos ganados jugando: no hay dinero real. */
  let shopTab = 'portal';
  const SHOP_TABS = [['portal', { es: 'Portal de Vesper', en: 'Vesper’s Portal' }], ['trade', { es: 'Intercambio', en: 'Exchange' }], ['look', { es: 'Tienda del día', en: 'Daily shop' }], ['table', { es: 'Mesas', en: 'Tables' }], ['frame', { es: 'Marcos de perfil', en: 'Profile frames' }], ['fx', { es: 'Efectos y sonidos', en: 'Effects & sounds' }]];
  const SWC = { table: { mundo: 'conic-gradient(#4a3022 0 25%,#80a0b8 0 50%,#3e1e52 0 75%,#c0965e 0)', nogal: '#4a3022', roble: '#b08356', fieltro: '#1f4a37', pizarra: '#2a3036', lino: '#d9cdb8', noche: '#16161d', terracota: '#8c4a30' }, fx: { destello: '#f3dca4', ondas: '#63e2d4', petalos: '#ff9ec8', luciernagas: '#d8ff7a', nieve: '#ffffff', burbujas: '#7ff0e0', chispas: '#ff8a3c', estrellas: '#ffd166', confeti: '#ff5a7a' }, snd: { madera: '#8a5a30', suave: '#b8a0e0', cristal: '#bfe8ff', gota: '#5ac0e8', koto: '#c0303a', campana: '#e0b050', retro: '#ff3ea5' } };
  const KIND = { skin: { es: 'Aspecto', en: 'Look' }, aura: { es: 'Aura', en: 'Aura' }, acc: { es: 'Accesorio', en: 'Accessory' }, table: { es: 'Mesa', en: 'Table' }, frame: { es: 'Marco de perfil', en: 'Profile frame' }, fx: { es: 'Efecto de encaje', en: 'Snap effect' }, snd: { es: 'Sonido de pieza', en: 'Piece sound' } };
  ui.register('packs', {
    music: 'galeria', amb: 'santuario',
    show(el, arg) {
      if (arg) shopTab = arg === 'packs' ? 'portal' : arg;
      const P = NX.profile.get(), owned = Object.entries(P.packs).filter(([, n]) => n > 0);
      el.innerHTML = `<div class="wrap">${ui.top(t('packs.title'))}
        ${owned.length && shopTab === 'portal' ? `<section class="mine orn"><h3>${L({ es: 'Sobres que te quedan por abrir', en: 'Packs left to open' })}</h3><div class="mine-row">${owned.map(([k, n]) => `<button class="mine-pack" data-open="${k}"><span class="env">${NX.brand.envelope(k)}<span class="n">×${n}</span></span><b>${esc(L(NX.packs.TYPES[k].name))}</b><span class="btn sm pri">${t('packs.open')}</span></button>`).join('')}</div></section>` : ''}
        <div class="tabs shoptabs">${SHOP_TABS.map(([k, n]) => `<button class="tab ${shopTab === k ? 'on' : ''}" data-st="${k}">${esc(L(n))}</button>`).join('')}</div>
        <div id="shopBody"></div></div>`;
      el.querySelectorAll('[data-st]').forEach((b) => (b.onclick = () => { shopTab = b.dataset.st; NX.audio.play('page'); const y = el.scrollTop; Promise.resolve(ui.screens.packs.show(el, shopTab)).then(() => { el.scrollTop = y; }); }));
      el.querySelectorAll('[data-open]').forEach((b) => (b.onclick = () => openPack(b.dataset.open)));
      shopBody(el);
    },
  });
  function shopBody(el) {
    const box = el.querySelector('#shopBody'), P = NX.profile.get();
    if (shopTab === 'portal') return portal(box, el);
    if (shopTab === 'trade') return tradeBody(box, el);
    if (shopTab === 'packs') {
      const pity = NX.packs.pity();
      const own = P.cards, ev = NX.catalog.activeEvent();
      const packCard = ([k, T]) => {
        const pr = NX.packs.price(k), pool = NX.packs.poolOf(k), have = pool.filter((c) => own[c.id]).length, pct = pool.length ? Math.round((have / pool.length) * 100) : 0;
        const theme = k === 'temporada' && ev ? L({ es: `Cartas de «${L(NX.catalog.EVENTS[ev].name)}»`, en: `${L(NX.catalog.EVENTS[ev].name)} cards` }) : L(T.theme);
        const buy = pr ? `<button class="btn sm ${NX.packs.canBuy(k) ? 'pri' : ''}" data-buy="${k}" ${NX.packs.canBuy(k) ? '' : 'disabled'}>${t('packs.buy')} · ${pr.coins ? I('coin') + pr.coins : I('shard') + pr.shards}</button>`
          : `<span class="pk-note">${T.needsEvent ? L({ es: 'Vuelve en el próximo evento', en: 'Back in the next event' }) : L({ es: 'Se gana: desafío diario, secretos y logros', en: 'Earned: daily challenge, secrets and achievements' })}</span>`;
        return `<div class="pack shop-item pk2 ${pr ? '' : 'pk-off'}"><div class="env">${NX.brand.envelope(k)}</div><b>${esc(L(T.name))}</b><p class="pk-tag">${esc(L(T.tagline))}</p>
          <ul class="pk-facts"><li><span>${L({ es: 'Contiene', en: 'Contains' })}</span><b>${esc(theme)}</b></li><li><span>${L({ es: 'Cartas', en: 'Cards' })}</span><b>${T.n}</b></li><li><span>${L({ es: 'Garantía', en: 'Guarantee' })}</span><b>${T.guarantee ? esc(L(T.guarantee)) : '—'}</b></li></ul>
          <div class="pk-prog" title="${have}/${pool.length}"><i style="width:${pct}%"></i><small>${L({ es: `Tienes ${have} de ${pool.length}`, en: `You have ${have} of ${pool.length}` })}</small></div>${buy}</div>`;
      };
      box.innerHTML = `
        ${NX.packs.GROUPS.map(([g, name, sub]) => `<h3 class="pk-group">${esc(L(name))}${sub ? `<small>${esc(L(sub))}</small>` : ''}</h3><div class="packs">${Object.entries(NX.packs.TYPES).filter(([, T]) => T.group === g && !T.hidden).map(packCard).join('')}</div>`).join('')}
        <div class="grid2" style="margin-top:30px"><section class="orn box"><h3>${t('packs.odds')}</h3><div style="overflow:auto"><table class="odds"><thead><tr><th></th><th>${L({ es: 'Cartas', en: 'Cards' })}</th>${[0, 1, 2, 3, 4, 5].map((r) => `<th style="color:var(--r-${['common', 'uncommon', 'rare', 'epic', 'legend', 'myth'][r]})">${t('r' + r)}</th>`).join('')}</tr></thead><tbody>
          ${Object.entries(NX.packs.TYPES).filter(([, T]) => !T.hidden).map(([k, T]) => { const tot = T.odds.reduce((a, b) => a + b, 0); return `<tr><td>${esc(L(T.name))}</td><td>${T.n}</td>${T.odds.map((o) => `<td>${o ? ((o / tot) * 100).toFixed(1).replace('.0', '') + ' %' : '—'}</td>`).join('')}</tr>`; }).join('')}</tbody></table></div>
          <p class="muted" style="font-size:14px">${L({ es: 'Probabilidad por carta. Algunos sobres garantizan además una rareza mínima (ver su descripción). Las cartas que aún no tienes pesan el doble dentro de su rareza.', en: 'Odds per card. Some packs also guarantee a minimum rarity (see their description). Cards you do not own yet weigh double within their rarity.' })}</p></section>
          <section class="orn box"><h3>${t('packs.pity')}</h3><p>${L({ es: `Épica o mejor garantizada como máximo en <b>${pity.epic}</b> sobres.`, en: `Epic or better guaranteed within <b>${pity.epic}</b> packs.` })}</p><p>${L({ es: `Legendaria o mejor garantizada como máximo en <b>${pity.legend}</b> sobres.`, en: `Legendary or better guaranteed within <b>${pity.legend}</b> packs.` })}</p>
          <h3 style="margin-top:16px">${t('packs.craftTitle')}</h3><p class="muted">${L({ es: 'Cada duplicado se convierte en polvo. Con polvo fabricas desde el álbum cualquier carta que no tengas:', en: 'Every duplicate turns into dust. With dust you craft any card you don\'t own from the album:' })}</p>
          <div style="overflow:auto"><table class="odds"><tr>${NX.packs.CRAFT.map((c, r) => `<td><span style="color:var(--r-${['common', 'uncommon', 'rare', 'epic', 'legend', 'myth'][r]})">${t('r' + r)}</span><br>${I('dust')} ${c}<br><small class="muted">${L({ es: 'duplicado', en: 'duplicate' })} +${NX.packs.DUST[r]}</small></td>`).join('')}</tr></table></div></section></div>`;
      box.querySelectorAll('[data-buy]').forEach((b) => (b.onclick = () => {
        if (!NX.packs.buy(b.dataset.buy)) return;
        NX.audio.play('coin'); NX.shell.notify('packs', L({ es: 'Sobre comprado', en: 'Pack bought' }), L(NX.packs.TYPES[b.dataset.buy].name), true);
        ui.go('packs', 'packs', { instant: true });
      }));
      return;
    }
    if (shopTab === 'look') return dailyShopBody(el, box);
    const kinds = shopTab === 'table' ? ['table'] : shopTab === 'frame' ? ['frame'] : ['fx', 'snd'];
    const items = NX.profile.COSMETICS.filter((c) => kinds.includes(c.kind) && (c.coins || c.shards));
    const earned = NX.profile.COSMETICS.filter((c) => kinds.includes(c.kind) && !c.coins && !c.shards && !c.free && !c.portal);
    const prev = (c) => {
      if (c.kind === 'skin') return NX.brand.restorer({ skin: c.key, stage: NX.profile.stage(), aura: P.equip.aura, still: true });
      if (c.kind === 'aura' && P.equip.skin === 'indigo') return `<img class="vfig" src="assets/art/vesper-etapa4.webp" alt="" style="--aura:${NX.shell.auraColor(c.key)};height:140px;width:auto">`;
      if (c.kind === 'aura') return NX.brand.restorer({ skin: P.equip.skin, stage: NX.profile.stage(), aura: c.key, still: true });
      if (c.kind === 'acc') return NX.brand.restorer({ skin: P.equip.skin, stage: NX.profile.stage(), aura: P.equip.aura, acc: { [c.key]: 1 }, still: true });
      const col = (SWC[c.kind] || {})[c.key] || '#555';
      if (c.kind === 'table') return `<canvas class="swatch mesa" data-mesa="${c.key}" width="180" height="120"></canvas>`;
      if (c.kind === 'frame') return `<span class="fr-prev" style="--frb:${ui.FRAME_COL[c.key] || '#a0703a'}">${ui.avatar({ skin: P.equip.skin, frame: c.key })}</span>`;
      if (c.kind === 'fx') return `<canvas class="fxprev" data-fx="${c.key}" width="180" height="120"></canvas>`;
      return `<span class="swatch round" style="background:radial-gradient(circle,${col},transparent 70%)">${I(c.kind === 'snd' ? 'sound' : 'star')}</span>`;
    };
    const nm = (c) => (c.kind === 'skin' ? L(NX.brand.SKINS[c.key].name) : c.kind === 'table' && !c.name ? L(ui.TABLE_NAMES[c.key]) : c.name ? L(c.name) : c.key);
    box.innerHTML = `<div class="shopgrid">${items.map((c) => { const own = P.owned.includes(c.id), can = c.coins ? P.coins >= c.coins : P.shards >= c.shards;
      return `<div class="shop-item cos ${own ? 'owned' : ''}"><div class="pv">${prev(c)}</div><small class="kind">${esc(L(KIND[c.kind]))}</small><b>${esc(nm(c))}</b>
        ${own ? `<span class="owned-tag">✓ ${L({ es: 'Comprado', en: 'Owned' })}</span>${c.kind === 'snd' ? `<button class="btn sm" data-try="${c.key}">${L({ es: 'Escuchar', en: 'Listen' })}</button>` : ''}`
        : `<div class="row" style="justify-content:center">${c.kind === 'snd' ? `<button class="btn sm" data-try="${c.key}">${L({ es: 'Escuchar', en: 'Listen' })}</button>` : ''}<button class="btn sm ${can ? 'pri' : ''}" data-cbuy="${c.id}" ${can ? '' : 'disabled'}>${c.coins ? I('coin') + c.coins : I('shard') + c.shards}</button></div>`}</div>`; }).join('')}</div>
      ${earned.length ? `<h3 style="margin:28px 0 10px">${L({ es: 'Se consiguen jugando', en: 'Earned by playing' })}</h3><div class="earned">${earned.map((c) => `<span class="chip ${P.owned.includes(c.id) ? 'gold' : ''}">${P.owned.includes(c.id) ? '✓' : I('lock')} ${esc(nm(c))} · <span class="muted">${esc(howTo(c))}</span></span>`).join('')}</div>` : ''}
      <p class="muted" style="font-size:14px;margin-top:18px">${L({ es: 'Lo que compres aparece en tu Inventario.', en: 'What you buy goes to your Inventory.' })} <button class="link" data-go="custom">${t('menu.custom')} ›</button></p>`;
    box.querySelectorAll('canvas[data-mesa]').forEach((cv, i) => setTimeout(() => NX.mesas.preview(cv, cv.dataset.mesa), 30 * i));
    box.querySelectorAll('canvas[data-fx]').forEach((cv) => ui.fxPreview(cv, cv.dataset.fx));
    box.querySelectorAll('[data-try]').forEach((b) => (b.onclick = () => { const cur = NX.audio.get().snd; NX.audio.set({ snd: b.dataset.try }); NX.audio.play('snap', 2); setTimeout(() => NX.audio.set({ snd: cur }), 600); }));
    box.querySelectorAll('[data-cbuy]').forEach((b) => (b.onclick = async () => {
      const c = NX.profile.COSMETICS.find((x) => x.id === b.dataset.cbuy);
      const price = c.coins ? `${c.coins} ${t('coins').toLowerCase()}` : `${c.shards} ${t('shards').toLowerCase()}`;
      if (!(await ui.confirm(L({ es: '¿Comprar?', en: 'Buy?' }), `${nm(c)} · ${price}`, t('packs.buy')))) return;
      if (NX.profile.buy(c.id)) { NX.audio.play('coin'); NX.shell.notify('custom', L({ es: 'Comprado y equipado', en: 'Bought and equipped' }), nm(c), true); NX.backend.pushCard(); shopBody(el); }
    }));
  }
  /* ---------- Tienda del día (estilo Fortnite, solo con monedas del juego) ---------- */
  const RARK = ['common', 'uncommon', 'rare', 'epic', 'legend', 'myth'];
  let shopClock = 0;
  function cosName(c) { return c.kind === 'skin' ? L(NX.brand.SKINS[c.key].name) : c.name ? L(c.name) : c.key; }
  function cosPreview(c, P, big) {
    const h = big ? 300 : 170;
    if (c.kind === 'skin') { const img = NX.brand.SKIN_IMG[c.key]; return img ? `<img class="vfig" src="${img}" alt="" style="height:${h}px;width:auto;--aura:${NX.shell.auraColor(P.equip.aura)}">` : NX.brand.restorer({ skin: c.key, stage: 4, aura: P.equip.aura, still: true }); }
    if (c.kind === 'aura') { const img = NX.brand.SKIN_IMG[P.equip.skin]; return img ? `<img class="vfig" src="${img}" alt="" style="height:${h}px;width:auto;--aura:${NX.shell.auraColor(c.key)}">` : NX.brand.restorer({ skin: P.equip.skin, stage: 4, aura: c.key, still: true }); }
    return NX.brand.restorer({ skin: P.equip.skin, stage: 4, aura: P.equip.aura, acc: { [c.key]: 1 }, still: true });
  }
  function dailyShopBody(el, box) {
    const P = NX.profile.get(), D = NX.profile.dailyShop(), byId = (id) => NX.profile.COSMETICS.find((c) => c.id === id);
    const tile = (c, big) => { const own = P.owned.includes(c.id), can = P.coins >= c.coins;
      return `<button class="ftile r-${RARK[c.rar]} ${big ? 'big' : ''} ${own ? 'owned' : ''}" data-ft="${c.id}" aria-label="${esc(cosName(c))}">
        <span class="ft-pv">${cosPreview(c, P, big)}</span>
        <span class="ft-info"><small>${esc(t('r' + c.rar))} · ${esc(L(KIND[c.kind]))}</small><b>${esc(cosName(c))}</b>
        <span class="ft-price ${own ? '' : can ? '' : 'poor'}">${own ? '✓ ' + L({ es: 'En tu inventario', en: 'In your inventory' }) : I('coin') + ' ' + NX.fmtNum(c.coins)}</span></span></button>`; };
    box.innerHTML = `<div class="dshop">
      <div class="ds-head">
        <span class="ds-clock">${L({ es: 'Se renueva en', en: 'Refreshes in' })} <b id="dsClock">--:--:--</b></span></div>
      <h3 class="pk-group">${L({ es: 'Destacados', en: 'Featured' })}</h3><div class="ft-row feat">${D.featured.map((id) => tile(byId(id), true)).join('')}</div>
      <h3 class="pk-group">${L({ es: 'Diarios', en: 'Daily' })}</h3><div class="ft-row">${D.daily.map((id) => tile(byId(id), false)).join('')}</div>
      <p style="margin-top:18px"><button class="link" data-go="custom">${L({ es: 'Ir a tu Inventario', en: 'Go to your Inventory' })} ›</button></p></div>`;
    clearInterval(shopClock);
    const tick = () => { const c = box.querySelector('#dsClock'); if (!c) return clearInterval(shopClock); let s = Math.max(0, Math.floor((D.endsAt - Date.now()) / 1000)); if (s <= 0) { clearInterval(shopClock); return shopBody(el); } const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); s %= 60; c.textContent = [h, m, s].map((x) => String(x).padStart(2, '0')).join(':'); };
    tick(); shopClock = setInterval(tick, 1000);
    box.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => ui.go(b.dataset.go)));
    box.querySelectorAll('[data-ft]').forEach((b) => (b.onclick = () => cosModal(el, byId(b.dataset.ft))));
  }
  function cosModal(el, c) {
    const P = NX.profile.get(), own = P.owned.includes(c.id), can = P.coins >= c.coins;
    const m = ui.modal(`<div class="ftmodal r-${RARK[c.rar]}"><div class="ft-pv">${cosPreview(c, P, true)}</div><div class="sp"><small class="ft-rar">${esc(t('r' + c.rar))} · ${esc(L(KIND[c.kind]))}</small><h2>${esc(cosName(c))}</h2>
      <p class="muted">${own ? L({ es: 'Ya es tuyo. Equípalo en tu Inventario.', en: 'Already yours. Equip it in your locker (Customisation).' }) : L({ es: `Cuesta ${NX.fmtNum(c.coins)} monedas. Tienes ${NX.fmtNum(P.coins)}.`, en: `Costs ${NX.fmtNum(c.coins)} coins. You have ${NX.fmtNum(P.coins)}.` })}</p>
      <div class="acts"><button class="btn" id="ftX">${t('close')}</button>${own ? `<button class="btn pri" id="ftEq">${L({ es: 'Equipar', en: 'Equip' })}</button>` : `<button class="btn pri" id="ftBuy" ${can ? '' : 'disabled'}>${I('coin')} ${L({ es: 'Comprar', en: 'Buy' })} · ${NX.fmtNum(c.coins)}</button>`}</div></div></div>`);
    m.querySelector('#ftX').onclick = ui.closeModal;
    const eq = m.querySelector('#ftEq'); if (eq) eq.onclick = () => { NX.profile.equip(c.id); NX.audio.play('equip'); ui.closeModal(); NX.shell.renderHud(); };
    const bb = m.querySelector('#ftBuy'); if (bb) bb.onclick = () => {
      if (!NX.profile.buy(c.id)) { NX.audio.play('error'); return ui.toast(L({ es: 'No tienes monedas suficientes.', en: 'Not enough coins.' })); }
      NX.audio.play('coin'); NX.shell.notify('custom', L({ es: 'Comprado y equipado', en: 'Bought and equipped' }), cosName(c), true); NX.backend.pushCard && NX.backend.pushCard();
      ui.closeModal(); NX.shell.renderHud(); shopBody(el);
    };
  }
  function howTo(c) {
    if (c.world) return L({ es: 'Restaura ', en: 'Restore ' }) + L(NX.world(c.world).name);
    if (c.secret) return L({ es: 'Secreto de ', en: 'Secret of ' }) + L(NX.world(c.secret).name);
    if (c.level) return t('level') + ' ' + c.level;
    if (c.portal) return L({ es: 'Portal de Vesper o Intercambio', en: 'Vesper’s Portal or Exchange' });
    if (c.museum) return L({ es: `${c.museum} obras del museo`, en: `${c.museum} museum works` });
    if (c.album) return L({ es: `${c.album} cartas legendarias o míticas`, en: `${c.album} legendary or mythic cards` });
    return '';
  }
  async function openPack(type) {
    const res = NX.packs.open(type); if (!res) return;
    const ov = $('#opening'); ov.classList.add('on');
    ov.innerHTML = `<canvas id="opCv"></canvas><div id="opEnv" class="shake" role="button" tabindex="0" aria-label="${t('packs.tap')}">${NX.brand.envelope(type)}</div><div id="opCards"></div><div id="opHint">${t('packs.tap')}</div>`;
    NX.audio.music('off');
    const env = ov.querySelector('#opEnv'); env.focus();
    const fx = sparks(ov.querySelector('#opCv'));
    let shakes = setInterval(() => NX.audio.play('packShake'), 700);
    await new Promise((r) => { env.onclick = r; env.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') r(); }; });
    clearInterval(shakes);
    NX.audio.play('packTear'); fx.burst(innerWidth / 2, innerHeight / 2, '#f3dca4', 60);
    env.style.transition = 'transform .5s, opacity .5s'; env.style.transform = 'scale(1.3)'; env.style.opacity = '0';
    await NX.sleep(450); env.remove();
    const box = ov.querySelector('#opCards'), hint = ov.querySelector('#opHint'); hint.textContent = t('packs.reveal');
    const GLOW = ['transparent', '#7fc98a', '#6fb3ff', '#b88cff', '#f2c45a', '#ff7fc8'];
    box.innerHTML = res.res.map((r, i) => `<div class="flip" data-i="${i}" style="--glow:${GLOW[r.card.rar]}" tabindex="0"><div class="backf"></div><div>${ui.cardHTML(r.card, { sil: false, noCount: true })}${r.isNew ? `<span class="tag" style="position:absolute;left:12px;top:12px;z-index:3;background:var(--rift);color:#082522">${t('packs.newcard')}</span>` : `<span class="tag" style="position:absolute;left:12px;bottom:-30px;z-index:3">${t('packs.dup', { n: r.dust })}</span>`}</div></div>`).join('');
    ui.thumbs(box);
    const flips = [...box.querySelectorAll('.flip')];
    flips.forEach((f, i) => setTimeout(() => f.classList.add('in'), 120 + i * 160));
    let left = flips.length;
    const reveal = (f) => {
      if (f.classList.contains('up')) return;
      f.classList.add('up'); left--;
      const r = res.res[+f.dataset.i], rc = f.getBoundingClientRect();
      NX.audio.play('flip', r.card.rar); if (!r.isNew) setTimeout(() => NX.audio.play('dust'), 500);
      if (r.card.rar >= 2) fx.burst(rc.left + rc.width / 2, rc.top + rc.height / 2, GLOW[r.card.rar], 20 + r.card.rar * 18);
      if (!left) done();
    };
    flips.forEach((f) => { f.onclick = () => reveal(f); f.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') reveal(f); }; });
    function done() {
      hint.remove();
      const d = document.createElement('div'); d.id = 'opDone'; d.className = 'row';
      d.innerHTML = `${res.pityUsed ? `<span class="chip">${L({ es: 'Garantía aplicada', en: 'Guarantee applied' })}</span>` : ''}${NX.packs.count(type) ? `<button class="btn" id="opAgain">${t('packs.open')} (${NX.packs.count(type)})</button>` : ''}<button class="btn pri" id="opOk">${t('packs.done')}</button>`;
      ov.appendChild(d);
      d.querySelector('#opOk').onclick = close;
      const ag = d.querySelector('#opAgain'); if (ag) ag.onclick = () => { fx.stop(); openPack(type); };
      ui.celebrate(res.ach, res.unlocked);
    }
    function close() { fx.stop(); ov.classList.remove('on'); setTimeout(() => (ov.innerHTML = ''), 400); NX.audio.music('galeria'); ui.go('packs', 'portal', { instant: true }); }
  }
  /* ======================= PORTAL DE VESPER (gacha) ======================= */
  let gBanner = 'dest';
  const RARN = ['common', 'uncommon', 'rare', 'epic', 'legend', 'myth'];
  const GLOW = ['#cfc6b8', '#7fc98a', '#6fb3ff', '#b88cff', '#f2c45a', '#ff7fc8'];
  const left = (ms) => { let s = Math.max(0, Math.floor(ms / 1000)); const d = Math.floor(s / 86400); s %= 86400; const h = Math.floor(s / 3600); return d ? `${d} d ${h} h` : `${h} h ${Math.floor((s % 3600) / 60)} min`; };
  const artUrl = (c) => (c && c.src && c.src.t === 'art' && !c.src.crop ? new URL(`assets/art/${c.src.id}`, location.href).href : ''); // absoluta: se usa en variables CSS
  // fondo de una carta recortada de una hoja de colección: se pinta a un lienzo y se usa como imagen
  const BGU = new Map();
  async function cardBg(el, c) { if (!el || !c || !c.src.crop) return; try { let u = BGU.get(c.id); if (!u) { const cv = await NX.catalog.render(c.src, 960, Math.round(960 * c.src.crop[3] / c.src.crop[2])); u = cv.toDataURL('image/jpeg', 0.82); BGU.set(c.id, u); } el.style.setProperty('--img', `url(${u})`); } catch (e) {} }
  const wishIc = '<i class="wish-ic" aria-hidden="true"></i>';
  function portal(box, el) {
    const G = NX.gacha, [F, S] = G.banners(), B = gBanner === 'dest' ? F : S, P = NX.profile.get(), w = G.wishes();
    const pity = G.pity(B.id), toGo = G.PITY - pity, hi = G.highRate(pity + 1);
    const have = B.cards.filter((c) => P.cards[c.id]).length;
    box.innerHTML = `<section class="gp">
      <div class="gp-sel" role="tablist">${[F, S].map((b) => `<button class="gp-tab ${b.id === B.id ? 'on' : ''}" role="tab" aria-selected="${b.id === B.id}" data-gb="${b.id}" style="${b.id === 'dest' && artUrl(b.star) ? `--img:url('${artUrl(b.star)}')` : ''}"><small>${b.id === 'dest' ? L({ es: 'Destacado', en: 'Featured' }) : L({ es: 'Permanente', en: 'Standard' })}</small><b>${esc(L(b.name))}</b>${b.id === 'dest' ? `<em>${L({ es: 'Termina en', en: 'Ends in' })} ${left(b.ends - Date.now())}</em>` : `<em>${L({ es: 'Cualquier carta', en: 'Any card' })}</em>`}</button>`).join('')}</div>
      <div class="gp-ban ${B.id}" style="${B.id === 'dest' && artUrl(B.star) ? `--img:url('${artUrl(B.star)}')` : ''}">
        <div class="gp-tx">${B.id === 'dest' ? `<small class="gp-k">${L({ es: 'Portal destacado', en: 'Featured portal' })} · ${L({ es: 'termina en', en: 'ends in' })} ${left(B.ends - Date.now())}</small>
            <h2>${esc(L(B.name))}</h2>
            <p>${L({ es: 'La mitad de las cartas de cada rareza salen de esta colección. Si te toca una legendaria o mítica, hay un 50 % de que sea la <b>carta estrella</b>; si no lo es, la siguiente lo será seguro.', en: 'Half the cards of each rarity come from this collection. If you get a legendary or mythic, there is a 50% chance it is the <b>star card</b>; if not, the next one will be.' })}</p>
            <div class="gp-star"><span class="gp-sl">★ ${L({ es: 'Carta estrella', en: 'Star card' })}</span><b>${esc(L(B.star.title))}</b><span class="gp-rr" style="color:var(--r-${RARN[B.star.rar]})">${t('r' + B.star.rar)}</span>${P.cards[B.star.id] ? `<span class="chip">✓ ${L({ es: 'La tienes', en: 'You have it' })}</span>` : ''}</div>
            <div class="gp-mini">${B.cards.filter((c) => c.id !== B.star.id).map((c) => `<span class="gp-m ${P.cards[c.id] ? 'own' : ''}" title="${esc(L(c.title))}" style="--g:${GLOW[c.rar]}"><span data-thumb="${esc(c.id)}"></span></span>`).join('')}</div>
            ${exBlock(B)}
            <p class="gp-next">${L({ es: 'Siguiente colección destacada:', en: 'Next featured collection:' })} <b>${esc(L(NX.catalog.NEXO_COLLS[B.next].name))}</b></p>`
          : `<small class="gp-k">${L({ es: 'Portal permanente', en: 'Standard portal' })}</small><h2>${L({ es: 'Multiverso', en: 'Multiverse' })}</h2>
            <p>${L({ es: 'Cualquier ilustración que se puede conseguir: obras maestras, estilos, fotografía y las Colecciones NEXO. Su contador de seguridad es independiente del destacado.', en: 'Any illustration you can obtain: masterpieces, styles, photography and the NEXO Collections. Its safety counter is separate from the featured one.' })}</p>`}
          <p class="gp-have">${L({ es: `Tienes ${have} de ${B.cards.length} cartas de este portal`, en: `You have ${have} of ${B.cards.length} cards from this portal` })}</p></div>
        ${B.id === 'dest' ? `<div class="gp-hero">${ui.cardHTML(B.star, { sil: false, noCount: true })}</div>` : `<div class="gp-ring" aria-hidden="true"><i></i><i></i><i></i></div>`}
      </div>
      <div class="gp-bar">
        <div class="gp-w"><span class="gp-wn">${wishIc}<b>${w}</b><small>${L({ es: w === 1 ? 'destello' : 'destellos', en: w === 1 ? 'wish' : 'wishes' })}</small></span><button class="btn sm" id="gpBuy">+ ${L({ es: 'Conseguir', en: 'Get more' })}</button></div>
        <div class="gp-pity"><div class="row"><span>${L({ es: 'Legendaria o mítica asegurada en', en: 'Legendary or mythic guaranteed in' })} <b>${toGo}</b> ${L({ es: toGo === 1 ? 'tirada' : 'tiradas', en: toGo === 1 ? 'pull' : 'pulls' })}</span><span class="muted">${L({ es: 'siguiente tirada', en: 'next pull' })}: ${hi.toFixed(1).replace('.0', '')} %</span></div><div class="bar"><i style="width:${(pity / G.PITY) * 100}%"></i></div>${B.id === 'dest' && G.guaranteed() ? `<p class="gp-guar">★ ${L({ es: 'Tu próxima legendaria o mítica aquí será la carta estrella', en: 'Your next legendary or mythic here will be the star card' })}</p>` : ''}</div>
        <div class="gp-acts"><button class="btn gp-pull" data-pull="1">${L({ es: 'Tirar', en: 'Pull' })} ×1<small>${wishIc}1</small></button><button class="btn pri gp-pull" data-pull="10">${L({ es: 'Tirar', en: 'Pull' })} ×10<small>${wishIc}10 · ${L({ es: '1 épica o mejor', en: '1 epic or better' })}</small></button></div>
      </div>
      <div class="gp-foot"><button class="link" id="gpRules">${L({ es: 'Probabilidades y reglas', en: 'Odds and rules' })}</button><span>·</span><button class="link" id="gpHist">${L({ es: 'Historial', en: 'History' })}</button><span>·</span><span class="muted">${L({ es: 'Los destellos se ganan jugando: niveles, misiones, logros, pase, diario y supervivencia. Nunca con dinero real.', en: 'Wishes are earned by playing: levels, missions, achievements, pass, daily and survival. Never with real money.' })}</span></div>
    </section>`;
    ui.thumbs(box);
    cardBg(box.querySelector('.gp-ban.dest'), F.star); cardBg(box.querySelector('[data-gb="dest"]'), F.star);
    box.querySelectorAll('canvas[data-mesa]').forEach((cv) => NX.mesas.preview(cv, cv.dataset.mesa));
    box.querySelectorAll('[data-gb]').forEach((b) => (b.onclick = () => { gBanner = b.dataset.gb; NX.audio.play('page'); portal(box, el); }));
    box.querySelectorAll('[data-pull]').forEach((b) => (b.onclick = () => { const n = +b.dataset.pull; if (NX.gacha.wishes() < n) return buyWishes(n, () => portal(box, el)); pullAnim(B.id, n); }));
    box.querySelector('#gpBuy').onclick = () => buyWishes(1, () => portal(box, el));
    box.querySelector('#gpRules').onclick = () => gachaRules(F);
    box.querySelector('#gpHist').onclick = gachaHistory;
    const hc = box.querySelector('.gp-hero .card'); if (hc) hc.onclick = () => S.cardDetail(B.star.id);
  }
  /* mesa exclusiva del portal destacado: vista previa y cuánto falta para tenerla segura */
  function exBlock(B) {
    const G = NX.gacha, P = NX.profile.get(), id = 'table:ban-' + B.key, own = P.owned.includes(id), n = G.exCount(B.key);
    return `<div class="gp-ex ${own ? 'own' : ''}"><canvas data-mesa="ban-${B.key}" width="120" height="80"></canvas><div><span class="gp-sl">${L({ es: 'Mesa exclusiva de este portal', en: 'This portal’s exclusive table' })}</span>
      ${own ? `<b>✓ ${L({ es: 'Ya es tuya', en: 'It’s yours' })}</b>` : `<small>${L({ es: `${String(G.EX_RATE).replace('.', ',')} % por tirada · segura en la tirada ${G.EX_SURE} (llevas ${n}) · o ${G.TRADE.table} esquirlas en el Intercambio`, en: `${G.EX_RATE}% per pull · guaranteed on pull ${G.EX_SURE} (you’re at ${n}) · or ${G.TRADE.table} shards in the Exchange` })}</small><div class="bar"><i style="width:${Math.min(100, (n / G.EX_SURE) * 100)}%"></i></div>`}</div></div>`;
  }
  /* Intercambio: las esquirlas de portal (de cartas repetidas) se cambian por mesas de portales, cartas que te faltan de la colección destacada o destellos */
  function tradeBody(box, el) {
    const G = NX.gacha, P = NX.profile.get(), e = G.esq(), F = G.featured();
    const esqIc = `<span class="esq-ic" aria-hidden="true"></span>`;
    const price = (n) => `${esqIc}${NX.fmtNum(n)}`;
    const missing = F.cards.filter((c) => !P.cards[c.id]).sort((a, b) => a.rar - b.rar);
    const shown = G.shown(), all = G.FEATURED;
    box.innerHTML = `<section class="trade">
      <div class="tr-head orn"><div class="tr-bal">${esqIc}<b>${NX.fmtNum(e)}</b><small>${L({ es: 'esquirlas de portal', en: 'portal shards' })}</small></div>
        <p class="muted">${L({ es: 'Cada carta repetida que sale en el Portal de Vesper deja esquirlas (más cuanto más rara). Aquí las cambias por lo que quieras. Las mesas de los portales que ya han salido se quedan siempre a la venta.', en: 'Every duplicate card from Vesper’s Portal leaves shards (more for rarer cards). Exchange them here for whatever you want. Tables from portals that have already appeared stay on sale for good.' })}</p>
        <div class="tr-rates">${G.ESQ.map((n, k) => `<span style="color:var(--r-${RARN[k]})">${t('r' + k)} <b>${n}</b></span>`).join('')}</div></div>
      <h3>${L({ es: 'Destello', en: 'Wish' })}</h3>
      <div class="shopgrid"><div class="shop-item cos"><div class="pv"><span class="tr-wish">${wishIc}</span></div><small class="kind">${L({ es: 'Para el Portal', en: 'For the Portal' })}</small><b>${L({ es: '1 destello', en: '1 wish' })}</b><button class="btn sm ${e >= G.TRADE.wish ? 'pri' : ''}" data-tr="wish" ${e >= G.TRADE.wish ? '' : 'disabled'}>${price(G.TRADE.wish)}</button></div></div>
      <h3>${L({ es: `Cartas que te faltan de «${esc(L(F.name))}»`, en: `Cards you’re missing from “${esc(L(F.name))}”` })}</h3>
      ${missing.length ? `<div class="tr-cards">${missing.map((c) => { const pr = G.tradeCard(c); return `<div class="tr-card">${ui.cardHTML(c, { sil: false, noCount: true })}<button class="btn sm ${e >= pr ? 'pri' : ''}" data-tr="card" data-a="${esc(c.id)}" ${e >= pr ? '' : 'disabled'}>${price(pr)}</button></div>`; }).join('')}</div>` : `<p class="muted">✓ ${L({ es: 'Ya tienes toda la colección destacada.', en: 'You have the whole featured collection.' })}</p>`}
      <h3>${L({ es: 'Mesas de los portales', en: 'Portal tables' })}</h3>
      <div class="shopgrid">${all.map((k) => { const id = 'table:ban-' + k, own = P.owned.includes(id), open = shown.includes(k), can = open && e >= G.TRADE.table;
        return `<div class="shop-item cos ${own ? 'owned' : ''} ${open ? '' : 'soon'}"><div class="pv"><canvas class="swatch mesa" data-mesa="ban-${k}" width="180" height="120"></canvas></div><small class="kind">${L({ es: 'Mesa de portal', en: 'Portal table' })}</small><b>${esc(L(NX.catalog.NEXO_COLLS[k].name))}</b>
          ${own ? `<span class="owned-tag">✓ ${L({ es: 'Tuya', en: 'Yours' })}</span>` : open ? `<button class="btn sm ${can ? 'pri' : ''}" data-tr="table" data-a="${k}" ${can ? '' : 'disabled'}>${price(G.TRADE.table)}</button>` : `<small class="muted">${L({ es: 'Llega con su portal', en: 'Arrives with its portal' })}</small>`}</div>`; }).join('')}</div>
    </section>`;
    ui.thumbs(box);
    box.querySelectorAll('canvas[data-mesa]').forEach((cv, i) => setTimeout(() => NX.mesas.preview(cv, cv.dataset.mesa), 30 * i));
    box.querySelectorAll('[data-tr]').forEach((b) => (b.onclick = async () => {
      const kind = b.dataset.tr, a = b.dataset.a;
      const what = kind === 'wish' ? L({ es: '1 destello', en: '1 wish' }) : kind === 'card' ? L(NX.catalog.byId.get(a).title) : L({ es: 'la mesa de ', en: 'the table of ' }) + L(NX.catalog.NEXO_COLLS[a].name);
      const cost = kind === 'wish' ? G.TRADE.wish : kind === 'card' ? G.tradeCard(NX.catalog.byId.get(a)) : G.TRADE.table;
      if (kind !== 'wish' && !(await ui.confirm(L({ es: 'Intercambiar', en: 'Exchange' }), L({ es: `¿Cambiar ${cost} esquirlas por ${what}?`, en: `Exchange ${cost} shards for ${what}?` })))) return;
      if (G.trade(kind, a)) { NX.audio.play('coin'); NX.shell.notify(kind === 'table' ? 'custom' : 'star', L({ es: 'Intercambio hecho', en: 'Exchange done' }), what, true); NX.shell.renderHud && NX.shell.renderHud(); tradeBody(box, el); }
    }));
  }
  function buyWishes(need, then) {
    const G = NX.gacha, P = NX.profile.get(), w = G.wishes();
    const opt = (k, n, cost, cur) => `<button class="gp-buy ${G.canBuy(k) ? '' : 'off'}" data-wb="${k}" ${G.canBuy(k) ? '' : 'disabled'}><span>${wishIc}<b>${n}</b></span><em>${I(cur)} ${NX.fmtNum(cost)}</em>${k === 'coins10' ? `<small>${L({ es: '10 % menos', en: '10% off' })}</small>` : ''}</button>`;
    const b = ui.modal(`<h2>${L({ es: 'Conseguir destellos', en: 'Get wishes' })}</h2>
      <p class="muted">${need > w ? L({ es: `Te faltan ${need - w} para esta tirada. `, en: `You need ${need - w} more for this pull. ` }) : ''}${L({ es: 'Cámbialos por monedas o fragmentos del juego, o gánalos jugando: cada nivel, misiones, logros, el pase, el primer desafío del día y la supervivencia dan destellos.', en: 'Exchange in-game coins or shards, or earn them by playing: every level, missions, achievements, the pass, the first daily challenge and survival give wishes.' })}</p>
      <div class="gp-buys">${opt('coins', 1, G.PRICE.coins, 'coin')}${opt('coins10', 10, G.PRICE.coins10, 'coin')}${opt('shards', 1, G.PRICE.shards, 'shard')}</div>
      <p class="muted" style="font-size:13px">${L({ es: 'Tienes', en: 'You have' })} ${I('coin')} ${NX.fmtNum(P.coins)} · ${I('shard')} ${NX.fmtNum(P.shards)} · ${wishIc} ${w}</p>
      <div class="acts"><button class="btn" id="wbX">${t('close')}</button></div>`);
    b.querySelector('#wbX').onclick = () => { ui.closeModal(); then && then(); };
    b.querySelectorAll('[data-wb]').forEach((x) => (x.onclick = () => { if (G.buy(x.dataset.wb)) { NX.audio.play('coin'); NX.shell && NX.shell.renderHud(); ui.closeModal(); buyWishes(need, then); } }));
  }
  function gachaRules(F) {
    const G = NX.gacha, R = G.RATES;
    ui.modal(`<h2>${L({ es: 'Probabilidades y reglas', en: 'Odds and rules' })}</h2>
      <table class="tbl gp-odds"><thead><tr><th>${L({ es: 'Rareza', en: 'Rarity' })}</th><th>${L({ es: 'Por tirada', en: 'Per pull' })}</th><th>${L({ es: 'Repetida → polvo', en: 'Duplicate → dust' })}</th></tr></thead><tbody>${R.map((r, k) => `<tr><td><b style="color:var(--r-${RARN[k]})">${t('r' + k)}</b></td><td>${String(r).replace('.', ',')} %</td><td>${G.DUST[k]}</td></tr>`).join('')}</tbody></table>
      <ul class="gp-rl">
        <li>${L({ es: `<b>Seguridad:</b> desde la tirada ${G.SOFT + 1} sin legendaria ni mítica, su probabilidad sube un 6 % por tirada; en la ${G.PITY} está asegurada. Cada portal lleva su propio contador y no se pierde.`, en: `<b>Safety:</b> from pull ${G.SOFT + 1} without a legendary or mythic, its chance rises 6% per pull; pull ${G.PITY} guarantees one. Each portal has its own counter, which is never lost.` })}</li>
        <li>${L({ es: '<b>Tirada de 10:</b> siempre trae al menos una épica o mejor.', en: '<b>10-pull:</b> always includes at least one epic or better.' })}</li>
        <li>${L({ es: `<b>Destacado (${esc(L(F.name))}):</b> la mitad de las cartas de cada rareza son de la colección. Una legendaria o mítica tiene un 50 % de ser la carta estrella (${esc(L(F.star.title))}); si no lo es, la siguiente lo será. La colección destacada cambia cada 14 días.`, en: `<b>Featured (${esc(L(F.name))}):</b> half the cards of each rarity are from the collection. A legendary or mythic has a 50% chance of being the star card (${esc(L(F.star.title))}); if not, the next one will be. The featured collection changes every 14 days.` })}</li>
        <li>${L({ es: '<b>Repetidas:</b> se convierten en polvo de restauración, con el que fabricas la carta que quieras en el álbum.', en: '<b>Duplicates:</b> turn into restoration dust, which you use to craft any card you want in the album.' })}</li>
        <li>${L({ es: `<b>Esquirlas de portal:</b> cada repetida deja también ${G.ESQ.join(' / ')} esquirlas (de común a mítica), que se cambian en el Intercambio.`, en: `<b>Portal shards:</b> each duplicate also leaves ${G.ESQ.join(' / ')} shards (common to mythic), which you spend in the Exchange.` })}</li>
        <li>${L({ es: `<b>Mesa exclusiva:</b> cada portal destacado tiene una; sale con un ${String(G.EX_RATE).replace('.', ',')} % en cada tirada de ese portal y es segura en la tirada ${G.EX_SURE}. Cuando su portal ha salido, queda siempre a la venta en el Intercambio.`, en: `<b>Exclusive table:</b> each featured portal has one; it drops at ${G.EX_RATE}% on each pull in that portal and is guaranteed on pull ${G.EX_SURE}. Once its portal has appeared, it stays on sale in the Exchange.` })}</li>
        <li>${L({ es: '<b>Sin dinero real:</b> los destellos solo se ganan jugando o se cambian por monedas y fragmentos del juego.', en: '<b>No real money:</b> wishes are only earned by playing or exchanged for in-game coins and shards.' })}</li>
      </ul><div class="acts"><button class="btn pri" id="grX">${t('close')}</button></div>`, { wide: true }).querySelector('#grX').onclick = ui.closeModal;
  }
  function gachaHistory() {
    const h = NX.gacha.history();
    ui.modal(`<h2>${L({ es: 'Historial de tiradas', en: 'Pull history' })}</h2>${h.length ? `<div class="gp-hist"><table class="tbl"><tbody>${h.map(([at, id, rar, b, star]) => { const c = NX.catalog.byId.get(id); return `<tr><td class="muted">${new Date(at).toLocaleDateString(NX.i18n.lang)}</td><td><b style="color:var(--r-${RARN[rar]})">${star ? '★ ' : ''}${esc(c ? L(c.title) : id)}</b></td><td>${t('r' + rar)}</td><td class="muted">${b === 'dest' ? L({ es: 'Destacado', en: 'Featured' }) : L({ es: 'Multiverso', en: 'Multiverse' })}</td></tr>`; }).join('')}</tbody></table></div>` : `<p class="muted">${L({ es: 'Todavía no has tirado en el Portal.', en: 'You have not pulled at the Portal yet.' })}</p>`}
      <div class="acts"><button class="btn pri" id="ghX">${t('close')}</button></div>`, { wide: true }).querySelector('#ghX').onclick = ui.closeModal;
  }
  /* animación: el portal se abre, su color anuncia la mejor rareza y las cartas salen boca abajo */
  async function pullAnim(bid, n) {
    const out = NX.gacha.pull(bid, n); if (!out) return;
    NX.shell && NX.shell.renderHud();
    const ov = $('#opening'); ov.classList.add('on');
    const best = out.best, col = GLOW[Math.max(2, best)];
    ov.innerHTML = `<canvas id="opCv"></canvas><div class="gp-portal" id="gpP" role="button" tabindex="0" aria-label="${esc(L({ es: 'Abrir el portal', en: 'Open the portal' }))}" style="--c:${col}"><i></i><i></i><i></i><b></b></div><div id="opCards" class="${n === 10 ? 'ten' : 'one'}"></div><div id="opHint">${L({ es: 'Toca el portal', en: 'Tap the portal' })}</div><button class="btn sm gp-skip" id="gpSkip">${L({ es: 'Saltar', en: 'Skip' })}</button>`;
    NX.audio.music('off');
    const fx = sparks(ov.querySelector('#opCv')), por = ov.querySelector('#gpP'); por.focus();
    const reduced = NX.profile.get().settings.motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
    let skip = false; ov.querySelector('#gpSkip').onclick = () => { skip = true; por.click(); };
    let hum = setInterval(() => NX.audio.play('portal'), 900); NX.audio.play('portal');
    await new Promise((r) => { por.onclick = r; por.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') r(); }; });
    clearInterval(hum);
    por.classList.add('open'); NX.audio.play('packTear');
    if (!reduced && !skip) { await NX.sleep(500); por.classList.add('flare'); fx.burst(innerWidth / 2, innerHeight / 2, col, 40 + best * 20); if (best >= 4) NX.audio.play('restore'); await NX.sleep(700); }
    por.remove();
    const box = ov.querySelector('#opCards'), hint = ov.querySelector('#opHint'); hint.textContent = n === 10 ? L({ es: 'Toca cada carta o revélalas todas', en: 'Tap each card or reveal them all' }) : L({ es: 'Toca la carta', en: 'Tap the card' });
    box.innerHTML = out.res.map((r, i) => `<div class="flip ${r.card.rar >= 4 ? 'hi' : ''}" data-i="${i}" style="--glow:${GLOW[r.card.rar]}" tabindex="0"><div class="backf"></div><div>${ui.cardHTML(r.card, { sil: false, noCount: true })}${r.star ? `<span class="tag gp-st">★ ${L({ es: 'Estrella', en: 'Star' })}</span>` : r.isNew ? `<span class="tag gp-nw">${L({ es: 'Nueva', en: 'New' })}</span>` : `<span class="tag gp-du">+${r.dust} ${I('dust')}</span>`}</div></div>`).join('');
    ui.thumbs(box);
    const flips = [...box.querySelectorAll('.flip')];
    flips.forEach((f, i) => setTimeout(() => f.classList.add('in'), 80 + i * 90));
    let rest = flips.length;
    const reveal = (f, quiet) => {
      if (f.classList.contains('up')) return;
      f.classList.add('up'); rest--;
      const r = out.res[+f.dataset.i], rc = f.getBoundingClientRect();
      if (!quiet) { NX.audio.play('flip', r.card.rar); if (r.card.rar >= 2) fx.burst(rc.left + rc.width / 2, rc.top + rc.height / 2, GLOW[r.card.rar], 14 + r.card.rar * 16); }
      if (!rest) done();
    };
    flips.forEach((f) => { f.onclick = () => reveal(f); f.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') reveal(f); }; });
    if (n === 10) { const all = document.createElement('button'); all.className = 'btn sm'; all.id = 'gpAll'; all.textContent = L({ es: 'Revelar todas', en: 'Reveal all' }); ov.appendChild(all); all.onclick = () => { all.remove(); flips.forEach((f, i) => setTimeout(() => reveal(f, i % 3 !== 0), i * 110)); }; }
    if (skip) flips.forEach((f) => reveal(f, true));
    function done() {
      const a = ov.querySelector('#gpAll'); if (a) a.remove(); if (hint) hint.remove();
      const nw = out.res.filter((r) => r.isNew).length, dust = out.res.reduce((s2, r) => s2 + r.dust, 0), w = NX.gacha.wishes(); const esq = out.res.reduce((s2, r) => s2 + (r.esq || 0), 0);
      const d = document.createElement('div'); d.id = 'opDone'; d.className = 'row';
      d.innerHTML = `<span class="chip">${nw} ${L({ es: nw === 1 ? 'nueva' : 'nuevas', en: 'new' })}${dust ? ` · +${dust} ${L({ es: 'polvo', en: 'dust' })}` : ''}${esq ? ` · +${esq} ${L({ es: 'esquirlas', en: 'portal shards' })}` : ''}</span>${w >= n ? `<button class="btn" id="opAgain">${L({ es: 'Tirar otra vez', en: 'Pull again' })} ×${n} <small>(${w})</small></button>` : ''}<button class="btn pri" id="opOk">${L({ es: 'Continuar', en: 'Continue' })}</button>`;
      ov.appendChild(d);
      d.querySelector('#opOk').onclick = close;
      const ag = d.querySelector('#opAgain'); if (ag) ag.onclick = () => { fx.stop(); pullAnim(bid, n); };
      ui.celebrate(out.ach, out.unlocked);
      if (out.ex) {
        const x = document.createElement('div'); x.className = 'gp-exwin'; x.setAttribute('role', 'status');
        x.innerHTML = `<canvas data-mesa="${out.ex.slice(6)}" width="220" height="140"></canvas><div><small>${L({ es: '¡Mesa exclusiva del portal!', en: 'Exclusive portal table!' })}</small><b>${esc(ui.cosName(NX.profile.COSMETICS.find((c) => c.id === out.ex)))}</b><span class="muted">${L({ es: 'Ya está en tu Inventario', en: 'It’s in your Inventory now' })}</span></div>`;
        ov.appendChild(x); NX.mesas.preview(x.querySelector('canvas'), out.ex.slice(6)); NX.audio.play('restore');
        const rc = x.getBoundingClientRect(); fx.burst(rc.left + rc.width / 2, rc.top + rc.height / 2, '#f2c45a', 60);
      }
    }
    function close() { fx.stop(); ov.classList.remove('on'); setTimeout(() => (ov.innerHTML = ''), 400); NX.audio.music('galeria'); ui.go('packs', 'portal', { instant: true }); }
  }
  function sparks(cv) {
    const dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    const c = cv.getContext('2d'), P = []; let raf = 0, run = true;
    const loop = () => { if (!run) return; c.clearRect(0, 0, cv.width, cv.height); for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.l -= 0.012; if (p.l <= 0) { P.splice(i, 1); continue; } c.globalAlpha = p.l; c.fillStyle = p.col; c.beginPath(); c.arc(p.x * dpr, p.y * dpr, p.s * dpr, 0, 6.283); c.fill(); } c.globalAlpha = 1; raf = requestAnimationFrame(loop); };
    loop();
    return { burst(x, y, col, n) { if (NX.profile.get().settings.motion) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 1 + Math.random() * 6; P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, s: 1 + Math.random() * 3, l: 1, col }); } }, stop() { run = false; cancelAnimationFrame(raf); } };
  }

  /* ======================= MUSEO ======================= */
  /* ======================= TU GALERÍA =======================
     Tu espacio: salas pintadas (ui-museo-sala, 1536×1024) con 4 ganchos en la pared. Tú decides qué puzle montado
     cuelga en cada gancho y con qué marco; los que no cuelgas quedan en el almacén. Se abre una sala nueva cada 5
     puzles distintos montados. Tocar un cuadro abre su ficha. Los amigos ven tu galería tal como la colocas. */
  let gRoom = 0, moving = null;
  const RN = ['common', 'uncommon', 'rare', 'epic', 'legend', 'myth'];
  const FRAME_NAME = { auto: { es: 'Según rareza', en: 'By rarity' }, oro: { es: 'Oro', en: 'Gold' }, nogal: { es: 'Nogal', en: 'Walnut' }, ebano: { es: 'Ébano', en: 'Ebony' }, plata: { es: 'Plata', en: 'Silver' }, marfil: { es: 'Marfil', en: 'Ivory' }, cobre: { es: 'Cobre', en: 'Copper' } };
  /* marcos y ambientes de las colecciones NEXO: el CSS se genera a partir de NX.catalog.COLL_PRIZE */
  (function collStyles() {
    const CP = NX.catalog.COLL_PRIZE; let css = '';
    for (const [k, v] of Object.entries(CP)) {
      const [a, b, c] = v.fr;
      css += `.mframe.fr-col-${k}{background:linear-gradient(135deg,${a},${b} 22%,${c} 45%,${b} 62%,${a} 82%,${b})}.sw.fr-col-${k}{background:linear-gradient(135deg,${a},${b},${c})}`;
      css += `.mstage.th-col-${k}::before{background:radial-gradient(ellipse at 50% 18%,${v.glow}55,transparent 55%),linear-gradient(180deg,${v.tint}88,${v.tint}33 60%,${a}cc)}.thw.th-col-${k}{background:linear-gradient(135deg,${a},${v.tint} 55%,${v.glow})}`;
      FRAME_NAME['col-' + k] = NX.catalog.NEXO_COLLS[k].name;
    }
    const st = document.createElement('style'); st.id = 'collStyles'; st.textContent = css; document.head.appendChild(st);
  })();
  S.themeName = (th) => (th ? L(NX.catalog.NEXO_COLLS[th.slice(4)].name) : L({ es: 'Clásica', en: 'Classic' }));
  S.roomName = (r) => { const sp = NX.profile.space(), x = sp.rooms[r]; return x && x.n ? x.n : L({ es: 'Sala ', en: 'Room ' }) + (r + 1); };
  S.starsHTML = (id, big) => { const n = NX.profile.starsOf(id); return `<span class="stars ${big ? 'big' : ''}" aria-label="${n}/3">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`; };
  const frameCls = (id, c) => { const f = NX.profile.frameOf(id); return f === 'auto' ? 'r' + c.rar : 'fr-' + f; };
  const bestOf = (r) => { const b = Math.min(...Object.values(r.best || {}), Infinity); return b < Infinity ? b : 0; };
  async function paintInto(cv, src, H = 520) { try { const ar = await NX.catalog.aspect(src), W = Math.round(H * ar); const r = await NX.catalog.render(src, W, H); cv.width = W; cv.height = H; cv.getContext('2d').drawImage(r, 0, 0); } catch (e) {} }
  function fitStage(el) {
    const fit = () => { const st = el.querySelector('#mStage'); if (!st) return window.removeEventListener('resize', fit); const k = innerWidth < 760 ? innerWidth / (1536 * 0.66) : Math.max(innerWidth / 1536, innerHeight / 1024); st.style.width = 1536 * k + 'px'; st.style.height = 1024 * k + 'px'; st.style.setProperty('--u', (1024 * k) / 100 + 'px'); };
    fit(); window.addEventListener('resize', fit);
  }
  ui.register('museum', {
    music: 'galeria', amb: 'museo',
    show(el, arg) {
      if (arg && typeof arg === 'object' && arg.gal) { viewing = arg; viewIdx = 0; viewFrom = ui.prev !== 'museum' ? ui.prev : viewFrom; }
      else if (!arg && ui.prev !== 'museum') { viewing = null; moving = null; }
      if (arg && typeof arg === 'object' && arg.hang) { const w = NX.profile.where(arg.hang); if (w) gRoom = w[0]; }
      if (viewing) return friendWall(el);
      const P = NX.profile.get(), sp = NX.profile.space(), R = sp.rooms.length, open = NX.profile.roomsOpen();
      gRoom = NX.clamp(gRoom, 0, R - 1);
      const room = sp.rooms[gRoom], hung = sp.rooms.reduce((a, r) => a + r.s.filter(Boolean).length, 0), store = NX.profile.unhung(), done = Object.values(P.cards).filter((c) => c.restored).length;
      const nextAt = open < NX.profile.ROOMS_MAX ? (open - 1) * 5 - done : 0; // puzles que faltan para la siguiente sala
      const wall = room.s.map((id, k) => {
        if (!id) return `<button class="mwork mhook ${moving ? 'target' : ''}" data-hook="${k}" aria-label="${esc(L({ es: 'Gancho libre', en: 'Empty hook' }))}"><span class="mframe"><span class="mh-in"><b>+</b>${moving ? L({ es: 'Colgar aquí', en: 'Hang here' }) : L({ es: 'Colgar un puzle', en: 'Hang a puzzle' })}</span></span></button>`;
        const c = NX.catalog.byId.get(id), r = P.cards[id], mx = Math.max(0, ...(r.diffs || [])), b = bestOf(r);
        return `<button class="mwork done ${moving === id ? 'lift' : ''} ${moving && moving !== id ? 'target' : ''}" data-hook="${k}" data-id="${esc(id)}" aria-label="${esc(L(c.title))}"><span class="mframe ${frameCls(id, c)}"><canvas data-cimg="${esc(id)}"></canvas></span>
          <span class="mplaque"><b>${esc(L(c.title))}</b>${S.starsHTML(id)}<small>${mx ? mx + ' ' + t('pieces') : ''}${b ? ' · ' + NX.fmtTime(b) : ''}</small></span></button>`;
      }).join('');
      el.innerHTML = `<div class="mstage ${room.t ? 'th-' + room.t : ''}" id="mStage"><div class="mwall">${wall}</div></div>
        <div class="mhead glass"><h1>${L({ es: 'Tu galería', en: 'Your gallery' })}</h1><p>${L({ es: `${hung} colgados · ${store.length} en el almacén`, en: `${hung} hung · ${store.length} in storage` })}</p>
          <div class="mtabs"><button class="pill" id="gStore">${L({ es: 'Almacén', en: 'Storage' })} · ${store.length}</button>${store.length && sp.rooms.some((r) => r.s.includes(null)) ? `<button class="pill" id="gAuto">${L({ es: 'Colgar todo', en: 'Hang all' })}</button>` : ''}<button class="pill" id="gTheme">${L({ es: 'Ambiente', en: 'Theme' })}${NX.profile.collsDone().length ? '' : ''}</button><button class="pill" id="gName">${L({ es: 'Renombrar sala', en: 'Rename room' })}</button></div>
          <small>${I('info')} ${L({ es: 'Toca un gancho para colgar un puzle y un cuadro para ver su ficha, cambiar el marco o moverlo.', en: 'Tap a hook to hang a puzzle, and a painting to see its details, change the frame or move it.' })}</small></div>
        ${moving ? `<div class="mmove glass" role="status"><span>${L({ es: 'Elige dónde colgar', en: 'Choose where to hang' })} <b>«${esc(L(NX.catalog.byId.get(moving).title))}»</b> · ${L({ es: 'puedes cambiar de sala', en: 'you can switch rooms' })}</span><button class="btn sm" id="mvX">${t('cancel') || L({ es: 'Cancelar', en: 'Cancel' })}</button></div>` : ''}
        <div class="mnav"><button class="hbtn" id="mPrev" ${gRoom ? '' : 'disabled'} aria-label="${esc(L({ es: 'Sala anterior', en: 'Previous room' }))}">${I('back')}</button>
          <div class="mroom"><small>${L({ es: 'Sala', en: 'Room' })} ${gRoom + 1}/${R}</small><b>${esc(S.roomName(gRoom))}</b>${gRoom === R - 1 && nextAt > 0 ? `<i>${L({ es: `Nueva sala al montar ${nextAt} puzle${nextAt > 1 ? 's' : ''} más`, en: `New room after ${nextAt} more puzzle${nextAt > 1 ? 's' : ''}` })}</i>` : ''}</div>
          <button class="hbtn" id="mNext" ${gRoom < R - 1 ? '' : 'disabled'} aria-label="${esc(L({ es: 'Sala siguiente', en: 'Next room' }))}" style="transform:scaleX(-1)">${I('back')}</button></div>`;
      fitStage(el);
      el.querySelectorAll('[data-cimg]').forEach((cv) => { const c = NX.catalog.byId.get(cv.dataset.cimg); if (c) paintInto(cv, c.src); });
      el.querySelectorAll('[data-hook]').forEach((b) => (b.onclick = () => {
        const k = +b.dataset.hook, id = b.dataset.id;
        if (moving) { const m = moving; moving = null; if (m !== id) { NX.profile.hang(m, gRoom, k); NX.audio.play('place'); } ui.go('museum', null, { instant: true }); return; }
        if (id) galleryFicha(id); else pickFor(gRoom, k);
      }));
      const go = (d) => { gRoom += d; NX.audio.play('page'); ui.go('museum', null, { instant: true }); };
      el.querySelector('#mPrev').onclick = () => go(-1);
      el.querySelector('#mNext').onclick = () => go(1);
      el.querySelector('#gStore').onclick = () => pickFor(gRoom, room.s.indexOf(null), true);
      const au = el.querySelector('#gAuto'); if (au) au.onclick = () => { const n = NX.profile.autoHang(); NX.audio.play('place'); ui.toast(L({ es: `${n} puzles colgados`, en: `${n} puzzles hung` })); ui.go('museum', null, { instant: true }); };
      el.querySelector('#gTheme').onclick = () => themePicker(gRoom);
      el.querySelector('#gName').onclick = () => {
        const b = ui.modal(`<h2>${L({ es: 'Nombre de la sala', en: 'Room name' })}</h2><input id="rnIn" maxlength="28" value="${esc(room.n || '')}" placeholder="${esc(L({ es: 'Sala ', en: 'Room ' }) + (gRoom + 1))}" style="width:100%"><div class="acts"><button class="btn" id="rnX">${t('close')}</button><button class="btn pri" id="rnOk">${L({ es: 'Guardar', en: 'Save' })}</button></div>`);
        const inp = b.querySelector('#rnIn'); inp.focus(); inp.select();
        const ok = () => { NX.profile.renameRoom(gRoom, inp.value); ui.closeModal(); ui.go('museum', null, { instant: true }); };
        b.querySelector('#rnOk').onclick = ok; inp.onkeydown = (e) => { if (e.key === 'Enter') ok(); };
        b.querySelector('#rnX').onclick = ui.closeModal;
      };
      const mx = el.querySelector('#mvX'); if (mx) mx.onclick = () => { moving = null; ui.go('museum', null, { instant: true }); };
    },
  });
  /* ambiente de la sala: el clásico y uno por cada colección NEXO completada; las que faltan muestran cuánto queda */
  function themePicker(r) {
    const P = NX.profile.get(), sp = NX.profile.space(), cur = sp.rooms[r].t || '', open = NX.profile.themesFor();
    const all = [''].concat(Object.keys(NX.catalog.COLL_PRIZE).filter((k) => !NX.catalog.NEXO_COLLS[k].retired || open.includes('col-' + k)).map((k) => 'col-' + k));
    const b = ui.modal(`<h2>${L({ es: 'Ambiente de la sala', en: 'Room theme' })}</h2><p class="muted" style="margin-top:0">${L({ es: 'Completa una colección NEXO y reclama su premio en el álbum para desbloquear su ambiente y su marco.', en: 'Complete a NEXO collection and claim its prize in the album to unlock its theme and frame.' })}</p>
      <div class="thgrid">${all.map((th) => { const ok = open.includes(th), k = th.slice(4), col = k && NX.catalog.collections().find((c) => c.id === 'n:' + k), have = col ? col.cards.filter((x) => P.cards[x.id]).length : 0;
        return `<button class="thc ${th === cur ? 'on' : ''} ${ok ? '' : 'locked'}" data-th="${th}" ${ok ? '' : 'aria-disabled="true"'}><span class="thw ${th ? 'th-' + th : 'th-base'}"></span><b>${esc(S.themeName(th))}</b><small>${ok ? (th === cur ? L({ es: 'En uso', en: 'In use' }) : L({ es: 'Disponible', en: 'Available' })) : L({ es: `${have}/10 · te faltan ${10 - have}`, en: `${have}/10 · ${10 - have} to go` })}</small></button>`; }).join('')}</div>
      <div class="acts"><button class="btn" id="thX">${t('close')}</button></div>`, { wide: true });
    b.querySelector('#thX').onclick = ui.closeModal;
    b.querySelectorAll('[data-th]').forEach((x) => (x.onclick = () => {
      const th = x.dataset.th;
      if (!open.includes(th)) { ui.closeModal(); ui.go('album', 'n:' + th.slice(4)); return; }
      NX.profile.setRoomTheme(r, th); NX.audio.play('place'); ui.closeModal(); ui.go('museum', null, { instant: true });
    }));
  }
  /* elegir qué cuelga en un gancho (o, desde el almacén, en el primer gancho libre de la sala) */
  function pickFor(r, k, fromStore) {
    const P = NX.profile.get(), store = NX.profile.unhung(), hung = NX.catalog.cards.filter((c) => P.cards[c.id] && P.cards[c.id].restored && !store.includes(c.id));
    const item = (id, tag) => { const c = NX.catalog.byId.get(id); return `<button class="pickc r${c.rar}" data-pk="${esc(id)}" data-t="${esc(L(c.title).toLowerCase())}"><div data-thumb="${esc(id)}" style="width:100%;height:100%"></div>${tag ? `<em class="pk-new">${esc(tag)}</em>` : ''}<span>${esc(L(c.title))}</span></button>`; };
    const list = fromStore ? store.map((id) => item(id, '')) : [...store.map((id) => item(id, '')), ...hung.map((c) => item(c.id, S.roomName(NX.profile.where(c.id)[0])))];
    const b = ui.modal(`<h2>${fromStore ? L({ es: 'Almacén', en: 'Storage' }) : L({ es: 'Colgar un puzle', en: 'Hang a puzzle' })}</h2>
      <p class="muted" style="margin-top:0">${fromStore ? (k >= 0 ? L({ es: 'Los puzles que has montado y no están en la pared. Elige uno para colgarlo en esta sala.', en: 'Puzzles you have completed that are not on the wall. Pick one to hang it in this room.' }) : L({ es: 'Esta sala está llena: elige uno y luego toca el gancho donde quieres que vaya.', en: 'This room is full: pick one, then tap the hook where you want it.' })) : L({ es: 'Primero los del almacén. Si eliges uno que ya está colgado, se cambia de sitio.', en: 'Storage first. If you pick one that is already hung, it moves here.' })}</p>
      ${list.length ? `<input type="search" id="pkS" placeholder="${esc(L({ es: 'Buscar', en: 'Search' }))}" style="width:100%;margin-bottom:10px"><div class="picks">${list.join('')}</div>` : `<p class="empty">${L({ es: 'Todavía no has montado ningún puzle con tus ilustraciones. Cada puzle que termines podrá colgarse aquí.', en: 'You have not completed any puzzle with your illustrations yet. Every puzzle you finish can hang here.' })}</p>`}
      <div class="acts"><button class="btn" id="pkX">${t('close')}</button>${list.length ? '' : `<button class="btn pri" id="pkPlay">${L({ es: 'Jugar', en: 'Play' })}</button>`}</div>`, { wide: true });
    ui.thumbs(b);
    b.querySelector('#pkX').onclick = ui.closeModal;
    const pp = b.querySelector('#pkPlay'); if (pp) pp.onclick = () => { ui.closeModal(); S.freeSetup({ back: 'museum' }); };
    const si = b.querySelector('#pkS'); if (si) si.oninput = () => { const q = si.value.trim().toLowerCase(); b.querySelectorAll('[data-pk]').forEach((x) => (x.style.display = !q || x.dataset.t.includes(q) ? '' : 'none')); };
    b.querySelectorAll('[data-pk]').forEach((x) => (x.onclick = () => {
      ui.closeModal();
      if (k >= 0) { NX.profile.hang(x.dataset.pk, r, k); NX.audio.play('place'); } else { moving = x.dataset.pk; }
      ui.go('museum', null, { instant: true });
    }));
  }
  /* ficha de un cuadro de tu galería */
  function galleryFicha(id) {
    const c = NX.catalog.byId.get(id), P = NX.profile.get(), r = P.cards[id]; if (!c || !r) return;
    const sizes = (r.diffs || []).slice().sort((x, y) => x - y), n = NX.profile.starsOf(id), nextN = NX.profile.starTargets(id)[n], page = safeUrl(c.page);
    const m = c.museum ? NX.MUSEUM.find((x) => 'm:' + x.id === id) : null, col = NX.catalog.collections().find((x) => x.cards.some((y) => y.id === id));
    const b = ui.modal(`<div class="gfi"><div class="gfi-img"><div class="mframe ${frameCls(id, c)}" id="gfFrame"><div id="gfImg"></div></div>
        <div class="pills gfi-fr" role="group" aria-label="${esc(L({ es: 'Marco', en: 'Frame' }))}">${NX.profile.framesFor().map((f) => `<button class="pill sm ${NX.profile.frameOf(id) === f ? 'on' : ''}" data-fr="${f}"><i class="sw fr-${f === 'auto' ? 'r' + c.rar : f}"></i>${esc(L(FRAME_NAME[f]))}</button>`).join('')}</div></div>
      <div class="gfi-tx"><span class="tag" style="background:var(--r-${RN[c.rar]});color:#140f1c">${t('r' + c.rar)}</span><h2>${esc(L(c.title))}</h2>${c.fullTitle ? `<p class="muted" style="margin:0 0 4px;font-size:13.5px">${esc(c.fullTitle)}</p>` : ''}<p class="muted" style="margin:0 0 10px">${esc(c.artist || '')}${c.date ? ' · ' + esc(c.date) : ''}</p>
        <div class="gfi-st">${S.starsHTML(id, true)}<small>${nextN ? L({ es: `Siguiente estrella: móntalo a ${nextN} piezas o más`, en: `Next star: complete it at ${nextN} pieces or more` }) : L({ es: 'Dominio completo', en: 'Fully mastered' })}</small></div>
        <dl><dt>${L({ es: 'Montado por primera vez', en: 'First completed' })}</dt><dd>${esc(new Date(r.restored).toLocaleDateString(NX.i18n.lang))}</dd>
        ${col ? `<dt>${L({ es: 'Colección', en: 'Collection' })}</dt><dd>${esc(L(col.name))}</dd>` : ''}
        ${m ? `<dt>${t('museum.movement')}</dt><dd>${esc(L(m.movement))}</dd><dt>${L({ es: 'Ubicación', en: 'Location' })}</dt><dd>${esc(m.place)}</dd>` : ''}
        <dt>${t('museum.source')}</dt><dd>${page ? `<a class="link" href="${esc(page)}" target="_blank" rel="noopener">${esc(c.source || page)}</a>` : esc(c.source || '—')}</dd><dt>${t('museum.license')}</dt><dd>${esc(c.license || '—')}</dd></dl>
        ${sizes.length ? `<table class="tbl" style="margin-top:8px"><thead><tr><th>${L({ es: 'Piezas', en: 'Pieces' })}</th><th style="text-align:right">${L({ es: 'Mejor tiempo', en: 'Best time' })}</th></tr></thead><tbody>${sizes.map((s) => `<tr><td>${s}</td><td style="text-align:right">${r.best && r.best[s] ? NX.fmtTime(r.best[s]) : '—'}</td></tr>`).join('')}</tbody></table>` : ''}
        ${m ? `<h3 style="margin-top:14px">${t('museum.context')}</h3><p>${esc(L(m.context))}</p><h3>${t('museum.facts')}</h3><ul>${m.facts.map((f) => `<li>${esc(L(f))}</li>`).join('')}</ul>` : ''}</div></div>
      <div class="acts"><button class="btn" id="gfOff">${L({ es: 'Quitar de la pared', en: 'Take down' })}</button><button class="btn" id="gfMove">${L({ es: 'Cambiar de sitio', en: 'Move' })}</button><button class="btn" id="gfIns">${t('album.inspect')}</button><button class="btn pri" id="gfPlay">${L({ es: 'Volver a montar', en: 'Play again' })}</button></div>`, { wide: true });
    NX.catalog.aspect(c.src).then(async (ar) => { const W = 760, cv = await NX.catalog.render(c.src, W, Math.round(W / ar)); cv.style.cssText = 'width:100%;display:block'; b.querySelector('#gfImg').appendChild(cv); }).catch(() => {});
    b.querySelectorAll('[data-fr]').forEach((x) => (x.onclick = () => { NX.profile.setFrame(id, x.dataset.fr); b.querySelectorAll('[data-fr]').forEach((y) => y.classList.toggle('on', y === x)); b.querySelector('#gfFrame').className = 'mframe ' + frameCls(id, c); NX.audio.play('ui'); }));
    b.querySelector('#gfOff').onclick = () => { NX.profile.unhang(id); ui.closeModal(); ui.toast(L({ es: 'Guardado en el almacén', en: 'Moved to storage' })); ui.go('museum', null, { instant: true }); };
    b.querySelector('#gfMove').onclick = () => { moving = id; ui.closeModal(); ui.go('museum', null, { instant: true }); };
    b.querySelector('#gfIns').onclick = () => ui.inspect(c.src, `<b>${esc(L(c.title))}</b> · ${esc(c.artist || '')} · ${esc(c.date || '')}`);
    b.querySelector('#gfPlay').onclick = () => { ui.closeModal(); S.freeSetup({ card: id, world: null, back: 'museum' }); };
  }
  S.galleryFicha = galleryFicha;
  S.galleryFocus = (id) => { const w = NX.profile.where(id); if (w) gRoom = w[0]; };
  /* ---------- galería de otro jugador (amigo o de la clasificación): solo mirar ---------- */
  let viewing = null, viewIdx = 0, viewFrom = 'multi';
  function friendWall(el) {
    const v = viewing, ok = (x) => Array.isArray(x) && NX.catalog.byId.has(x[0]);
    // nuevas: sala por sala con huecos (galR); antiguas: los últimos montados, de 4 en 4
    let walls; if (Array.isArray(v.galR)) { walls = []; for (let i = 0; i < (v.gal || []).length; i += 4) walls.push(v.gal.slice(i, i + 4).filter(ok)); walls = walls.filter((w) => w.length); } else { const l = (v.gal || []).filter(ok); walls = []; for (let i = 0; i < l.length; i += 4) walls.push(l.slice(i, i + 4)); }
    const list = walls.flat(), rooms = Math.max(1, walls.length); viewIdx = NX.clamp(viewIdx, 0, rooms - 1);
    const part = walls[viewIdx] || [], nm = esc(v.name || L({ es: 'Jugador', en: 'Player' }));
    const rname = Array.isArray(v.galR) && v.galR[viewIdx] ? esc(String(v.galR[viewIdx]).slice(0, 28)) : L({ es: 'Sala ', en: 'Room ' }) + (viewIdx + 1);
    const wall = part.length ? part.map(([id, n, ms, day]) => { const c = NX.catalog.byId.get(id); return `<button class="mwork done" data-fw="${esc(id)}" aria-label="${esc(L(c.title))}"><span class="mframe r${c.rar}"><canvas data-cimg="${esc(id)}"></canvas></span>
        <span class="mplaque"><b>${esc(L(c.title))}</b><small>${n ? n + ' ' + t('pieces') : ''}${ms ? ' · ' + NX.fmtTime(ms) : ''}</small>${day ? `<i>${esc(new Date(day + 'T12:00:00').toLocaleDateString(NX.i18n.lang))}</i>` : ''}</span></button>`; }).join('')
      : `<div class="mempty glass"><b>${L({ es: 'Su galería está vacía', en: 'Their gallery is empty' })}</b><p>${L({ es: 'Todavía no ha colgado ningún puzle.', en: 'They have not hung any puzzle yet.' })}</p></div>`;
    el.innerHTML = `<div class="mstage" id="mStage"><div class="mwall">${wall}</div></div>
      <div class="mhead glass"><h1>${L({ es: 'Galería de ', en: 'Gallery of ' })}${nm}</h1><p>${L({ es: `${v.galN || list.length} puzles montados · ${list.length} colgados`, en: `${v.galN || list.length} puzzles completed · ${list.length} hung` })}</p>
        <div class="mtabs"><button class="pill" id="fwBack">${I('back')} ${L({ es: 'Volver', en: 'Back' })}</button><button class="pill" id="fwMine">${L({ es: 'Ver la mía', en: 'See mine' })}</button></div></div>
      <div class="mnav"><button class="hbtn" id="mPrev" ${viewIdx ? '' : 'disabled'} aria-label="${esc(L({ es: 'Anterior', en: 'Previous' }))}">${I('back')}</button>
        <div class="mroom"><small>${L({ es: 'Sala', en: 'Room' })} ${viewIdx + 1}/${rooms}</small><b>${rname}</b></div>
        <button class="hbtn" id="mNext" ${viewIdx < rooms - 1 ? '' : 'disabled'} aria-label="${esc(L({ es: 'Siguiente', en: 'Next' }))}" style="transform:scaleX(-1)">${I('back')}</button></div>`;
    fitStage(el);
    el.querySelectorAll('[data-cimg]').forEach((cv) => { const c = NX.catalog.byId.get(cv.dataset.cimg); if (c) paintInto(cv, c.src); });
    el.querySelectorAll('[data-fw]').forEach((b) => (b.onclick = () => { const it = list.find((x) => x[0] === b.dataset.fw), c = NX.catalog.byId.get(it[0]);
      const m = ui.modal(`<div class="row" style="align-items:flex-start;gap:22px;flex-wrap:wrap"><div id="fwImg" style="flex:1 1 380px;min-width:260px"></div><div style="flex:1 1 220px"><h2>${esc(L(c.title))}</h2><p class="muted">${esc(c.artist || '')}${c.date ? ' · ' + esc(c.date) : ''}</p>
        <dl>${it[1] ? `<dt>${L({ es: 'Su puzle más grande', en: 'Their biggest puzzle' })}</dt><dd>${it[1]} ${t('pieces')}</dd>` : ''}${it[2] ? `<dt>${L({ es: 'Su mejor tiempo', en: 'Their best time' })}</dt><dd>${NX.fmtTime(it[2])}</dd>` : ''}${it[3] ? `<dt>${L({ es: 'Montado por primera vez', en: 'First completed' })}</dt><dd>${esc(new Date(it[3] + 'T12:00:00').toLocaleDateString(NX.i18n.lang))}</dd>` : ''}
        <dt>${L({ es: '¿La tienes?', en: 'Do you have it?' })}</dt><dd>${NX.profile.get().cards[c.id] ? L({ es: 'Sí, está en tu álbum', en: 'Yes, it is in your album' }) : L({ es: 'Todavía no', en: 'Not yet' })}</dd></dl></div></div><div class="acts"><button class="btn pri" id="fwX">${t('close')}</button></div>`, { wide: true });
      (async () => { try { const ar = await NX.catalog.aspect(c.src), W = 760, H = Math.round(W / ar); const r = await NX.catalog.render(c.src, W, H); r.style.cssText = 'width:100%;height:auto;border-radius:8px;display:block'; m.querySelector('#fwImg').appendChild(r); } catch (e) {} })();
      m.querySelector('#fwX').onclick = ui.closeModal; }));
    el.querySelector('#mPrev').onclick = () => { viewIdx--; NX.audio.play('page'); friendWall(el); };
    el.querySelector('#mNext').onclick = () => { viewIdx++; NX.audio.play('page'); friendWall(el); };
    el.querySelector('#fwBack').onclick = () => { viewing = null; ui.go(viewFrom || 'multi'); };
    el.querySelector('#fwMine').onclick = () => { viewing = null; ui.go('museum', 'mine'); };
  }
})();
