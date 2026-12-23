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
  /* Cada sobre tiene UN propósito: o un tema (qué tipo de imagen da) o una rareza (qué calidad garantiza).
     Las claves internas se mantienen para no romper los sobres guardados de partidas anteriores. */
  const isPhoto = (c) => /^p:/.test(c.id);
  const isStyle = (c) => !c.museum && !isPhoto(c) && !c.event && !c.nexo;
  const TYPES = {
    // --- por tema ---
    restaurador: { group: 'tema', name: L('Sobre Básico', 'Basic Pack'), tagline: L('Un poco de todo. El más barato para empezar el álbum.', 'A bit of everything. The cheapest way to start your album.'),
      theme: L('Cuadros, ilustraciones y fotos', 'Paintings, illustrations and photos'), guarantee: null, n: 4, odds: [58, 25, 11, 4.5, 1.2, 0.3], pool: (c) => !c.event, coins: 150 },
    mundos: { group: 'tema', name: L('Sobre de Obras Maestras', 'Masterpieces Pack'), tagline: L('Los cuadros más famosos del mundo: Van Gogh, Klimt, Monet, Vermeer…', 'The world\'s most famous paintings: Van Gogh, Klimt, Monet, Vermeer…'),
      theme: L('Cuadros del museo', 'Museum paintings'), guarantee: L('1 rara o mejor', '1 rare or better'), n: 4, odds: [0, 30, 40, 20, 8, 2], pool: (c) => !!c.museum, min: 2, coins: 260 },
    artistico: { group: 'tema', name: L('Sobre de Estilos', 'Styles Pack'), tagline: L('Ilustraciones de las 18 colecciones de estilo: acuarela, ukiyo-e, art nouveau…', 'Illustrations from the 18 style collections: watercolour, ukiyo-e, art nouveau…'),
      theme: L('Ilustraciones por estilo', 'Illustrations by style'), guarantee: null, n: 4, odds: [45, 30, 17, 6, 1.6, 0.4], pool: isStyle, coins: 220 },
    historico: { group: 'tema', name: L('Sobre de Fotografía', 'Photography Pack'), tagline: L('Fotografías reales de otra época: ciudades, paisajes y viajes.', 'Real photographs from another era: cities, landscapes and travels.'),
      theme: L('Fotografías históricas', 'Historic photographs'), guarantee: null, n: 3, odds: [40, 30, 18, 9, 2.4, 0.6], pool: (c) => isPhoto(c) || !!c.museum, coins: 200, hidden: true },
    nexo: { group: 'tema', name: L('Sobre de Colecciones NEXO', 'NEXO Collections Pack'), tagline: L('Ilustraciones originales: Japón de otro tiempo, animales en el agua y moda de todas las épocas.', 'Original illustrations: Japan of another time, animals in the water and fashion through the ages.'),
      theme: L('Colecciones NEXO', 'NEXO collections'), guarantee: null, n: 3, odds: [45, 30, 17, 6, 1.6, 0.4], pool: (c) => !!c.nexo, coins: 240 },
    // --- por rareza (cualquier tema) ---
    epico: { group: 'rareza', name: L('Sobre Épico', 'Epic Pack'), tagline: L('Para mejorar tu álbum: nada de cartas comunes.', 'To upgrade your album: no common cards.'),
      theme: L('Cualquier tema', 'Any theme'), guarantee: L('Todas raras o mejor · 1 épica', 'All rare or better · 1 epic'), n: 3, odds: [0, 0, 70, 24, 5, 1], pool: (c) => !c.event, min: 3, minAll: 2, shards: 220 },
    legendario: { group: 'rareza', name: L('Sobre Legendario', 'Legendary Pack'), tagline: L('El sobre de las joyas del álbum.', 'The pack for the jewels of the album.'),
      theme: L('Cualquier tema', 'Any theme'), guarantee: L('1 legendaria o mítica', '1 legendary or mythic'), n: 3, odds: [0, 20, 45, 25, 8, 2], pool: (c) => !c.event, min: 4, shards: 500 },
    // --- especiales ---
    temporada: { group: 'especial', name: L('Sobre de Evento', 'Event Pack'), tagline: L('Cartas exclusivas del evento activo. Solo se vende mientras dura.', 'Exclusive cards from the active event. Only sold while it lasts.'),
      theme: L('Cartas del evento', 'Event cards'), guarantee: null, n: 4, odds: [45, 30, 17, 6, 1.6, 0.4], pool: (c) => { const e = NX.catalog.activeEvent(); return e ? c.event === e : !!c.event; }, coins: 300, needsEvent: true },
    misterioso: { group: 'especial', name: L('Sobre Sorpresa', 'Surprise Pack'), tagline: L('Solo cartas que todavía no tienes. No se vende: se gana jugando.', 'Only cards you don\'t have yet. Not for sale: earned by playing.'),
      theme: L('Cualquier tema', 'Any theme'), guarantee: L('Siempre cartas nuevas', 'Always new cards'), n: 2, odds: [35, 30, 20, 10, 4, 1], unowned: true },
  };
  const GROUPS = [['tema', L('Elige por tema', 'Choose by theme'), L('Cada uno da un solo tipo de imagen.', 'Each one gives a single kind of picture.')], ['rareza', L('Elige por rareza', 'Choose by rarity'), L('Cartas de cualquier tema, pero mejores. Se pagan con fragmentos.', 'Cards of any theme, but better ones. Paid with shards.')], ['especial', L('Especiales', 'Special'), null]];
  // cartas que puede dar un sobre (nunca las de la campaña)
  const poolOf = (k) => { const T = TYPES[k]; return NX.catalog.cards.filter((c) => !NX.catalog.isLocked(c) && (!T.pool || T.pool(c))); };

  function pick(r, odds) { const tot = odds.reduce((a, b) => a + b, 0); let x = r() * tot; for (let i = 0; i < odds.length; i++) { x -= odds[i]; if (x < 0) return i; } return odds.length - 1; }

  function draw(type, rnd) {
    const T = TYPES[type]; if (!T) throw new Error('type');
    const P = NX.profile.get(), r = rnd || Math.random;
    // Las cartas de la campaña (historia e inspiraciones de cada mundo) solo se ganan jugándola: nunca salen en sobres.
    const all = NX.catalog.cards.filter((c) => !NX.catalog.isLocked(c));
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
    TYPES, GROUPS, poolOf, DUST, CRAFT, PITY_EPIC, PITY_LEGEND, draw, // draw: solo sorteo, sin abrir ni guardar (pruebas)
    count: (t) => NX.profile.get().packs[t] || 0,
    price(t) { const T = TYPES[t]; if (T.hidden) return null; if (T.needsEvent && !NX.catalog.activeEvent()) return null; return T.coins ? { coins: T.coins } : T.shards ? { shards: T.shards } : null; },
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
      if (!c || P.cards[id] || NX.catalog.isLocked(c)) return false;
      const cost = CRAFT[c.rar]; if (P.dust < cost) return false;
      P.dust -= cost; NX.profile.addCard(id); P.stats.crafted = (P.stats.crafted || 0) + 1;
      NX.profile.checkAch(); NX.profile.unlockCheck(); NX.profile.save();
      return true;
    },
    pity() { const P = NX.profile.get(); return { epic: PITY_EPIC - P.pity.epic, legend: PITY_LEGEND - P.pity.legend }; },
    _draw: draw,
  });
})();
