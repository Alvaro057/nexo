'use strict';
/* NEXO · catálogo de ilustraciones coleccionables (cartas).
   Casi todas son imágenes reales: fotografías y obras de dominio público o CC0 descargadas de
   museos e instituciones (ver LICENSES.md). Las colecciones de pixel art y cómic aplican esa técnica
   sobre fotografías reales. Cada carta es un puzle jugable. */
(function () {
  const L = (es, en) => ({ es, en });
  const C = (NX.catalog = { cards: [], byId: new Map(), ready: false });

  /* Imágenes de cada puzle de campaña (en el orden de NX.WORLDS[i].puzzles) */
  C.CAMPAIGN = {
    santuario: ['a:mundo-santuario-1.jpg', 'a:mundo-santuario-2.jpg', 'a:mundo-santuario-3.jpg', 'a:mundo-santuario-4.jpg', 'a:mundo-santuario-5.jpg'],
    frostheim: ['a:mundo-frostheim-1.jpg', 'a:mundo-frostheim-2.jpg', 'a:mundo-frostheim-3.jpg', 'a:mundo-frostheim-4.jpg', 'a:mundo-frostheim-5.jpg'],
    nocturnia: ['a:mundo-nocturnia-1.jpg', 'a:mundo-nocturnia-2.jpg', 'a:mundo-nocturnia-3.jpg', 'a:mundo-nocturnia-4.jpg', 'a:mundo-nocturnia-5.jpg'],
    akharet: ['a:mundo-akharet-1.jpg', 'a:mundo-akharet-2.jpg', 'a:mundo-akharet-3.jpg', 'a:mundo-akharet-4.jpg', 'a:mundo-akharet-5.jpg'],
    sylvaria: ['a:mundo-sylvaria-1.jpg', 'a:mundo-sylvaria-2.jpg', 'a:mundo-sylvaria-3.jpg', 'a:mundo-sylvaria-4.jpg', 'a:mundo-sylvaria-5.jpg'],
    neon: ['a:mundo-neon-1.jpg', 'a:mundo-neon-2.jpg', 'a:mundo-neon-3.jpg', 'a:mundo-neon-4.jpg', 'a:mundo-neon-5.jpg'],
    abismo: ['a:mundo-abismo-1.jpg', 'a:mundo-abismo-2.jpg', 'a:mundo-abismo-3.jpg', 'a:mundo-abismo-4.jpg', 'a:mundo-abismo-5.jpg'],
    eldoria: ['a:mundo-eldoria-1.jpg', 'a:mundo-eldoria-2.jpg', 'a:mundo-eldoria-3.jpg', 'a:mundo-eldoria-4.jpg', 'a:mundo-eldoria-5.jpg'],
    cronopolis: ['a:mundo-cronopolis-1.jpg', 'a:mundo-cronopolis-2.jpg', 'a:mundo-cronopolis-3.jpg', 'a:mundo-cronopolis-4.jpg', 'a:mundo-cronopolis-5.jpg'],
    galeria: ['a:mundo-galeria-1.jpg', 'a:mundo-galeria-2.jpg', 'a:mundo-galeria-3.jpg', 'a:mundo-galeria-4.jpg', 'a:mundo-galeria-5.jpg'],
    cosmos: ['a:mundo-cosmos-1.jpg', 'a:mundo-cosmos-2.jpg', 'a:mundo-cosmos-3.jpg', 'a:mundo-cosmos-4.jpg', 'a:mundo-cosmos-5.jpg'],
    vacio: ['a:mundo-vacio-1.jpg', 'a:mundo-vacio-2.jpg', 'a:mundo-vacio-3.jpg', 'a:mundo-vacio-4.jpg', 'a:mundo-vacio-5.jpg'],
  };
  /* Imagen principal de cada mundo (mapa, cabecera y fondo) */
  C.HERO = { santuario: 'a:mundo-santuario-fondo.jpg', frostheim: 'a:mundo-frostheim-fondo.jpg', nocturnia: 'a:mundo-nocturnia-fondo.jpg', akharet: 'a:mundo-akharet-fondo.jpg', sylvaria: 'a:mundo-sylvaria-fondo.jpg', neon: 'a:mundo-neon-fondo.jpg', abismo: 'a:mundo-abismo-fondo.jpg', eldoria: 'a:mundo-eldoria-fondo.jpg', cronopolis: 'a:mundo-cronopolis-fondo.jpg', galeria: 'a:mundo-galeria-fondo.jpg', cosmos: 'a:mundo-cosmos-fondo.jpg', vacio: 'a:mundo-vacio-fondo.jpg' };
  // fuera las ilustraciones flojas: oscuras, borrosas, duplicadas, recortes raros o que no pegan con su colección
  const SKIP = new Set(['santuario-robert-3', 'abismo-mar-1', 'japones-hokusai-1', 'japones-hokusai-3',
    'navidad-nieve-1', 'neon-tokio-1', 'neon-tokio-2', 'neon-tokio-3', 'neon-noche-5', 'cosmos-anillo-1', 'cosmos-anillo-2', 'neon-foto-1', 'neon-foto-2',
    'surreal-redon-1', 'vacio-redon-2', 'fantastico-redon-1', 'minimal-tinta-1', 'cuento-crane-3', 'sylvaria-oleo-2', 'abismo-homer-1', 'abismo-homer-2',
    'p:mar-1', 'p:mar-2', 'p:canon-1', 'p:canon-2', 'p:monumento-1', 'p:monumento-4', 'p:monumento-6']);
  const FX = {
    // las versiones «pixel» y «cómic» generadas con filtros quedaban mal: retiradas
  };
  const EXTRA = { gotico: ['nocturnia-bocklin-2', 'nocturnia-ruinas-3', 'nocturnia-ruinas-2', 'santuario-piranesi-2'], fantastico: ['vacio-redon-1', 'surreal-redon-1', 'vacio-pilares-1'], renacentista: ['surreal-bosch-2'], oleo: ['frostheim-bierstadt-1', 'abismo-aivazovsky-1', 'abismo-gulf-1'], realista: ['frostheim-bierstadt-2', 'sylvaria-met-1'] };
  const EVENTS = {
    navidad: { name: L('Invierno del Nexo', 'Nexus Winter'), from: [12, 1], to: [1, 6] },
    // art: false → el evento existe en el código pero no se abre hasta que llegan sus ilustraciones
    faroles: { name: L('Festival de los Faroles', 'Festival of Lanterns'), from: [1, 7], to: [2, 21], art: false },
    halloween: { name: L('Noche de las Sombras', 'Night of Shadows'), from: [10, 15], to: [11, 2] },
    verano: { name: L('Verano Eterno', 'Endless Summer'), from: [6, 21], to: [9, 15] },
  };
  C.EVENTS = EVENTS;
  // Ilustraciones propias de cada evento ('a:archivo'): solo se juegan mientras dura su evento
  // Ilustraciones del desafío diario ('a:diario-NN.jpg'): cada día toca una y solo se consigue superando ese desafío.
  // No salen en sobres ni se fabrican; ya ganadas, se juegan en libre y en cooperativo.
  C.DAILY_ART = [
    [L('Bazar flotante entre canales', 'Floating bazaar among the canals'), 3],
    [L('Selva de los guacamayos', 'Jungle of the macaws'), 2],
    [L('Pueblo costero bajo el sol dorado', 'Seaside village under the golden sun'), 2],
    [L('Monasterio de montaña al atardecer', 'Mountain monastery at sunset'), 3],
    [L('Mercado junto al castillo', 'Market by the castle'), 3],
    [L('Ruinas costeras al atardecer', 'Coastal ruins at sunset'), 2],
    [L('Puerto medieval al atardecer', 'Medieval harbour at sunset'), 2],
    [L('Mercado bajo el campanario', 'Market under the bell tower'), 3],
    [L('Claro del bosque encantado', 'Enchanted forest glade'), 4],
    [L('Pueblo mediterráneo junto al mar', 'Mediterranean village by the sea'), 2],
    [L('El zorro del puente de piedra', 'The fox by the stone bridge'), 2],
    [L('Biblioteca bañada por el sol', 'Sunlit ancient library'), 3],
    [L('Amanecer en el valle alpino', 'Dawn in the alpine valley'), 1],
    [L('Muelle de las gaviotas', 'Quay of the gulls'), 2],
    [L('Aldea de montaña al atardecer', 'Mountain village at sunset'), 3],
    [L('Casa de té japonesa', 'Japanese tea house'), 3],
    [L('Terraza encantada', 'Enchanted terrace'), 4],
    [L('Puerto dorado bajo las glicinas', 'Golden harbour under the wisteria'), 4],
    [L('Jardín japonés en flor', 'Japanese garden in bloom'), 2],
    [L('Faro costero al atardecer', 'Coastal lighthouse at sunset'), 1],
    [L('Reino helado de cristal', 'Frozen crystal kingdom'), 4],
    [L('Observatorio bajo la aurora', 'Observatory under the aurora'), 4],
    [L('Biblioteca del saber eterno', 'Library of eternal knowledge'), 5],
    [L('Ruinas sumergidas de la Atlántida', 'Sunken ruins of Atlantis'), 4],
    [L('Aldea japonesa entre cerezos', 'Japanese village among cherry trees'), 3],
    [L('Cavernas de cristal', 'Crystal caverns'), 3],
    [L('Jardín de rosas del palacio', 'Palace rose garden'), 3],
  ];
  C.EVENT_ART = {
    faroles: [
      ['faroles-rio.jpg', L('El río de los deseos', 'The river of wishes'), 0],
      ['faroles-puente.jpg', L('El puente de los mil faroles', 'The bridge of a thousand lanterns'), 1],
      ['faroles-mercado.jpg', L('El mercado nocturno', 'The night market'), 2],
      ['faroles-barcas.jpg', L('Barcas de luz', 'Boats of light'), 2],
      ['faroles-taller.jpg', L('El taller de la farolera', 'The lanternmaker’s workshop'), 3],
      ['faroles-templo.jpg', L('El templo de la colina', 'The temple on the hill'), 3],
      ['faroles-cielo.jpg', L('El cielo de los mil deseos', 'The sky of a thousand wishes'), 4],
    ],
    navidad: [
      ['navidad-natividad.jpg', L('La primera Nochebuena', 'The first Christmas Eve'), 4],
      ['navidad-cabana.jpg', L('Navidad en la cabaña nevada', 'Christmas in the snowy cabin'), 2],
      ['navidad-mercado.jpg', L('Mercado de invierno del castillo', 'Winter market by the castle'), 3],
      ['navidad-aldea.jpg', L('Aldea alpina en Nochebuena', 'Alpine village on Christmas Eve'), 2],
      ['navidad-taller.jpg', L('El taller de juguetes', 'The toy workshop'), 3],
      ['navidad-capilla.jpg', L('La capilla del bosque', 'The forest chapel'), 0],
      ['navidad-panaderia.jpg', L('La panadería de Navidad', 'The Christmas bakery'), 1],
    ],
  };
  // fecha de fin del evento activo (para la cuenta atrás)
  C.eventEnds = function (id, d = new Date()) {
    const e = EVENTS[id]; if (!e) return 0;
    let y = d.getFullYear(); if (e.to[0] < e.from[0] && d.getMonth() + 1 >= e.from[0]) y++;
    return new Date(y, e.to[0] - 1, e.to[1], 23, 59, 59).getTime();
  };
  C.activeEvent = function (d = new Date()) {
    const md = (d.getMonth() + 1) * 100 + d.getDate();
    for (const [id, e] of Object.entries(EVENTS)) {
      if (e.art === false) continue;
      const a = e.from[0] * 100 + e.from[1], b = e.to[0] * 100 + e.to[1];
      if (a <= b ? md >= a && md <= b : md >= a || md <= b) return id;
    }
    return null;
  };

  function rarFor(id) { const r = NX.hash('rar:' + id) % 1000; return r < 430 ? 0 : r < 690 ? 1 : r < 850 ? 2 : r < 950 ? 3 : r < 990 ? 4 : 5; }
  C.url = function (src) {
    if (src.t === 'art') return 'assets/art/' + src.id;
    if (src.t === 'hd') return 'assets/hd/' + src.id;
    if (src.t === 'museum') return 'assets/museum/' + src.id + '.jpg';
    if (src.t === 'photo') return 'assets/photo/' + src.id + '.jpg';
    if (src.t === 'lib' || src.t === 'fx') return 'assets/lib/' + src.id + '.jpg';
    return null;
  };
  /* Referencia corta de imagen → origen ('m:' = obra del museo) */
  /* Cartas de la campaña: las ilustraciones de la historia (story) y las inspiraciones reales de cada
     mundo (insp). No salen en sobres ni se fabrican: se ganan restaurando fragmentos de su mundo. */
  C.isCampaign = (c) => !!(c && (c.story || c.insp));
  // fuera de sobres, fabricación y salas: campaña y desafío diario (la del diario, una vez ganada, sí se juega en libre y en salas)
  /* títulos de catálogo de museo («Arai, from the series "Fifty-three Stations…," also known as…»): en el juego se muestra
     el nombre de la obra; el título completo queda en la ficha (fullTitle) */
  C.shortTitle = (t) => {
    let x = String(t).trim();
    x = x.replace(/,?\s+(from|part of) (the series |")[\s\S]*$/i, '').replace(/\.?\s+From '[^']*'.*$/, '').replace(/,\s+also known as[\s\S]*$/i, '');
    x = x.replace(/\s*\((?:[^()]*)\)\s*$/, (m) => (x.length > 38 ? '' : m)).trim();
    if (x.length > 58) { const cut = x.slice(0, 56); x = cut.slice(0, Math.max(cut.lastIndexOf(' '), 30)).replace(/[,;:.\s]+$/, '') + '…'; }
    return x || String(t);
  };
  /* retiradas: imágenes que no dan buenos puzles (muy oscuras, casi en blanco, de poca resolución, con mucho papel
     alrededor o muy alargadas). Ya no salen en sobres, diario ni supervivencia; quien las tenga las conserva. */
  C.RETIRED = new Set(['acuarela-turner-2', 'renac-met-3', 'renac-met-4', 'surreal-grandville-1', 'surreal-grandville-3', 'grabado-dore-1', 'realista-church-1', 'realista-inness-1', 'realista-courbet-1', 'realista-courbet-2', 'cartel-mucha-2', 'navidad-currier-1', 'verano-playa-2', 'cuento-aic-2', 'cuento-hadas-3', 'cartel-cheret-1', 'minimal-nieve-1', 'grabado-aic-1', 'grabado-aic-2', 'grabado-durer3-1', 'surreal-bosch-1', 'p:naturaleza-2', 'p:naturaleza-3', 'p:naturaleza-4', 'p:naturaleza-5', 'p:monumento-5', 'p:monumento-7', 'p:monumento-8']);
  C.isLocked = (c) => !!(c && (c.story || c.insp || c.daily || c.retired));
  C.canPlay = (c, own = (NX.profile && NX.profile.get().cards) || {}) => !!c && !C.isCampaign(c) && (!c.daily || !!own[c.id]);
  C.dailyFor = (day) => { const l = C.cards.filter((c) => c.daily); const i = Math.floor(Date.parse(day + 'T12:00:00Z') / 864e5) - 20809; return l.length ? l[((i % l.length) + l.length) % l.length] : null; };
  // fragmento (0–4) de su mundo que regala cada inspiración: se reparten por turnos, en orden de id
  C.inspFor = (wid, k) => C.cards.filter((c) => c.insp && c.world === wid).sort((a, b) => (a.id < b.id ? -1 : 1)).filter((c, i) => i % 5 === k);
  C.inspSource = (c) => { if (!c || !c.insp) return null; const list = C.cards.filter((x) => x.insp && x.world === c.world).sort((a, b) => (a.id < b.id ? -1 : 1)); return { world: c.world, k: list.findIndex((x) => x.id === c.id) % 5 }; };
  C.ref = (s) => (s.startsWith('m:') ? { t: 'museum', id: s.slice(2) } : s.startsWith('a:') ? (s.includes('#') ? { t: 'art', id: s.slice(2, s.indexOf('#')), crop: s.slice(s.indexOf('#') + 1).split(',').map(Number) } : { t: 'art', id: s.slice(2) }) : { t: 'lib', id: s });

  C.load = async function () {
    if (C.ready) return;
    const get = async (u) => { try { const r = await fetch(u); return r.ok ? await r.json() : {}; } catch (e) { return {}; } };
    const [lib, photos, msrc] = await Promise.all([get('assets/lib/library.json'), get('assets/photo/sources.json'), get('assets/museum/sources.json')]);
    const out = [];
    const add = (c) => { if (C.byId.has(c.id)) return; if (C.RETIRED.has(c.id)) c.retired = true; if (typeof c.title === 'string') { const sh = C.shortTitle(c.title); if (sh !== c.title) { c.fullTitle = c.title; c.title = sh; } } out.push(c); C.byId.set(c.id, c); };
    // campaña: la carta toma el nombre del puzle y su rareza
    const campaignOf = new Map();
    for (const w of NX.WORLDS) (C.CAMPAIGN[w.id] || []).forEach((ref, k) => campaignOf.set(ref, { w, p: w.puzzles[k] }));
    for (const w of NX.EVENT_WORLDS || []) { C.CAMPAIGN[w.id] = w.puzzles.map((p) => p.ref); C.HERO[w.id] = w.hero; }
    // ilustraciones propias del proyecto usadas como puzles de campaña ('a:archivo')
    for (const [ref, { w, p }] of campaignOf) {
      if (!ref.startsWith('a:')) continue;
      add({ id: ref, src: C.ref(ref), title: p.title, artist: 'NEXO', date: '2026', source: 'NEXO', page: '', license: 'NEXO · original art', rar: p.rar, world: w.id, story: true, styles: ['fantastico'], coll: 'w:' + w.id, w: 1536, h: 1024, campaign: p.id });
    }
    // ilustraciones de los eventos
    for (const [ev, list] of Object.entries(C.EVENT_ART)) if (EVENTS[ev] && EVENTS[ev].art !== false) for (const [file, title, rar] of list)
      add({ id: 'a:' + file, src: C.ref('a:' + file), title, artist: 'NEXO', date: '2026', source: 'NEXO', page: '', license: 'NEXO · original art', rar, event: ev, styles: ['fantastico'], coll: 'ev:' + ev, w: 1536, h: 1024 });
    // desafío diario
    for (const [k, v] of Object.entries(C.NEXO_COLLS)) v.cards.forEach(([title, rar], i) => { const f = k + '-' + String(i + 1).padStart(2, '0') + '.jpg', crop = [(i % 2) * (v.w + 16) + 8, Math.floor(i / 2) * (v.h + 16) + 8, v.w, v.h]; if (v.retired) C.RETIRED.add('a:' + f); add({ id: 'a:' + f, src: { t: 'art', id: 'col-' + k + '.jpg', crop }, title, artist: 'NEXO', date: '2026', source: 'NEXO', page: '', license: 'NEXO · original art', rar, nexo: k, hd: f, styles: [], coll: 'n:' + k, w: v.w, h: v.h }); });
    C.VISTAS.forEach(([wd, title, rar], i) => { const f = 'vista-' + String(i + 1).padStart(2, '0') + '.jpg', crop = [(i % 2) * 784 + 8, Math.floor(i / 2) * 528 + 8, 768, 512]; add({ id: 'a:' + f, src: { t: 'art', id: 'col-vistas.jpg', crop }, title, artist: 'NEXO', date: '2026', source: 'NEXO', page: '', license: 'NEXO · original art', rar, vista: wd, hd: f, styles: [], coll: 'v:' + wd, w: 768, h: 512 }); });
    C.DAILY_ART.forEach(([title, rar], i) => { const f = 'diario-' + String(i + 1).padStart(2, '0') + '.jpg'; add({ id: 'a:' + f, src: C.ref('a:' + f), title, artist: 'NEXO', date: '2026', source: 'NEXO', page: '', license: 'NEXO · original art', rar, daily: true, styles: ['fantastico'], coll: 'daily', w: 1536, h: 1024 }); });
    // museo
    for (const m of NX.MUSEUM) {
      const s = msrc[m.id] || {};
      add({ id: 'm:' + m.id, src: { t: 'museum', id: m.id }, title: m.title, artist: m.author, date: m.date, source: s.source || '', page: s.page || '', license: s.license || 'Public domain', rar: m.rar, coll: 'museo', world: campaignOf.has('m:' + m.id) ? 'galeria' : null, styles: [], museum: true });
    }
    for (const [id, v] of Object.entries(lib)) {
      if (SKIP.has(id)) continue;
      const camp = campaignOf.get(id);
      const st0 = v.style === 'minimalista' ? 'japones' : v.style, styles = [st0].filter(Boolean);
      for (const [s, list] of Object.entries(EXTRA)) if (list.includes(id) && !styles.includes(s)) styles.push(s);
      add({
        id, src: { t: 'lib', id }, title: camp ? camp.p.title : v.title, original: v.title, artist: v.artist, date: v.date, source: v.source, page: v.page, license: v.license,
        rar: camp ? camp.p.rar : rarFor(id), world: v.world || null, insp: !!v.world && !v.event, styles, event: v.event || null, coll: v.event ? 'ev:' + v.event : v.world ? 'w:' + v.world : 's:' + (st0 || 'realista'), w: v.w, h: v.h, campaign: camp ? camp.p.id : null,
      });
    }
    for (const [id, v] of Object.entries(photos)) {
      if (SKIP.has('p:' + id)) continue;
      const st = /arquitectura|monumento/.test(v.tag) ? 'foto-arquitectura' : 'foto-naturaleza';
      add({ id: 'p:' + id, src: { t: 'photo', id }, title: v.title, artist: v.artist, date: v.date, source: v.source, page: v.page, license: v.license, rar: Math.max(1, rarFor('p' + id) % 4), styles: [st], coll: 's:' + st });
    }
    for (const [fx, list] of Object.entries(FX)) {
      for (const id of list) {
        const v = lib[id]; if (!v) continue;
        add({ id: 'fx:' + fx + ':' + id, src: { t: 'fx', id, fx }, title: v.title, original: v.title, artist: v.artist + (fx === 'pixel' ? ' · pixel art' : ' · cómic'), date: v.date, source: v.source, page: v.page, license: v.license, rar: rarFor('fx' + id), styles: [fx], coll: 's:' + fx, w: v.w, h: v.h, derived: true });
      }
    }
    C.cards = out;
    C.ready = true;
  };

  /* Colecciones NEXO: ilustraciones originales por tema. Las 10 de cada colección van juntas en un solo archivo
     (assets/art/col-<id>.jpg, 2 columnas, 8 px de margen con el borde repetido) y cada carta es un recorte. */
  /* Las colecciones con retired: true no encajaban en el universo de NEXO (lugares y épocas reales):
     ya no salen en el Portal, pero quien tiene sus cartas las conserva en el apartado «Legado» del álbum. */
  C.NEXO_COLLS = {
    retro: { retired: true, w: 1024, h: 768, name: L('Japón de otro tiempo', 'Japan of another time'), cards: [[L('Kioto del mañana', 'Tomorrow’s Kyoto'), 3], [L('Estación del Fuji', 'Fuji Station'), 2], [L('Jardín en la azotea', 'Rooftop garden'), 1], [L('Puerto de otro tiempo', 'Harbour of another time'), 2], [L('Mercado de Osaka', 'Osaka market'), 4], [L('Monorraíl rural', 'Country monorail'), 1], [L('Tienda de vinilos', 'Record shop'), 0], [L('Observatorio del bosque', 'Forest observatory'), 2], [L('Cocina del futuro', 'Kitchen of the future'), 0], [L('Sapporo bajo la nieve', 'Sapporo under the snow'), 1]] },
    agua: { world: 'sylvaria', w: 1024, h: 768, name: L('Criaturas de los manantiales', 'Creatures of the springs'), cards: [[L('Macacos en aguas termales', 'Macaques in the hot springs'), 3], [L('Elefantes en el río', 'Elephants in the river'), 2], [L('Nutrias del bosque', 'Forest otters'), 1], [L('Capibaras en el estanque', 'Capybaras in the pond'), 4], [L('Flamencos en la laguna', 'Flamingos in the lagoon'), 0], [L('Oso en el arroyo', 'Bear in the stream'), 2], [L('Zorros en el bosque', 'Foxes in the forest'), 1], [L('Perros en la costa', 'Dogs on the shore'), 0], [L('Patos en el jardín', 'Ducks in the garden'), 0], [L('Pandas rojos en el bambú', 'Red pandas in the bamboo'), 1]] },
    moda: { retired: true, w: 1024, h: 768, name: L('Moda de todas las épocas', 'Fashion through the ages'), cards: [[L('Atelier de los años 20', '1920s atelier'), 3], [L('París, años 60', 'Paris in the sixties'), 2], [L('Moda urbana japonesa', 'Japanese street fashion'), 1], [L('Taller renacentista', 'Renaissance workshop'), 4], [L('Colección de otoño', 'Autumn collection'), 1], [L('Verano bohemio', 'Bohemian summer'), 2], [L('Atelier sostenible', 'Sustainable atelier'), 0], [L('Accesorios vintage', 'Vintage accessories'), 0], [L('Moda de invierno', 'Winter fashion'), 1], [L('Tejidos del mundo', 'Textiles of the world'), 0]] },
    europa: { retired: true, name: L('Europa de otra época', 'Europe of another age'), w: 768, h: 512, cards: [[L('París, 1900', 'Paris, 1900'), 2], [L('Canales de Venecia', 'Canals of Venice'), 3], [L('Londres eduardiano', 'Edwardian London'), 1], [L('Madrid, 1920', 'Madrid, 1920'), 1], [L('Café de Viena', 'Viennese café'), 0], [L('Puente de Praga', 'Prague bridge'), 4], [L('Tranvía de Lisboa', 'Lisbon tram'), 2], [L('Ámsterdam antiguo', 'Old Amsterdam'), 0], [L('Florencia artesana', 'Artisan Florence'), 1], [L('Estación de Edimburgo', 'Edinburgh station'), 0]] },
    pueblos: { world: 'eldoria', name: L('Aldeas de Eldoria', 'Villages of Eldoria'), w: 768, h: 512, cards: [[L('Aldea de piedra', 'Stone village'), 0], [L('Roble ancestral', 'Ancestral oak'), 4], [L('Molinos de la cascada', 'Waterfall mills'), 2], [L('Aldea pesquera', 'Fishing village'), 1], [L('Aldea del bosque', 'Forest village'), 3], [L('Mercado de otoño', 'Autumn market'), 1], [L('Aldea nevada', 'Snowy village'), 2], [L('Huerto medieval', 'Medieval orchard'), 0], [L('Isla de los molinos', 'Island of windmills'), 1], [L('Pueblo del lago', 'Lakeside village'), 0]] },
    sabores: { retired: true, name: L('Sabores del mundo', 'Flavours of the world'), w: 768, h: 512, cards: [[L('Izakaya japonesa', 'Japanese izakaya'), 2], [L('Mercado italiano', 'Italian market'), 1], [L('Especias de Marruecos', 'Spices of Morocco'), 4], [L('Pastelería francesa', 'French patisserie'), 3], [L('Mercado mexicano', 'Mexican market'), 1], [L('Cocina india', 'Indian kitchen'), 0], [L('Taberna griega', 'Greek taverna'), 0], [L('Tapas españolas', 'Spanish tapas'), 2], [L('Mesa coreana', 'Korean table'), 1], [L('Panadería turca', 'Turkish bakery'), 0]] },
    victoria: { world: 'nocturnia', name: L('Misterios de Nocturnia', 'Mysteries of Nocturnia'), w: 768, h: 512, cards: [[L('Mansión entre la niebla', 'Mansion in the mist'), 3], [L('Gabinete de curiosidades', 'Cabinet of curiosities'), 1], [L('Estación al anochecer', 'Station at dusk'), 2], [L('Invernadero gótico', 'Gothic greenhouse'), 4], [L('Calle de las antigüedades', 'Antiques street'), 0], [L('Observatorio de la colina', 'Hilltop observatory'), 1], [L('Faro solitario', 'Lonely lighthouse'), 2], [L('Teatro entre bambalinas', 'Backstage at the theatre'), 1], [L('Salón abandonado', 'Abandoned parlour'), 0], [L('Cementerio de otoño', 'Autumn cemetery'), 0]] },
    civil: { world: 'akharet', name: L('Reinos bajo la arena', 'Kingdoms beneath the sand'), w: 768, h: 512, cards: [[L('Templo del río dorado', 'Temple of the golden river'), 2], [L('Villa de las columnas', 'Villa of columns'), 1], [L('Santuario de mármol', 'Marble sanctuary'), 0], [L('Pirámides de la selva', 'Jungle pyramids'), 3], [L('Ciudad de los zigurats', 'City of ziggurats'), 1], [L('Palacio de los jardines', 'Palace of gardens'), 2], [L('Valle de los canales', 'Valley of canals'), 0], [L('Templo de los dragones', 'Temple of dragons'), 1], [L('La ciudad tallada', 'The carved city'), 4], [L('Terrazas de las nubes', 'Terraces in the clouds'), 0]] },
    cosmos: { world: 'cosmos', name: L('Exploradores del cosmos', 'Cosmos explorers'), w: 768, h: 512, cards: [[L('Base lunar', 'Moon base'), 1], [L('Estación orbital', 'Orbital station'), 2], [L('El planeta rojo', 'The red planet'), 3], [L('Puerto espacial', 'Spaceport'), 0], [L('Luna helada', 'Frozen moon'), 1], [L('Invernadero planetario', 'Planetary greenhouse'), 0], [L('Observatorio del desierto', 'Desert observatory'), 1], [L('Colonia de asteroides', 'Asteroid colony'), 2], [L('Hangar espacial', 'Space hangar'), 0], [L('Expedición perdida', 'The lost expedition'), 4]] },
    ciudad: { retired: true, name: L('Animales en la ciudad', 'Animals in the city'), w: 768, h: 512, cards: [[L('Gatos en la librería', 'Cats in the bookshop'), 4], [L('Perros en la cafetería', 'Dogs in the café'), 2], [L('Palomas en la fuente', 'Pigeons at the fountain'), 0], [L('Zorro urbano', 'Urban fox'), 3], [L('Ardillas en el parque', 'Squirrels in the park'), 1], [L('Perro en la floristería', 'Dog in the flower shop'), 1], [L('Gatos en la sastrería', 'Cats in the tailor’s'), 2], [L('Conejo en el patio', 'Rabbit in the courtyard'), 0], [L('Gaviotas en el puerto', 'Gulls in the harbour'), 0], [L('Gato en el tranvía', 'Cat on the tram'), 1]] },
    olvido: { world: 'vacio', name: L('Lo que borró el Vacío', 'What the Void erased'), w: 768, h: 512, cards: [[L('Estación olvidada', 'Forgotten station'), 2], [L('Invernadero reclamado', 'Reclaimed greenhouse'), 3], [L('Molino del arroyo', 'Mill by the stream'), 0], [L('Teatro desierto', 'Deserted theatre'), 1], [L('Parque de atracciones', 'Amusement park'), 4], [L('Aldea abandonada', 'Abandoned village'), 0], [L('Biblioteca entre hiedra', 'Library under ivy'), 2], [L('Fábrica reclamada', 'Reclaimed factory'), 1], [L('Casa del farero', 'Lighthouse keeper’s house'), 1], [L('Depósito de trenes', 'Train depot'), 0]] },
    ochenta: { retired: true, name: L('Nostalgia de los 80', '80s nostalgia'), w: 768, h: 512, cards: [[L('Videoclub', 'Video rental shop'), 3], [L('Feria costera', 'Seaside fair'), 1], [L('Habitación ochentera', '80s bedroom'), 2], [L('Recreativos', 'Arcade'), 4], [L('Tienda de discos', 'Record store'), 1], [L('Calle de las afueras', 'Suburban street'), 0], [L('Cafetería vintage', 'Vintage diner'), 0], [L('Piscina de verano', 'Summer pool'), 1], [L('Taller de electrónica', 'Electronics workshop'), 2], [L('Centro comercial', 'Shopping mall'), 0]] },
    planetas: { world: 'cosmos', name: L('Planetas imposibles', 'Impossible planets'), w: 768, h: 512, cards: [[L('Cañón de cuarzo', 'Quartz canyon'), 0], [L('El mar que cae', 'The falling sea'), 0], [L('Bosque bajo los anillos', 'Forest beneath the rings'), 0], [L('Orilla de la nebulosa', 'Nebula shore'), 0], [L('Arroyo de flores de cristal', 'Stream of crystal flowers'), 1], [L('Terrazas sobre las nubes', 'Terraces above the clouds'), 1], [L('El continente invertido', 'The upside-down continent'), 2], [L('Luna de hielo y aurora', 'Moon of ice and aurora'), 2], [L('Archipiélago de esferas', 'Archipelago of spheres'), 3], [L('Mundos en burbuja', 'Bubble worlds'), 4]] },
    islas: { world: 'vacio', name: L('Islas del Vacío', 'Islands of the Void'), w: 768, h: 512, cards: [[L('Huerto al borde', 'The orchard on the edge'), 0], [L('La casa que resiste', 'The house that holds on'), 0], [L('Muelle de los naufragios', 'Dock of shipwrecks'), 0], [L('Molino entre fragmentos', 'Mill among fragments'), 0], [L('Puente del mercado', 'Market bridge'), 1], [L('Jardín de vidrieras rotas', 'Garden of broken glass'), 1], [L('Puerto suspendido', 'The suspended harbour'), 2], [L('Estación del último tranvía', 'The last tram station'), 2], [L('Ciudad cosida con luz', 'City stitched with light'), 3], [L('Archipiélago al amanecer', 'Archipelago at dawn'), 4]] },
    objetos: { world: 'santuario', name: L('Objetos restaurados', 'Restored objects'), w: 768, h: 512, cards: [[L('La brújula de los mil rumbos', 'Compass of a thousand bearings'), 0], [L('Juego de té de Sylvaria', 'Sylvarian tea set'), 0], [L('Farol de Frostheim', 'Frostheim lantern'), 0], [L('Telares de Akharet', 'Akharet weavings'), 0], [L('Caja de música de Cronópolis', 'Cronópolis music box'), 1], [L('Tesoros del Abismo', 'Treasures of the Abyss'), 1], [L('Atlas de las órbitas', 'Atlas of orbits'), 2], [L('Reliquia del dragón de Eldoria', 'Relic of the Eldorian dragon'), 2], [L('Vidriera de los doce mundos', 'Stained glass of the twelve worlds'), 3], [L('La rueda de las reliquias', 'The wheel of relics'), 4]] },
    oceano: { world: 'abismo', name: L('Secretos del Abismo', 'Secrets of the Abyss'), w: 768, h: 512, cards: [[L('Ruinas sumergidas', 'Sunken ruins'), 3], [L('Tortuga marina', 'Sea turtle'), 1], [L('Bosque de algas', 'Kelp forest'), 0], [L('Naufragio', 'Shipwreck'), 2], [L('Pulpo del arrecife', 'Reef octopus'), 1], [L('Ballena', 'Whale'), 4], [L('Caverna submarina', 'Underwater cavern'), 2], [L('Charcas de marea', 'Tide pools'), 0], [L('Abismo', 'The abyss'), 1], [L('Delfines', 'Dolphins'), 0]] },
  };
  /* Vistas de los mundos: ilustraciones sueltas de cada mundo, todas en un atlas (assets/art/col-vistas.jpg, mismo formato
     que las colecciones). Cuando un mundo junte 10 que vayan juntas, pasan a ser una colección NEXO. [mundo, título, rareza] */
  C.VISTAS = [
    ['abismo', L('Ciudad de las cúpulas', 'City of domes'), 4],
    ['akharet', L('La puerta del río', 'The river gate'), 3], ['akharet', L('Cascadas del río dorado', 'Falls of the golden river'), 4],
    ['cronopolis', L('Corazón de engranajes', 'Heart of gears'), 4],
    ['eldoria', L('Valle de las cascadas', 'Valley of waterfalls'), 2], ['eldoria', L('Fortaleza del acantilado', 'Cliffside fortress'), 3], ['eldoria', L('Nido de dragones', 'Dragons’ nest'), 4],
    ['frostheim', L('Aldea del fiordo', 'Fjord village'), 2], ['frostheim', L('Forja del glaciar', 'Glacier forge'), 3], ['frostheim', L('Salón de los gremios', 'Hall of the guilds'), 4],
    ['galeria', L('Galería de marcos flotantes', 'Gallery of floating frames'), 2], ['galeria', L('Mirador de los mundos', 'Lookout of worlds'), 3], ['galeria', L('La escalinata infinita', 'The endless staircase'), 4],
    ['neon', L('Pasarela bajo la lluvia', 'Walkway in the rain'), 2], ['neon', L('Autopistas del cielo', 'Sky highways'), 3], ['neon', L('Ciudad en espiral', 'Spiral city'), 4],
    ['nocturnia', L('Mansión de la luna llena', 'Full moon manor'), 4],
    ['santuario', L('El portal del Nexo', 'The Nexus portal'), 4],
    ['sylvaria', L('El gran árbol aldea', 'The great village tree'), 4],
  ];
  /* Premio por completar cada colección NEXO: un título, un marco para la galería (fr: colores del degradado)
     y un ambiente de sala (tint: color que tiñe la sala; glow: luz de los focos) */
  C.COLL_PRIZE = {
    retro: { title: L('Peregrino del Japón eterno', 'Pilgrim of eternal Japan'), fr: ['#5a0e0a', '#d8453a', '#f2c45a'], tint: '#c23a30', glow: '#ffb38a' },
    agua: { title: L('Amigo de los manantiales', 'Friend of the springs'), fr: ['#0c3a44', '#3fb7c4', '#c8f4f0'], tint: '#2a9aa8', glow: '#bff7ff' },
    moda: { title: L('Icono de todas las épocas', 'Icon of every era'), fr: ['#1a1216', '#e0a8a0', '#fff0e8'], tint: '#d88a9a', glow: '#ffd6e0' },
    europa: { title: L('Cronista de Europa', 'Chronicler of Europe'), fr: ['#2a3a2c', '#7fa88a', '#e6d2a0'], tint: '#6a9a7a', glow: '#f0e0b0' },
    pueblos: { title: L('Vecino de Eldoria', 'Neighbour of Eldoria'), fr: ['#2a3a14', '#8aae4a', '#f0e6a0'], tint: '#7aa040', glow: '#fff0b0' },
    sabores: { title: L('Gran gourmet', 'Grand gourmet'), fr: ['#4a1a08', '#d0702a', '#ffd08a'], tint: '#d06a2a', glow: '#ffcf8a' },
    victoria: { title: L('Detective de Nocturnia', 'Detective of Nocturnia'), fr: ['#1e0a0a', '#7a2a24', '#d8b070'], tint: '#6a2020', glow: '#ffd59a' },
    civil: { title: L('Arqueólogo de lo perdido', 'Archaeologist of the lost'), fr: ['#1a2a5a', '#d6b070', '#3a5ab0'], tint: '#c8a060', glow: '#ffe6a8' },
    cosmos: { title: L('Explorador estelar', 'Stellar explorer'), fr: ['#0a1030', '#4a6ad0', '#e8f0ff'], tint: '#3a52c0', glow: '#c0d4ff' },
    ciudad: { title: L('Amigo de los animales', 'Friend of the animals'), fr: ['#4a2a0a', '#e0a050', '#fff0c8'], tint: '#d89a40', glow: '#ffe0a0' },
    olvido: { title: L('Guardián de lo olvidado', 'Keeper of the forgotten'), fr: ['#2a1e14', '#8a6a3a', '#7aa07a'], tint: '#5a7a4a', glow: '#d8f0c0' },
    ochenta: { title: L('Alma ochentera', '80s soul'), fr: ['#1a0a2a', '#ff4fb0', '#4fe8ff'], tint: '#c040c0', glow: '#ff9ef0' },
    planetas: { title: L('Cartógrafo de lo imposible', 'Cartographer of the impossible'), fr: ['#2a1438', '#e0a0c8', '#f8eaff'], tint: '#c080d0', glow: '#ffd8f4' },
    islas: { title: L('Guardián de las islas', 'Keeper of the islands'), fr: ['#1e0a24', '#b070c8', '#ff9ee0'], tint: '#9050b0', glow: '#ffb8f0' },
    objetos: { title: L('Conservador del Santuario', 'Curator of the Sanctuary'), fr: ['#2a1a0a', '#c89a4a', '#e8d8ff'], tint: '#a080c8', glow: '#ffe0a0' },
    oceano: { title: L('Voz de las mareas', 'Voice of the tides'), fr: ['#061e30', '#2a7ab0', '#e8f4f8'], tint: '#2070a0', glow: '#b0e8ff' },
  };
  /* Colecciones del álbum */
  C.collections = function () {
    const list = [];
    // cada mundo: sus ilustraciones propias; aparte, las obras y fotos reales que lo inspiraron
    for (const w of NX.WORLDS) list.push({ id: 'w:' + w.id, group: 'world', name: w.name, cards: C.cards.filter((c) => c.world === w.id && c.id.startsWith('a:')) });
    for (const w of NX.WORLDS) list.push({ id: 'i:' + w.id, group: 'inspo', name: w.name, cards: C.cards.filter((c) => c.world === w.id && !c.id.startsWith('a:') && !c.museum) });
    for (const [k, v] of Object.entries(C.NEXO_COLLS)) list.push({ id: 'n:' + k, group: v.retired ? 'legacy' : 'nexo', world: v.world, name: v.name, cards: C.cards.filter((c) => c.nexo === k) });
    for (const w of NX.WORLDS) list.push({ id: 'v:' + w.id, group: 'vista', world: w.id, name: { es: 'Vistas de ' + w.name.es, en: 'Views of ' + w.name.en }, cards: C.cards.filter((c) => c.vista === w.id) });
    list.push({ id: 'diario', group: 'daily', name: L('Desafío diario', 'Daily challenge'), cards: C.cards.filter((c) => c.daily) });
    list.push({ id: 'museo', group: 'museum', name: L('Museo del Multiverso', 'Museum of the Multiverse'), cards: C.cards.filter((c) => c.museum) });
    for (const s of NX.styles.LIST) list.push({ id: 's:' + s.id, group: 'style', name: { es: s.es, en: s.en }, cards: C.cards.filter((c) => c.styles && c.styles.includes(s.id)) });
    // solo el evento de la temporada, o los pasados de los que ya tienes alguna carta
    const own = (NX.profile && NX.profile.get().cards) || {}, live = C.activeEvent();
    for (const [id, e] of Object.entries(EVENTS)) { const cards = C.cards.filter((c) => c.event === id); if (id === live || cards.some((c) => own[c.id])) list.push({ id: 'ev:' + id, group: 'event', name: e.name, cards }); }
    // las colecciones del Legado se ven enteras (para saber cuántas faltan) solo si tienes alguna de sus cartas
    for (const c of list) c.cards = c.group === 'legacy' ? (c.cards.some((x) => own[x.id]) ? c.cards : []) : c.cards.filter((x) => !x.retired || own[x.id]);
    return list.filter((c) => c.cards.length);
  };
  C.name = (c) => NX.L(c.title);

  /* Carga de la imagen de una carta como lienzo listo para cortar */
  const cache = new Map();
  C.image = function (src) {
    const key = C.url(src);
    if (cache.has(key)) return cache.get(key);
    const p = new Promise((res, rej) => {
      const url = C.url(src);
      if (!url) return rej(new Error('src'));
      // las versiones grandes (HD) viven en la web del juego; si esta copia no las trae, se piden allí
      const urls = src.t === 'hd' ? [url, C.HD_REMOTE + src.id] : [url];
      const tryAt = (i) => {
        const img = new Image();
        img.decoding = 'async';
        if (/^https?:/.test(urls[i])) img.crossOrigin = 'anonymous';
        img.onload = () => res(img);
        img.onerror = () => (i + 1 < urls.length ? tryAt(i + 1) : rej(new Error('No se pudo cargar ' + url)));
        img.src = urls[i];
      };
      tryAt(0);
    });
    cache.set(key, p);
    p.catch(() => cache.delete(key));
    return p;
  };
  /* Dibuja la imagen recortada (cover) a W×H y aplica la técnica si es derivada */
  C.render = async function (src, W, H) {
    const img = await C.image(src);
    const cv = NX.canvas(W, H), c = cv.getContext('2d');
    const [cx, cy, cw, ch] = src.crop || [0, 0, img.naturalWidth, img.naturalHeight];
    const sc = Math.max(W / cw, H / ch);
    c.imageSmoothingQuality = 'high';
    c.drawImage(img, cx, cy, cw, ch, (W - cw * sc) / 2, (H - ch * sc) / 2, cw * sc, ch * sc);
    if (src.t === 'fx') return NX.styles.apply(src.fx, cv, NX.hash(src.id));
    return cv;
  };
  /* Tamaño máximo de puzle según la resolución de la imagen: cada pieza necesita unos 20×20 píxeles de imagen
     original para verse nítida (768×512 → 500 piezas; 1024×768 → 1000; 1536×1024 → 3000; ~2,4 Mpx → 6000). */
  C.MIN_PX = 20;
  C.HD_REMOTE = 'https://alvaro057.github.io/nexo/assets/hd/';
  // las Colecciones NEXO tienen además una versión ampliada con IA (assets/hd/<id>-NN.jpg, ×3): da para 6000 piezas
  C.hdSrc = (c) => (c && c.hd ? { t: 'hd', id: c.hd } : null);
  /* tope real de una carta: con su versión HD si está disponible. Devuelve { cap, dims, hd } */
  C.cardCap = async function (c) {
    if (!c) return { cap: Infinity };
    let dims = null, cap = Infinity; try { dims = await C.dims(c.src); cap = C.capFor(dims[0], dims[1]); } catch (e) {}
    const hs = C.hdSrc(c);
    if (hs && cap < NX.profile.SIZES[NX.profile.SIZES.length - 1]) { try { const d = await C.dims(hs); return { cap: C.capFor(d[0], d[1]), dims: d, hd: true }; } catch (e) {} }
    return { cap, dims, hd: false };
  };
  C.dims = async function (src) { if (src.crop) return [src.crop[2], src.crop[3]]; if (src.t === 'upload') { const f = await NX.IDB.get(src.key), b = await createImageBitmap(f); const d = [b.width, b.height]; b.close && b.close(); return d; } const img = await C.image(src); return [img.naturalWidth, img.naturalHeight]; };
  C.capFor = (w, h) => { const m = Math.floor((w * h) / (C.MIN_PX * C.MIN_PX)), S = NX.profile.SIZES; return S.filter((n) => n <= m).pop() || S[0]; };
  C.maxPieces = async function (src) { if (!src || src.t === 'proc') return Infinity; try { const [w, h] = await C.dims(src); return C.capFor(w, h); } catch (e) { return Infinity; } };
  C.aspect = async function (src) { if (src.crop) return src.crop[2] / src.crop[3]; const img = await C.image(src); return img.naturalWidth / img.naturalHeight; };
  /* Las miniaturas ya pintadas se guardan para volver a mostrarlas al instante (sin parpadeo al redibujar una pantalla). */
  const TC = new Map(), tkey = (src, w, h) => (src.id || JSON.stringify(src)) + (src.crop ? '#' + src.crop.join(',') : '') + '|' + w + '|' + h;
  C.thumbCached = (src, w, h) => TC.has(tkey(src, w, h));
  C.thumb = function (src, w = 300, h = 220) {
    const cv = NX.canvas(w, h), k = tkey(src, w, h), hit = TC.get(k);
    if (hit) { cv.getContext('2d').drawImage(hit, 0, 0); return cv; }
    cv.style.background = '#151019';
    C.render(src, w, h).then((r) => { cv.getContext('2d').drawImage(r, 0, 0); TC.set(k, r); if (TC.size > 500) TC.delete(TC.keys().next().value); }).catch(() => {});
    return cv;
  };
})();
