'use strict';
/* NEXO · campaña. La historia de Vesper, el último Restaurador de la Orden de la Costura.
   Cada texto está en español e inglés. Las piezas de cada puzle son las de la dificultad «Normal»
   de campaña; los ajustes permiten «Relajada» (×0,5) y «Épica» (×2). */
(function () {
  const L = (es, en) => ({ es, en });

  /* ---------- personajes ---------- */
  const CHARS = {
    vesper: { name: L('Vesper', 'Vesper'), role: L('El último Restaurador', 'The last Restorer'), p: { motif: 'hood', garb: '#2c3a7a', accent: '#63e2d4', bg: '#2a3a6a' } },
    oren: { name: L('Oren, el Archivista', 'Oren the Archivist'), role: L('Guardián del Santuario', 'Keeper of the Sanctuary'), p: { motif: 'beard', hair: '#e8e2d4', garb: '#4a3a60', skin: '#c89a78', accent: '#d4b072', bg: '#3a2a50' } },
    hilda: { name: L('Hilda Skarsdóttir', 'Hilda Skarsdóttir'), role: L('Escultora de hielo', 'Ice sculptor'), p: { hair: '#f0e6c8', garb: '#3a5a7a', skin: '#e8c8b0', accent: '#bfe8ff', bg: '#2a4a6a' } },
    yggr: { name: L('Yggr', 'Yggr'), role: L('Mamut ancestral', 'Ancestral mammoth'), p: { motif: 'horns', garb: '#6a5040', skin: '#8a6a50', accent: '#f0f0e0', bg: '#2a3a4a', noHair: true } },
    morvaine: { name: L('Lady Morvaine', 'Lady Morvaine'), role: L('Señora de la mansión', 'Lady of the manor'), p: { motif: 'ghost', garb: '#3a2a4a', accent: '#c9b8e0', bg: '#2a1a3a' } },
    corvus: { name: L('Corvus', 'Corvus'), role: L('Cuervo relojero', 'Clockmaker crow'), p: { motif: 'mask', garb: '#14101a', skin: '#222', accent: '#d4b072', bg: '#1a1424' } },
    neferu: { name: L('Neferu', 'Neferu'), role: L('Escriba de Akharet', 'Scribe of Akharet'), p: { hair: '#14100c', garb: '#e8d8a8', skin: '#a8724a', accent: '#3aa0a8', bg: '#6a4a2a', motif: 'crown' } },
    sekhem: { name: L('Sekhem', 'Sekhem'), role: L('La esfinge', 'The sphinx'), p: { motif: 'veil', garb: '#c89a5a', skin: '#c8945a', accent: '#3aa0a8', bg: '#5a3a1a' } },
    pip: { name: L('Pip', 'Pip'), role: L('Duende cartógrafo', 'Goblin cartographer'), p: { motif: 'ears', hair: '#5a8a3a', garb: '#4a3a1a', skin: '#9ac07a', accent: '#f0d060', bg: '#1f3a2a' } },
    aelis: { name: L('Reina Aelis', 'Queen Aelis'), role: L('Soberana de las hadas', 'Sovereign of the fae'), p: { motif: 'ears', motif2: 'crown', hair: '#f0e0f8', garb: '#5a3a7a', skin: '#f0d8e0', accent: '#a0fff0', bg: '#2a1a3a' } },
    kaito: { name: L('Kaito-9', 'Kaito-9'), role: L('Androide sin licencia', 'Unlicensed android'), p: { motif: 'goggles', hair: '#e83a6a', garb: '#1a2a4a', skin: '#c8d0e0', accent: '#3ff0ff', bg: '#1a0a2a' } },
    mira: { name: L('MIRA', 'MIRA'), role: L('La inteligencia de la ciudad', 'The city intelligence'), p: { motif: 'halo', garb: '#0a1a2a', skin: '#3ff0ff', accent: '#ff3dd0', bg: '#06101a', noHair: true } },
    marea: { name: L('Marea', 'Marea'), role: L('Cartógrafa de las corrientes', 'Cartographer of currents'), p: { motif: 'fins', hair: '#3ac0b0', garb: '#1a4a5a', skin: '#b8e0d8', accent: '#f0c8a0', bg: '#0a2a3a' } },
    thalos: { name: L('Thalos', 'Thalos'), role: L('El leviatán', 'The leviathan'), p: { motif: 'fins', garb: '#0a2a3a', skin: '#2a5a6a', accent: '#7ff0e0', bg: '#041420', noHair: true } },
    calder: { name: L('Sir Calder', 'Sir Calder'), role: L('Caballero sin castillo', 'Knight without a castle'), p: { motif: 'helm', garb: '#6a2a2a', skin: '#c89a74', accent: '#e0b66a', bg: '#2a1a1a' } },
    ignar: { name: L('Ignar', 'Ignar'), role: L('Dragón custodio', 'Guardian dragon'), p: { motif: 'horns', garb: '#5a1a10', skin: '#8a3a1a', accent: '#ffb04a', bg: '#2a0a06', noHair: true } },
    ada: { name: L('Ada Halden', 'Ada Halden'), role: L('Ingeniera del tiempo', 'Time engineer'), p: { motif: 'goggles', motif2: 'gear', hair: '#6a3a1a', garb: '#4a3a2a', skin: '#e0b898', accent: '#d4b072', bg: '#3a2a14' } },
    curador: { name: L('El Curador', 'The Curator'), role: L('Guardián de la Galería Eterna', 'Keeper of the Eternal Gallery'), p: { motif: 'mask', garb: '#1a3a34', skin: '#d8c8b0', accent: '#d4b072', bg: '#173430' } },
    solri: { name: L('Sol-Ri', 'Sol-Ri'), role: L('Navegante estelar', 'Star navigator'), p: { motif: 'star', hair: '#e8e8ff', garb: '#1a1a4a', skin: '#8a7ac8', accent: '#ffe08a', bg: '#0a0a2a' } },
    aurel: { name: L('El Eco de Aurel', 'The Echo of Aurel'), role: L('El Primer Restaurador', 'The First Restorer'), p: { motif: 'hood', garb: '#e8e0d0', accent: '#ff7fc8', bg: '#1a1030' } },
  };

  /* ---------- prólogo y epílogo ---------- */
  const PROLOGUE = [
    { gen: 'spaceNebula', seed: 11, t: L('Hubo un tiempo en que el multiverso era un solo tapiz. Cada mundo, un hilo. Cada recuerdo, una puntada.', 'Once, the multiverse was a single tapestry. Every world a thread. Every memory a stitch.') },
    { gen: 'voidShards', seed: 12, t: L('Entonces llegó la Gran Fractura. Los hilos se rompieron, y con ellos los paisajes, las ciudades y las obras que guardaban.', 'Then came the Great Fracture. The threads snapped, and with them the landscapes, the cities and the works they held.') },
    { gen: 'sanctuary', seed: 13, t: L('La Orden de la Costura cayó aquella misma noche. De sus Restauradores solo quedó uno, dormido en el corazón del Nexo.', 'The Order of the Seam fell that very night. Of its Restorers only one remained, asleep at the heart of the Nexus.') },
    { gen: 'sanctuary', seed: 14, t: L('—Despierta, Vesper. El Telar aún responde a tu mano.', '—Wake up, Vesper. The Loom still answers to your hand.') },
  ];
  const EPILOGUE = [
    { gen: 'voidShards', seed: 91, t: L('Aurel quería una sola imagen perfecta, sin grietas, sin tiempo. Para tejerla, deshizo todas las demás.', 'Aurel wanted a single perfect image, without cracks, without time. To weave it, he unravelled all the others.') },
    { gen: 'sanctuary', seed: 92, t: L('Vesper eligió otra cosa: devolver cada mundo a su sitio, con sus imperfecciones. Las costuras quedaron a la vista, doradas.', 'Vesper chose otherwise: to return every world to its place, imperfections and all. The seams stayed visible, golden.') },
    { gen: 'natureMeadow', seed: 93, t: L('Porque una imagen restaurada no es la que nunca se rompió, sino la que alguien decidió volver a unir.', 'For a restored image is not one that never broke, but one that someone chose to bring back together.') },
    { gen: 'spaceNebula', seed: 94, t: L('El multiverso respira de nuevo. Y en algún lugar, un fragmento nuevo espera su Restaurador.', 'The multiverse breathes again. And somewhere, a new fragment awaits its Restorer.') },
  ];

  /* ---------- mundos ---------- */
  const P = (title, gen, fx, n, rar, pre, post) => ({ title, gen, fx, n, rar, pre, post });
  const W = [
    {
      id: 'santuario', name: L('El Santuario del Nexo', 'The Nexus Sanctuary'), tag: L('Centro de operaciones de la Orden', 'Headquarters of the Order'),
      pos: [0.5, 0.56], col: '#63e2d4', music: 'santuario', amb: 'santuario', hero: 'sanctuary', chars: ['oren', 'vesper'],
      intro: L('El Santuario flota entre dimensiones. Sus portales están apagados y su mapa del multiverso, hecho añicos.', 'The Sanctuary floats between dimensions. Its portals are dark and its map of the multiverse lies shattered.'),
      puzzles: [
        P(L('El primer fragmento', 'The first fragment'), 'sanctuary', 'plano', 12, 0, [['oren', L('Coge una pieza y arrástrala. Déjala donde quieras: aquí nada vuelve solo a su sitio.', 'Pick up a piece and drag it. Drop it anywhere: nothing here snaps back on its own.')], ['oren', L('Cuando dos fragmentos se reconozcan, el Telar los coserá con un chasquido.', 'When two fragments recognise each other, the Loom will stitch them with a click.')]], [['vesper', L('Lo recuerdo… mis manos lo recuerdan.', 'I remember… my hands remember.')]]),
        P(L('La biblioteca rota', 'The broken library'), 'archArches', 'plano', 12, 0, [['oren', L('Clic derecho, doble clic o la tecla R giran una pieza. Más adelante, los mundos te la darán del revés.', 'Right-click, double-click or the R key rotates a piece. Later on, the worlds will hand them to you upside down.')]], [['oren', L('Mis libros… Llevaban mil años en silencio.', 'My books… They had been silent for a thousand years.')]]),
        P(L('Rosetón de la Orden', 'Rose window of the Order'), 'archRose', 'plano', 25, 1, [['oren', L('Puedes montar secciones lejos del marco y llevarlas luego juntas. Y guardar piezas en las bandejas de abajo.', 'You can build sections away from the frame and carry them over later. And keep pieces in the trays below.')]], [['vesper', L('Hay un sello en el centro. El de la Orden… pero partido por la mitad.', 'There is a seal at its centre. The Order\'s… but split in two.')]]),
        P(L('La puerta de los ecos', 'The door of echoes'), 'mysteryDoor', 'plano', 25, 1, [['oren', L('Esa puerta solo se abre a quien recuerda. Restaúrala y veremos si aún eres tú.', 'That door only opens for one who remembers. Restore it and we shall see if you are still yourself.')]], [['oren', L('Se abre. Entonces es cierto: has vuelto.', 'It opens. So it is true: you have returned.')]]),
        P(L('El portal del Nexo', 'The Nexus portal'), 'sanctuary', 'fantastico', 50, 3, [['oren', L('El gran portal. Si lo restauras, podremos llegar a Frostheim, el primer mundo perdido.', 'The great portal. Restore it and we can reach Frostheim, the first lost world.')]], [['oren', L('Mira cómo arde… Vesper, el multiverso aún tiene arreglo.', 'Look how it burns… Vesper, the multiverse can still be mended.')]]),
      ],
      side: [{ id: 'albumAny', n: 3, t: L('Consigue 3 ilustraciones en tu álbum', 'Collect 3 illustrations in your album') }, { id: 'packOpen', n: 1, t: L('Abre tu primer sobre', 'Open your first pack') }],
      secret: { t: L('Un trozo de pergamino bajo el portal: «Si el Telar cae en manos de quien no acepta las grietas, coserá un único mundo y romperá los demás». Firmado: A.', 'A scrap of parchment beneath the portal: "Should the Loom fall to one who cannot accept cracks, it will sew a single world and break all others." Signed: A.'), title: 'title:archivista' },
      outro: L('El portal se enciende. Al otro lado, el viento huele a nieve.', 'The portal flares to life. On the other side, the wind smells of snow.'),
    },
    {
      id: 'frostheim', name: L('Frostheim', 'Frostheim'), tag: L('Montañas heladas y criaturas ancestrales', 'Frozen peaks and ancestral beasts'),
      pos: [0.24, 0.24], col: '#bfe8ff', music: 'frostheim', amb: 'viento', hero: 'frost', chars: ['hilda', 'yggr'],
      intro: L('Un pueblo entero se congeló a propósito para que la Fractura no le robara la memoria.', 'An entire people froze themselves on purpose so the Fracture could not steal their memory.'),
      puzzles: [
        P(L('Aurora sobre el fiordo', 'Aurora over the fjord'), 'frost', 'plano', 25, 0, [['hilda', L('¿Restauradora? No, Restaurador. Hace siglos que no veía esa capa.', 'A Restorer? It has been centuries since I saw that cloak.')]], [['hilda', L('La aurora vuelve a moverse. Eso significa que el tiempo también.', 'The aurora moves again. That means time does too.')]]),
        P(L('Estatuas del deshielo', 'Statues of the thaw'), 'frost', 'realista', 25, 0, [['hilda', L('Esculpí a mi gente en hielo para que la Fractura no supiera dónde buscarlos.', 'I carved my people in ice so the Fracture would not know where to look for them.')]], [['vesper', L('Están respirando. Muy despacio, pero respiran.', 'They are breathing. Very slowly, but they breathe.')]]),
        P(L('El valle de los mamuts', 'Valley of the mammoths'), 'natureMountains', 'oleo', 50, 1, [['yggr', L('Hueles al último que pasó por aquí antes de la noche rota. Llevaba tu misma capa.', 'You smell of the last one who passed here before the broken night. He wore your very cloak.')]], [['yggr', L('No eras tú. Él caminaba como quien ya ha decidido algo terrible.', 'It was not you. He walked like one who had already decided something terrible.')]]),
        P(L('Grabado de las cumbres', 'Engraving of the summits'), 'natureMountains', 'grabado', 50, 2, [['hilda', L('Mis abuelos grababan las montañas en placas de cobre. Así nunca se perdían.', 'My grandparents engraved the mountains on copper plates. That way they were never lost.')]], [['hilda', L('Quien vino antes que tú se llevó la placa más antigua. Decía que la necesitaba para «la Primera Imagen».', 'The one who came before you took the oldest plate. He said he needed it for "the First Image".')]]),
        P(L('El corazón de Frostheim', 'The heart of Frostheim'), 'frost', 'fantastico', 100, 4, [['yggr', L('Restaura el glaciar madre y mi pueblo despertará del todo.', 'Restore the mother glacier and my people will wake at last.')]], [['yggr', L('Ve, pequeño Restaurador. Busca al que llevaba tu capa. Y no te conviertas en él.', 'Go, little Restorer. Find the one who wore your cloak. And do not become him.')]]),
      ],
      side: [{ id: 'albumWorld', n: 4, t: L('Reúne 4 ilustraciones de Frostheim', 'Gather 4 Frostheim illustrations') }, { id: 'rotateWorld', t: L('Restaura un puzle de Frostheim con piezas giradas', 'Restore a Frostheim puzzle with rotated pieces') }],
      secret: { t: L('Bajo el hielo, una huella de bota con el sello de la Orden. Alguien de los nuestros estuvo aquí la noche de la Fractura.', 'Beneath the ice, a bootprint with the seal of the Order. One of our own was here on the night of the Fracture.'), title: 'title:deshielo' },
      outro: L('El glaciar canta. Los ancianos de hielo abren los ojos, y uno de ellos señala hacia el oeste, donde nunca amanece.', 'The glacier sings. The ice elders open their eyes, and one of them points west, where dawn never comes.'),
    },
    {
      id: 'nocturnia', name: L('Nocturnia', 'Nocturnia'), tag: L('Terror gótico y mansiones abandonadas', 'Gothic dread and abandoned mansions'),
      pos: [0.12, 0.55], col: '#c9b8e0', music: 'nocturnia', amb: 'lluvia', hero: 'gothicManor', chars: ['morvaine', 'corvus'],
      intro: L('En Nocturnia es siempre medianoche. Los retratos de la mansión Morvaine han perdido la cara.', 'In Nocturnia it is always midnight. The portraits of Morvaine Manor have lost their faces.'),
      puzzles: [
        P(L('La mansión bajo la luna', 'The manor under the moon'), 'gothicManor', 'plano', 25, 0, [['corvus', L('Croac. Llegas tarde, Restaurador. Doscientos años tarde, para ser exactos.', 'Caw. You are late, Restorer. Two hundred years late, to be precise.')]], [['morvaine', L('Un visitante vivo… qué inusual. Pasa, por favor. No toques los cuadros.', 'A living guest… how unusual. Come in, please. Do not touch the paintings.')]]),
        P(L('El bosque de los susurros', 'The whispering wood'), 'mysteryForest', 'gotico', 25, 0, [['morvaine', L('El bosque repite lo último que oyó: «una sola imagen, una sola imagen…»', 'The forest repeats the last thing it heard: "a single image, a single image…"')]], [['vesper', L('Esa voz… la he oído antes. En sueños.', 'That voice… I have heard it before. In dreams.')]]),
        P(L('Galería sin rostros', 'Gallery without faces'), 'archArches', 'gotico', 50, 1, [['morvaine', L('El Cosedor se llevó nuestras caras. Decía que eran demasiado imperfectas para su obra.', 'The Seamster took our faces. He said they were too imperfect for his work.')]], [['morvaine', L('Me veo otra vez. Arrugas incluidas. Gracias.', 'I can see myself again. Wrinkles and all. Thank you.')]]),
        P(L('El faro de las almas', 'Lighthouse of souls'), 'mysteryLighthouse', 'oleo', 50, 2, [['corvus', L('El faro guía a los que se pierden entre mundos. Lleva apagado desde la Fractura.', 'The lighthouse guides those lost between worlds. It has been dark since the Fracture.')]], [['corvus', L('Croac. Ahora se ve el camino al sur: arena y oro.', 'Caw. Now the path south is clear: sand and gold.')]]),
        P(L('El retrato de Morvaine', 'The portrait of Morvaine'), 'gothicManor', 'fantastico', 100, 4, [['morvaine', L('Mi último retrato. Si lo restauras, podré descansar.', 'My final portrait. If you restore it, I can rest.')]], [['morvaine', L('El Cosedor tenía nombre, ¿sabes? Lo firmaba en una esquina de cada lienzo robado: «Aurel».', 'The Seamster had a name, you know. He signed it in a corner of every stolen canvas: "Aurel".')]]),
      ],
      side: [{ id: 'albumWorld', n: 4, t: L('Reúne 4 ilustraciones de Nocturnia', 'Gather 4 Nocturnia illustrations') }, { id: 'noHintWorld', t: L('Restaura un puzle de Nocturnia sin pistas', 'Restore a Nocturnia puzzle without hints') }],
      secret: { t: L('Detrás de un retrato, un boceto: dos aprendices de la Orden, uno con la capa índigo y otro con la capa blanca. Al pie: «Vesper y Aurel, el día del juramento».', 'Behind a portrait, a sketch: two apprentices of the Order, one in an indigo cloak and one in white. Beneath: "Vesper and Aurel, on the day of the oath".'), title: 'title:noctambulo' },
      outro: L('Lady Morvaine se desvanece sonriendo. Corvus se posa en tu hombro: «Al sur. Las esfinges recuerdan lo que los vivos olvidan».', 'Lady Morvaine fades away smiling. Corvus perches on your shoulder: "South. Sphinxes remember what the living forget."'),
    },
    {
      id: 'akharet', name: L('Akharet', 'Akharet'), tag: L('Templos, faraones y secretos arqueológicos', 'Temples, pharaohs and buried secrets'),
      pos: [0.3, 0.82], col: '#f0c060', music: 'akharet', amb: 'desierto', hero: 'desertTemple', chars: ['neferu', 'sekhem'],
      intro: L('Las pirámides de Akharet guardan el único registro escrito de la noche de la Fractura.', 'The pyramids of Akharet hold the only written record of the night of the Fracture.'),
      puzzles: [
        P(L('Atardecer en el Nilo celeste', 'Sunset on the celestial Nile'), 'desertTemple', 'plano', 50, 0, [['neferu', L('Un Restaurador. Los jeroglíficos dijeron que volverías cuando el río corriera al revés.', 'A Restorer. The glyphs said you would return when the river ran backwards.')]], [['neferu', L('Y ahora corre al revés. Los escribas nunca se equivocan.', 'And now it runs backwards. Scribes are never wrong.')]]),
        P(L('Columnas del templo', 'Temple columns'), 'desertTemple', 'grabado', 50, 1, [['neferu', L('Estas columnas cuentan la historia de la Orden. Falta un trozo: el final.', 'These columns tell the story of the Order. A piece is missing: the ending.')]], [['neferu', L('Aquí está: «Uno de los nuestros pidió coser todos los mundos en uno. El consejo se negó».', 'Here it is: "One of ours asked to sew all worlds into one. The council refused."')]]),
        P(L('El acertijo de Sekhem', 'Sekhem\'s riddle'), 'desertTemple', 'oleo', 50, 1, [['sekhem', L('Responde: ¿qué es más valioso, una imagen perfecta o mil imágenes rotas?', 'Answer me: which is more precious, one perfect image or a thousand broken ones?')]], [['sekhem', L('No has respondido. Bien. Los que responden deprisa son los que rompen el mundo.', 'You did not answer. Good. Those who answer quickly are the ones who break the world.')]]),
        P(L('Tumba de la Primera Imagen', 'Tomb of the First Image'), 'mysteryDoor', 'renacentista', 100, 2, [['neferu', L('Aquí se guardaba un boceto de la Primera Imagen: todos los mundos en un solo cuadro. Está vacío.', 'A sketch of the First Image was kept here: every world in one painting. It is empty.')]], [['vesper', L('Alguien la robó. Y sé quién. Aurel.', 'Someone stole it. And I know who. Aurel.')]]),
        P(L('El ojo de Akharet', 'The eye of Akharet'), 'desertTemple', 'fantastico', 100, 4, [['sekhem', L('El ojo ve todos los caminos. Restáuralo y te mostraré el siguiente.', 'The eye sees every road. Restore it and I will show you the next.')]], [['sekhem', L('Al norte, un bosque que no sabe en qué estación vive. Alguien tiró de sus hilos.', 'To the north, a forest that does not know which season it lives in. Someone pulled its threads.')]]),
      ],
      side: [{ id: 'albumWorld', n: 4, t: L('Reúne 4 ilustraciones de Akharet', 'Gather 4 Akharet illustrations') }, { id: 'fastFinal', ms: 1200000, t: L('Restaura «El ojo de Akharet» en menos de 20 minutos', 'Restore "The eye of Akharet" in under 20 minutes') }],
      secret: { t: L('Un papiro escondido en la esfinge: la lista del consejo de la Orden. El nombre de Aurel está tachado. El tuyo, subrayado: «su aprendiz, el que se negó».', 'A papyrus hidden in the sphinx: the roster of the Order\'s council. Aurel\'s name is crossed out. Yours is underlined: "his apprentice, the one who refused".'), title: 'title:escriba' },
      outro: L('El río vuelve a su cauce. Neferu te entrega una pluma de escriba: «Escribe tú el final, Restaurador».', 'The river returns to its course. Neferu hands you a scribe\'s quill: "You write the ending, Restorer."'),
    },
    {
      id: 'sylvaria', name: L('Sylvaria', 'Sylvaria'), tag: L('Bosques encantados, duendes y hadas', 'Enchanted woods, goblins and fae'),
      pos: [0.52, 0.86], col: '#9ae06a', music: 'sylvaria', amb: 'bosque', hero: 'fairyForest', chars: ['pip', 'aelis'],
      intro: L('En Sylvaria la primavera, el otoño y el invierno ocurren a la vez en el mismo árbol.', 'In Sylvaria spring, autumn and winter happen at once on the same tree.'),
      puzzles: [
        P(L('Setas que alumbran', 'Glowing mushrooms'), 'fairyForest', 'plano', 50, 0, [['pip', L('¡Un humano con capa! ¿Vienes a comprar mapas? Los tengo todos, aunque ninguno sirve desde la Fractura.', 'A human in a cloak! Come to buy maps? I have them all, though none have worked since the Fracture.')]], [['pip', L('¡Uno vuelve a funcionar! Te lo regalo. No, espera, te lo vendo.', 'One works again! I\'ll give it to you. No, wait, I\'ll sell it to you.')]]),
        P(L('Prado de mariposas', 'Butterfly meadow'), 'animalButterflies', 'acuarela', 50, 0, [['aelis', L('Las mariposas cosen las estaciones. Sin ellas, todo ocurre a la vez.', 'The butterflies stitch the seasons together. Without them, everything happens at once.')]], [['aelis', L('Eres muy hábil con los hilos, Restaurador. Como el otro.', 'You are very skilled with threads, Restorer. Like the other one.')]]),
        P(L('El otoño perdido', 'The lost autumn'), 'natureAutumn', 'impresionismo', 50, 1, [['aelis', L('El otro Restaurador nos pidió el otoño. Dijo que lo devolvería cuando su imagen estuviera completa.', 'The other Restorer asked us for autumn. He said he would return it once his image was complete.')]], [['pip', L('¡Las hojas vuelven a caer! Nunca pensé que lo echaría de menos.', 'The leaves are falling again! Never thought I\'d miss that.')]]),
        P(L('Cuento del bosque', 'Tale of the wood'), 'fairyForest', 'cuento', 100, 2, [['pip', L('Mi abuela contaba que los Restauradores eran dos hermanos de juramento. Uno amaba lo perfecto. El otro, lo verdadero.', 'My grandmother said the Restorers were two oath-siblings. One loved what was perfect. The other, what was true.')]], [['vesper', L('Y yo elegí lo verdadero. Por eso me dejó atrás.', 'And I chose what was true. That is why he left me behind.')]]),
        P(L('El trono de raíces', 'The throne of roots'), 'fairyForest', 'fantastico', 200, 4, [['aelis', L('Restaura mi trono y las estaciones volverán a turnarse.', 'Restore my throne and the seasons will take turns once more.')]], [['aelis', L('Toma esta semilla. Florece en cualquier mundo, incluso en uno de neón.', 'Take this seed. It blooms in any world, even one made of neon.')]]),
      ],
      side: [{ id: 'albumWorld', n: 4, t: L('Reúne 4 ilustraciones de Sylvaria', 'Gather 4 Sylvaria illustrations') }, { id: 'zenWorld', t: L('Restaura un puzle de Sylvaria en modo zen', 'Restore a Sylvaria puzzle in zen mode') }],
      secret: { t: L('Una mariposa de cristal con un mensaje grabado en las alas: «Vesper, si lees esto, no me sigas. — A.»', 'A crystal butterfly with a message etched on its wings: "Vesper, if you read this, do not follow me. — A."'), title: 'title:jardinero' },
      outro: L('Las estaciones vuelven a turnarse. Pip señala una ciudad que brilla en el horizonte: «Allí todo tiene enchufe. Hasta los recuerdos».', 'The seasons take turns again. Pip points at a city glowing on the horizon: "Everything there plugs in. Even memories."'),
    },
    {
      id: 'neon', name: L('Neon City', 'Neon City'), tag: L('Ciudades futuristas y estética cyberpunk', 'Futuristic cities and cyberpunk nights'),
      pos: [0.76, 0.8], col: '#ff3dd0', music: 'neon', amb: 'ciudad', hero: 'cyberStreet', chars: ['kaito', 'mira'],
      intro: L('Neon City guarda copias de seguridad de todo. Incluida la noche de la Fractura, fotograma a fotograma.', 'Neon City backs up everything. Including the night of the Fracture, frame by frame.'),
      puzzles: [
        P(L('Callejón de neón', 'Neon alley'), 'cyberStreet', 'plano', 50, 0, [['kaito', L('Un Restaurador analógico. Qué entrañable. ¿Necesitas acceso a la red? Tengo una tarifa.', 'An analogue Restorer. How quaint. Need network access? I have a rate.')]], [['kaito', L('Vale, vale, gratis. Me caes bien.', 'Fine, fine, free of charge. I like you.')]]),
        P(L('Horizonte sintético', 'Synthetic horizon'), 'cyberSynth', 'pixel', 50, 1, [['mira', L('Identificando… Firma del Telar detectada. Coincidencia del 97 % con el patrón de la Fractura.', 'Identifying… Loom signature detected. 97% match with the Fracture pattern.')]], [['vesper', L('La Fractura se tejió con un Telar. Con uno como el mío.', 'The Fracture was woven with a Loom. One like mine.')]]),
        P(L('Ciudad de cristal', 'City of glass'), 'cityNight', 'comic', 100, 1, [['kaito', L('MIRA guarda el vídeo de esa noche, pero está corrupto. Hay que montarlo a mano.', 'MIRA has the video from that night, but it\'s corrupted. It has to be assembled by hand.')]], [['mira', L('Fotograma recuperado: una figura de capa blanca alza el Telar sobre la ciudad. Los edificios se despegan del suelo.', 'Frame recovered: a white-cloaked figure raises the Loom over the city. The buildings peel off the ground.')]]),
        P(L('Cohetes de ayer', 'Yesterday\'s rockets'), 'retroFuture', 'comic', 100, 2, [['kaito', L('Los viejos soñaban un futuro de cromo. Aurel les robó también eso.', 'The old ones dreamed of a chrome future. Aurel stole that too.')]], [['kaito', L('Bonito, ¿eh? Hasta los sueños pasados de moda merecen volver.', 'Pretty, huh? Even outdated dreams deserve to come back.')]]),
        P(L('El núcleo de MIRA', 'MIRA\'s core'), 'cyberStreet', 'fantastico', 200, 4, [['mira', L('Restaura mi núcleo y te daré las coordenadas de la corriente de fragmentos.', 'Restore my core and I will give you the coordinates of the fragment current.')]], [['mira', L('Coordenadas enviadas. La corriente nace en el fondo del Abismo. Todo lo robado fluye hacia allí.', 'Coordinates sent. The current begins at the bottom of the Abyss. Everything stolen flows there.')]]),
      ],
      side: [{ id: 'albumWorld', n: 4, t: L('Reúne 4 ilustraciones de Neon City', 'Gather 4 Neon City illustrations') }, { id: 'coopAny', t: L('Completa un puzle en multijugador', 'Complete a multiplayer puzzle') }],
      secret: { t: L('Un archivo oculto de MIRA: «Grabación 0001. Aurel: "No quiero destruir nada. Quiero que nada vuelva a romperse nunca"».', 'A hidden MIRA file: "Recording 0001. Aurel: \'I don\'t want to destroy anything. I want nothing to ever break again.\'"'), title: 'title:hacker' },
      outro: L('La ciudad parpadea en verde: todo en orden. Kaito te da un chip: «Por si el Abismo no tiene cobertura».', 'The city blinks green: all clear. Kaito hands you a chip: "In case the Abyss has no signal."'),
    },
    {
      id: 'abismo', name: L('Abismo', 'Abyss'), tag: L('Civilizaciones submarinas y criaturas marinas', 'Undersea civilisations and sea creatures'),
      pos: [0.9, 0.55], col: '#7ff0e0', music: 'abismo', amb: 'agua', hero: 'sunkenCity', chars: ['marea', 'thalos'],
      intro: L('Bajo el mar del multiverso fluye una corriente hecha de fragmentos robados.', 'Beneath the sea of the multiverse flows a current made of stolen fragments.'),
      puzzles: [
        P(L('Medusas de la sima', 'Jellyfish of the deep'), 'animalJelly', 'plano', 50, 0, [['marea', L('Respira tranquilo: el Telar te deja hablar bajo el agua. Bienvenido al Abismo.', 'Breathe easy: the Loom lets you speak underwater. Welcome to the Abyss.')]], [['marea', L('Las medusas vuelven a brillar. Eso nos hará de faro.', 'The jellyfish glow again. They will be our lighthouse.')]]),
        P(L('La ciudad hundida', 'The sunken city'), 'sunkenCity', 'acuarela', 100, 1, [['marea', L('Aquí vivían los que dibujaban los mapas de todos los mares.', 'Here lived those who drew the maps of every sea.')]], [['marea', L('Mis mapas… marcan una corriente que no existía antes de la Fractura.', 'My maps… they mark a current that did not exist before the Fracture.')]]),
        P(L('Estanque de los kois', 'Koi pond'), 'animalKoi', 'japones', 100, 1, [['marea', L('Los kois nadan contra la corriente. Son los únicos que no se dejaron arrastrar.', 'The koi swim against the current. They are the only ones that refused to be dragged along.')]], [['vesper', L('Contra la corriente. Como tendré que nadar yo.', 'Against the current. As I will have to swim.')]]),
        P(L('Ballena de la corriente', 'Whale of the current'), 'sunkenCity', 'oleo', 100, 2, [['thalos', L('Llevo siglos tragando fragmentos para que no lleguen al Vacío. Ya no puedo más.', 'For centuries I have swallowed fragments so they would not reach the Void. I can do no more.')]], [['thalos', L('Gracias, pequeño. Lo que no pude detener va hacia Eldoria, donde un dragón guarda un tapiz.', 'Thank you, little one. What I could not stop flows towards Eldoria, where a dragon guards a tapestry.')]]),
        P(L('El trono de coral', 'The coral throne'), 'sunkenCity', 'fantastico', 200, 4, [['marea', L('Restaura el trono de coral y la corriente cambiará de sentido.', 'Restore the coral throne and the current will turn around.')]], [['marea', L('Lo has conseguido. Ahora los fragmentos vuelven a sus mundos… al menos los de aquí.', 'You did it. The fragments are returning to their worlds now… at least the ones from here.')]]),
      ],
      side: [{ id: 'albumWorld', n: 4, t: L('Reúne 4 ilustraciones del Abismo', 'Gather 4 Abyss illustrations') }, { id: 'rotateWorld', t: L('Restaura un puzle del Abismo con piezas giradas', 'Restore an Abyss puzzle with rotated pieces') }],
      secret: { t: L('En el estómago de Thalos, un trozo del sello de la Orden. La otra mitad del que viste en el Santuario. Encajan.', 'In Thalos\'s stomach, a piece of the Order\'s seal. The other half of the one you saw in the Sanctuary. They fit.'), title: 'title:abisal' },
      outro: L('Thalos te lleva a la superficie. En el horizonte, una columna de humo: un dragón está despierto.', 'Thalos carries you to the surface. On the horizon, a column of smoke: a dragon is awake.'),
    },
    {
      id: 'eldoria', name: L('Eldoria', 'Eldoria'), tag: L('Dragones, castillos y caballeros', 'Dragons, castles and knights'),
      pos: [0.84, 0.25], col: '#ffb04a', music: 'eldoria', amb: 'fuego', hero: 'fantasyCastle', chars: ['calder', 'ignar'],
      intro: L('Sir Calder busca su castillo desde hace años. Flota, partido en islas, sobre el reino.', 'Sir Calder has been searching for his castle for years. It floats, split into islands, above the realm.'),
      puzzles: [
        P(L('El castillo del acantilado', 'The cliffside castle'), 'fantasyCastle', 'plano', 100, 0, [['calder', L('¡Alto! ¿Eres el hechicero que partió mi castillo? Ah, no, ese tenía la capa blanca.', 'Halt! Are you the sorcerer who broke my castle? Ah, no, that one had a white cloak.')]], [['calder', L('¡Mis almenas! Te debo una espada, Restaurador.', 'My battlements! I owe you a sword, Restorer.')]]),
        P(L('Islas flotantes', 'Floating isles'), 'fantasyIslands', 'cuento', 100, 1, [['calder', L('Las islas eran los salones del castillo. Ahora las nubes tienen mejores vistas que yo.', 'The islands were the castle\'s halls. Now the clouds have better views than I do.')]], [['calder', L('Con estas islas en su sitio, podremos subir hasta la guarida de Ignar.', 'With these islands back in place, we can climb up to Ignar\'s lair.')]]),
        P(L('El vuelo del dragón', 'Flight of the dragon'), 'fantasyCastle', 'oleo', 100, 2, [['ignar', L('Fuego no quema lo que ya está roto. Por eso me dejaron el tapiz a mí.', 'Fire cannot burn what is already broken. That is why they left the tapestry with me.')]], [['ignar', L('Pocos sobreviven a mi mirada. Tú, en cambio, me has devuelto las alas.', 'Few survive my gaze. You, instead, gave me back my wings.')]]),
        P(L('El tapiz del consejo', 'The council tapestry'), 'archArches', 'renacentista', 200, 2, [['ignar', L('Este tapiz muestra el último consejo de la Orden. Restáuralo y verás la verdad.', 'This tapestry shows the Order\'s last council. Restore it and you will see the truth.')]], [['vesper', L('Aurel, de pie, con el Telar alzado. Yo, a su lado, sujetándole el brazo. Intenté detenerle.', 'Aurel, standing, Loom raised. Me, beside him, holding his arm. I tried to stop him.')]]),
        P(L('La forja de Ignar', 'Ignar\'s forge'), 'fantasyCastle', 'fantastico', 200, 4, [['ignar', L('Restaura mi forja y templaré tu Telar. Lo vas a necesitar donde vas.', 'Restore my forge and I will temper your Loom. You will need it where you are going.')]], [['ignar', L('El Telar arde ahora como el mío. Busca la ciudad de los relojes. Allí se puede volver a aquella noche.', 'Your Loom now burns like mine. Seek the city of clocks. There one can return to that night.')]]),
      ],
      side: [{ id: 'albumWorld', n: 4, t: L('Reúne 4 ilustraciones de Eldoria', 'Gather 4 Eldoria illustrations') }, { id: 'fastFinal', ms: 1800000, t: L('Restaura «La forja de Ignar» en menos de 30 minutos', 'Restore "Ignar\'s forge" in under 30 minutes') }],
      secret: { t: L('Grabado en la hoja de la espada de Calder: «Al Restaurador que se negó: cuando todo esté roto, recuerda que tú también puedes elegir».', 'Engraved on Calder\'s blade: "To the Restorer who refused: when all is broken, remember that you too may choose."'), title: 'title:caballero' },
      outro: L('Sir Calder recupera su castillo. Ignar te ofrece su lomo: «Al este, donde el tiempo se enreda».', 'Sir Calder reclaims his castle. Ignar offers you his back: "East, where time gets tangled."'),
    },
    {
      id: 'cronopolis', name: L('Cronópolis', 'Chronopolis'), tag: L('Dimensiones temporales y civilizaciones perdidas', 'Time dimensions and lost civilisations'),
      pos: [0.64, 0.12], col: '#d4b072', music: 'cronopolis', amb: 'reloj', hero: 'clockwork', chars: ['ada'],
      intro: L('En Cronópolis cada engranaje mueve un siglo. Ada Halden puede llevarte a la noche de la Fractura.', 'In Chronopolis every gear turns a century. Ada Halden can take you back to the night of the Fracture.'),
      puzzles: [
        P(L('La torre del reloj', 'The clock tower'), 'clockwork', 'plano', 100, 0, [['ada', L('Si vamos a viajar al pasado, necesito la torre en hora. Al segundo.', 'If we are travelling to the past, I need the tower on time. To the second.')]], [['ada', L('¡Tic, tac! Perfecto. Bueno, casi perfecto. Lo perfecto es aburrido.', 'Tick, tock! Perfect. Well, almost perfect. Perfect is boring.')]]),
        P(L('Barrio de las horas', 'District of hours'), 'archIso', 'pixel', 100, 1, [['ada', L('Cada casa de este barrio vive en un año distinto. Cuidado al cruzar la calle.', 'Every house in this district lives in a different year. Careful crossing the street.')]], [['vesper', L('Una niña me saluda desde el año 1300 y su abuela desde el 2900.', 'A girl waves at me from the year 1300 and her grandmother from 2900.')]]),
        P(L('Engranajes del ayer', 'Gears of yesterday'), 'clockwork', 'grabado', 200, 1, [['ada', L('Sujétate. Vamos a la noche de la Fractura. No intentes cambiar nada: solo mira.', 'Hold on. We are going to the night of the Fracture. Do not try to change anything: just watch.')]], [['vesper', L('Lo veo. Aurel teje con el Telar y los mundos se deshilachan. Y me veo a mí, gritándole que pare.', 'I see it. Aurel weaves with the Loom and the worlds fray. And I see myself, screaming at him to stop.')]]),
        P(L('El instante roto', 'The broken instant'), 'clockwork', 'oleo', 200, 2, [['ada', L('Ahí está el momento exacto. El Telar de Aurel tocó el tuyo y la onda te borró la memoria.', 'There is the exact moment. Aurel\'s Loom touched yours and the wave erased your memory.')]], [['vesper', L('No dormí mil años por cansancio. Él me apagó para que no le siguiera.', 'I did not sleep a thousand years from weariness. He switched me off so I would not follow.')]]),
        P(L('El corazón de Cronópolis', 'The heart of Chronopolis'), 'clockwork', 'fantastico', 200, 4, [['ada', L('Restaura el gran engranaje y el tiempo volverá a ir en una sola dirección.', 'Restore the great gear and time will run in a single direction again.')]], [['ada', L('Antes de irte: Aurel guardó una sala para las obras que más amaba. La Galería Eterna. Empieza por ahí.', 'Before you go: Aurel kept a hall for the works he loved most. The Eternal Gallery. Start there.')]]),
      ],
      side: [{ id: 'albumWorld', n: 4, t: L('Reúne 4 ilustraciones de Cronópolis', 'Gather 4 Chronopolis illustrations') }, { id: 'timedAny', t: L('Completa un puzle en modo contrarreloj', 'Complete a time-attack puzzle') }],
      secret: { t: L('El diario de Ada, página 12: «Volví a esa noche muchas veces. En todas, Vesper se interpone. En todas, Aurel duda un segundo antes de golpear».', 'Ada\'s journal, page 12: "I went back to that night many times. In every one, Vesper steps in. In every one, Aurel hesitates a second before striking."'), title: 'title:relojero' },
      outro: L('El tiempo fluye recto. Ada abre una puerta que da a un pasillo infinito lleno de marcos vacíos.', 'Time flows straight. Ada opens a door onto an endless corridor full of empty frames.'),
    },
    {
      id: 'galeria', name: L('La Galería Eterna', 'The Eternal Gallery'), tag: L('Museo interdimensional de las grandes obras', 'Interdimensional museum of great works'),
      pos: [0.42, 0.14], col: '#e8dcc0', music: 'galeria', amb: 'museo', hero: 'archArches', chars: ['curador'],
      intro: L('Aquí Aurel guardó las obras que quiso salvar de la Fractura. Las salvó… congelándolas para siempre.', 'Here Aurel kept the works he wished to save from the Fracture. He saved them… by freezing them forever.'),
      puzzles: [
        P(L('Los arcos de la galería', 'The gallery arches'), 'archArches', 'oleo', 100, 0, [['curador', L('Bienvenido. Mi señor Aurel me pidió que nadie tocara nada. Pero mi señor ya no está.', 'Welcome. My lord Aurel asked that no one touch anything. But my lord is gone.')]], [['curador', L('La luz vuelve a entrar. Había olvidado cómo envejece la pintura con la luz. Es hermoso.', 'The light comes in again. I had forgotten how paint ages in the light. It is beautiful.')]]),
        P(L('Paisaje al óleo', 'Landscape in oils'), 'natureMountains', 'impresionismo', 100, 1, [['curador', L('Aurel decía que las pinceladas eran heridas del lienzo. Quería cuadros sin pinceladas.', 'Aurel used to say brushstrokes were the canvas\'s wounds. He wanted paintings without brushstrokes.')]], [['vesper', L('Sin pinceladas no hay cuadro. Solo una superficie lisa.', 'Without brushstrokes there is no painting. Just a smooth surface.')]]),
        P(L('Mosaico del vestíbulo', 'Vestibule mosaic'), 'artMosaic', 'plano', 200, 1, [['curador', L('Un mosaico es una imagen hecha de piezas rotas a propósito. Aurel lo odiaba.', 'A mosaic is an image made from pieces broken on purpose. Aurel hated it.')]], [['curador', L('Quizá por eso usted lo restaura tan bien.', 'Perhaps that is why you restore it so well.')]]),
        P(L('Geometría del sueño', 'Geometry of dreams'), 'surreal', 'realista', 200, 2, [['curador', L('Esta obra la pintó Aurel de joven, antes de obsesionarse con la perfección.', 'Aurel painted this one when he was young, before he became obsessed with perfection.')]], [['vesper', L('Hay una figura pequeña en la escalera. Lleva capa índigo. Soy yo.', 'There is a small figure on the stairs. It wears an indigo cloak. It is me.')]]),
        P(L('La sala del Curador', 'The Curator\'s hall'), 'archRose', 'fantastico', 200, 4, [['curador', L('Restaure la sala principal y le abriré el Museo del Multiverso: las grandes obras de todos los tiempos.', 'Restore the main hall and I will open the Museum of the Multiverse to you: the great works of all time.')]], [['curador', L('El Museo es suyo. Y una cosa más: el camino al Vacío pasa por las estrellas.', 'The Museum is yours. And one more thing: the road to the Void runs through the stars.')]]),
      ],
      side: [{ id: 'museumAny', n: 2, t: L('Restaura 2 obras del Museo', 'Restore 2 Museum works') }, { id: 'albumStyle', n: 5, t: L('Consigue ilustraciones de 5 técnicas artísticas', 'Collect illustrations in 5 art techniques') }],
      secret: { t: L('En el reverso del rosetón, la firma de Aurel y una frase: «Lo que no se rompe no se puede querer del todo. Lo aprendí tarde».', 'On the back of the rose window, Aurel\'s signature and a line: "What never breaks can never be fully loved. I learned that too late."'), title: 'title:curador' },
      outro: L('El Curador se quita la máscara: debajo hay un rostro de porcelana lleno de grietas doradas. Sonríe.', 'The Curator removes his mask: beneath is a porcelain face full of golden cracks. He smiles.'),
    },
    {
      id: 'cosmos', name: L('Cosmos', 'Cosmos'), tag: L('Planetas, nebulosas y mundos extraterrestres', 'Planets, nebulae and alien worlds'),
      pos: [0.24, 0.06], col: '#b88cff', music: 'cosmos', amb: 'espacio', hero: 'spaceNebula', chars: ['solri'],
      intro: L('Las constelaciones son las puntadas más antiguas del tapiz. Sol-Ri sabe leerlas.', 'The constellations are the oldest stitches of the tapestry. Sol-Ri knows how to read them.'),
      puzzles: [
        P(L('Nebulosa del telar', 'Loom nebula'), 'spaceNebula', 'plano', 100, 0, [['solri', L('Bienvenido a bordo. Las estrellas se han movido desde la Fractura. Las tuyas, más que ninguna.', 'Welcome aboard. The stars have moved since the Fracture. Yours more than any.')]], [['solri', L('Esta nebulosa tenía forma de aguja. Ahora vuelve a tenerla.', 'This nebula was shaped like a needle. Now it is again.')]]),
        P(L('Gigante anillado', 'Ringed giant'), 'spacePlanet', 'cartel', 200, 1, [['solri', L('Los anillos de este planeta son fragmentos de mundos que Aurel no pudo usar.', 'This planet\'s rings are fragments of worlds Aurel could not use.')]], [['vesper', L('Mundos descartados por imperfectos. Los devolveré todos.', 'Worlds discarded for being imperfect. I will return them all.')]]),
        P(L('Noche de estrellas fugaces', 'Night of shooting stars'), 'animeStarry', 'acuarela', 200, 1, [['solri', L('Cada estrella fugaz es un recuerdo cayendo hacia el Vacío. Pide un deseo antes de que llegue.', 'Each shooting star is a memory falling towards the Void. Make a wish before it arrives.')]], [['solri', L('¿Qué has pedido? No, no me lo digas. Ya lo sé.', 'What did you wish for? No, don\'t tell me. I already know.')]]),
        P(L('La ballena estelar', 'The star whale'), 'spaceNebula', 'oleo', 200, 2, [['solri', L('La ballena estelar nada entre mundos. Si la restauras, nos llevará hasta el borde.', 'The star whale swims between worlds. If you restore it, it will carry us to the edge.')]], [['solri', L('Ahí está el borde. Más allá, nada. El Vacío.', 'There is the edge. Beyond it, nothing. The Void.')]]),
        P(L('El mapa estelar', 'The star map'), 'spacePlanet', 'fantastico', 500, 4, [['solri', L('El último mapa. Restáuralo y el portal al Vacío se abrirá.', 'The last map. Restore it and the portal to the Void will open.')]], [['solri', L('Buena suerte, Restaurador. Si vuelves, te debo un paseo por los anillos.', 'Good luck, Restorer. If you come back, I owe you a stroll through the rings.')]]),
      ],
      side: [{ id: 'albumWorld', n: 4, t: L('Reúne 4 ilustraciones del Cosmos', 'Gather 4 Cosmos illustrations') }, { id: 'bigAny', n: 500, t: L('Completa un puzle de 500 piezas o más', 'Complete a puzzle of 500 pieces or more') }],
      secret: { t: L('Una constelación nueva aparece en tu honor: una aguja que atraviesa una grieta y la cierra con hilo de oro.', 'A new constellation appears in your honour: a needle piercing a crack and closing it with golden thread.'), title: 'title:navegante' },
      outro: L('El portal al Vacío se abre como una herida. Del otro lado, una voz conocida dice tu nombre.', 'The portal to the Void opens like a wound. On the other side, a familiar voice speaks your name.'),
    },
    {
      id: 'vacio', name: L('El Vacío', 'The Void'), tag: L('El origen de la Gran Fractura', 'Where the Great Fracture began'),
      pos: [0.5, 0.34], col: '#ff7fc8', music: 'vacio', amb: 'vacio', hero: 'voidShards', chars: ['aurel', 'vesper'],
      intro: L('Todos los fragmentos robados flotan aquí, esperando a convertirse en una sola imagen perfecta.', 'Every stolen fragment floats here, waiting to become a single perfect image.'),
      puzzles: [
        P(L('Ecos de Frostheim y Nocturnia', 'Echoes of Frostheim and Nocturnia'), 'voidShards', 'plano', 200, 2, [['aurel', L('Vesper. Sabía que vendrías. Siempre fuiste el más terco de los dos.', 'Vesper. I knew you would come. You were always the more stubborn of us two.')]], [['aurel', L('¿No lo ves? Cada pieza que devuelves vuelve a ser frágil. Vuelve a poder romperse.', 'Can\'t you see? Every piece you return is fragile again. It can break again.')]]),
        P(L('Ecos de Akharet y Sylvaria', 'Echoes of Akharet and Sylvaria'), 'voidShards', 'grabado', 200, 2, [['vesper', L('Que pueda romperse es lo que la hace real, Aurel.', 'That it can break is what makes it real, Aurel.')]], [['aurel', L('Yo solo quería que nada volviera a perderse.', 'I only wanted nothing to be lost again.')]]),
        P(L('Ecos de Neon City y el Abismo', 'Echoes of Neon City and the Abyss'), 'voidShards', 'comic', 200, 3, [['aurel', L('Te apagué para protegerte. Sabía que intentarías deshacerlo.', 'I switched you off to protect you. I knew you would try to undo it.')]], [['vesper', L('Y lo estoy deshaciendo. Pieza a pieza.', 'And I am undoing it. Piece by piece.')]]),
        P(L('Ecos de Eldoria y Cronópolis', 'Echoes of Eldoria and Chronopolis'), 'voidShards', 'oleo', 500, 3, [['aurel', L('Si devuelves todo, la Primera Imagen desaparecerá. Y yo con ella: soy lo único que la sostiene.', 'If you return everything, the First Image will vanish. And I with it: I am all that holds it together.')]], [['vesper', L('Entonces te devolveré a ti también. Con grietas. Como a todos.', 'Then I will return you too. Cracks and all. Like everyone else.')]]),
        P(L('La Primera Imagen', 'The First Image'), 'voidShards', 'fantastico', 500, 5, [['aurel', L('Hazlo, hermano de juramento. Une los mundos… por separado.', 'Do it, oath-brother. Join the worlds… apart.')]], [['aurel', L('Las costuras se ven. Son doradas. Nunca imaginé que lo roto pudiera ser tan bonito.', 'The seams show. They are golden. I never imagined broken things could be so beautiful.')]]),
      ],
      side: [{ id: 'albumWorld', n: 4, t: L('Reúne 4 ilustraciones del Vacío', 'Gather 4 Void illustrations') }, { id: 'allWorlds', t: L('Restaura los once mundos anteriores', 'Restore the eleven previous worlds') }],
      secret: { t: L('Cuando todo termina, en tu mano queda un fragmento que no encaja en ningún mundo. Tiene dibujada una puerta que aún no existe.', 'When it is all over, a fragment remains in your hand that fits no world. It bears a door that does not exist yet.'), title: 'title:legendario' },
      outro: L('La Primera Imagen se deshace en mil mundos, cada uno en su sitio. Aurel, ahora un eco con costuras doradas, te acompaña de vuelta al Santuario.', 'The First Image dissolves into a thousand worlds, each in its place. Aurel, now an echo with golden seams, walks back with you to the Sanctuary.'),
    },
  ];
  W.forEach((w, i) => { w.index = i; w.puzzles.forEach((p, k) => { p.id = w.id + ':' + k; p.world = w.id; p.k = k; p.final = k === w.puzzles.length - 1; p.seed = NX.hash('campaign:' + p.id) % 1000000; }); });
  /* ---------- mundos de evento ----------
     Cada evento de temporada es un mundo temporal: aparece como isla en el mapa mientras dura, con su
     anfitrión, su historia, su peculiaridad y su recompensa exclusiva. Lo ganado se queda al terminar. */
  CHARS.klaus = { name: L('Maese Klaus', 'Master Klaus'), role: L('Juguetero del Solsticio', 'Toymaker of the Solstice'), p: { motif: 'beard', hair: '#f4f0e8', garb: '#8a1f2a', skin: '#e0a88a', accent: '#f3dca4', bg: '#3a1418' } };
  CHARS.lin = { name: L('Lin la Farolera', 'Lin the Lanternmaker'), role: L('Guardiana de los Faroles', 'Keeper of the Lanterns'), p: { motif: 'hood', hair: '#1c1412', garb: '#b3261e', skin: '#e8b98f', accent: '#ffb35c', bg: '#2a0f12' } };
  const EP = (ref, title, n, rar, pre, post) => ({ ref, title, n, rar, pre, post, gen: 'winterVillage', fx: 'plano' });
  const EVW = [
    {
      id: 'ev-navidad', event: 'navidad', name: L('Invierno del Nexo', 'Nexus Winter'), tag: L('Evento de temporada', 'Seasonal event'),
      col: '#ff8a8a', music: 'navidad', amb: 'viento', hero: 'a:navidad-aldea.jpg', isleImg: 'assets/art/isla-navidad.webp', chars: ['klaus', 'vesper'], index: -1,
      intro: L('Una nevada que no viene de ningún mundo cubre el Nexo. Bajo la nieve, alguien ha escondido siete recuerdos de invierno.', 'A snowfall from no world at all covers the Nexus. Beneath the snow, someone has hidden seven winter memories.'),
      puzzles: [
        EP('a:navidad-capilla.jpg', L('La capilla del bosque', 'The forest chapel'), 100, 0,
          [['klaus', L('¡Un Restaurador, en plena nevada! Soy Klaus. Cada invierno guardo los recuerdos de estas fiestas… pero este año la Fractura me los ha roto.', 'A Restorer, in the middle of a snowfall! I am Klaus. Every winter I keep the memories of these holidays… but this year the Fracture broke them.')], ['klaus', L('Empieza por la capilla. Ahí se encendía la primera vela.', 'Start with the chapel. That is where the first candle was lit.')]],
          [['klaus', L('¡Ahí está la vela! Ya huele a cera y a pino.', 'There is the candle! It smells of wax and pine again.')]]),
        EP('a:navidad-panaderia.jpg', L('La panadería de Navidad', 'The Christmas bakery'), 200, 1,
          [['klaus', L('Sin la panadería no hay invierno que valga. Los panaderos aún no recuerdan sus recetas.', 'Without the bakery there is no winter worth the name. The bakers still cannot remember their recipes.')]],
          [['vesper', L('Huele a canela. Hacía siglos que no olía a nada.', 'It smells of cinnamon. I have not smelled anything in centuries.')]]),
        EP('a:navidad-cabana.jpg', L('Navidad en la cabaña nevada', 'Christmas in the snowy cabin'), 400, 2,
          [['klaus', L('Mi cabaña. Ahí dentro nieva hasta en los cajones: sacude bien cada pieza tapada.', 'My cabin. It snows even inside the drawers in there: shake every covered piece well.')]],
          [['klaus', L('El fuego vuelve a crepitar. Siéntate un momento, Restaurador.', 'The fire crackles again. Sit for a moment, Restorer.')]]),
        EP('a:navidad-aldea.jpg', L('Aldea alpina en Nochebuena', 'Alpine village on Christmas Eve'), 400, 2,
          [['klaus', L('La aldea entera se quedó a oscuras a mitad de la cena. Devuélvele sus luces.', 'The whole village went dark in the middle of dinner. Give it back its lights.')]],
          [['klaus', L('¿Oyes? Están cantando otra vez.', 'Do you hear that? They are singing again.')]]),
        EP('a:navidad-mercado.jpg', L('Mercado de invierno del castillo', 'Winter market by the castle'), 600, 3,
          [['klaus', L('El mercado junto al castillo. Mis mejores juguetes se vendían aquí… y alguien los ha estado comprando todos.', 'The market by the castle. My best toys were sold here… and someone has been buying them all.')]],
          [['vesper', L('En un puesto hay un recibo firmado con una sola letra: A.', 'One stall has a receipt signed with a single letter: A.')], ['klaus', L('¿Aurel? No puede ser. Él adoraba estas fiestas.', 'Aurel? It cannot be. He loved these holidays.')]]),
        EP('a:navidad-taller.jpg', L('El taller de juguetes', 'The toy workshop'), 600, 3,
          [['klaus', L('Mi taller. Si lo restauras, podré terminar el último regalo del año.', 'My workshop. If you restore it, I can finish the last gift of the year.')]],
          [['klaus', L('Listo. Es para ti, pero aún no. Falta una cosa.', 'Done. It is for you, but not yet. One thing is missing.')]]),
        EP('a:navidad-natividad.jpg', L('La primera Nochebuena', 'The first Christmas Eve'), 1000, 4,
          [['klaus', L('El recuerdo más antiguo de todos. De él nacen los demás. Restáuralo y el invierno volverá a cada mundo.', 'The oldest memory of all. Every other one is born from it. Restore it and winter will return to every world.')]],
          [['klaus', L('Feliz invierno, Restaurador. Toma: te he cosido una capa con hilo de nieve. Que nunca se te olvide este lugar.', 'Happy winter, Restorer. Here: I sewed you a cloak with snow thread. May you never forget this place.')]]),
      ],
      side: [{ id: 'albumEvent', n: 5, t: L('Reúne 5 ilustraciones de invierno en tu álbum', 'Collect 5 winter illustrations in your album') }, { id: 'rotateWorld', t: L('Restaura un puzle del evento con piezas giradas', 'Restore an event puzzle with rotated pieces') }],
      secret: { t: L('Bajo el árbol de la plaza, una caja sin abrir con una etiqueta: «Para Vesper. De A.». Dentro solo hay un hilo dorado.', 'Under the tree in the square, an unopened box with a tag: “For Vesper. From A.” Inside there is only a golden thread.'), title: 'title:farolero' },
      outro: L('La nieve deja de caer. En cada mundo, alguien enciende una vela sin saber por qué.', 'The snow stops falling. In every world, someone lights a candle without knowing why.'),
      reward: { shards: 200, coins: 400, packs: { temporada: 2 }, title: 'title:solsticio' },
    },
    {
      id: 'ev-faroles', event: 'faroles', name: L('Festival de los Faroles', 'Festival of Lanterns'), tag: L('Evento de temporada', 'Seasonal event'),
      col: '#ffb35c', music: 'faroles', amb: 'viento', hero: 'a:faroles-rio.jpg', isleImg: 'assets/art/isla-faroles.webp', chars: ['lin', 'vesper'], index: -1,
      intro: L('En el primer cielo del año flotan miles de faroles. Cada uno guarda un deseo… y la Fractura ha empezado a soltarlos.', 'Thousands of lanterns float in the first sky of the year. Each one holds a wish… and the Fracture has started to cut them loose.'),
      puzzles: [
        EP('a:faroles-rio.jpg', L('El río de los deseos', 'The river of wishes'), 100, 0,
          [['lin', L('¡Bienvenido al festival, Restaurador! Soy Lin. Cada farol que ves lleva un deseo escrito dentro… o los llevaba.', 'Welcome to the festival, Restorer! I am Lin. Every lantern you see carries a wish written inside… or it used to.')], ['lin', L('Empieza por el río: ahí se sueltan los primeros faroles del año.', 'Start with the river: that is where the year’s first lanterns are released.')]],
          [['lin', L('Mira cómo flotan otra vez. Uno de esos deseos era el mío.', 'Look at them float again. One of those wishes was mine.')]]),
        EP('a:faroles-puente.jpg', L('El puente de los mil faroles', 'The bridge of a thousand lanterns'), 200, 1,
          [['lin', L('El puente se ha quedado a oscuras. Sin él, nadie puede cruzar al mercado.', 'The bridge has gone dark. Without it, no one can cross to the market.')]],
          [['vesper', L('Hay farolillos que tiran de las piezas hacia arriba. Como si quisieran irse.', 'Some lanterns pull pieces upwards. As if they wanted to leave.')]]),
        EP('a:faroles-mercado.jpg', L('El mercado nocturno', 'The night market'), 400, 2,
          [['lin', L('En el mercado se venden deseos de papel. Este año alguien los ha comprado todos antes del amanecer.', 'Paper wishes are sold at the market. This year someone bought them all before dawn.')]],
          [['lin', L('El mercader dice que pagó con un hilo dorado. ¿Te suena de algo?', 'The merchant says he paid with a golden thread. Does that ring a bell?')], ['vesper', L('…Demasiado.', '…Too much.')]]),
        EP('a:faroles-barcas.jpg', L('Barcas de luz', 'Boats of light'), 400, 2,
          [['lin', L('Las barcas llevan los faroles río abajo, hasta el mar. Si se pierden, los deseos no llegan.', 'The boats carry the lanterns downriver, to the sea. If they get lost, the wishes never arrive.')]],
          [['lin', L('Ya navegan. Escucha: el agua también canta esta noche.', 'They are sailing. Listen: the water sings tonight too.')]]),
        EP('a:faroles-taller.jpg', L('El taller de la farolera', 'The lanternmaker’s workshop'), 600, 3,
          [['lin', L('Mi taller. Aquí doblo el papel y enciendo cada mecha. Cuidado con los faroles que suben: toca el farol y la pieza bajará.', 'My workshop. Here I fold the paper and light every wick. Mind the rising lanterns: tap the lantern and the piece will come down.')]],
          [['lin', L('Te he guardado uno. Escribe tu deseo cuando termines.', 'I saved one for you. Write your wish when you are done.')]]),
        EP('a:faroles-templo.jpg', L('El templo de la colina', 'The temple on the hill'), 600, 3,
          [['lin', L('Desde el templo se ve todo el festival. Dicen que alguien con capa dorada lo visita cada noche.', 'From the temple you can see the whole festival. They say someone in a golden cloak visits it every night.')]],
          [['vesper', L('En el altar hay una carta sin abrir. «Para Vesper».', 'On the altar there is an unopened letter. “For Vesper.”')], ['lin', L('Guárdala. Las cartas del festival solo se leen bajo el último farol.', 'Keep it. Festival letters are only read under the last lantern.')]]),
        EP('a:faroles-cielo.jpg', L('El cielo de los mil deseos', 'The sky of a thousand wishes'), 1000, 4,
          [['lin', L('El último recuerdo: el cielo entero lleno de faroles. Restáuralo y todos los deseos del año volverán a volar.', 'The last memory: the whole sky full of lanterns. Restore it and every wish of the year will fly again.')]],
          [['lin', L('Lo conseguiste. Toma: una capa tejida con papel de farol. Brilla un poco por dentro, como tú.', 'You did it. Here: a cloak woven from lantern paper. It glows a little on the inside, like you.')]]),
      ],
      side: [{ id: 'albumEvent', n: 5, t: L('Reúne 5 ilustraciones del festival en tu álbum', 'Collect 5 festival illustrations in your album') }, { id: 'rotateWorld', t: L('Restaura un puzle del evento con piezas giradas', 'Restore an event puzzle with rotated pieces') }],
      secret: { t: L('Bajo el último farol, la carta se abre sola: «Vuelve al Vacío cuando quieras saber quién soy. — A.»', 'Under the last lantern, the letter opens by itself: “Return to the Void whenever you want to know who I am. — A.”'), title: 'title:deseo' },
      outro: L('El cielo se llena de luz. En cada mundo, alguien levanta la vista y, sin saber por qué, pide un deseo.', 'The sky fills with light. In every world, someone looks up and, without knowing why, makes a wish.'),
      reward: { shards: 200, coins: 400, packs: { temporada: 2 }, title: 'title:faroles' },
    },
  ];
  EVW.forEach((w) => w.puzzles.forEach((p, k) => { p.id = w.id + ':' + k; p.world = w.id; p.k = k; p.final = k === w.puzzles.length - 1; p.seed = NX.hash('event:' + p.id) % 1000000; }));
  NX.WORLDS = W; NX.CHARS = CHARS; NX.PROLOGUE = PROLOGUE; NX.EPILOGUE = EPILOGUE; NX.EVENT_WORLDS = EVW;
  NX.world = (id) => W.find((w) => w.id === id) || EVW.find((w) => w.id === id);
  NX.eventWorld = (ev) => EVW.find((w) => w.event === ev) || null;
})();
