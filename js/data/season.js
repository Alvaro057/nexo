/* NEXO · pase de temporada gratuito. Cada mes natural es una temporada con 30 niveles.
   Los puntos de temporada (PT) se ganan jugando: cada puzle terminado, el desafío diario, las misiones y el evento.
   Cada nivel pide 100 PT y da su recompensa al momento. Los niveles 10, 20 y 30 dan un título, un marco y un aura
   exclusivos de esa temporada (vuelven a poder ganarse el mismo mes del año siguiente). Nada se compra con dinero. */
(() => {
  const L = (es, en) => ({ es, en });
  // un tema por mes: nombre, color del marco y del aura, y título
  const THEMES = [
    { id: 'faroles', m: 1, name: L('Temporada de los Faroles', 'Season of Lanterns'), frame: '#ff9a3c', aura: '#ffb35c', title: L('Portador de faroles', 'Lantern Bearer') },
    { id: 'amatista', m: 2, name: L('Temporada de Amatista', 'Amethyst Season'), frame: '#9b59ff', aura: '#b88cff', title: L('Corazón de amatista', 'Amethyst Heart') },
    { id: 'brote', m: 3, name: L('Temporada del Brote', 'Season of Buds'), frame: '#7ed957', aura: '#a6f07a', title: L('Jardinero del Nexo', 'Gardener of the Nexus') },
    { id: 'lluvia', m: 4, name: L('Temporada de la Lluvia', 'Season of Rain'), frame: '#5aa9e6', aura: '#8fd0ff', title: L('Caminante bajo la lluvia', 'Rain Walker') },
    { id: 'floral', m: 5, name: L('Temporada Floral', 'Blossom Season'), frame: '#ff7fc8', aura: '#ffa6da', title: L('Tejedor de pétalos', 'Petal Weaver') },
    { id: 'solar', m: 6, name: L('Temporada del Sol', 'Season of the Sun'), frame: '#ffcc33', aura: '#ffe066', title: L('Hijo del mediodía', 'Child of Noon') },
    { id: 'marea', m: 7, name: L('Temporada de las Mareas', 'Season of Tides'), frame: '#1fb5b5', aura: '#4fe3d8', title: L('Señor de las mareas', 'Lord of the Tides') },
    { id: 'estival', m: 8, name: L('Temporada Estival', 'High Summer Season'), frame: '#ff6b3d', aura: '#ff9466', title: L('Brasa de agosto', 'August Ember') },
    { id: 'vendimia', m: 9, name: L('Temporada de la Vendimia', 'Harvest Season'), frame: '#8e2c48', aura: '#c2456f', title: L('Vendimiador de recuerdos', 'Harvester of Memories') },
    { id: 'sombra', m: 10, name: L('Temporada de las Sombras', 'Season of Shadows'), frame: '#4b2a6b', aura: '#7a4cff', title: L('Cazador de sombras', 'Shadow Hunter') },
    { id: 'bruma', m: 11, name: L('Temporada de la Bruma', 'Season of Mist'), frame: '#9aa7b8', aura: '#c9d4e3', title: L('Errante de la bruma', 'Mist Wanderer') },
    { id: 'solsticio', m: 12, name: L('Temporada del Solsticio', 'Solstice Season'), frame: '#d8f1ff', aura: '#9fdcff', title: L('Vigía del Solsticio', 'Solstice Watcher') },
  ];
  const LEVELS = 30, PER = 100;
  // recompensas de cada nivel (los exclusivos se rellenan con el tema de la temporada)
  const TRACK = [];
  for (let l = 1; l <= LEVELS; l++) {
    const r = { coins: l > 20 ? 90 : 60 };
    if (l % 3 === 0) r.packs = { [l >= 24 ? 'epico' : l >= 12 ? 'artistico' : 'restaurador']: 1 };
    if (l % 5 === 0) r.shards = l * 3;
    if (l === 10) r.ex = 'title';
    if (l === 20) r.ex = 'frame';
    if (l === 30) { r.ex = 'aura'; r.packs = { legendario: 1 }; }
    TRACK.push(r);
  }
  const S = (NX.SEASON = { THEMES, LEVELS, PER, TRACK });
  S.key = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  S.theme = (key = S.key()) => THEMES[(+key.slice(5) - 1 + 12) % 12];
  S.endsAt = (d = new Date()) => new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
  S.exId = (kind, th) => (kind === 'title' ? 'title:temp-' : kind + ':temp-') + th.id;
  // puntos de temporada de un puzle terminado
  S.pointsFor = (info, n) => Math.round(8 + Math.sqrt(Math.max(1, n)) * 2.5) + (info.mode === 'daily' ? 40 : 0) + (info.mode === 'event' ? 15 : 0);
  // colores de los exclusivos: el marco y el aura se dibujan con los sistemas ya existentes
  for (const th of THEMES) NX.brand.AURAS['temp-' + th.id] = th.aura;
})();
