'use strict';
/* NEXO · perfil y progresión del Restaurador.
   Experiencia y rangos, monedas, fragmentos dimensionales, polvo de restauración, sobres, cartas,
   campaña, museo, logros, títulos, cosméticos, misiones, rachas, estadísticas e historial.
   Se guarda en este dispositivo; NX.backend lo sincroniza con la nube cuando hay cuenta. */
(function () {
  const L = (es, en) => ({ es, en });
  const KEY = 'nexo.mr.profile.v1';
  const SIZES = [12, 25, 50, 100, 200, 500, 1000, 2000, 3000, 4000, 5000, 6000];
  const SIZES_STD = SIZES.filter((n) => n <= 1000); // campaña y multijugador
  const RANKS = [[1, L('Aprendiz', 'Apprentice')], [5, L('Recolector', 'Gatherer')], [10, L('Explorador', 'Explorer')], [16, L('Restaurador', 'Restorer')], [24, L('Guardián dimensional', 'Dimensional Guardian')], [34, L('Maestro del Nexo', 'Master of the Nexus')], [46, L('Arquitecto del Multiverso', 'Architect of the Multiverse')], [60, L('Restaurador legendario', 'Legendary Restorer')]];
  const MODS = { rotate: 1.25, noref: 1.2, timed: 1.1, fog: 1.4, nohelp: 1.15, noghost: 1.1 };

  /* efectos de unión añadidos: reutilizan el movimiento de uno existente (like) con colores propios */
  NX.FX_EXTRA = {
    hojas: { like: 'petalos', cols: ['#e8873a', '#c4502a', '#f2c45a'] },
    polvo: { like: 'estrellas', cols: ['#c9b8ff', '#8fe9ff'] },
    tinta: { like: 'burbujas', cols: ['#3a4a8c', '#6a7ad0'] },
    runas: { like: 'ondas', cols: ['#f2c45a', '#b88cff'] },
    cometas: { like: 'chispas', cols: ['#ffffff', '#8fe9ff', '#63e2d4'] },
    nexo: { like: 'confeti', cols: ['#63e2d4', '#f2c45a', '#b88cff', '#ff7fc8', '#ffffff'] },
    hielo: { like: 'estrellas', cols: ['#e8fbff', '#8fe0ff'] },
    brasas: { like: 'chispas', cols: ['#ff4a1a', '#ff9a3c', '#ffd27a'] },
    pompas: { like: 'burbujas', cols: ['#ffb7e0', '#ffd6f0'] },
    aurora: { like: 'luciernagas', cols: ['#7fffb0', '#b88cff'] },
    pixel: { like: 'confeti', cols: ['#ff3ea5', '#3ef0ff', '#ffe13e', '#7cff5a', '#9a6bff'] },
    oro: { like: 'confeti', cols: ['#ffe08a', '#f2c45a', '#fff6d0', '#d6a23e', '#ffd166'] },
  };
  /* Cosméticos: cómo se consiguen. cost = fragmentos dimensionales (shards) o monedas (coins) */
  // Precio en monedas según la rareza (común → mítica). Nunca hay dinero real.
  const SHOP_PRICE = [300, 500, 900, 1500, 2400, 4000];
  const COSMETICS = [
    { id: 'skin:indigo', kind: 'skin', key: 'indigo', free: true },
    { id: 'skin:ceniza', kind: 'skin', key: 'ceniza', rar: 2, shop: true },
    { id: 'skin:escarcha', kind: 'skin', key: 'escarcha', world: 'frostheim' },
    { id: 'skin:solsticio', kind: 'skin', key: 'solsticio', world: 'ev-navidad', event: 'navidad' },
    { id: 'skin:arena', kind: 'skin', key: 'arena', world: 'akharet' },
    { id: 'skin:esmeralda', kind: 'skin', key: 'esmeralda', world: 'sylvaria' },
    { id: 'skin:neon', kind: 'skin', key: 'neon', world: 'neon' },
    { id: 'skin:carmesi', kind: 'skin', key: 'carmesi', world: 'eldoria' },
    { id: 'skin:alba', kind: 'skin', key: 'alba', world: 'vacio' },
    { id: 'skin:vacio', kind: 'skin', key: 'vacio', secret: 'vacio' },
    // Tienda del día (rotan cada medianoche)
    ...[['pizarra', 0], ['musgo', 0], ['vino', 0], ['cobre', 1], ['tormenta', 1], ['otono', 1], ['marea', 2], ['sakura', 2], ['eclipse', 3], ['aurora', 3], ['cristal', 3], ['fenix', 4], ['astral', 4], ['oro', 5]].map(([key, rar]) => ({ id: 'skin:' + key, kind: 'skin', key, rar, shop: true })),
    { id: 'aura:rift', kind: 'aura', key: 'rift', name: L('Turquesa de fractura', 'Rift turquoise'), free: true },
    { id: 'aura:oro', kind: 'aura', key: 'oro', name: L('Oro de costura', 'Seam gold'), level: 10 },
    { id: 'aura:violeta', kind: 'aura', key: 'violeta', name: L('Violeta cósmico', 'Cosmic violet'), rar: 2, shop: true },
    { id: 'aura:esmeralda', kind: 'aura', key: 'esmeralda', name: L('Esmeralda viva', 'Living emerald'), rar: 1, shop: true },
    { id: 'aura:escarcha', kind: 'aura', key: 'escarcha', name: L('Aliento de escarcha', 'Frost breath'), rar: 1, shop: true },
    { id: 'aura:rubi', kind: 'aura', key: 'rubi', name: L('Rubí ardiente', 'Burning ruby'), rar: 2, shop: true },
    { id: 'aura:solar', kind: 'aura', key: 'solar', name: L('Corona solar', 'Solar corona'), rar: 3, shop: true },
    { id: 'aura:brasa', kind: 'aura', key: 'brasa', name: L('Brasa de dragón', 'Dragon ember'), secret: 'eldoria' },
    { id: 'aura:prisma', kind: 'aura', key: 'prisma', name: L('Prisma mítico', 'Mythic prism'), album: 10 },
    { id: 'frame:bronce', kind: 'frame', key: 'bronce', name: L('Bronce', 'Bronze'), free: true },
    { id: 'frame:plata', kind: 'frame', key: 'plata', name: L('Plata', 'Silver'), level: 10 },
    { id: 'frame:oro', kind: 'frame', key: 'oro', name: L('Oro', 'Gold'), level: 25 },
    { id: 'frame:arcano', kind: 'frame', key: 'arcano', name: L('Arcano', 'Arcane'), museum: 14 },
    { id: 'frame:fractura', kind: 'frame', key: 'fractura', name: L('Fractura', 'Fracture'), world: 'vacio' },
    { id: 'frame:rubi', kind: 'frame', key: 'rubi', name: L('Rubí', 'Ruby'), coins: 400 },
    { id: 'frame:esmeralda', kind: 'frame', key: 'esmeralda', name: L('Esmeralda', 'Emerald'), coins: 400 },
    { id: 'frame:zafiro', kind: 'frame', key: 'zafiro', name: L('Zafiro', 'Sapphire'), coins: 450 },
    { id: 'frame:obsidiana', kind: 'frame', key: 'obsidiana', name: L('Obsidiana', 'Obsidian'), coins: 800 },
    { id: 'frame:aurora', kind: 'frame', key: 'aurora', name: L('Aurora', 'Aurora'), shards: 50 },
    { id: 'table:mundo', kind: 'table', key: 'mundo', free: true, name: L('Tapete de cada mundo', 'Each world’s mat') },
    { id: 'table:nogal', kind: 'table', key: 'nogal', free: true },
    { id: 'table:fieltro', kind: 'table', key: 'fieltro', coins: 250 },
    { id: 'table:lino', kind: 'table', key: 'lino', coins: 300 },
    { id: 'table:pizarra', kind: 'table', key: 'pizarra', coins: 350 },
    { id: 'table:roble', kind: 'table', key: 'roble', coins: 450 },
    { id: 'table:terracota', kind: 'table', key: 'terracota', coins: 500 },
    { id: 'table:noche', kind: 'table', key: 'noche', coins: 800 },
    { id: 'table:cuero', kind: 'table', key: 'cuero', coins: 650 },
    { id: 'table:terciopelo', kind: 'table', key: 'terciopelo', coins: 900 },
    { id: 'table:astral', kind: 'table', key: 'astral', shards: 40 },
    { id: 'table:mar', kind: 'table', key: 'mar', coins: 400 },
    { id: 'table:nevado', kind: 'table', key: 'nevado', coins: 450 },
    { id: 'table:cerezo', kind: 'table', key: 'cerezo', coins: 450 },
    { id: 'table:glaciar', kind: 'table', key: 'glaciar', coins: 500 },
    { id: 'table:arenisca', kind: 'table', key: 'arenisca', coins: 500 },
    { id: 'table:abisal', kind: 'table', key: 'abisal', coins: 600 },
    { id: 'table:neon', kind: 'table', key: 'neon', coins: 700 },
    { id: 'table:jade', kind: 'table', key: 'jade', coins: 750 },
    { id: 'table:vacio', kind: 'table', key: 'vacio', shards: 60 },
    { id: 'table:dorado', kind: 'table', key: 'dorado', shards: 80 },
    { id: 'fx:destello', kind: 'fx', key: 'destello', name: L('Destellos', 'Sparkles'), free: true },
    { id: 'fx:ondas', kind: 'fx', key: 'ondas', name: L('Ondas', 'Ripples'), coins: 300 },
    { id: 'fx:petalos', kind: 'fx', key: 'petalos', name: L('Pétalos', 'Petals'), coins: 500 },
    { id: 'fx:luciernagas', kind: 'fx', key: 'luciernagas', name: L('Luciérnagas', 'Fireflies'), coins: 650 },
    { id: 'fx:nieve', kind: 'fx', key: 'nieve', name: L('Copos de nieve', 'Snowflakes'), coins: 350 },
    { id: 'fx:burbujas', kind: 'fx', key: 'burbujas', name: L('Burbujas', 'Bubbles'), coins: 400 },
    { id: 'fx:chispas', kind: 'fx', key: 'chispas', name: L('Chispas de forja', 'Forge sparks'), coins: 450 },
    { id: 'fx:estrellas', kind: 'fx', key: 'estrellas', name: L('Estrellas', 'Stars'), coins: 600 },
    { id: 'fx:confeti', kind: 'fx', key: 'confeti', name: L('Confeti', 'Confetti'), shards: 45 },
    // exclusivos del pase de temporada (nivel 20: marco; nivel 30: aura)
    ...NX.SEASON.THEMES.flatMap((th) => [
      { id: 'frame:temp-' + th.id, kind: 'frame', key: 'temp-' + th.id, name: { es: 'Marco · ' + th.name.es, en: 'Frame · ' + th.name.en }, pass: th.id },
      { id: 'aura:temp-' + th.id, kind: 'aura', key: 'temp-' + th.id, name: { es: 'Aura · ' + th.name.es, en: 'Aura · ' + th.name.en }, pass: th.id },
    ]),
    // Camino del restaurador: premios fijos por nivel (se conceden también a quien ya tenía ese nivel)
    { id: 'fx:hojas', kind: 'fx', key: 'hojas', name: L('Hojas de otoño', 'Autumn leaves'), level: 3 },
    { id: 'table:cedro', kind: 'table', key: 'cedro', name: L('Cedro rojo', 'Red cedar'), level: 5 },
    { id: 'aura:menta', kind: 'aura', key: 'menta', name: L('Brisa de menta', 'Mint breeze'), level: 8 },
    { id: 'fx:polvo', kind: 'fx', key: 'polvo', name: L('Polvo de estrellas', 'Stardust'), level: 12 },
    { id: 'frame:cobre', kind: 'frame', key: 'cobre', name: L('Cobre', 'Copper'), level: 15 },
    { id: 'table:marfil', kind: 'table', key: 'marfil', name: L('Mármol marfil', 'Ivory marble'), level: 18 },
    { id: 'fx:tinta', kind: 'fx', key: 'tinta', name: L('Gotas de tinta', 'Ink drops'), level: 22 },
    { id: 'table:burdeos', kind: 'table', key: 'burdeos', name: L('Terciopelo burdeos', 'Burgundy velvet'), level: 28 },
    { id: 'aura:polar', kind: 'aura', key: 'polar', name: L('Luz polar', 'Polar light'), level: 30 },
    { id: 'fx:runas', kind: 'fx', key: 'runas', name: L('Círculos de runas', 'Rune circles'), level: 35 },
    { id: 'table:grafito', kind: 'table', key: 'grafito', name: L('Grafito y oro', 'Graphite and gold'), level: 38 },
    { id: 'frame:platino', kind: 'frame', key: 'platino', name: L('Platino', 'Platinum'), level: 40 },
    { id: 'fx:cometas', kind: 'fx', key: 'cometas', name: L('Cometas', 'Comets'), level: 45 },
    { id: 'aura:nebulosa', kind: 'aura', key: 'nebulosa', name: L('Nebulosa', 'Nebula'), level: 50 },
    { id: 'frame:maestro', kind: 'frame', key: 'maestro', name: L('Marco del Maestro', 'Master’s frame'), level: 55 },
    { id: 'table:restaurador', kind: 'table', key: 'restaurador', name: L('Mesa del Restaurador', 'The Restorer’s table'), level: 60 },
    { id: 'fx:nexo', kind: 'fx', key: 'nexo', name: L('Costuras del Nexo', 'Nexus seams'), level: 60 },
    // mesas exclusivas del Portal de Vesper (una por colección destacada)
    ...Object.entries((NX.catalog && NX.catalog.NEXO_COLLS) || {}).map(([k, v]) => ({ id: 'table:ban-' + k, kind: 'table', key: 'ban-' + k, name: { es: 'Mesa · ' + v.name.es, en: 'Table · ' + v.name.en }, portal: k, retired: !!v.retired })),
    // tienda ampliada (siempre a la venta)
    { id: 'table:arce', kind: 'table', key: 'arce', name: L('Arce claro', 'Light maple'), coins: 350 },
    { id: 'table:esmeralda', kind: 'table', key: 'esmeralda', name: L('Tapete esmeralda', 'Emerald baize'), coins: 400 },
    { id: 'table:ciruela', kind: 'table', key: 'ciruela', name: L('Terciopelo ciruela', 'Plum velvet'), coins: 550 },
    { id: 'table:avellana', kind: 'table', key: 'avellana', name: L('Cuero avellana', 'Hazel leather'), coins: 600 },
    { id: 'table:perla', kind: 'table', key: 'perla', name: L('Mármol perla', 'Pearl marble'), coins: 750 },
    { id: 'table:carbon', kind: 'table', key: 'carbon', name: L('Pizarra carbón y cobre', 'Charcoal and copper slate'), coins: 650 },
    { id: 'table:rosada', kind: 'table', key: 'rosada', name: L('Arcilla rosada', 'Rose clay'), coins: 450 },
    { id: 'table:nebula', kind: 'table', key: 'nebula', name: L('Nebulosa violeta', 'Violet nebula'), shards: 70 },
    { id: 'frame:cristal', kind: 'frame', key: 'cristal', name: L('Cristal', 'Crystal'), coins: 500 },
    { id: 'frame:lava', kind: 'frame', key: 'lava', name: L('Lava', 'Lava'), coins: 550 },
    { id: 'frame:bosque', kind: 'frame', key: 'bosque', name: L('Bosque', 'Forest'), coins: 450 },
    { id: 'frame:medianoche', kind: 'frame', key: 'medianoche', name: L('Medianoche', 'Midnight'), coins: 600 },
    { id: 'frame:sakura', kind: 'frame', key: 'sakura', name: L('Sakura', 'Sakura'), coins: 500 },
    { id: 'frame:arcoiris', kind: 'frame', key: 'arcoiris', name: L('Arcoíris', 'Rainbow'), shards: 70 },
    { id: 'fx:hielo', kind: 'fx', key: 'hielo', name: L('Esquirlas de hielo', 'Ice shards'), coins: 450 },
    { id: 'fx:brasas', kind: 'fx', key: 'brasas', name: L('Brasas', 'Embers'), coins: 500 },
    { id: 'fx:pompas', kind: 'fx', key: 'pompas', name: L('Pompas rosas', 'Pink bubbles'), coins: 400 },
    { id: 'fx:aurora', kind: 'fx', key: 'aurora', name: L('Luz de aurora', 'Aurora light'), coins: 650 },
    { id: 'fx:pixel', kind: 'fx', key: 'pixel', name: L('Píxeles', 'Pixels'), coins: 550 },
    { id: 'fx:oro', kind: 'fx', key: 'oro', name: L('Lluvia de oro', 'Golden rain'), shards: 60 },
    { id: 'snd:gota', kind: 'snd', key: 'gota', name: L('Gotas de agua', 'Water drops'), coins: 300 },
    { id: 'snd:koto', kind: 'snd', key: 'koto', name: L('Cuerda de koto', 'Koto string'), coins: 450 },
    { id: 'snd:campana', kind: 'snd', key: 'campana', name: L('Campanilla de templo', 'Temple bell'), coins: 500 },
    { id: 'snd:retro', kind: 'snd', key: 'retro', name: L('Consola retro', 'Retro console'), coins: 400 },
    { id: 'snd:madera', kind: 'snd', key: 'madera', name: L('Clic de madera', 'Wooden click'), free: true },
    { id: 'snd:suave', kind: 'snd', key: 'suave', name: L('Notas suaves', 'Soft notes'), coins: 200 },
    { id: 'snd:cristal', kind: 'snd', key: 'cristal', name: L('Campanas de cristal', 'Glass bells'), coins: 400 },
  ];
  for (const c of COSMETICS) if (c.shop) c.coins = SHOP_PRICE[c.rar];
  /* Tienda del día: aspectos, auras y accesorios rotan cada medianoche (hora local). Misma selección para todos
     los jugadores ese día. 2 destacados (siempre un aspecto épico o mejor) y 6 diarios. Mesas, efectos y
     sonidos siguen siempre a la venta. */
  const ROTATING = ['skin', 'aura'];
  function dailyShop(d = new Date()) {
    const day = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`, r = NX.rng(NX.hash('shop:' + day));
    // un aspecto solo entra en la tienda cuando tiene su retrato pintado (NX.brand.SKIN_IMG)
    const pool = COSMETICS.filter((c) => c.shop && ROTATING.includes(c.kind) && (c.kind !== 'skin' || !NX.brand || NX.brand.SKIN_IMG[c.key]));
    const pick = (list) => list.length ? list.splice(Math.floor(r() * list.length), 1)[0] : null;
    const rest = pool.slice();
    const top = pick(rest.filter((c) => c.kind === 'skin' && c.rar >= 3)); rest.splice(rest.indexOf(top), 1);
    const second = pick(rest.filter((c) => c.rar >= 2)); rest.splice(rest.indexOf(second), 1);
    const daily = [];
    const skins = rest.filter((c) => c.kind === 'skin');
    for (let k = 0; k < 3 && skins.length; k++) { const c = pick(skins); daily.push(c); rest.splice(rest.indexOf(c), 1); }
    while (daily.length < 6 && rest.length) daily.push(pick(rest));
    const end = new Date(d); end.setHours(24, 0, 0, 0);
    return { featured: [top, second].filter(Boolean).map((c) => c.id), daily: daily.map((c) => c.id), endsAt: end.getTime() };
  }
  const forSale = (c) => !!c && (!c.shop || !ROTATING.includes(c.kind) || [...dailyShop().featured, ...dailyShop().daily].includes(c.id));
  NX.WORLDS && NX.WORLDS.forEach((w) => {
    COSMETICS.push({ id: 'music:' + w.id, kind: 'music', key: w.id, name: w.name, world: w.id, free: w.id === 'santuario' });
  });
  const TITLES = {
    ...Object.fromEntries(NX.SEASON.THEMES.map((th) => ['title:temp-' + th.id, th.title])),
    'title:novicio': L('Novicio de la Costura', 'Novice of the Seam'), 'title:solsticio': L('Guardián del Solsticio', 'Keeper of the Solstice'), 'title:farolero': L('Farolero del Nexo', 'Lamplighter of the Nexus'), 'title:faroles': L('Alma del Festival', 'Soul of the Festival'), 'title:deseo': L('Portador de deseos', 'Wish Bearer'), 'title:archivista': L('Amigo del Archivista', 'Friend of the Archivist'), 'title:deshielo': L('Portador del deshielo', 'Bearer of the Thaw'),
    'title:noctambulo': L('Noctámbulo', 'Night Wanderer'), 'title:escriba': L('Escriba del final', 'Scribe of the Ending'), 'title:jardinero': L('Jardinero de estaciones', 'Gardener of Seasons'),
    'title:hacker': L('Lector de memorias', 'Memory Reader'), 'title:abisal': L('Abisal', 'Abyssal'), 'title:caballero': L('Caballero sin castillo', 'Castleless Knight'),
    'title:relojero': L('Relojero', 'Clockmaker'), 'title:curador': L('Curador honorario', 'Honorary Curator'), 'title:navegante': L('Navegante de estrellas', 'Star Navigator'), 'title:legendario': L('El que eligió las grietas', 'The One Who Chose the Cracks'),
    'title:coleccionista': L('Coleccionista', 'Collector'), 'title:mecenas': L('Mecenas del Museo', 'Museum Patron'), 'title:mitico': L('Tocado por el mito', 'Touched by Myth'),
  };
  if (NX.catalog && NX.catalog.COLL_PRIZE) for (const [k, v] of Object.entries(NX.catalog.COLL_PRIZE)) TITLES['title:col-' + k] = v.title;
  // títulos que da el camino del restaurador
  const LEVEL_TITLES = { 7: 'title:aprendiz', 20: 'title:oficial', 30: 'title:maestro', 40: 'title:gran', 50: 'title:custodio', 60: 'title:restaurador' };
  Object.assign(TITLES, {
    'title:aprendiz': L('Aprendiz de taller', 'Workshop apprentice'), 'title:oficial': L('Oficial del Nexo', 'Officer of the Nexus'),
    'title:maestro': L('Maestro restaurador', 'Master restorer'), 'title:gran': L('Gran restaurador', 'Grand restorer'),
    'title:custodio': L('Custodio del multiverso', 'Custodian of the multiverse'), 'title:restaurador': L('El Restaurador', 'The Restorer'),
  });
  /* recompensa fija de cada nivel: destellos siempre, fragmentos cada 3, sobre legendario cada 5 */
  const levelReward = (l) => { const rw = { packs: { restaurador: 1 } }; if (l % 5 === 0) rw.packs.legendario = 1; if (l % 3 === 0) rw.shards = 30; return rw; };
  /* el camino completo: qué da cada nivel del 2 al 60 */
  const PATH_MAX = 60;
  function path() {
    const out = [];
    for (let l = 2; l <= PATH_MAX; l++) {
      const items = COSMETICS.filter((c) => c.level === l).map((c) => c.id);
      if (LEVEL_TITLES[l]) items.push(LEVEL_TITLES[l]);
      out.push({ l, rw: levelReward(l), items });
    }
    return out;
  }
  const ACH = [
    ['primero', L('Primer fragmento', 'First fragment'), L('Completa tu primer puzle.', 'Complete your first puzzle.'), (p) => p.stats.completed >= 1, { coins: 50 }],
    ['diez', L('Restaurador constante', 'Steady restorer'), L('Completa 10 puzles.', 'Complete 10 puzzles.'), (p) => p.stats.completed >= 10, { coins: 150, packs: { restaurador: 1 } }],
    ['cincuenta', L('Medio centenar', 'Half a hundred'), L('Completa 50 puzles.', 'Complete 50 puzzles.'), (p) => p.stats.completed >= 50, { coins: 500, packs: { epico: 1 } }],
    ['mil', L('Mil costuras', 'A thousand seams'), L('Conecta 1.000 piezas.', 'Connect 1,000 pieces.'), (p) => p.stats.links >= 1000, { coins: 200 }],
    ['diezmil', L('Diez mil costuras', 'Ten thousand seams'), L('Conecta 10.000 piezas.', 'Connect 10,000 pieces.'), (p) => p.stats.links >= 10000, { shards: 300 }],
    ...SIZES.map((n) => ['size:' + n, L(`${n} piezas`, `${n} pieces`), L(`Completa un puzle de ${n} piezas o más.`, `Complete a puzzle of ${n} pieces or more.`), (p) => (p.stats.maxPieces || 0) >= n, { coins: Math.round(20 + n * 0.5), shards: n >= 500 ? 100 : 0 }]),
    ['rot', L('Del revés', 'Upside down'), L('Completa un puzle con rotación.', 'Complete a puzzle with rotation.'), (p) => (p.stats.mods.rotate || 0) > 0, { coins: 80 }],
    ['fog', L('A ciegas', 'In the dark'), L('Completa un puzle con visibilidad reducida.', 'Complete a puzzle with reduced visibility.'), (p) => (p.stats.mods.fog || 0) > 0, { shards: 60 }],
    ['nohelp', L('Sin red', 'No safety net'), L('Completa un puzle sin ayudas.', 'Complete a puzzle with no help.'), (p) => (p.stats.mods.nohelp || 0) > 0, { coins: 100 }],
    ['zen', L('Calma', 'Calm'), L('Completa un puzle zen.', 'Complete a zen puzzle.'), (p) => (p.stats.byMode.zen || 0) > 0, { coins: 60 }],
    ['daily', L('Cita diaria', 'Daily date'), L('Completa un desafío diario.', 'Complete a daily challenge.'), (p) => (p.stats.byMode.daily || 0) > 0, { packs: { misterioso: 1 } }],
    ['coop', L('Manos amigas', 'Helping hands'), L('Completa un puzle cooperativo.', 'Complete a co-op puzzle.'), (p) => (p.stats.byMode.coop || 0) > 0, { coins: 120 }],
    ['win', L('Primero en la meta', 'First across the line'), L('Gana una partida competitiva.', 'Win a versus match.'), (p) => (p.stats.wins || 0) > 0, { coins: 150, shards: 50 }],
    ['world1', L('El primer mundo', 'The first world'), L('Restaura el Santuario.', 'Restore the Sanctuary.'), (p) => !!(p.campaign.santuario || {}).restored, { packs: { artistico: 1 } }],
    ['world6', L('Medio multiverso', 'Half the multiverse'), L('Restaura seis mundos.', 'Restore six worlds.'), (p) => NX.WORLDS.filter((w) => (p.campaign[w.id] || {}).restored).length >= 6, { shards: 300, packs: { legendario: 1 } }],
    ['world12', L('El multiverso respira', 'The multiverse breathes'), L('Completa la campaña.', 'Complete the campaign.'), (p) => !!(p.campaign.vacio || {}).restored, { shards: 1000, packs: { legendario: 2 } }],
    ['secrets', L('Buscador de secretos', 'Secret seeker'), L('Encuentra 6 secretos.', 'Find 6 secrets.'), (p) => NX.WORLDS.filter((w) => (p.campaign[w.id] || {}).secret).length >= 6, { shards: 200 }],
    ['museum3', L('Restaurador de museo', 'Museum restorer'), L('Restaura 3 obras del museo.', 'Restore 3 museum works.'), (p) => Object.keys(p.museum).length >= 3, { packs: { nexo: 1 } }],
    ['museum14', L('Mecenas', 'Patron'), L('Restaura todas las obras del museo.', 'Restore every museum work.'), (p) => Object.keys(p.museum).length >= 14, { title: 'title:mecenas', shards: 500 }],
    ['cards25', L('Álbum en marcha', 'Album underway'), L('Consigue 25 ilustraciones.', 'Collect 25 illustrations.'), (p) => Object.keys(p.cards).length >= 25, { packs: { artistico: 1 } }],
    ['cards100', L('Coleccionista', 'Collector'), L('Consigue 100 ilustraciones.', 'Collect 100 illustrations.'), (p) => Object.keys(p.cards).length >= 100, { title: 'title:coleccionista', packs: { legendario: 1 } }],
    ['mythic', L('Tocado por el mito', 'Touched by myth'), L('Consigue una ilustración mítica.', 'Get a mythic illustration.'), (p) => Object.keys(p.cards).some((id) => (NX.catalog.byId.get(id) || {}).rar === 5), { title: 'title:mitico' }],
    ['packs10', L('Abrecartas', 'Letter opener'), L('Haz 10 tiradas en el Portal de Vesper.', 'Make 10 pulls at Vesper’s Portal.'), (p) => (p.stats.packsOpened || 0) >= 10, { coins: 200 }],
    ['craft', L('Artesano', 'Craftsperson'), L('Fabrica una ilustración.', 'Craft an illustration.'), (p) => (p.stats.crafted || 0) > 0, { shards: 50 }],
    ['streak7', L('Semana completa', 'Full week'), L('Juega 7 días seguidos.', 'Play 7 days in a row.'), (p) => p.streak.best >= 7, { packs: { epico: 1 } }],
    ['photo', L('Recuerdos propios', 'Your own memories'), L('Completa un puzle con una imagen tuya.', 'Complete a puzzle with your own image.'), (p) => (p.stats.byMode.custom || 0) > 0, { coins: 60 }],
    ['event', L('Espíritu de temporada', 'Seasonal spirit'), L('Completa un puzle de evento.', 'Complete an event puzzle.'), (p) => (p.stats.byMode.event || 0) > 0, { packs: { temporada: 1 } }],
  ].map(([id, name, desc, test, reward]) => ({ id, name, desc, test, reward }));
  const MISSIONS = {
    daily: [
      ['d1', L('Completa 1 puzle', 'Complete 1 puzzle'), 'complete', 1, { coins: 40, xp: 40 }],
      ['d2', L('Completa 2 puzles', 'Complete 2 puzzles'), 'complete', 2, { coins: 60, xp: 60, packs: { restaurador: 1 } }],
      ['d3', L('Conecta 100 piezas', 'Connect 100 pieces'), 'links', 100, { coins: 50, xp: 50 }],
      ['d4', L('Juega el desafío diario', 'Play the daily challenge'), 'mode:daily', 1, { shards: 20, xp: 60 }],
      ['d5', L('Completa un puzle de campaña', 'Complete a campaign puzzle'), 'mode:campaign', 1, { coins: 60, xp: 60 }],
      ['d6', L('Completa un puzle con un modificador', 'Complete a puzzle with a modifier'), 'mod', 1, { coins: 70, xp: 70 }],
      ['d7', L('Restaura una obra del museo', 'Restore a museum work'), 'mode:museum', 1, { shards: 25, xp: 60 }],
      ['d8', L('Haz una tirada en el Portal', 'Make a pull at the Portal'), 'pack', 1, { coins: 40, xp: 30 }],
    ],
    weekly: [
      ['w1', L('Completa 7 puzles', 'Complete 7 puzzles'), 'complete', 7, { coins: 250, xp: 250, packs: { artistico: 1 } }],
      ['w2', L('Conecta 1.000 piezas', 'Connect 1,000 pieces'), 'links', 1000, { coins: 300, xp: 300 }],
      ['w3', L('Completa un puzle de 200 piezas o más', 'Complete a 200+ piece puzzle'), 'size200', 1, { shards: 120, xp: 250 }],
      ['w4', L('Completa 3 desafíos diarios', 'Complete 3 daily challenges'), 'mode:daily', 3, { packs: { epico: 1 }, xp: 200 }],
      ['w5', L('Restaura 3 puzles de campaña', 'Restore 3 campaign puzzles'), 'mode:campaign', 3, { shards: 100, xp: 250 }],
      ['w6', L('Completa un puzle en compañía', 'Complete a puzzle with others'), 'mode:coop', 1, { coins: 200, xp: 200 }],
    ],
  };

  function fresh() {
    return {
      v: 1, updatedAt: 0, name: '', xp: 0, coins: 200, shards: 0, dust: 0,
      packs: {}, pity: { epic: 0, legend: 0 }, gacha: { w: 5, pity: {}, guar: false, hist: [], total: 0 }, // 5 destellos de bienvenida para el Portal
      cards: {}, campaign: {}, museum: {}, ach: {}, titles: ['title:novicio'], owned: COSMETICS.filter((c) => c.free).map((c) => c.id),
      equip: { skin: 'indigo', acc: [], aura: 'rift', frame: 'bronce', table: 'mundo', fx: 'destello', snd: 'madera', music: 'santuario', bg: 'santuario', title: 'title:novicio' },
      stats: { completed: 0, links: 0, time: 0, byMode: {}, mods: {}, maxPieces: 0, wins: 0, packsOpened: 0, crafted: 0, best: {} },
      history: [], rewarded: {}, daily: {}, streak: { count: 0, best: 0, last: '' },
      missions: { day: '', daily: [], week: '', weekly: [] },
      settings: { lang: NX.i18n.lang, music: 0.55, sfx: 0.75, amb: 0.45, muted: false, motion: false, contrast: false, text: 1, gfx: 'high', campaignDiff: 'normal', theme: 'dark' },
      tutorial: { done: false, seen: {} }, seenPrologue: false, skills: {},
    };
  }
  let P;
  function load() { P = normalize(NX.LS.get(KEY, null) || {}); }
  // Pone al día una partida, venga del navegador o de la nube (las guardadas en la nube pueden ser de versiones anteriores)
  function normalize(s) {
    const P = Object.assign(fresh(), s);
    for (const k of ['stats', 'settings', 'equip', 'pity', 'streak', 'missions', 'tutorial']) P[k] = Object.assign(fresh()[k], s[k] || {});
    P.skills = P.skills || {};
    // accesorios y fondos del prototipo: ya no existen
    P.equip.acc = []; P.owned = P.owned.filter((id) => !/^(acc|bg):/.test(id));
    // cada mundo trae su tapete; quien no había elegido otro pasa a usarlo
    if (!P.tableMig) { P.tableMig = 1; if (!P.owned.includes('table:mundo')) P.owned.push('table:mundo'); if (P.equip.table === 'nogal') P.equip.table = 'mundo'; }
    P.stats.mods = P.stats.mods || {}; P.stats.byMode = P.stats.byMode || {}; P.stats.best = P.stats.best || {};
    // un aspecto que ya no existe vuelve al de serie
    if (!COSMETICS.some((c) => c.id === 'skin:' + P.equip.skin)) P.equip.skin = 'indigo';
    return P;
  }
  load();
  const subs = new Set();
  function save(touch = true) { if (touch) P.updatedAt = Date.now(); if (!NX.LS.set(KEY, P)) console.warn('nexo: no se pudo guardar el perfil'); subs.forEach((f) => { try { f(P); } catch (e) {} }); }

  const xpFor = (L) => Math.round(120 * Math.pow(L - 1, 1.85)); // el último rango (nivel 60) pide unos 225 000 de experiencia
  const level = (xp = P.xp) => { let l = 1; while (xpFor(l + 1) <= xp) l++; return l; };
  const rankOf = (l = level()) => { let r = RANKS[0]; for (const x of RANKS) if (l >= x[0]) r = x; return r; };

  function grant(rw, why) {
    if (!rw) return [];
    const got = [];
    if (rw.coins) { P.coins += rw.coins; got.push(['coins', rw.coins]); }
    if (rw.shards) { P.shards += rw.shards; got.push(['shards', rw.shards]); }
    if (rw.xp) { P.xp += rw.xp; got.push(['xp', rw.xp]); }
    if (rw.dust) { P.dust += rw.dust; got.push(['dust', rw.dust]); }
    // los sobres de las recompensas se entregan como destellos para el Portal de Vesper
    if (rw.packs) { let w = 0; for (const [t, n] of Object.entries(rw.packs)) if (n) w += ((NX.gacha && NX.gacha.WISH[t]) || 1) * n; if (w) { NX.gacha.add(w); got.push(['wish', w]); } }
    if (rw.wish) { NX.gacha.add(rw.wish); got.push(['wish', rw.wish]); }
    if (rw.title && !P.titles.includes(rw.title)) { P.titles.push(rw.title); got.push(['title', rw.title]); }
    if (rw.card) { const c = addCard(rw.card); if (c) got.push(['card', rw.card, c.isNew]); }
    if (rw.cos && !P.owned.includes(rw.cos) && COSMETICS.some((c) => c.id === rw.cos)) { P.owned.push(rw.cos); got.push(['cos', rw.cos]); }
    return got;
  }
  /* pase de temporada: suma PT y entrega al momento las recompensas de los niveles alcanzados */
  function passState() {
    const k = NX.SEASON.key();
    if (!P.pass || P.pass.s !== k) P.pass = { s: k, pt: 0, lv: 0 };
    return P.pass;
  }
  function passAdd(pts) {
    const S = NX.SEASON, ps = passState(), ups = [];
    if (!(pts > 0)) return ups;
    ps.pt += Math.round(pts);
    const target = Math.min(S.LEVELS, Math.floor(ps.pt / S.PER));
    while (ps.lv < target) {
      ps.lv++;
      const r = { ...S.TRACK[ps.lv - 1] }, th = S.theme(ps.s);
      if (r.ex) { if (r.ex === 'title') r.title = S.exId('title', th); else r.cos = S.exId(r.ex, th); delete r.ex; }
      ups.push({ l: ps.lv, got: grant(r) });
    }
    return ups;
  }
  function addCard(id) {
    if (!NX.catalog.byId.has(id)) return null;
    const c = P.cards[id];
    if (c) { c.n++; return { isNew: false }; }
    P.cards[id] = { n: 1, at: Date.now(), diffs: [], best: {}, restored: 0 };
    return { isNew: true };
  }
  function rollMissions() {
    const d = NX.dayKey(), w = NX.weekKey();
    const pick = (pool, seed, n) => { const r = NX.rng(NX.hash(seed)), a = pool.slice(), o = []; while (o.length < n) o.push(a.splice(Math.floor(r() * a.length), 1)[0]); return o; };
    if (P.missions.day !== d) { P.missions.day = d; P.missions.daily = pick(MISSIONS.daily, 'md' + d, 3).map((m) => ({ id: m[0], prog: 0, claimed: false })); }
    if (P.missions.week !== w) { P.missions.week = w; P.missions.weekly = pick(MISSIONS.weekly, 'mw' + w, 3).map((m) => ({ id: m[0], prog: 0, claimed: false })); }
  }
  const mdef = (id) => [...MISSIONS.daily, ...MISSIONS.weekly].find((m) => m[0] === id);
  function bump(ev, n = 1) { rollMissions(); for (const m of [...P.missions.daily, ...P.missions.weekly]) { const d = mdef(m.id); if (d && !m.claimed && d[2] === ev) m.prog = Math.min(d[3], m.prog + n); } }
  function checkAch() {
    const out = [];
    for (const a of ACH) if (!P.ach[a.id] && a.test(P)) { P.ach[a.id] = Date.now(); out.push({ a, got: grant(a.reward) }); }
    return out;
  }
  /* las inspiraciones de los fragmentos ya restaurados (partidas anteriores a este cambio) */
  function syncCampaignCards() {
    if (!NX.catalog || !NX.catalog.inspFor || !NX.catalog.cards.length) return 0;
    let n = 0;
    for (const [wid, w] of Object.entries(P.campaign)) for (const k of (w && w.done) || []) for (const c of NX.catalog.inspFor(wid, k)) if (!P.cards[c.id]) { addCard(c.id); n++; }
    if (n) save();
    return n;
  }
  function unlockCheck() {
    // cosméticos que se desbloquean solos por progreso
    const lv = level(), out = [];
    for (const c of COSMETICS) {
      if (P.owned.includes(c.id)) continue;
      const ok = (c.world && (P.campaign[c.world] || {}).restored) || (c.secret && (P.campaign[c.secret] || {}).secret) || (c.level && lv >= c.level) || (c.museum && Object.keys(P.museum).length >= c.museum) || (c.album && Object.keys(P.cards).filter((id) => (NX.catalog.byId.get(id) || {}).rar >= 4).length >= c.album);
      if (ok) { P.owned.push(c.id); out.push(c); }
    }
    for (const [l, t] of Object.entries(LEVEL_TITLES)) if (lv >= +l && !P.titles.includes(t)) { P.titles.push(t); out.push({ id: t, kind: 'title', name: TITLES[t] }); }
    return out;
  }

  /* ---------- dominio de cada carta: 1, 2 y 3 estrellas al montarla a 100, 500 y 1000 piezas ---------- */
  const STAR_AT = [100, 500, 1000];
  const RAR_MULT = [1, 1.1, 1.25, 1.45, 1.7, 2]; // las cartas raras dan más al montarlas
  // las estrellas se adaptan a lo que da la imagen: con 768×512 (500 piezas como mucho) son 100, 200 y 500
  const starTargets = (id) => { const c = NX.catalog && NX.catalog.byId.get(id); let cap = 1000; if (c) { const w = c.src.crop ? c.src.crop[2] : c.w, h = c.src.crop ? c.src.crop[3] : c.h; if (w && h) cap = NX.catalog.capFor(w, h); } return cap >= 1000 ? STAR_AT : cap >= 500 ? [100, 200, cap] : [Math.min(50, cap), Math.min(100, cap), cap]; };
  const starsOf = (id) => { const c = P.cards[id]; if (!c || !c.diffs || !c.diffs.length) return 0; const mx = Math.max(...c.diffs); return starTargets(id).filter((n) => mx >= n).length; };
  /* ---------- tu galería: salas con 4 ganchos donde cuelgas los puzles que has montado ---------- */
  const HOOKS = 4, ROOMS_MAX = 15;
  const FRAMES = ['auto', 'oro', 'nogal', 'ebano', 'plata', 'marfil', 'cobre'];
  /* marcos y ambientes que se ganan al completar una colección NEXO (y reclamar su premio en el álbum) */
  const collsDone = () => Object.keys(P.collRew || {}).filter((id) => id.startsWith('n:') && NX.catalog.COLL_PRIZE[id.slice(2)]).map((id) => id.slice(2));
  const framesFor = () => FRAMES.concat(collsDone().map((k) => 'col-' + k));
  const themesFor = () => [''].concat(collsDone().map((k) => 'col-' + k));
  const restoredIds = () => Object.keys(P.cards).filter((id) => P.cards[id].restored && NX.catalog.byId.has(id));
  // empiezas con 2 salas y se abre otra cada 5 puzles distintos montados
  const roomsOpen = () => Math.min(ROOMS_MAX, 2 + Math.floor(restoredIds().length / 5));
  function space() {
    if (!P.space || !Array.isArray(P.space.rooms)) P.space = { rooms: [], fr: {} };
    const sp = P.space; sp.fr = sp.fr || {};
    while (sp.rooms.length < roomsOpen()) sp.rooms.push({ n: '', s: Array(HOOKS).fill(null) });
    for (const r of sp.rooms) { r.s = (r.s || []).slice(0, HOOKS); while (r.s.length < HOOKS) r.s.push(null); r.s = r.s.map((id) => (id && P.cards[id] && P.cards[id].restored && NX.catalog.byId.has(id) ? id : null)); }
    // quien venía de la galería automática: sus puzles se cuelgan solos una vez, del más reciente al más antiguo
    if (!sp.mig) { sp.mig = 1; autoHang(); }
    return sp;
  }
  const where = (id) => { const sp = P.space; if (!sp) return null; for (let r = 0; r < sp.rooms.length; r++) { const k = sp.rooms[r].s.indexOf(id); if (k >= 0) return [r, k]; } return null; };
  function autoHang() {
    const sp = P.space, hung = new Set(sp.rooms.flatMap((r) => r.s).filter(Boolean)); let n = 0;
    const todo = restoredIds().filter((id) => !hung.has(id)).sort((a, b) => P.cards[b].restored - P.cards[a].restored);
    for (const r of sp.rooms) for (let k = 0; k < HOOKS && todo.length; k++) if (!r.s[k]) { r.s[k] = todo.shift(); n++; }
    return n;
  }
  /* mazo inicial: unas cartas comunes para que los modos libres tengan con qué empezar */
  function starter() {
    if (P.starter || !NX.catalog || !NX.catalog.cards.length) return null;
    P.starter = 1;
    const own = Object.keys(P.cards).filter((id) => { const c = NX.catalog.byId.get(id); return c && NX.catalog.canPlay(c, P.cards); }).length;
    const want = Math.max(0, 8 - own); if (!want) { save(); return null; }
    const pool = NX.catalog.cards.filter((c) => !NX.catalog.isLocked(c) && !c.event && !c.derived && !c.museum && c.rar <= 1 && !P.cards[c.id]);
    const got = [];
    while (got.length < want && pool.length) { const c = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; addCard(c.id); got.push(c.id); }
    save(); return got;
  }

  const api = (NX.profile = {
    STAR_AT, RAR_MULT, HOOKS, ROOMS_MAX, FRAMES, starsOf, starTargets, starter,
    /* tu galería */
    space: () => space(), roomsOpen, where: (id) => (space(), where(id)),
    unhung() { const sp = space(), hung = new Set(sp.rooms.flatMap((r) => r.s).filter(Boolean)); return restoredIds().filter((id) => !hung.has(id)).sort((a, b) => P.cards[b].restored - P.cards[a].restored); },
    hang(id, r, k) { // cuelga (o mueve) un puzle en el gancho k de la sala r; si allí había otro, intercambian sitio
      const sp = space(); if (!P.cards[id] || !P.cards[id].restored || !sp.rooms[r] || k < 0 || k >= HOOKS) return false;
      const from = where(id), prev = sp.rooms[r].s[k];
      if (from) sp.rooms[from[0]].s[from[1]] = prev && from ? prev : null;
      sp.rooms[r].s[k] = id; save(); return true;
    },
    hangFree(id) { const sp = space(); if (where(id)) return where(id); for (let r = 0; r < sp.rooms.length; r++) { const k = sp.rooms[r].s.indexOf(null); if (k >= 0) { sp.rooms[r].s[k] = id; save(); return [r, k]; } } return null; },
    unhang(id) { const w = (space(), where(id)); if (!w) return false; P.space.rooms[w[0]].s[w[1]] = null; save(); return true; },
    autoHang() { space(); const n = autoHang(); save(); return n; },
    frameOf: (id) => (P.space && P.space.fr && P.space.fr[id]) || 'auto',
    collsDone, framesFor, themesFor,
    setRoomTheme(r, th) { const sp = space(); if (!sp.rooms[r] || !themesFor().includes(th)) return false; sp.rooms[r].t = th || undefined; if (!th) delete sp.rooms[r].t; save(); return true; },
    setFrame(id, f) { if (!framesFor().includes(f)) return; space().fr[id] = f; if (f === 'auto') delete P.space.fr[id]; save(); },
    renameRoom(r, name) { const sp = space(); if (!sp.rooms[r]) return; sp.rooms[r].n = String(name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 28); save(); },
    SIZES, SIZES_STD, RANKS, MODS, COSMETICS, TITLES, ACH, MISSIONS, LEVEL_TITLES, PATH_MAX, path, levelReward,
    get: () => P, save, on: (f) => (subs.add(f), () => subs.delete(f)),
    /* Supervivencia: premio según las oleadas superadas, récord y estadísticas */
    survival({ waves, kills, ms }) {
      P.surv = P.surv || { best: 0, kills: 0, runs: 0, bestKills: 0 };
      const S = P.surv, record = waves > S.best;
      S.runs++; S.kills += kills; if (record) S.best = waves; if (kills > S.bestKills) S.bestKills = kills;
      const rw = { xp: Math.round(20 + Math.pow(waves, 1.5) * 14), coins: Math.round(10 + waves * 9) };
      if (waves >= 10) rw.shards = waves * 2;
      if (waves >= 5) rw.wish = Math.floor(waves / 5); // un destello por cada 5 oleadas
      const got = grant(rw); const ups = passAdd(Math.round(8 + waves * 4));
      for (const u of ups) got.push(...u.got);
      const ach = checkAch(); save();
      return { got, record, ach };
    },
    pass: () => passState(), passAdd: (n) => { const u = passAdd(n); save(); return u; },
    level, rank: (l) => rankOf(l)[1], rankIdx: (l = level()) => RANKS.indexOf(rankOf(l)), xpFor, grant, addCard, checkAch, unlockCheck,
    levelInfo() { const l = level(), a = xpFor(l), b = xpFor(l + 1); return { L: l, rank: rankOf(l)[1], cur: P.xp - a, need: b - a, pct: (P.xp - a) / (b - a) }; },
    stage() { const n = NX.WORLDS.filter((w) => (P.campaign[w.id] || {}).restored).length; return Math.min(4, 1 + Math.floor(n / 3)); },
    missions() { rollMissions(); const m = (l) => l.map((x) => ({ ...x, def: mdef(x.id) })).filter((x) => x.def); return { daily: m(P.missions.daily), weekly: m(P.missions.weekly) }; },
    claim(id) { const m = [...P.missions.daily, ...P.missions.weekly].find((x) => x.id === id), d = mdef(id); if (!m || !d || m.claimed || m.prog < d[3]) return null; m.claimed = true; const got = grant(d[4]); passAdd(25); save(); return got; },
    /* habilidades contra las peculiaridades de los mundos (se compran solo con monedas del juego) */
    syncCampaignCards, dailyShop, forSale, SHOP_PRICE, ROTATING,
    skillCount: (id) => (P.skills && P.skills[id]) || 0,
    buySkill(id, n = 1) { const S = NX.MECH && NX.MECH.SKILLS[id]; if (!S) return false; const cost = S.price * n; if (P.coins < cost) return false; P.coins -= cost; P.skills = P.skills || {}; P.skills[id] = (P.skills[id] || 0) + n; save(); return true; },
    useSkill(id) { if (!(P.skills && P.skills[id] > 0)) return false; P.skills[id]--; P.stats.skills = (P.stats.skills || 0) + 1; save(); return true; },
    links(n) { if (n > 0) { P.stats.links += n; bump('links', n); save(); } },
    addTime(ms) { P.stats.time += ms; },
    packOpened() { P.stats.packsOpened = (P.stats.packsOpened || 0) + 1; bump('pack'); },
    /* Recompensa al completar un puzle (una sola vez por partida) */
    complete(info) {
      if (!info.gameId || P.rewarded[info.gameId]) return null;
      const before = level(), mods = info.mods || {}, n = info.pieces, sz = info.size || n;
      let mult = 1; for (const [k, v] of Object.entries(MODS)) if (mods[k]) mult *= v;
      if (info.mode === 'zen') mult *= 0.9;
      // las recompensas crecen con la raíz del número de piezas: un puzle enorme da más, pero no tanto como para saltarse rangos
      const r = { xp: Math.round((15 + 18 * Math.sqrt(n)) * mult), coins: Math.round((10 + 6 * Math.sqrt(n)) * mult), shards: 0, packs: {} };
      const bonus = [];
      if (n >= 50) r.packs.restaurador = 1;
      if (n >= 200) r.packs.artistico = 1;
      if (info.mode === 'daily') { const d = info.daily; if (!P.daily[d]) { r.packs.misterioso = 1; r.shards += 20; bonus.push(L('Primer desafío del día', 'First challenge of the day')); P.daily[d] = { ms: info.ms }; } else P.daily[d].ms = Math.min(P.daily[d].ms, info.ms); const ks = Object.keys(P.daily).sort(); while (ks.length > 40) delete P.daily[ks.shift()]; }
      if (info.mode === 'event') r.shards += 15;
      // récord por tamaño
      const bk = sz + (mods.rotate ? 'r' : '');
      if (info.mode !== 'zen' && info.mode !== 'coop') { const b = P.stats.best[bk]; if (!b || info.ms < b) { if (b) { bonus.push(L('Nuevo récord personal', 'New personal record')); r.coins += Math.round(r.coins * 0.25); } P.stats.best[bk] = info.ms; } }
      // racha
      const today = NX.dayKey();
      if (P.streak.last !== today) { P.streak.count = P.streak.last === NX.yesterdayKey() ? P.streak.count + 1 : 1; P.streak.last = today; P.streak.best = Math.max(P.streak.best, P.streak.count); if (P.streak.count > 1) { r.coins += Math.min(100, P.streak.count * 10); bonus.push(L(`Racha de ${P.streak.count} días`, `${P.streak.count}-day streak`)); } }
      // carta de la ilustración
      let card = null;
      if (info.card) {
        const isNew = !P.cards[info.card];
        if (isNew) addCard(info.card);
        const c = P.cards[info.card], cd = NX.catalog.byId.get(info.card), rar = cd ? cd.rar || 0 : 0, s0 = starsOf(info.card);
        let first = false;
        if (c) { if (!c.diffs.includes(sz)) c.diffs.push(sz); if (!c.best[sz] || info.ms < c.best[sz]) c.best[sz] = info.ms; if (!c.restored) { c.restored = Date.now(); first = true; } }
        const s1 = starsOf(info.card);
        // cuanto más rara la carta, más da montarla
        if (rar > 0 && info.mode !== 'coop') { const k = RAR_MULT[rar]; r.xp = Math.round(r.xp * k); r.coins = Math.round(r.coins * k); bonus.push(L(`Carta ${['común', 'poco común', 'rara', 'épica', 'legendaria', 'mítica'][rar]} ×${k}`, `${['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic'][rar]} card ×${k}`)); }
        // primera vez que la montas
        if (first) { r.coins += 40 + 20 * rar; r.shards += 5 * rar; bonus.push(L('Primera restauración de esta carta', 'First restoration of this card')); }
        // estrella de dominio nueva
        for (let k = s0 + 1; k <= s1; k++) { r.coins += Math.round(60 * k * (1 + rar * 0.25)); r.shards += 10 * k; bonus.push(L(`Dominio ${'★'.repeat(k)} de esta carta`, `${'★'.repeat(k)} mastery of this card`)); }
        card = { id: info.card, isNew, first, stars: [s0, s1] };
      }
      if (info.museum) { const m = P.museum[info.museum] || { tiers: [], best: null, at: Date.now() }; if (!m.tiers.includes(sz)) m.tiers.push(sz); m.best = m.best ? Math.min(m.best, info.ms) : info.ms; P.museum[info.museum] = m; }
      P.stats.completed++; P.stats.byMode[info.mode] = (P.stats.byMode[info.mode] || 0) + 1; P.stats.maxPieces = Math.max(P.stats.maxPieces || 0, sz);
      for (const k of Object.keys(MODS)) if (mods[k]) P.stats.mods[k] = (P.stats.mods[k] || 0) + 1;
      if (info.win) P.stats.wins++;
      const got = grant(r);
      P.rewarded[info.gameId] = Date.now();
      const rk = Object.keys(P.rewarded); if (rk.length > 500) rk.sort((a, b) => P.rewarded[a] - P.rewarded[b]).slice(0, rk.length - 500).forEach((k) => delete P.rewarded[k]);
      P.history.unshift({ id: info.gameId, at: Date.now(), title: info.title, card: info.card || null, pieces: n, size: sz, ms: info.ms, mode: info.mode, mods: Object.keys(mods).filter((k) => mods[k]), xp: r.xp, coins: r.coins, verified: !!info.verified });
      P.history = P.history.slice(0, 100);
      bump('complete'); bump('mode:' + info.mode); if (Object.values(mods).some(Boolean)) bump('mod'); if (sz >= 200) bump('size200');
      const lvl = level(), levelUps = [];
      for (let l = before + 1; l <= lvl; l++) levelUps.push({ l, got: grant(levelReward(l)), items: COSMETICS.filter((c) => c.level === l).map((c) => c.id).concat(LEVEL_TITLES[l] ? [LEVEL_TITLES[l]] : []) });
      const passPts = NX.SEASON.pointsFor(info, n), passUps = passAdd(passPts);
      const ach = checkAch(), unlocked = unlockCheck();
      save();
      return { got, xp: r.xp, coins: r.coins, shards: r.shards, packs: r.packs, bonus, card, levelUps, ach, unlocked, level: lvl, pass: { pts: passPts, ups: passUps, ...passState() } };
    },
    /* Campaña */
    world: (id) => P.campaign[id] || (P.campaign[id] = { done: [], side: {}, secret: false, restored: 0 }),
    worldUnlocked(i) { if (i === 0) return true; const prev = NX.WORLDS[i - 1]; return !!(P.campaign[prev.id] || {}).restored; },
    /* reglas de la dificultad épica: piezas giradas, sin ayudas ni imagen tenue; el puzle final, además, con niebla */
    campaignMods(final) { return P.settings.campaignDiff === 'epic' ? { rotate: true, nohelp: true, noghost: true, fog: !!final } : {}; },
    eventPieces(n) { return Math.round(n * ({ relaxed: 0.5, normal: 1, epic: 2 }[P.settings.campaignDiff] || 1)); },
    campaignPieces(n) { const k = { relaxed: 0.5, normal: 1, epic: 2 }[P.settings.campaignDiff] || 1; const t = n * k; return SIZES_STD.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a), 12); },
    puzzleDone(wid, k) {
      const w = api.world(wid), first = !w.done.includes(k), out = { first, restoredNow: false, rewards: [], insp: [] };
      if (first) {
        w.done.push(k);
        for (const c of NX.catalog.inspFor(wid, k)) if (!P.cards[c.id]) { addCard(c.id); out.insp.push(c.id); }
        const W = NX.world(wid);
        if (w.done.length === W.puzzles.length && !w.restored) {
          w.restored = Date.now(); out.restoredNow = true;
          out.rewards = grant(W.reward || { shards: 120 + W.index * 30, coins: 200, packs: { mundos: 1, epico: 1 } });
        }
      }
      api.unlockCheck(); checkAch(); save();
      return out;
    },
    findSecret(wid) { const w = api.world(wid); if (w.secret) return null; w.secret = Date.now(); const W = NX.world(wid); const got = grant({ shards: 80, title: W.secret.title }); unlockCheck(); checkAch(); save(); return got; },
    sideDone(wid, id) { const w = api.world(wid); if (w.side[id]) return null; w.side[id] = Date.now(); const got = grant({ shards: 40, coins: 120 }); save(); return got; },
    /* Cosméticos */
    owns: (id) => P.owned.includes(id),
    buy(id) { const c = COSMETICS.find((x) => x.id === id); if (!c || P.owned.includes(id) || !forSale(c)) return false; if (c.coins) { if (P.coins < c.coins) return false; P.coins -= c.coins; } else if (c.shards) { if (P.shards < c.shards) return false; P.shards -= c.shards; } else return false; P.owned.push(id); api.equip(id); return true; },
    equip(id) { const c = COSMETICS.find((x) => x.id === id); if (!c || !P.owned.includes(id)) return false; if (c.kind === 'acc') { const a = P.equip.acc; const i = a.indexOf(c.key); if (i >= 0) a.splice(i, 1); else a.push(c.key); } else P.equip[c.kind] = c.key; save(); return true; },
    setTitle(t) { if (P.titles.includes(t)) { P.equip.title = t; save(); } },
    setting(k, v) { P.settings[k] = v; save(); },
    replace(remote) { const keep = P.settings; P = normalize(remote); P.settings = Object.assign(fresh().settings, keep); NX.LS.set(KEY, P); subs.forEach((f) => { try { f(P); } catch (e) {} }); },
    reset() { try { Object.keys(localStorage).filter((k) => k.startsWith('nexo.mr.')).forEach((k) => localStorage.removeItem(k)); } catch (e) {} },
  });
})();
