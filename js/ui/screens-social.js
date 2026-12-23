'use strict';
/* NEXO · personalización, desafíos (diario, misiones, eventos, logros) y multijugador/social */
(function () {
  const { $, esc } = NX;
  const ui = NX.ui, t = NX.t, L = NX.L, I = (n) => NX.brand.icon(n), S = NX.screens;

  /* ======================= PERSONALIZACIÓN ======================= */
  let dressTab = 'skin';
  const TABS = [['skin', 'custom.skins'], ['aura', 'custom.aura'], ['title', 'custom.titles'], ['frame', 'custom.frames'], ['table', 'custom.tables'], ['fx', 'custom.fx'], ['snd', 'set.sfx'], ['music', 'custom.music']];
  ui.register('custom', {
    music: () => menuMusic(), amb: 'santuario',
    show(el) {
      el.innerHTML = `<div class="wrap">${ui.top(t('custom.title'), '')}<div class="dress"><div class="stage" id="dStage"></div><div><div class="dtabs">${TABS.map(([k, n]) => `<button class="dtab ${dressTab === k ? 'on' : ''}" data-dt="${k}">${t(n)}</button>`).join('')}</div><div id="dBody"></div></div></div></div>`;
      el.querySelectorAll('[data-dt]').forEach((b) => (b.onclick = () => { dressTab = b.dataset.dt; el.querySelectorAll('[data-dt]').forEach((x) => x.classList.toggle('on', x === b)); body(el); }));
      stage(el); body(el);
    },
  });
  function menuMusic() { const m = NX.profile.get().equip.music; return m && m !== 'santuario' ? m : 'menu'; }
  S.menuMusic = menuMusic;
  function stage(el) {
    const P = NX.profile.get();
    el.querySelector('#dStage').innerHTML = NX.shell.vesperFigure(P) + `<div style="position:absolute;left:0;right:0;bottom:12px;text-align:center"><b style="font-family:var(--hd);font-size:22px">${esc(P.name || 'Vesper')}</b><div class="gold">${esc(L(NX.profile.TITLES[P.equip.title] || ''))}</div></div>`;
  }
  function howto(c) {
    if (c.shop && NX.profile.ROTATING.includes(c.kind)) return NX.profile.forSale(c) ? `${L({ es: 'Hoy en la tienda', en: 'In the shop today' })} · ${I('coin')} ${c.coins}` : L({ es: 'Tienda del día (rota)', en: 'Daily shop (rotates)' });
    if (c.coins) return `${I('coin')} ${c.coins}`;
    if (c.shards) return `${I('shard')} ${c.shards}`;
    if (c.world) return L({ es: 'Restaura ', en: 'Restore ' }) + L(NX.world(c.world).name);
    if (c.secret) return L({ es: 'Secreto de ', en: 'Secret of ' }) + L(NX.world(c.secret).name);
    if (c.level) return t('level') + ' ' + c.level;
    if (c.museum) return L({ es: `Restaura ${c.museum} obras del museo`, en: `Restore ${c.museum} museum works` });
    if (c.album) return L({ es: `${c.album} cartas legendarias o míticas`, en: `${c.album} legendary or mythic cards` });
    return '';
  }
  const SW = { table: { nogal: '#4a3022', roble: '#b08356', fieltro: '#1f4a37', pizarra: '#2a3036', lino: '#d9cdb8', noche: '#16161d', terracota: '#8c4a30' }, frame: NX.ui.FRAME_COL, fx: { destello: '#f3dca4', ondas: '#63e2d4', petalos: '#ff9ec8', luciernagas: '#d8ff7a' }, snd: { madera: '#8a5a30', suave: '#b8a0e0', cristal: '#bfe8ff', gota: '#5ac0e8', koto: '#c0303a', campana: '#e0b050', retro: '#ff3ea5' } };
  function body(el) {
    const P = NX.profile.get(), box = el.querySelector('#dBody');
    if (dressTab === 'title') {
      box.innerHTML = `<div class="swatches" style="flex-direction:column;align-items:stretch">${Object.entries(NX.profile.TITLES).map(([id, n]) => { const own = P.titles.includes(id); return `<button class="qrow ${P.equip.title === id ? 'ok' : ''}" data-title="${id}" ${own ? '' : 'disabled'} style="text-align:left;${own ? '' : 'opacity:.45'}"><i></i><span class="sp">${esc(L(n))}</span>${own ? (P.equip.title === id ? `<span class="gold">${t('custom.equipped')}</span>` : '') : I('lock')}</button>`; }).join('')}</div><p class="muted" style="font-size:14px">${L({ es: 'Los títulos se ganan con secretos de mundos, logros y colecciones.', en: 'Titles are earned through world secrets, achievements and collections.' })}</p>`;
      box.querySelectorAll('[data-title]').forEach((b) => (b.onclick = () => { NX.profile.setTitle(b.dataset.title); NX.backend.pushCard(); stage(el); body(el); }));
      return;
    }
    // inventario: solo lo que ya tienes; lo demás está en la Tienda o se gana jugando
    const all = NX.profile.COSMETICS.filter((c) => c.kind === dressTab && (!c.retired || P.owned.includes(c.id))), list = all.filter((c) => P.owned.includes(c.id)), more = all.length - list.length;
    box.innerHTML = `<div class="swatches">${list.map((c) => {
      const own = P.owned.includes(c.id), on = dressTab === 'acc' ? P.equip.acc.includes(c.key) : P.equip[dressTab] === c.key;
      let sw = '';
      if (dressTab === 'skin') { const s = NX.brand.SKINS[c.key], img = NX.brand.SKIN_IMG[c.key]; sw = `<span style="width:100%;height:100%;background:${img ? `url('${img}') 50% 6%/230% no-repeat,` : ''}linear-gradient(135deg,${s.cloak[0]},${s.cloak[1]});border:3px solid ${s.trim};border-radius:50%"></span>`; }
      else if (dressTab === 'aura') { const a = NX.brand.AURAS[c.key]; sw = `<span style="width:70%;height:70%;border-radius:50%;background:${a === 'prism' ? 'conic-gradient(#ff7fc8,#ffe08a,#63e2d4,#b88cff,#ff7fc8)' : a || 'transparent'};box-shadow:0 0 14px ${a && a !== 'prism' ? a : '#fff'}"></span>`; }
      else if (dressTab === 'music' || dressTab === 'bg') sw = `<span data-th="${c.key}" style="width:100%;height:100%"></span>`;
      else if (dressTab === 'table') sw = `<canvas data-mesa="${c.key}" width="112" height="112" style="width:100%;height:100%;display:block"></canvas>`;
      else if (dressTab === 'acc') sw = I({ scarf: 'flag', frost: 'star', mask: 'eye', crown: 'star', halo: 'ghost' }[c.key] || 'star');
      else if (dressTab === 'fx') sw = `<canvas data-fx="${c.key}" width="112" height="112" style="width:100%;height:100%;display:block;background:radial-gradient(circle,#2a2036,#140f1c)"></canvas>`;
      else sw = `<span style="width:100%;height:100%;background:${(SW[dressTab] || {})[c.key] || (dressTab === 'fx' && NX.FX_EXTRA[c.key] ? `radial-gradient(circle,${NX.FX_EXTRA[c.key].cols[0]},${NX.FX_EXTRA[c.key].cols[1]})` : dressTab === 'frame' ? NX.ui.FRAME_COL[c.key] : '#555')}"></span>`;
      const nm = c.kind === 'skin' ? L(NX.brand.SKINS[c.key].name) : c.kind === 'table' ? L(ui.TABLE_NAMES[c.key]) : c.name ? L(c.name) : c.key;
      const rk = c.rar != null ? ` r-${['common', 'uncommon', 'rare', 'epic', 'legend', 'myth'][c.rar]} rarb` : '';
      return `<button class="sw ${on ? 'on' : ''} ${own ? '' : 'lock'}${rk}" data-cos="${c.id}" title="${esc(nm)}${c.rar != null ? ' · ' + esc(t('r' + c.rar)) : ''}"><span class="s">${sw}</span><span>${esc(nm)}</span>${own ? '' : `<span class="p">${howto(c)}</span>`}</button>`;
    }).join('')}</div><p class="inv-more muted">${list.length} / ${all.length}${more ? ` · ${L({ es: 'El resto se compra en la Tienda o se gana jugando.', en: 'The rest is bought in the Shop or earned by playing.' })} <button class="link" data-go="packs" data-arg="${dressTab === 'table' ? 'table' : dressTab === 'frame' ? 'frame' : dressTab === 'fx' || dressTab === 'snd' ? 'fx' : 'look'}">${L({ es: 'Ir a la Tienda', en: 'Go to the Shop' })} ›</button>` : ''}</p>${dressTab === 'music' ? `<p class="muted" style="font-size:14px">${L({ es: 'La música elegida suena en el menú. Pulsa una pista desbloqueada para escucharla.', en: 'The chosen music plays in the menu. Tap an unlocked track to hear it.' })}</p>` : ''}`;
    box.querySelectorAll('canvas[data-mesa]').forEach((cv, i) => setTimeout(() => {
      if (cv.dataset.mesa !== 'mundo') return NX.mesas.preview(cv, cv.dataset.mesa);
      // «Tapete de cada mundo»: cuatro tapetes de mundos en mosaico
      const c = cv.getContext('2d'), h = cv.width / 2;
      ['glaciar', 'terciopelo', 'arenisca', 'astral'].forEach((id, k) => { const t = NX.canvas(h, h); NX.mesas.preview(t, id); c.drawImage(t, (k % 2) * h, Math.floor(k / 2) * h); });
    }, 30 * i));
    box.querySelectorAll('canvas[data-fx]').forEach((cv) => ui.fxPreview(cv, cv.dataset.fx));
    box.querySelectorAll('[data-th]').forEach(async (h) => { const w = NX.world(h.dataset.th); if (!w) return; try { const cv = await NX.catalog.render(NX.catalog.ref(NX.catalog.HERO[w.id]), 112, 112); cv.style.cssText = 'width:100%;height:100%'; h.appendChild(cv); } catch (e) {} });
    box.querySelectorAll('[data-cos]').forEach((b) => (b.onclick = async () => {
      const c = NX.profile.COSMETICS.find((x) => x.id === b.dataset.cos);
      if (NX.profile.owns(c.id)) { NX.profile.equip(c.id); NX.audio.play('ui'); if (c.kind === 'music') NX.audio.music(c.key); if (c.kind === 'snd') { NX.audio.set({ snd: c.key }); NX.audio.play('snap'); } NX.backend.pushCard(); }
      else if (c.shop && NX.profile.ROTATING.includes(c.kind) && !NX.profile.forSale(c)) {
        ui.toast(L({ es: 'Hoy no está en la Tienda del día. La tienda cambia cada medianoche: vuelve a mirar mañana.', en: 'Not in today\'s Daily shop. The shop changes every midnight: check again tomorrow.' }));
        return;
      } else if (c.coins || c.shards) {
        if (await ui.confirm(L({ es: 'Disponible en la Tienda', en: 'Available in the Shop' }), `${b.title} · ${c.coins ? c.coins + ' ' + t('coins').toLowerCase() : c.shards + ' ' + t('shards').toLowerCase()}`, L({ es: 'Ir a la Tienda', en: 'Go to the Shop' }))) return ui.go('packs', ['skin', 'aura', 'acc'].includes(c.kind) ? 'look' : 'table');
        return;
      } else ui.toast(`${t('custom.howto')}: ${b.querySelector('.p').textContent}`);
      stage(el); body(el);
      
    }));
  }

  /* ======================= DESAFÍOS ======================= */
  S.dailyCard = function (day = NX.dayKey()) {
    // los puzles de la campaña (historia e inspiraciones de los mundos) solo se juegan en la campaña o, ya desbloqueados, en libre y en cooperativo
    // cada día, una de las ilustraciones exclusivas del diario (en orden, para que nadie se quede sin ninguna)
    const d = NX.catalog.dailyFor(day); if (d) return d;
    const pool = NX.catalog.cards.filter((c) => !c.derived && c.rar <= 3 && !NX.catalog.isLocked(c) && !c.event);
    return pool[NX.hash('daily' + day) % pool.length];
  };
  S.startDaily = async function () {
    const day = NX.dayKey(), c = S.dailyCard(day), { n, mods } = S.dailyParams(day);
    const cfg = await NX.game.make({ mode: 'daily', key: 'daily:' + day, n, src: c.src, seed: NX.hash(day) % 1e6, title: c.title, card: c.id, mods, daily: day, back: 'chal', id: 'daily:' + day });
    const saved = NX.LS.get('nexo.mr.save.' + cfg.id, null);
    NX.game.start(cfg, saved && saved.cfg ? saved : null);
  };
  /* ---------- pase de temporada ---------- */
  ui.register('pass', {
    music: () => menuMusic(), amb: 'santuario',
    show(el) {
      const SS = NX.SEASON, ps = NX.profile.pass(), th = SS.theme(ps.s), P = NX.profile.get();
      const days = Math.max(0, Math.ceil((SS.endsAt() - Date.now()) / 864e5)), inLv = ps.lv >= SS.LEVELS ? SS.PER : ps.pt - ps.lv * SS.PER;
      const exOf = (r) => (r.ex === 'title' ? SS.exId('title', th) : r.ex ? SS.exId(r.ex, th) : null);
      const exHtml = (r) => {
        if (r.ex === 'title') return `<span class="ps-ex ps-title">«${esc(L(th.title))}»</span><small>${L({ es: 'Título exclusivo', en: 'Exclusive title' })}</small>`;
        if (r.ex === 'frame') return `<span class="ps-ex">${ui.avatar({ skin: P.equip.skin, frame: 'temp-' + th.id })}</span><small>${L({ es: 'Marco exclusivo', en: 'Exclusive frame' })}</small>`;
        if (r.ex === 'aura') return `<span class="ps-ex ps-aura" style="--a:${th.aura}"></span><small>${L({ es: 'Aura exclusiva', en: 'Exclusive aura' })}</small>`;
        return '';
      };
      const rwText = (r) => ui.gotText([r.coins ? ['coins', r.coins] : null, r.shards ? ['shards', r.shards] : null, ...Object.entries(r.packs || {}).map(([k, n]) => ['pack', k, n])].filter(Boolean));
      const cells = SS.TRACK.map((r, i) => {
        const l = i + 1, got = ps.lv >= l, next = ps.lv + 1 === l;
        return `<div class="ps-cell ${got ? 'got' : ''} ${next ? 'next' : ''} ${r.ex ? 'ex' : ''}" ${next ? 'id="psNext"' : ''}><b class="ps-l">${l}</b>${r.ex ? exHtml(r) : ''}<span class="ps-rw">${esc(rwText(r))}</span>${got ? `<i class="ps-ok">✓</i>` : ''}</div>`;
      }).join('');
      const how = [
        [L({ es: 'Cada puzle terminado', en: 'Every puzzle you finish' }), L({ es: '8 PT + más cuantas más piezas (100 piezas ≈ 33 PT)', en: '8 PT + more for bigger puzzles (100 pieces ≈ 33 PT)' })],
        [L({ es: 'Desafío diario', en: 'Daily challenge' }), L({ es: '+40 PT extra', en: '+40 bonus PT' })],
        [L({ es: 'Cada misión cobrada', en: 'Each mission claimed' }), '+25 PT'],
        [L({ es: 'Puzles del evento', en: 'Event puzzles' }), L({ es: '+15 PT extra', en: '+15 bonus PT' })],
      ];
      el.innerHTML = `<div class="wrap">${ui.top(L(th.name), L({ es: `Pase gratuito · termina en ${days} ${days === 1 ? 'día' : 'días'}`, en: `Free pass · ends in ${days} ${days === 1 ? 'day' : 'days'}` }))}
        <section class="orn box ps-head" style="--tc:${th.frame}">
          <div class="ps-lv"><small>${L({ es: 'Nivel', en: 'Level' })}</small><b>${ps.lv}</b><small>/ ${SS.LEVELS}</small></div>
          <div class="ps-bar"><div class="ps-bt"><span>${ps.lv >= SS.LEVELS ? L({ es: '¡Pase completado!', en: 'Pass complete!' }) : L({ es: `Nivel ${ps.lv + 1}`, en: `Level ${ps.lv + 1}` })}</span><span>${NX.fmtNum(inLv)} / ${SS.PER} PT</span></div><i><u style="width:${(inLv / SS.PER) * 100}%"></u></i>
            <p class="muted">${L({ es: 'Cada nivel da su premio al momento. En los niveles 10, 20 y 30 hay un título, un marco y un aura que solo se consiguen esta temporada.', en: 'Each level gives its reward right away. Levels 10, 20 and 30 hold a title, a frame and an aura you can only get this season.' })}</p></div>
        </section>
        <div class="ps-track" id="psTrack">${cells}</div>
        <section class="orn box"><h3>${L({ es: 'Cómo se ganan puntos de temporada (PT)', en: 'How to earn season points (PT)' })}</h3><div class="ps-how">${how.map(([a, b]) => `<div><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('')}</div>
          <p class="muted" style="font-size:14px;margin-top:10px">${L({ es: 'El pase es gratis y no se puede comprar. El día 1 de cada mes empieza una temporada nueva desde el nivel 0; lo que ya ganaste es tuyo para siempre.', en: 'The pass is free and cannot be bought. A new season starts on the 1st of every month from level 0; what you have earned stays yours forever.' })}</p></section></div>`;
      ui.thumbs(el);
      const nx = el.querySelector('#psNext'), tr = el.querySelector('#psTrack'); if (nx && tr) tr.scrollLeft = Math.max(0, nx.offsetLeft - tr.clientWidth / 2 + nx.clientWidth / 2);
    },
  });
  // reglas del desafío del día: tamaño y piezas giradas salen de la fecha (iguales para todos)
  S.dailyParams = (day = NX.dayKey()) => { const r = NX.rng(NX.hash('dmods' + day)); return { n: [100, 100, 200][NX.hash(day) % 3], mods: { rotate: r() < 0.35 } }; };
  const untilMidnight = () => { const d = new Date(); d.setHours(24, 0, 0, 0); return d - Date.now(); };
  const untilMonday = () => { const d = new Date(); d.setHours(24, 0, 0, 0); while (d.getDay() !== 1) d.setDate(d.getDate() + 1); return d - Date.now(); };
  const fmtLeft = (ms) => { let s = Math.max(0, Math.floor(ms / 1000)); const d = Math.floor(s / 86400); s %= 86400; const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return (d ? d + ' d ' : '') + `${h} h ${String(m).padStart(2, '0')} min`; };
  S.chalHelp = function () {
    const sec = (ic, h, p) => `<div class="chh"><span class="chh-i">${ic}</span><div><b>${h}</b><p>${p}</p></div></div>`;
    const b = ui.modal(`<h2>${L({ es: 'Cómo funcionan los desafíos', en: 'How challenges work' })}</h2>
      ${sec('☀', L({ es: 'Desafío diario', en: 'Daily challenge' }), L({ es: 'Un puzle igual para todos que cambia a medianoche. La primera vez que lo superas cada día ganas 2 destellos para el Portal, 20 fragmentos y su ilustración exclusiva, que no sale en el Portal. La clasificación solo cuenta partidas comprobadas por el servidor.', en: 'One puzzle, the same for everyone, that changes at midnight. The first time you beat it each day you win 2 wishes for the Portal, 20 shards and its exclusive illustration, which never appears in the Portal. The leaderboard only counts games verified by the server.' }))}
      ${sec('🔥', L({ es: 'Racha', en: 'Streak' }), L({ es: 'Sube cada día que terminas al menos un puzle, del modo que sea. A partir de 2 días da monedas extra en cada puzle.', en: 'It grows every day you finish at least one puzzle, in any mode. From 2 days on it gives extra coins on every puzzle.' }))}
      ${sec('◆', L({ es: 'Misiones', en: 'Missions' }), L({ es: 'Tres diarias (se renuevan a medianoche) y tres semanales (los lunes). Se cumplen jugando normalmente; cuando estén completas, pulsa Cobrar.', en: 'Three daily ones (renewed at midnight) and three weekly ones (on Mondays). You complete them by playing normally; when done, press Claim.' }))}
      ${sec('☠', L({ es: 'Supervivencia', en: 'Survival' }), L({ es: 'Puzles cada vez más grandes mientras las sombras atacan tu marco. Tócalas para destruirlas y une piezas para lanzar ondas de luz. Solo o con amigos.', en: 'Ever bigger puzzles while shadows attack your frame. Tap them to destroy them and join pieces to send out waves of light. Solo or with friends.' }))}
      ${sec('❖', L({ es: 'Eventos y logros', en: 'Events and achievements' }), L({ es: 'Los eventos de temporada abren un mundo con ilustraciones propias durante unas semanas. Los logros dan premios una sola vez.', en: 'Seasonal events open a world with its own illustrations for a few weeks. Achievements give one-off rewards.' }))}
      <div class="acts"><button class="btn pri" id="chhOk">${L({ es: 'Entendido', en: 'Got it' })}</button></div>`, { wide: true });
    b.querySelector('#chhOk').onclick = ui.closeModal;
    const P = NX.profile.get(); P.tutorial.seen = P.tutorial.seen || {}; if (!P.tutorial.seen.chal) { P.tutorial.seen.chal = 1; NX.profile.save(); }
  };
  ui.register('chal', {
    music: () => menuMusic(), amb: 'santuario',
    async show(el) {
      const P = NX.profile.get(), day = NX.dayKey(), dc = S.dailyCard(day), my = P.daily[day], ms = NX.profile.missions(), ev = NX.catalog.activeEvent(), dp = S.dailyParams(day);
      const mrow = (m) => { const d = m.def, done = m.prog >= d[3]; return `<div class="qrow ${m.claimed ? 'ok' : ''} ${done && !m.claimed ? 'ready' : ''}"><i></i><div class="sp">${esc(L(d[1]))}<div class="bar" style="margin-top:5px"><i style="width:${(m.prog / d[3]) * 100}%"></i></div><small class="muted">${NX.fmtNum(m.prog)}/${NX.fmtNum(d[3])} · ${esc(ui.gotText(Object.entries(d[4]).flatMap(([k, v]) => (k === 'packs' ? Object.entries(v).map(([a, b]) => ['pack', a, b]) : [[k, v]]))))}</small></div>${m.claimed ? `<span class="muted">${t('chal.claimed')}</span>` : done ? `<button class="btn sm pri" data-claim="${m.id}">${t('chal.claim')}</button>` : ''}</div>`; };
      const art = dc.src && dc.src.t === 'art' ? `background-image:url('assets/art/${esc(dc.src.id)}')` : '';
      const SV = P.surv || { best: 0, runs: 0, bestKills: 0 }, achN = Object.keys(P.ach).length, achT = NX.profile.ACH.length;
      const ready = [...ms.daily, ...ms.weekly].filter((m) => !m.claimed && m.prog >= m.def[3]).length;
      el.innerHTML = `<div class="wrap">${ui.top(t('chal.title'), '', `<button class="btn sm" id="chHelp">? ${L({ es: 'Cómo funciona', en: 'How it works' })}</button>`)}
        <div class="ch-hero">
          <article class="ch-daily ${my ? 'done' : ''}" style="${art}">${art ? '' : `<div class="ch-dbg" data-thumb="${esc(dc.id)}"></div>`}
            <div class="ch-dtx"><small class="ch-k">${t('chal.daily')} · ${new Date().toLocaleDateString(NX.i18n.lang, { weekday: 'long', day: 'numeric', month: 'long' })}</small>
              <h2>${esc(L(dc.title))}</h2>
              <div class="ch-chips"><span>${dp.n} ${t('pieces')}</span>${dp.mods.rotate ? `<span>${t('mod.rotate')}</span>` : ''}<span>${L({ es: 'Nuevo en', en: 'New in' })} <b id="chMid">${fmtLeft(untilMidnight())}</b></span></div>
              ${dc.daily ? `<p class="dly-ex ${P.cards[dc.id] ? 'ok' : ''}">${P.cards[dc.id] ? L({ es: '✓ Ya tienes esta ilustración en tu álbum', en: '✓ This illustration is already in your album' }) : L({ es: '✦ Ilustración exclusiva: solo se gana superando el desafío de hoy', en: '✦ Exclusive illustration: only earned by beating today’s challenge' })}</p>` : ''}
              <p class="ch-rw">${my ? `${L({ es: 'Superado hoy · tu mejor tiempo', en: 'Beaten today · your best time' })} <b>${NX.fmtTime(my.ms)}</b>` : L({ es: 'Primera vez hoy: 2 destellos + 20 fragmentos', en: 'First time today: 2 wishes + 20 shards' })}</p>
              <div class="row ch-act"><button class="btn pri" id="dGo">${my ? L({ es: 'Mejorar mi tiempo', en: 'Beat my time' }) : t('play')}</button><span class="ch-streak ${P.streak.count ? 'on' : ''}" title="${esc(L({ es: 'Días seguidos terminando al menos un puzle', en: 'Days in a row finishing at least one puzzle' }))}">🔥 <b>${P.streak.count}</b> ${L({ es: P.streak.count === 1 ? 'día' : 'días', en: P.streak.count === 1 ? 'day' : 'days' })}<small>${L({ es: 'mejor', en: 'best' })} ${P.streak.best}</small></span></div></div>
            <div class="ch-board"><h4>${L({ es: 'Clasificación de hoy', en: 'Today’s leaderboard' })}</h4><div id="dBoard"></div></div></article>
          <article class="svcard ch-surv"><div class="svc-art" aria-hidden="true"><i></i><i></i><i></i></div><div class="svc-tx"><small>${L({ es: 'Modo de juego', en: 'Game mode' })}</small><h2>${L({ es: 'Supervivencia', en: 'Survival' })}</h2>
            <p>${L({ es: 'Puzles cada vez más grandes mientras las sombras de la Fractura atacan tu marco. ¿Cuántas oleadas aguantas?', en: 'Ever bigger puzzles while the Fracture’s shadows attack your frame. How many waves can you last?' })}</p>
            <div class="sv-recs"><div><b>${SV.best}</b><small>${L({ es: 'récord de oleadas', en: 'best wave count' })}</small></div><div><b>${SV.bestKills || 0}</b><small>${L({ es: 'más enemigos en una partida', en: 'most enemies in a run' })}</small></div><div><b>${SV.runs || 0}</b><small>${L({ es: 'partidas', en: 'runs' })}</small></div></div>
            <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn pri" id="svSolo">${L({ es: 'Jugar solo', en: 'Play solo' })}</button><button class="btn" id="svRoom">${L({ es: 'Con amigos', en: 'With friends' })}</button><button class="btn" id="svTut">${L({ es: 'Tutorial', en: 'Tutorial' })}</button></div></div></article>
        </div>
        ${S.eventSection(ev, P)}
        <div class="ch-row2">
          <section class="orn box"><div class="row"><h3 class="sp">${t('chal.missions')}${ready ? ` <span class="ch-dot">${ready}</span>` : ''}</h3></div>
            <h4 class="ch-mh">${t('chal.dailyM')}<small>${L({ es: 'se renuevan en', en: 'renew in' })} <b id="chMid2">${fmtLeft(untilMidnight())}</b></small></h4>${ms.daily.map(mrow).join('')}
            <h4 class="ch-mh">${t('chal.weekly')}<small>${L({ es: 'se renuevan en', en: 'renew in' })} ${fmtLeft(untilMonday())}</small></h4>${ms.weekly.map(mrow).join('')}</section>
          <section class="orn box"><div class="row"><h3 class="sp">${t('chal.ach')}</h3><span class="chip">${achN}/${achT}</span></div>
            <div class="bar" style="margin:8px 0 14px"><i style="width:${(achN / achT) * 100}%"></i></div>
            <div class="pills" style="margin-bottom:8px"><button class="pill sm ${S.achF !== 'done' ? 'on' : ''}" data-af="todo">${L({ es: 'Por conseguir', en: 'To unlock' })} · ${achT - achN}</button><button class="pill sm ${S.achF === 'done' ? 'on' : ''}" data-af="done">${L({ es: 'Conseguidos', en: 'Unlocked' })} · ${achN}</button></div>
            <div class="ch-ach">${NX.profile.ACH.filter((a) => (S.achF === 'done' ? P.ach[a.id] : !P.ach[a.id])).map((a) => `<div class="ach ${P.ach[a.id] ? 'ok' : 'lock'}"><span class="ic">${I(P.ach[a.id] ? 'star' : 'lock')}</span><div><b>${esc(L(a.name))}</b><br><small>${esc(L(a.desc))} · ${esc(ui.gotText(Object.entries(a.reward).flatMap(([k, v]) => (k === 'packs' ? Object.entries(v).map(([x, y]) => ['pack', x, y]) : k === 'title' ? [['title', v]] : v ? [[k, v]] : []))))}</small></div></div>`).join('') || `<p class="muted">${S.achF === 'done' ? L({ es: 'Aún no has conseguido ningún logro.', en: 'No achievements yet.' }) : L({ es: '¡Los tienes todos!', en: 'You have them all!' })}</p>`}</div></section>
        </div></div>`;
      ui.thumbs(el);
      el.querySelector('#dGo').onclick = S.startDaily;
      el.querySelector('#chHelp').onclick = S.chalHelp;
      el.querySelector('#svSolo').onclick = () => NX.surv.start({});
      el.querySelector('#svTut').onclick = () => NX.surv.start({ tutorial: true });
      el.querySelector('#svRoom').onclick = () => { RC.kind = 'surv'; ui.go('multi', 'rooms'); };
      el.querySelectorAll('[data-af]').forEach((b) => (b.onclick = () => { S.achF = b.dataset.af; ui.go('chal', null, { instant: true }); }));
      el.querySelectorAll('[data-claim]').forEach((b) => (b.onclick = () => { const got = NX.profile.claim(b.dataset.claim); if (got) { NX.audio.play('coin'); ui.toast(ui.gotText(got), 'gold'); NX.shell.flyGot(got, b); ui.go('chal', null, { instant: true }); } }));
      S.bindEvent(el);
      dailyBoard(el.querySelector('#dBoard'), day);
      const mid = el.querySelector('#chMid'), mid2 = el.querySelector('#chMid2');
      const tk = setInterval(() => { if (!document.body.contains(mid)) return clearInterval(tk); const v = fmtLeft(untilMidnight()); mid.textContent = v; mid2.textContent = v; if (NX.dayKey() !== day) { clearInterval(tk); if (ui.cur === 'chal') ui.go('chal', null, { instant: true }); } }, 20000);
      if (!(P.tutorial.seen || {}).chal && (!navigator.webdriver || window.NX_SHOW_HELP)) setTimeout(() => { if (ui.cur === 'chal') S.chalHelp(); }, 400);
    },
  });
  /* ---------- evento de temporada: solo se muestra el activo ---------- */
  const evDate = (d) => new Date(2000, d[0] - 1, d[1]).toLocaleDateString(NX.i18n.lang, { day: 'numeric', month: 'long' });
  S.eventSection = function (ev, P) {
    const E = NX.catalog.EVENTS, others = Object.entries(E).filter(([id]) => id !== ev);
    const next = others.map(([id, e]) => `<b>${esc(L(e.name))}</b> <span class="muted">(${evDate(e.from)} – ${evDate(e.to)})</span>`).join(' · ');
    if (!ev) return `<h2 style="margin:30px 0 12px">${t('chal.events')}</h2><div class="orn box"><p>${L({ es: 'Ahora no hay ningún evento. Próximos:', en: 'No event right now. Coming up:' })} ${next}</p></div>`;
    const e = E[ev], evw = NX.eventWorld(ev), cards = NX.catalog.cards.filter((c) => c.event === ev), have = cards.filter((c) => P.cards[c.id]).length;
    const hero = cards.find((c) => c.id.startsWith('a:')) || cards[0], ec = evw ? P.campaign[evw.id] || {} : {}, done = evw && ec.season === ev + ':' + new Date(NX.catalog.eventEnds(ev)).getFullYear() ? (ec.done || []).length : 0;
    return `<section class="evlive" style="${hero && hero.src.t === 'art' ? `background-image:linear-gradient(90deg,rgba(40,8,14,.92),rgba(14,10,20,.55)),url('assets/art/${hero.src.id}')` : ''}">
      <div class="ev-head"><span class="ev-tag">${L({ es: 'Evento de temporada', en: 'Seasonal event' })}</span><h2>${esc(L(e.name))}</h2>
        <div class="row" style="gap:10px;flex-wrap:wrap;margin:8px 0 14px"><span class="ds-clock">${L({ es: 'Termina en', en: 'Ends in' })} <b id="evClock">—</b></span>${evw ? `<span class="ds-clock">${done}/${evw.puzzles.length} ${L({ es: 'restaurados', en: 'restored' })}</span>` : ''}<span class="ds-clock">${have}/${cards.length} ${L({ es: 'ilustraciones', en: 'illustrations' })}</span></div>
        ${evw ? `<button class="btn pri" data-go="world" data-arg="${evw.id}">${L({ es: 'Entrar en el mundo del evento', en: 'Enter the event world' })} ›</button>` : ''}</div>
      <p class="muted" style="margin:14px 0 0;font-size:13.5px">${L({ es: 'Próximos eventos:', en: 'Coming up:' })} ${next}</p></section>`;
  };
  S.bindEvent = function (el) {
    const ck = el.querySelector('#evClock'), ev = NX.catalog.activeEvent(); if (!ck || !ev) return;
    const end = NX.catalog.eventEnds(ev);
    const tick = () => { if (!document.body.contains(ck)) return clearInterval(tm); let s = Math.max(0, Math.floor((end - Date.now()) / 1000)); const d = Math.floor(s / 86400); s %= 86400; const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); ck.textContent = (d ? d + (NX.i18n.lang === 'es' ? ' d ' : ' d ') : '') + `${h} h ${String(m).padStart(2, '0')} min`; };
    const tm = setInterval(tick, 30000); tick();
  };
  async function dailyBoard(box, day) {
    if (!NX.backend.can('db')) { box.innerHTML = `<p class="muted" style="font-size:14px">${L({ es: 'La clasificación del día necesita conexión con el servidor del juego.', en: 'The daily leaderboard needs a connection to the game server.' })}</p>`; return; }
    box.innerHTML = '<span class="loader"></span>';
    try {
      const rows = (await NX.backend.dailyBoard(day)) || []; // solo partidas validadas por el servidor
      const names = await NX.backend.names(rows.map((r) => r.id));
      box.innerHTML = rows.length ? `<table class="tbl"><tbody>${rows.map((r, i) => `<tr class="${r.id === NX.backend.uid ? 'me' : ''}"><td class="n">${i + 1}</td><td><button class="link pc-name" data-pcn="${esc(r.id)}">${esc(names[r.id] || r.nick || 'Jugador')}</button></td><td class="n">${NX.fmtTime(r.ms)}</td></tr>`).join('')}</tbody></table>` : `<p class="muted" style="font-size:14px">${L({ es: 'Nadie ha completado aún el desafío de hoy. ¡Sé el primero!', en: 'No one has completed today\'s challenge yet. Be the first!' })}</p>`;
    } catch (e) { box.innerHTML = ''; }
  }

  /* ======================= MULTIJUGADOR Y SOCIAL ======================= */
  let mTab = 'rooms', bScope = 'week';
  ui.register('multi', {
    music: () => menuMusic(), amb: 'santuario',
    show(el, arg) {
      if (arg) mTab = arg;
      el.innerHTML = `<div class="wrap">${ui.top(t('multi.title'), '')}
        <div class="tabs" style="margin-bottom:18px">${[['rooms', L({ es: 'Salas', en: 'Rooms' })], ['board', t('multi.board')], ['friends', t('multi.friends')], ['profile', t('multi.profile')]].map(([k, n]) => `<button class="tab ${mTab === k ? 'on' : ''}" data-mt="${k}">${esc(n)}</button>`).join('')}</div><div id="mBody"></div></div>`;
      el.querySelectorAll('[data-mt]').forEach((b) => (b.onclick = () => { mTab = b.dataset.mt; el.querySelectorAll('[data-mt]').forEach((x) => x.classList.toggle('on', x === b)); render(el); }));
      render(el);
    },
  });
  function render(el) { ({ rooms, board, friends, profile })[mTab](el.querySelector('#mBody')); }
  const unavailable = () => `<div class="orn box"><p>${t('multi.unavailable')}</p>${NX.backend.error ? `<p class="muted" style="font-size:13px">${esc(NX.backend.error)}</p>` : ''}</div>`;
  const RC = { kind: 'coop', n: 100, card: null, mods: {} };
  const RAR = ['common', 'uncommon', 'rare', 'epic', 'legend', 'myth'];
  // colección legible de una carta, para agrupar y filtrar en el selector
  function collName(c) {
    if (c.daily) return L({ es: 'Desafío diario', en: 'Daily challenge' });
    if (c.museum) return L({ es: 'Museo', en: 'Museum' });
    if (c.event) return L({ es: 'Evento', en: 'Event' });
    const st = c.styles && c.styles[0] && NX.styles.LIST.find((x) => x.id === c.styles[0]);
    return st ? L({ es: st.es, en: st.en }) : L({ es: 'Ilustración', en: 'Illustration' });
  }
  /* Selector visual de la imagen de la sala: miniaturas de tu álbum, con búsqueda, filtro por colección y por rareza */
  const PK = { q: '', col: '', rar: -1 };
  function pickImage(own, done) {
    if (!own.length) { ui.toast(L({ es: 'Tu álbum está vacío: consigue ilustraciones en el Portal de Vesper, los desafíos o la campaña.', en: 'Your album is empty: get illustrations from Vesper’s Portal, challenges or the campaign.' })); return; }
    const cols = [...new Set(own.map(collName))].sort((a, b) => a.localeCompare(b));
    const b = ui.modal(`<div class="ip-head"><h2>${L({ es: 'Elige la imagen', en: 'Choose the image' })}</h2><button class="ibtn" id="ipX" aria-label="${t('close')}">✕</button></div>
      <div class="ip-bar"><input class="inp" id="ipQ" type="search" placeholder="${L({ es: 'Buscar por título…', en: 'Search by title…' })}" value="${esc(PK.q)}" autocomplete="off">
        <select class="inp" id="ipR"><option value="-1">${L({ es: 'Todas las rarezas', en: 'All rarities' })}</option>${[0, 1, 2, 3, 4, 5].map((r) => `<option value="${r}" ${PK.rar === r ? 'selected' : ''}>${t('r' + r)}</option>`).join('')}</select>
        <button class="btn sm" id="ipRnd">🎲 ${L({ es: 'Al azar', en: 'Random' })}</button></div>
      <div class="pills ip-cols"><button class="pill ${PK.col ? '' : 'on'}" data-ipc="">${L({ es: 'Todas', en: 'All' })} <small>${own.length}</small></button>${cols.map((c) => `<button class="pill ${PK.col === c ? 'on' : ''}" data-ipc="${esc(c)}">${esc(c)} <small>${own.filter((x) => collName(x) === c).length}</small></button>`).join('')}</div>
      <div class="ip-grid" id="ipG"></div>`, { cls: 'ipick' });
    const draw = () => {
      const q = PK.q.trim().toLowerCase();
      const list = own.filter((c) => (!PK.col || collName(c) === PK.col) && (PK.rar < 0 || c.rar === PK.rar) && (!q || L(c.title).toLowerCase().includes(q)));
      const g = b.querySelector('#ipG');
      g.innerHTML = list.length ? list.map((c) => `<button class="ip-it ${RC.card === c.id ? 'on' : ''}" data-ip="${esc(c.id)}" style="--rc:var(--r-${RAR[c.rar]})" title="${esc(L(c.title))}"><span class="ip-th" data-thumb="${esc(c.id)}"></span><span class="ip-t">${esc(L(c.title))}</span><i class="ip-r">${t('r' + c.rar)}</i></button>`).join('')
        : `<p class="muted" style="grid-column:1/-1;text-align:center;padding:30px 0">${L({ es: 'Ninguna imagen coincide con el filtro.', en: 'No image matches the filter.' })}</p>`;
      ui.thumbs(g);
      g.querySelectorAll('[data-ip]').forEach((x) => (x.onclick = () => { NX.audio.play('click'); ui.closeModal(); done(x.dataset.ip); }));
    };
    draw();
    b.querySelector('#ipX').onclick = ui.closeModal;
    b.querySelector('#ipQ').oninput = (e) => { PK.q = e.target.value; draw(); };
    b.querySelector('#ipR').onchange = (e) => { PK.rar = +e.target.value; draw(); };
    b.querySelectorAll('[data-ipc]').forEach((x) => (x.onclick = () => { PK.col = x.dataset.ipc; b.querySelectorAll('[data-ipc]').forEach((y) => y.classList.toggle('on', y === x)); draw(); }));
    b.querySelector('#ipRnd').onclick = () => { const l = own.filter((c) => c.id !== RC.card); const c = l[Math.floor(Math.random() * l.length)] || own[0]; ui.closeModal(); done(c.id); };
  }
  function rooms(box) {
    if (!NX.mp.available()) { box.innerHTML = unavailable(); return; }
    const P = NX.profile.get(), own = NX.catalog.cards.filter((c) => P.cards[c.id] && !NX.catalog.isCampaign(c));
    // el anfitrión elige entre sus ilustraciones; los invitados juegan la que él elija aunque no la tengan
    if (!RC.card || !P.cards[RC.card] || !NX.catalog.byId.has(RC.card) || !NX.catalog.canPlay(NX.catalog.byId.get(RC.card))) RC.card = (own[0] || NX.catalog.cards.find((c) => !NX.catalog.isLocked(c))).id;
    const last = NX.LS.get('nexo.mr.lastRoom', '');
    box.innerHTML = `<div class="mgrid">
      <section class="orn box"><h3>${t('multi.create')}</h3><div class="pills">${['coop', 'race', 'surv'].map((k) => `<button class="pill ${RC.kind === k ? 'on' : ''}" data-rk="${k}">${t('multi.' + k)}</button>`).join('')}</div>
        <p class="muted" style="font-size:14px">${RC.kind === 'coop' ? L({ es: 'Un solo tablero para todos. Recompensa compartida.', en: 'One board for everyone. Shared reward.' }) : RC.kind === 'surv' ? L({ es: 'Oleadas de puzles cada vez más grandes (2, 4, 6, 9… piezas) mientras las sombras de la Fractura atacan tu marco. Tócalas para destruirlas y une piezas para lanzar ondas de luz. Cada uno defiende su puzle con las mismas oleadas: gana el último en pie.', en: 'Waves of ever bigger puzzles (2, 4, 6, 9… pieces) while the Fracture’s shadows attack your frame. Tap them to destroy them and join pieces to send out waves of light. Everyone defends their own puzzle with the same waves: last one standing wins.' }) : L({ es: 'Mismo puzle, cada uno en su mesa. Gana el más rápido.', en: 'Same puzzle, separate tables. Fastest wins.' })}</p>
        ${RC.kind === 'surv' ? `<p class="sv-rec">${L({ es: 'Tu récord', en: 'Your record' })}: <b>${(P.surv && P.surv.best) || 0}</b> ${L({ es: 'oleadas', en: 'waves' })}</p><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn pri" id="rGo">${L({ es: 'Crear sala', en: 'Create room' })}</button><button class="btn" id="rSolo">${L({ es: 'Jugar solo', en: 'Play solo' })}</button></div>` : `
        <div class="field"><label>${t('free.size')}</label><select id="rN" class="inp">${[25, 50, 100, 200, 500].map((n) => `<option ${RC.n === n ? 'selected' : ''} value="${n}">${n} · ${t('diff.' + n)}</option>`).join('')}</select></div>
        <div class="field"><label>${t('free.image')}</label>${(() => { const c = NX.catalog.byId.get(RC.card); return `<button class="rpick" id="rC" type="button"><span class="rp-th" data-thumb="${esc(c.id)}"></span><span class="rp-tx"><b>${esc(L(c.title))}</b><small><i style="color:var(--r-${RAR[c.rar]})">${t('r' + c.rar)}</i> · ${esc(collName(c))}</small><em>${L({ es: 'Cambiar imagen', en: 'Change image' })} · ${own.length} ${L({ es: 'en tu álbum', en: 'in your album' })}</em></span></button>`; })()}</div>
        <label class="row" style="margin-bottom:12px"><input type="checkbox" id="rRot" ${RC.mods.rotate ? 'checked' : ''}> ${t('mod.rotate')}</label>
        <button class="btn pri" id="rGo">${t('multi.create')}</button>`}</section>
      <section class="orn box"><h3>${t('multi.join')}</h3><div class="field"><label for="rCode">${t('multi.code')}</label><input id="rCode" class="inp code" maxlength="8" value="${esc(last)}" autocomplete="off"></div>
        <div class="row"><button class="btn pri" id="rJoin">${t('multi.join')}</button><button class="btn" id="rSpec">${t('multi.spectate')}</button></div>
        <h3 style="margin-top:20px">${t('multi.invites')}</h3><div id="rInv"><span class="loader"></span></div></section>
      <section class="orn box"><h3>${L({ es: 'Salas abiertas', en: 'Open rooms' })}</h3><div id="rList"><span class="loader"></span></div></section></div>`;
    box.querySelectorAll('[data-rk]').forEach((b) => (b.onclick = () => { RC.kind = b.dataset.rk; rooms(box); }));
    if (RC.kind !== 'surv') {
      box.querySelector('#rN').onchange = (e) => (RC.n = +e.target.value);
      box.querySelector('#rC').onclick = () => pickImage(own, (id) => { RC.card = id; rooms(box); });
      ui.thumbs(box.querySelector('#rC'));
      box.querySelector('#rRot').onchange = (e) => (RC.mods.rotate = e.target.checked);
    } else box.querySelector('#rSolo').onclick = () => NX.surv.start({});
    box.querySelector('#rGo').onclick = () => NX.mp.create(RC.kind, RC.card, RC.n, RC.mods);
    box.querySelector('#rJoin').onclick = () => NX.mp.join(box.querySelector('#rCode').value);
    box.querySelector('#rSpec').onclick = () => NX.mp.join(box.querySelector('#rCode').value, { spectate: true });
    box.querySelector('#rCode').onkeydown = (e) => { if (e.key === 'Enter') NX.mp.join(e.target.value); };
    NX.backend.listRooms().then(async (list) => {
      const l = box.querySelector('#rList'); if (!l) return;
      list = list || [];
      const names = await NX.backend.names(list.map((r) => r.host).filter(Boolean));
      l.innerHTML = list.length ? list.map((r) => { const c = r.cfg && NX.catalog.byId.get(r.cfg.card); return `<div class="friend"><div class="sp"><b class="code" style="font-size:16px">${esc(r.code)}</b> · ${t('multi.' + (r.kind === 'race' ? 'race' : 'coop'))}<br><small class="muted">${esc(c ? L(c.title) : '')} · ${(r.cfg && r.cfg.n) || ''} ${t('pieces')}${r.host && names[r.host] ? ' · ' + esc(names[r.host]) : ''}</small></div><button class="btn sm" data-j="${esc(r.code)}">${t('multi.join')}</button><button class="ibtn" data-s="${esc(r.code)}" title="${t('multi.spectate')}">${I('eye')}</button>${r.host && r.host === NX.backend.uid ? `<button class="ibtn" data-del="${esc(r.code)}" title="${L({ es: 'Eliminar la sala', en: 'Delete the room' })}" aria-label="${L({ es: 'Eliminar la sala', en: 'Delete the room' })}">${I('trash')}</button>` : ''}</div>`; }).join('') : `<p class="muted">${L({ es: 'No hay salas abiertas en las últimas horas. ¡Crea una!', en: 'No rooms opened in the last few hours. Create one!' })}</p>`;
      l.querySelectorAll('[data-j]').forEach((b) => (b.onclick = () => NX.mp.join(b.dataset.j)));
      l.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => NX.mp.join(b.dataset.s, { spectate: true })));
      l.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => NX.mp.remove(b.dataset.del, (ok) => ok && rooms(box))));
    }).catch(() => { const l = box.querySelector('#rList'); if (l) l.innerHTML = ''; });
    NX.backend.inbox().then(async (inv) => {
      const l = box.querySelector('#rInv'); if (!l) return;
      inv = inv || []; const names = await NX.backend.names(inv.map((x) => x.from));
      l.innerHTML = inv.length ? inv.map((x) => `<div class="friend"><div class="sp">${esc(names[x.from] || 'Jugador')} · <span class="code" style="font-size:15px">${esc(x.code)}</span><br><small class="muted">${t('multi.' + (x.kind === 'race' ? 'race' : 'coop'))} · ${new Date(x.at).toLocaleTimeString(NX.i18n.lang, { hour: '2-digit', minute: '2-digit' })}</small></div><button class="btn sm pri" data-ij="${esc(x.code)}">${t('multi.accept')}</button></div>`).join('') : `<p class="muted" style="font-size:14px">${L({ es: 'Sin invitaciones en la última hora.', en: 'No invitations in the last hour.' })}</p>`;
      l.querySelectorAll('[data-ij]').forEach((b) => (b.onclick = () => NX.mp.join(b.dataset.ij)));
    }).catch(() => {});
  }
  async function board(box) {
    if (!NX.backend.can('db')) { box.innerHTML = unavailable(); return; }
    box.innerHTML = `<div class="tabs" style="margin-bottom:12px"><button class="tab ${bScope === 'week' ? 'on' : ''}" data-bs="week">${t('multi.weekly')}</button><button class="tab ${bScope === 'all' ? 'on' : ''}" data-bs="all">${t('multi.alltime')}</button></div><div class="orn box" id="bT"><span class="loader"></span></div>`;
    box.querySelectorAll('[data-bs]').forEach((b) => (b.onclick = () => { bScope = b.dataset.bs; board(box); }));
    try {
      const wk = NX.weekKey();
      let rows = (await NX.backend.board(bScope)) || [];
      rows = rows.map((r) => ({ ...r, pts: bScope === 'week' ? (r.wk === wk ? r.week | 0 : 0) : r.all | 0 })).filter((r) => r.pts > 0).sort((a, b) => b.pts - a.pts).slice(0, 100);
      const names = await NX.backend.names(rows.map((r) => r.id));
      const T = box.querySelector('#bT');
      T.innerHTML = rows.length ? `<table class="tbl"><thead><tr><th>#</th><th>${L({ es: 'Restaurador', en: 'Restorer' })}</th><th>${t('level')}</th><th>${L({ es: 'Puzles', en: 'Puzzles' })}</th><th>${L({ es: 'Puntos', en: 'Points' })}</th></tr></thead><tbody>${rows.map((r, i) => `<tr class="${r.id === NX.backend.uid ? 'me' : ''}"><td class="n">${i + 1}</td><td><button class="link pc-name" data-pcn="${esc(r.id)}">${esc(names[r.id] || r.nick || 'Jugador')}</button></td><td>${r.lvl || '—'}</td><td>${r.done || 0}</td><td class="n">${NX.fmtNum(r.pts)} ${r.verified ? '<span class="vbadge">✓</span>' : ''}</td></tr>`).join('')}</tbody></table><p class="muted" style="font-size:13px">${NX.backend.verifies() ? L({ es: '✓ Puntos validados por el servidor (tiempo real de partida y número de piezas).', en: '✓ Points validated by the server (real game time and piece count).' }) : L({ es: 'Puntos = experiencia ganada en partidas completadas. En esta versión los informa cada jugador; la versión con Supabase los valida en el servidor.', en: 'Points = experience from completed games. In this version each player reports them; the Supabase version validates them on the server.' })}</p>` : `<p class="muted">${L({ es: 'Aún no hay puntuaciones en este periodo.', en: 'No scores in this period yet.' })}</p>`;
    } catch (e) { box.querySelector('#bT').innerHTML = `<p class="muted">${L({ es: 'No se pudo cargar la clasificación.', en: 'Could not load the leaderboard.' })}</p>`; }
  }
  /* ---------- tarjeta pública de un jugador: lo que ven los demás (y tú, para comprobarlo) ---------- */
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-pcn]'); if (b) S.playerCard(b.dataset.pcn, b.textContent); });
  S.playerCard = async function (id, fallbackName) {
    const me = id === 'me' || id === NX.backend.uid;
    let c = {};
    try { c = me ? null : ((await NX.backend.getCards([id])) || {})[id] || {}; } catch (e) { c = {}; }
    if (me) { const P = NX.profile.get(), li = NX.profile.levelInfo(), dly = Object.values(P.daily || {}).map((d) => d && d.ms).filter((x) => x > 0), ps = NX.profile.pass();
      c = { name: P.name, lvl: li.L, title: P.equip.title, skin: P.equip.skin, frame: P.equip.frame, done: P.stats.completed, cards: Object.keys(P.cards).length, worlds: NX.WORLDS.filter((w) => (P.campaign[w.id] || {}).restored).length, show: (P.showcase || []).filter((x) => P.cards[x]).slice(0, 3), survBest: (P.surv && P.surv.best) || 0, dailyBest: dly.length ? Math.min(...dly) : 0, streak: (P.streak && P.streak.best) || 0, pass: ps.lv, season: ps.s, museum: Object.keys(P.museum || {}).length }; }
    const nm = c.name || fallbackName || L({ es: 'Jugador', en: 'Player' }), lv = c.lvl || 1;
    const show = (Array.isArray(c.show) ? c.show : []).filter((x) => typeof x === 'string' && NX.catalog.byId.has(x)).slice(0, 3);
    const skinImg = (NX.brand.SKIN_IMG || {})[/^[a-z]{2,12}$/.test(c.skin || '') ? c.skin : 'indigo'] || NX.brand.SKIN_IMG.indigo, fc = ui.FRAME_COL[c.frame] || ui.FRAME_COL.bronce;
    const stat = (v, l) => `<div><b>${esc(String(v))}</b><small>${esc(l)}</small></div>`;
    const thisSeason = c.season === NX.SEASON.key();
    const gal = me ? null : (Array.isArray(c.gal) ? c.gal : []);
    const galN = me ? NX.catalog.cards.filter((x) => NX.profile.get().cards[x.id] && NX.profile.get().cards[x.id].restored).length : (c.galN || (gal || []).length);
    const b = ui.modal(`<div class="pc">
      <div class="pc-fig" style="--fc:${fc.startsWith('conic') ? '#b88cff' : fc}"><img src="${skinImg}" alt=""></div>
      <div class="pc-main"><h2>${esc(nm)}</h2>${c.title && NX.profile.TITLES[c.title] ? `<p class="gold pc-title">${esc(L(NX.profile.TITLES[c.title]))}</p>` : ''}
        <p class="muted rkline">${NX.brand.rankImg(lv, 'rankimg sm')}<span>${t('level')} ${lv} · ${esc(L(NX.profile.rank(lv)))}</span></p>
        <div class="pc-stats">${stat(c.done || 0, L({ es: 'puzles', en: 'puzzles' }))}${stat((c.worlds || 0) + '/12', L({ es: 'mundos', en: 'worlds' }))}${stat(c.cards || 0, L({ es: 'cartas', en: 'cards' }))}${stat(c.dailyBest ? NX.fmtTime(c.dailyBest) : '—', L({ es: 'récord del diario', en: 'daily record' }))}${stat(c.survBest || 0, L({ es: 'récord de supervivencia (oleadas)', en: 'survival record (waves)' }))}${stat(thisSeason ? c.pass || 0 : 0, L({ es: 'nivel de temporada', en: 'season level' }))}</div>
        <h3>${L({ es: 'Escaparate', en: 'Showcase' })}</h3>
        <div class="pc-show">${show.length ? show.map((x) => { const cc = NX.catalog.byId.get(x); return `<div class="pc-card" style="--rc:var(--r-${['common', 'uncommon', 'rare', 'epic', 'legend', 'myth'][cc.rar]})"><span data-thumb="${esc(x)}"></span><b>${esc(L(cc.title))}</b><small>${t('r' + cc.rar)}</small></div>`; }).join('') : `<p class="muted" style="font-size:14px">${me ? L({ es: 'Aún no has elegido tus cartas. Hazlo en Multijugador → Perfil.', en: 'You have not picked your cards yet. Do it in Multiplayer → Profile.' }) : L({ es: 'Aún no ha elegido sus cartas favoritas.', en: 'No favourite cards picked yet.' })}</p>`}</div>
      </div></div><div class="acts"><button class="btn" id="pcGal" ${galN ? '' : 'disabled'}>${me ? L({ es: 'Ver mi galería', en: 'See my gallery' }) : L({ es: 'Ver su galería', en: 'See their gallery' })} · ${galN}</button><button class="btn pri" id="pcX">${t('close')}</button></div>`, { wide: true, cls: 'pcbox' });
    ui.thumbs(b); b.querySelector('#pcX').onclick = ui.closeModal;
    b.querySelector('#pcGal').onclick = () => { ui.closeModal(); if (me) ui.go('museum', 'mine'); else ui.go('museum', { gal, galN, name: nm, id }); };
  };
  async function friends(box) {
    if (!NX.backend.can('db') || !NX.backend.uid) { box.innerHTML = unavailable(); return; }
    box.innerHTML = `<div class="grid2"><section class="orn box"><h3>${L({ es: 'Tu código de amistad', en: 'Your friend code' })}</h3><p class="muted" style="font-size:14px">${L({ es: 'Pásaselo a quien quieras añadir. Seréis amigos cuando os añadáis los dos.', en: 'Give it to whoever you want to add. You become friends once you both add each other.' })}</p><div class="row"><input class="inp" readonly value="${esc(NX.backend.uid)}" style="flex:1;font-size:13px"><button class="btn sm" id="fCopy">${t('multi.copy')}</button></div>
      <h3 style="margin-top:18px">${t('multi.add')}</h3><div class="row"><input class="inp" id="fCode" placeholder="${esc(L({ es: 'Código de amistad', en: 'Friend code' }))}" style="flex:1"><button class="btn pri" id="fAdd">${t('multi.add')}</button></div></section>
      <section class="orn box" id="fList"><span class="loader"></span></section></div>`;
    box.querySelector('#fCopy').onclick = () => NX.game.copy(NX.backend.uid);
    box.querySelector('#fAdd').onclick = async () => { const c = box.querySelector('#fCode').value.trim(); if (!/^[A-Za-z0-9_-]{6,64}$/.test(c) || c === NX.backend.uid) return ui.toast(L({ es: 'Código no válido.', en: 'Invalid code.' })); await NX.backend.follow(c, true); ui.toast(L({ es: 'Solicitud enviada.', en: 'Request sent.' })); friends(box); };
    try {
      const f = await NX.backend.friends(), ids = [...f.friends, ...f.received, ...f.sent];
      const names = await NX.backend.names(ids), cards = f.all || (await NX.backend.getCards(ids)) || {};
      const row = (id, acts) => { const c = cards[id] || {}; return `<div class="friend"><div class="av pc-open" data-pc="${esc(id)}" role="button" tabindex="0" title="${esc(L({ es: 'Ver perfil', en: 'View profile' }))}">${ui.avatar({ skin: c.skin || 'indigo', frame: c.frame })}</div><div class="sp"><b>${esc(names[id] || c.name || 'Jugador')}</b><br><small class="muted">${t('level')} ${c.lvl || 1} · ${esc(L(NX.profile.TITLES[c.title] || ''))} · ${c.worlds || 0}/12</small></div>${acts}</div>`; };
      box.querySelector('#fList').innerHTML = `<h3>${t('multi.friends')} (${f.friends.length})</h3>${f.friends.map((id) => row(id, `<button class="btn sm" data-inv="${esc(id)}">${t('multi.invite')}</button><button class="ibtn" data-rm="${esc(id)}" title="${L({ es: 'Quitar', en: 'Remove' })}">${I('x')}</button>`)).join('') || `<p class="muted">${L({ es: 'Todavía no tienes amigos añadidos.', en: 'You have not added any friends yet.' })}</p>`}
        ${f.received.length ? `<h3 style="margin-top:16px">${L({ es: 'Solicitudes recibidas', en: 'Requests received' })}</h3>${f.received.map((id) => row(id, `<button class="btn sm pri" data-acc="${esc(id)}">${t('multi.accept')}</button>`)).join('')}` : ''}
        ${f.sent.length ? `<h3 style="margin-top:16px">${L({ es: 'Solicitudes enviadas', en: 'Requests sent' })}</h3>${f.sent.map((id) => row(id, `<button class="ibtn" data-rm="${esc(id)}">${I('x')}</button>`)).join('')}` : ''}`;
      box.querySelectorAll('[data-pc]').forEach((b) => (b.onclick = () => S.playerCard(b.dataset.pc, names[b.dataset.pc])));
      box.querySelectorAll('[data-acc]').forEach((b) => (b.onclick = async () => { await NX.backend.follow(b.dataset.acc, true); friends(box); }));
      box.querySelectorAll('[data-rm]').forEach((b) => (b.onclick = async () => { await NX.backend.follow(b.dataset.rm, false); friends(box); }));
      box.querySelectorAll('[data-inv]').forEach((b) => (b.onclick = async () => {
        const code = (NX.mp.s && NX.mp.s.code) || null;
        if (code) { await NX.backend.invite(b.dataset.inv, { code, kind: NX.mp.s.kind }); return ui.toast(L({ es: 'Invitación enviada.', en: 'Invitation sent.' })); }
        // sin sala: crea una cooperativa y envía la invitación
        const P = NX.profile.get(), card = (NX.catalog.cards.find((c) => P.cards[c.id] && !NX.catalog.isCampaign(c)) || NX.catalog.cards.find((c) => !NX.catalog.isLocked(c))).id, to = b.dataset.inv;
        const origJoin = NX.mp.join;
        NX.mp.join = async (c, o) => { NX.mp.join = origJoin; await NX.backend.invite(to, { code: c, kind: 'coop' }); ui.toast(L({ es: 'Invitación enviada.', en: 'Invitation sent.' })); return origJoin(c, o); };
        NX.mp.create('coop', card, 100, {});
      }));
    } catch (e) { box.querySelector('#fList').innerHTML = `<p class="muted">${L({ es: 'No se pudo cargar la lista de amigos.', en: 'Could not load the friends list.' })}</p>`; }
  }
  async function profile(box) {
    const P = NX.profile.get(), li = NX.profile.levelInfo(), st = P.stats;
    const fr = NX.ui.FRAME_COL[P.equip.frame] || '#a0703a';
    box.innerHTML = `<div class="grid2"><section class="orn box"><div class="row" style="align-items:flex-start;gap:18px"><div class="pfig" style="width:130px;height:180px;border:3px solid transparent;border-radius:3px;background:radial-gradient(circle at 50% 70%,#3a2c52,#140f1c) padding-box,${fr} border-box;overflow:hidden">${NX.shell.vesperFigure(P)}</div>
      <div class="sp"><h2 style="font-size:30px">${esc(P.name || L({ es: 'Restaurador sin nombre', en: 'Unnamed Restorer' }))}</h2><p class="gold" style="margin:4px 0">${esc(L(NX.profile.TITLES[P.equip.title] || ''))}</p><p class="muted rkline" style="margin:0">${NX.brand.rankImg(li.L, 'rankimg sm')}<span>${t('level')} ${li.L} · ${esc(L(li.rank))}</span></p><div class="bar" style="margin:8px 0"><i style="width:${li.pct * 100}%"></i></div><small class="muted">${NX.fmtNum(li.cur)}/${NX.fmtNum(li.need)} XP</small>
      <div class="acts" style="justify-content:flex-start"><button class="btn sm pri" id="pPath">${L({ es: 'Camino del restaurador', en: 'Restorer’s path' })}</button><button class="btn sm" id="pName">${t('set.name')}</button><button class="btn sm" data-go="custom">${t('menu.custom')}</button><button class="btn sm" id="pSee">${L({ es: 'Ver cómo me ven', en: 'See my public profile' })}</button></div></div></div>
      <h3 style="margin-top:16px">${L({ es: 'Tu escaparate', en: 'Your showcase' })}</h3><p class="muted" style="font-size:14px;margin:0 0 8px">${L({ es: 'Elige 3 cartas de tu álbum para presumir. Tus amigos las ven al pulsar tu nombre.', en: 'Pick 3 cards from your album to show off. Friends see them when they tap your name.' })}</p>
      <div class="pc-show edit">${[0, 1, 2].map((i) => { const id = (P.showcase || [])[i], cc = id && P.cards[id] && NX.catalog.byId.get(id); return `<button class="pc-card ${cc ? '' : 'empty'}" data-slot="${i}" ${cc ? `style="--rc:var(--r-${['common', 'uncommon', 'rare', 'epic', 'legend', 'myth'][cc.rar]})"` : ''}>${cc ? `<span data-thumb="${esc(id)}"></span><b>${esc(L(cc.title))}</b>` : `<span class="plus">+</span><b>${L({ es: 'Elegir carta', en: 'Pick a card' })}</b>`}</button>`; }).join('')}</div>
      <div class="rew">${[[st.completed, L({ es: 'puzles', en: 'puzzles' })], [NX.fmtNum(st.links), L({ es: 'uniones', en: 'links' })], [Math.round(st.time / 60000), L({ es: 'minutos', en: 'minutes' })], [Object.keys(P.cards).length, L({ es: 'cartas', en: 'cards' })], [NX.WORLDS.filter((w) => (P.campaign[w.id] || {}).restored).length + '/12', L({ es: 'mundos', en: 'worlds' })], [Object.keys(P.museum).length + '/14', L({ es: 'obras', en: 'works' })], [st.wins || 0, L({ es: 'victorias', en: 'wins' })], [P.streak.best, L({ es: 'mejor racha', en: 'best streak' })]].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('')}</div></section>
      <section class="orn box"><h3>${t('multi.history')}</h3><div id="pHist" style="max-height:60vh;overflow:auto">${P.history.length ? `<table class="tbl"><tbody>${P.history.map((h) => `<tr><td>${new Date(h.at).toLocaleDateString(NX.i18n.lang)}</td><td>${esc(h.title || '')}<br><small class="muted">${t('mode.' + h.mode)} · ${h.pieces} ${t('pieces')}${h.mods && h.mods.length ? ' · ' + h.mods.map((m) => t('mod.' + m)).join(', ') : ''}</small></td><td class="n">${NX.fmtTime(h.ms)}</td><td>+${h.xp}</td></tr>`).join('')}</tbody></table>` : `<p class="muted">${L({ es: 'Aún no has completado ninguna partida.', en: 'You have not completed any games yet.' })}</p>`}</div>
      ${NX.backend.kind === 'supabase' ? `<h3 style="margin-top:16px">${L({ es: 'Partidas verificadas en el servidor', en: 'Server-verified games' })}</h3><div id="pSrv"><span class="loader"></span></div>` : ''}</section></div>`;
    box.querySelector('#pPath').onclick = () => NX.shell.pathView();
    box.querySelector('#pName').onclick = async () => { await S.askName(); profile(box); };
    box.querySelector('#pSee').onclick = () => S.playerCard(NX.backend.uid || 'me');
    ui.thumbs(box);
    box.querySelectorAll('[data-slot]').forEach((b) => (b.onclick = () => {
      const own = NX.catalog.cards.filter((c) => P.cards[c.id]).sort((a, b2) => b2.rar - a.rar);
      pickImage(own, (id) => { const sc = (P.showcase || []).slice(0, 3); while (sc.length < 3) sc.push(null); const prev = sc.indexOf(id); if (prev >= 0) sc[prev] = sc[+b.dataset.slot]; sc[+b.dataset.slot] = id; P.showcase = sc.filter((x) => x === null || P.cards[x]); NX.profile.save(); NX.backend.pushCard(); profile(box); });
    }));
    const srv = box.querySelector('#pSrv');
    if (srv) NX.backend.history().then((rows) => { srv.innerHTML = rows && rows.length ? `<table class="tbl"><tbody>${rows.map((r) => `<tr><td>${new Date(r.finished_at).toLocaleDateString(NX.i18n.lang)}</td><td>${esc(r.mode)} · ${r.pieces}</td><td class="n">${NX.fmtTime(r.server_ms)}</td><td>${r.verified ? '<span class="vbadge">✓</span>' : '<span class="nbadge">✗</span>'}</td></tr>`).join('')}</tbody></table>` : `<p class="muted">—</p>`; });
  }
})();
