'use strict';
/* NEXO · sobres de ilustraciones.
   - Se consiguen jugando (puzles, mundos, niveles, misiones, logros, eventos) o con monedas/fragmentos del juego.
     No existe ninguna compra con dinero real.
   - Probabilidades publicadas en la propia interfaz y aplicadas exactamente con este código.
   - Garantías (pity): una carta épica o mejor como máximo cada 10 sobres; legendaria o mejor cada 40.
   - Duplicados → polvo de restauración; con polvo se fabrican cartas que aún no tienes. */
(function () {
  const L = (es, en) => ({ es, en });
  const DUST = [5, 10, 25, 60, 150, 400];
  const CRAFT = [40, 80, 200, 500, 1200, 3000];
  const PITY_EPIC = 10, PITY_LEGEND = 40;
  const TYPES = {
    restaurador: { name: L('Sobre del Restaurador', 'Restorer\'s Pack'), desc: L('El sobre básico. 4 ilustraciones de todo el multiverso.', 'The basic pack. 4 illustrations from across the multiverse.'), n: 4, odds: [58, 25, 11, 4.5, 1.2, 0.3], coins: 150 },
    mundos: { name: L('Sobre de Obras Maestras', 'Masterpieces Pack'), desc: L('4 obras maestras famosas del museo (Van Gogh, Klimt, Monet, Vermeer…); al menos una rara.', '4 famous masterpieces from the museum (Van Gogh, Klimt, Monet, Vermeer…); at least one rare.'), n: 4, odds: [0, 30, 40, 20, 8, 2], pool: (c) => !!c.museum, min: 3, coins: 260 },
    artistico: { name: L('Sobre Artístico', 'Artistic Pack'), desc: L('4 ilustraciones de las colecciones de estilos artísticos.', '4 illustrations from the art-style collections.'), n: 4, odds: [45, 30, 17, 6, 1.6, 0.4], pool: (c) => c.styles && c.styles.length > 0, min: 1, coins: 260 },
    historico: { name: L('Sobre Histórico', 'Historic Pack'), desc: L('3 cartas de obras y fotografías anteriores a 1930; garantiza una épica.', '3 cards of works and photographs from before 1930; one epic guaranteed.'), n: 3, odds: [30, 30, 25, 11, 3.2, 0.8], pool: (c) => c.museum || /^p:/.test(c.id) || parseInt(c.date, 10) < 1930, min: 3, shards: 120 },
    epico: { name: L('Sobre Épico', 'Epic Pack'), desc: L('3 cartas; todas raras o mejores y al menos una épica.', '3 cards; all rare or better and at least one epic.'), n: 3, odds: [0, 0, 70, 24, 5, 1], min: 3, minAll: 2, shards: 220 },
    legendario: { name: L('Sobre Legendario', 'Legendary Pack'), desc: L('3 cartas; garantiza una legendaria o mítica.', '3 cards; one legendary or mythic guaranteed.'), n: 3, odds: [0, 20, 45, 25, 8, 2], min: 4, shards: 500 },
    temporada: { name: L('Sobre de Temporada', 'Seasonal Pack'), desc: L('4 ilustraciones del evento activo (o de todo el multiverso si no hay evento).', '4 illustrations from the active event (or the whole multiverse if there is none).'), n: 4, odds: [45, 30, 17, 6, 1.6, 0.4], pool: (c) => { const e = NX.catalog.activeEvent(); return e ? c.event === e : true; }, coins: 300 },
    misterioso: { name: L('Sobre Misterioso', 'Mystery Pack'), desc: L('2 cartas que aún no tienes, si quedan. Solo se gana: desafío diario, secretos y logros.', '2 cards you don\'t own yet, if any remain. Earned only: daily challenge, secrets and achievements.'), n: 2, odds: [35, 30, 20, 10, 4, 1], unowned: true },
  };

  function pick(r, odds) { const tot = odds.reduce((a, b) => a + b, 0); let x = r() * tot; for (let i = 0; i < odds.length; i++) { x -= odds[i]; if (x < 0) return i; } return odds.length - 1; }

  function draw(type, rnd) {
    const T = TYPES[type]; if (!T) throw new Error('type');
    const P = NX.profile.get(), r = rnd || Math.random;
    // Las cartas de la campaña (historia e inspiraciones de cada mundo) solo se ganan jugándola: nunca salen en sobres.
    const all = NX.catalog.cards.filter((c) => !NX.catalog.isCampaign(c));
    let pool = all.filter((c) => !T.pool || T.pool(c));
    if (!pool.length) pool = all.slice();
    if (T.unowned) { const u = pool.filter((c) => !P.cards[c.id]); if (u.length) pool = u; }
    const byR = [0, 1, 2, 3, 4, 5].map((k) => pool.filter((c) => c.rar === k));
    const out = [];
    for (let i = 0; i < T.n; i++) {
      let k = pick(r, T.odds);
      if (T.minAll != null) k = Math.max(k, T.minAll);
      out.push(k);
    }
    // garantía propia del sobre: la última carta sube hasta el mínimo
    if (T.min != null && Math.max(...out) < T.min) out[out.length - 1] = T.min;
    // garantías acumuladas entre sobres (pity)
    const best = Math.max(...out);
    let pityUsed = null;
    if (best >= 3) P.pity.epic = 0; else if (++P.pity.epic >= PITY_EPIC) { out[out.length - 1] = 3; P.pity.epic = 0; pityUsed = 'epic'; }
    if (Math.max(...out) >= 4) P.pity.legend = 0; else if (++P.pity.legend >= PITY_LEGEND) { out[out.length - 1] = 4; P.pity.legend = 0; pityUsed = 'legend'; }
    // elegir cartas concretas (sin repetir dentro del sobre); si no hay de esa rareza, la más cercana inferior
    const used = new Set(), cards = [];
    out.sort((a, b) => a - b);
    for (let k of out) {
      let list = [];
      for (let kk = k; kk >= 0 && !list.length; kk--) list = byR[kk].filter((c) => !used.has(c.id));
      if (!list.length) for (let kk = k + 1; kk <= 5 && !list.length; kk++) list = byR[kk].filter((c) => !used.has(c.id));
      if (!list.length) continue;
      // favorece ligeramente las que no tienes (×2)
      const w = list.map((c) => (P.cards[c.id] ? 1 : 2)), tot = w.reduce((a, b) => a + b, 0);
      let x = r() * tot, ch = list[0];
      for (let i = 0; i < list.length; i++) { x -= w[i]; if (x < 0) { ch = list[i]; break; } }
      used.add(ch.id); cards.push(ch);
    }
    return { cards, pityUsed };
  }

  const api = (NX.packs = {
    TYPES, DUST, CRAFT, PITY_EPIC, PITY_LEGEND, draw, // draw: solo sorteo, sin abrir ni guardar (pruebas)
    count: (t) => NX.profile.get().packs[t] || 0,
    price(t) { const T = TYPES[t]; return T.coins ? { coins: T.coins } : T.shards ? { shards: T.shards } : null; },
    canBuy(t) { const p = api.price(t), P = NX.profile.get(); if (!p) return false; return p.coins ? P.coins >= p.coins : P.shards >= p.shards; },
    buy(t) {
      const p = api.price(t), P = NX.profile.get(); if (!p || !api.canBuy(t)) return false;
      if (p.coins) P.coins -= p.coins; else P.shards -= p.shards;
      P.packs[t] = (P.packs[t] || 0) + 1; NX.profile.save(); return true;
    },
    /* Abre un sobre: descuenta, aplica duplicados → polvo y guarda. Devuelve las cartas reveladas. */
    open(t, rnd) {
      const P = NX.profile.get();
      if (!(P.packs[t] > 0)) return null;
      P.packs[t]--;
      const { cards, pityUsed } = draw(t, rnd);
      const res = cards.map((c) => {
        const had = !!P.cards[c.id];
        NX.profile.addCard(c.id);
        const dust = had ? DUST[c.rar] : 0;
        if (dust) P.dust += dust;
        return { card: c, isNew: !had, dust };
      });
      NX.profile.packOpened();
      const ach = NX.profile.checkAch(), unl = NX.profile.unlockCheck();
      NX.profile.save();
      return { type: t, res, pityUsed, ach, unlocked: unl };
    },
    craft(id) {
      const P = NX.profile.get(), c = NX.catalog.byId.get(id);
      if (!c || P.cards[id] || NX.catalog.isCampaign(c)) return false;
      const cost = CRAFT[c.rar]; if (P.dust < cost) return false;
      P.dust -= cost; NX.profile.addCard(id); P.stats.crafted = (P.stats.crafted || 0) + 1;
      NX.profile.checkAch(); NX.profile.unlockCheck(); NX.profile.save();
      return true;
    },
    pity() { const P = NX.profile.get(); return { epic: PITY_EPIC - P.pity.epic, legend: PITY_LEGEND - P.pity.legend }; },
    _draw: draw,
  });
})();
