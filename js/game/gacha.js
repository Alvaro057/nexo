'use strict';
/* NEXO · Portal de Vesper (gacha sin dinero real).
   Las cartas se consiguen con destellos, que solo se ganan jugando (niveles, misiones, logros, pase, diario,
   supervivencia) o se cambian por monedas y fragmentos del juego. Dos portales:
   - Destacado: cada 14 días, una colección con más probabilidad y una carta estrella.
   - Multiverso: permanente, cualquier carta.
   Reglas (publicadas en la pantalla):
   - Probabilidad por tirada: común 50 %, poco común 28 %, rara 14 %, épica 6 %, legendaria 1,6 %, mítica 0,4 %.
   - Seguridad: a partir de la tirada 46 sin legendaria o mítica, su probabilidad sube un 6 % por tirada;
     en la 60 está asegurada. El contador es de cada portal y se guarda.
   - Destacado: la mitad de las cartas de cada rareza salen de la colección destacada; si te toca una legendaria
     o mítica, hay un 50 % de que sea la estrella; si no lo es, la siguiente lo será seguro.
   - Tirada de 10: al menos una épica o mejor.
   - Repetidas: se convierten en polvo de restauración y en esquirlas de portal.
   - Cada portal destacado tiene una mesa exclusiva: 1,5 % por tirada en ese portal, segura en la tirada 50
     de esa colección, y siempre a la venta por esquirlas en el Intercambio una vez que su portal ha salido. */
(function () {
  const L = (es, en) => ({ es, en });
  const RATES = [50, 28, 14, 6, 1.6, 0.4];
  const PITY = 60, SOFT = 45, SOFT_STEP = 6;
  const DUST = [5, 10, 25, 60, 150, 400];
  const ESQ = [1, 2, 5, 10, 25, 60]; // esquirlas de portal por carta repetida, según rareza
  const EX_RATE = 1.5, EX_SURE = 50; // mesa exclusiva del portal destacado
  /* Intercambio: precios en esquirlas */
  const TRADE = { wish: 25, table: 300, card: [30, 50, 90, 160, 320, 600] };
  // lo que valía cada sobre de las recompensas, en destellos
  const WISH = { restaurador: 1, artistico: 1, mundos: 1, historico: 1, nexo: 1, temporada: 1, misterioso: 2, epico: 3, legendario: 5 };
  const PRICE = { coins: 160, coins10: 1440, shards: 40 };
  const EPOCH = Date.UTC(2026, 11, 21), PERIOD = 14 * 864e5; // lunes 21 de diciembre de 2026
  const FEATURED = ['agua', 'planetas', 'victoria', 'islas', 'objetos', 'pueblos', 'cosmos', 'civil', 'oceano', 'olvido']; // solo colecciones del universo NEXO

  const P = () => NX.profile.get();
  function state() {
    const p = P(); if (!p.gacha) p.gacha = { w: 0, pity: {}, guar: false, hist: [], total: 0 };
    const g = p.gacha; g.pity = g.pity || {}; g.hist = g.hist || []; g.esq = g.esq || 0; g.exc = g.exc || {};
    return g;
  }
  const cycle = (t = Date.now()) => Math.max(0, Math.floor((t - EPOCH) / PERIOD));
  function featured(t = Date.now()) {
    const C = NX.catalog, k = FEATURED[cycle(t) % FEATURED.length], col = C.NEXO_COLLS[k];
    const cards = C.cards.filter((c) => c.nexo === k && !C.isLocked(c));
    const star = cards.slice().sort((a, b) => b.rar - a.rar)[0];
    return { id: 'dest', key: k, name: col.name, cards, star, ends: EPOCH + (cycle(t) + 1) * PERIOD, next: FEATURED[(cycle(t) + 1) % FEATURED.length] };
  }
  const standardPool = () => NX.catalog.cards.filter((c) => !NX.catalog.isLocked(c) && !c.event && !c.derived);
  function banners() {
    return [featured(), { id: 'perm', name: L('Multiverso', 'Multiverse'), cards: standardPool() }];
  }
  // probabilidad de legendaria o mítica en la tirada número n (1…60) sin haber sacado ninguna
  const highRate = (n) => (n >= PITY ? 100 : n > SOFT ? Math.min(100, RATES[4] + RATES[5] + (n - SOFT) * SOFT_STEP) : RATES[4] + RATES[5]);

  function rollRarity(n, rnd) {
    const hi = highRate(n), r = rnd() * 100;
    if (r < hi) return rnd() < RATES[5] / (RATES[4] + RATES[5]) ? 5 : 4;
    const rest = RATES.slice(0, 4), tot = rest.reduce((a, b) => a + b, 0); let x = rnd() * tot;
    for (let k = 3; k >= 0; k--) { if ((x -= rest[k]) < 0) return k; }
    return 0;
  }
  const pick = (list, rnd) => list[Math.floor(rnd() * list.length)];

  /* una tirada; muta el estado (contador y garantía) */
  function one(bid, rnd, minRar = 0) {
    const g = state(), F = bid === 'dest' ? featured() : null, std = standardPool();
    const n = (g.pity[bid] || 0) + 1;
    let rar = Math.max(minRar, rollRarity(n, rnd)), card = null, star = false;
    if (rar >= 4) {
      g.pity[bid] = 0;
      if (F && F.star && (g.guar || rnd() < 0.5)) { card = F.star; star = true; g.guar = false; }
      else { if (F) g.guar = true; const l = std.filter((c) => c.rar === rar && (!F || c.id !== F.star.id)); card = pick(l.length ? l : std.filter((c) => c.rar >= 4), rnd); }
    } else {
      g.pity[bid] = n;
      const fl = F ? F.cards.filter((c) => c.rar === rar && c.id !== F.star.id) : [];
      const l = fl.length && rnd() < 0.5 ? fl : std.filter((c) => c.rar === rar);
      card = pick(l.length ? l : std, rnd);
    }
    return { card, star };
  }

  const api = (NX.gacha = {
    RATES, PITY, SOFT, WISH, PRICE, DUST, banners, featured, highRate,
    wishes: () => state().w,
    pity: (bid) => state().pity[bid] || 0,
    guaranteed: () => !!state().guar,
    history: () => state().hist.slice(),
    add(n) { const g = state(); g.w += n; },
    /* tira n veces (1 o 10) en un portal; devuelve las cartas en el orden en que se revelan */
    pull(bid, n, rnd = Math.random) {
      const g = state(), p = P();
      if (!(n === 1 || n === 10) || g.w < n || !['dest', 'perm'].includes(bid)) return null;
      g.w -= n;
      const out = [];
      for (let i = 0; i < n; i++) out.push(one(bid, rnd));
      // tirada de 10: al menos una épica o mejor (se rehace la última con épica como mínimo)
      if (n === 10 && !out.some((o) => o.card.rar >= 3)) { g.pity[bid] = Math.max(0, (g.pity[bid] || 0) - 1); out[9] = one(bid, rnd, 3); out[9].guaranteed = true; }
      const res = out.map((o) => {
        const had = !!p.cards[o.card.id];
        NX.profile.addCard(o.card.id);
        const dust = had ? DUST[o.card.rar] : 0; if (dust) p.dust += dust;
        const esq = had ? ESQ[o.card.rar] : 0; g.esq += esq;
        return { card: o.card, isNew: !had, dust, esq, star: o.star, guaranteed: !!o.guaranteed };
      });
      // mesa exclusiva del portal destacado
      let ex = null;
      if (bid === 'dest') {
        const k = featured().key, id = 'table:ban-' + k;
        if (!p.owned.includes(id)) {
          let got = false;
          for (let i = 0; i < n && !got; i++) { g.exc[k] = (g.exc[k] || 0) + 1; if (g.exc[k] >= EX_SURE || rnd() * 100 < EX_RATE) got = true; }
          if (got) { p.owned.push(id); ex = id; }
        }
      }
      const t = Date.now();
      for (const r of res) g.hist.unshift([t, r.card.id, r.card.rar, bid, r.star ? 1 : 0]);
      g.hist = g.hist.slice(0, 80); g.total = (g.total || 0) + n;
      for (let i = 0; i < n; i++) NX.profile.packOpened();
      const ach = NX.profile.checkAch(), unlocked = NX.profile.unlockCheck();
      NX.profile.save();
      NX.log && NX.log.event('gacha_pull', { b: bid, n, hi: res.filter((r) => r.card.rar >= 4).length });
      return { res, ach, unlocked, ex, best: Math.max(...res.map((r) => r.card.rar)) };
    },
    ESQ, EX_RATE, EX_SURE, TRADE, FEATURED,
    esq: () => state().esq,
    exCount: (k) => state().exc[k] || 0,
    /* colecciones cuyo portal ya ha salido (la actual incluida): sus mesas se pueden cambiar */
    shown: () => FEATURED.slice(0, Math.min(FEATURED.length, cycle() + 1)),
    tradeCard: (c) => TRADE.card[c.rar],
    trade(kind, arg) {
      const g = state(), p = P();
      let cost = 0, ok = false;
      if (kind === 'wish') { cost = TRADE.wish; if (g.esq >= cost) { g.w += 1; ok = true; } }
      else if (kind === 'table') { const id = 'table:ban-' + arg; cost = TRADE.table; if (api.shown().includes(arg) && !p.owned.includes(id) && g.esq >= cost) { p.owned.push(id); ok = true; } }
      else if (kind === 'card') { const c = NX.catalog.byId.get(arg), F = featured(); cost = c ? TRADE.card[c.rar] : 0; if (c && c.nexo === F.key && !p.cards[c.id] && g.esq >= cost) { NX.profile.addCard(c.id); ok = true; } }
      if (!ok) return false;
      g.esq -= cost; NX.profile.checkAch(); NX.profile.unlockCheck(); NX.profile.save(); return true;
    },
    canBuy(k) { const p = P(); return k === 'coins10' ? p.coins >= PRICE.coins10 : k === 'coins' ? p.coins >= PRICE.coins : p.shards >= PRICE.shards; },
    buy(k) {
      const p = P(); if (!api.canBuy(k)) return false;
      if (k === 'coins10') { p.coins -= PRICE.coins10; state().w += 10; } else if (k === 'coins') { p.coins -= PRICE.coins; state().w += 1; } else { p.shards -= PRICE.shards; state().w += 1; }
      NX.profile.save(); return true;
    },
    _one: one,
  });
})();
