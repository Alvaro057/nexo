# Documentación técnica · NEXO · The Multiverse Restorer

## Arquitectura
JavaScript sin dependencias ni compilación, organizado en módulos que cuelgan de un espacio de nombres global `NX`. El orden de carga está en `index.html`.

| Módulo | Responsabilidad |
|---|---|
| `core/util.js` | RNG con semilla, hash, ruido, `LS` (localStorage seguro), `IDB` (IndexedDB para imágenes propias), fechas, formato |
| `core/i18n.js` | `NX.t(clave, vars)` para la interfaz y `NX.L({es,en})` para contenidos |
| `core/audio.js` | Web Audio: buses de música/efectos/ambiente, banda sonora sintetizada: cada mundo tiene su partitura (escala, compás, tempo, progresión, melodía escrita, acompañamiento y percusión propios, con instrumentos sintetizados: arpa, laúd, clave, celesta, caja de música, marimba, kalimba, piano, cuerdas, coro, órgano, flauta, ney, trompa, violín, sintetizadores, taiko, darbuka…). Las cinemáticas usan temas propios (`prologo`, `epilogo`) o la versión orquestal del mundo (`cine:<mundo>`) y al terminar devuelven la música anterior. Volumen igualado por tema (tabla `VOL`, medida por RMS) |
| `engine/shapes.js`, `engine/engine.js` | Motor de puzles (ver abajo) |
| `art/brand.js` | Logotipo, iconos, Vesper (4 etapas, 9 aspectos, 5 accesorios, 6 auras), retratos, sobres, dorso de carta |
| `art/scenes.js`, `art/worlds-art.js`, `art/styles.js` | 41 generadores procedurales (modo infinito, eventos) y filtros de estilo (pixel art, cómic…) |
| `data/worlds.js` | 12 mundos, 20 personajes, prólogo/epílogo, 60 puzles con diálogos, misiones y secretos |
| `data/museum.js` | 14 obras con fichas ES/EN |
| `data/catalog.js` | Catálogo de 189 cartas construido de `library.json` + museo + fotos + variantes con técnica; asignación de imágenes a la campaña; eventos por fechas; carga y recorte de imágenes |
| `game/profile.js` | Perfil: XP (`90·(L−1)^1,6`), 8 rangos, monedas, fragmentos, polvo, cartas, campaña, museo, logros (34), misiones diarias/semanales con semilla, rachas, cosméticos, historial |
| `game/packs.js` | 8 sobres, sorteo, garantías, duplicados y fabricación |
| `game/play.js` | Controlador de partida: configuración (cuadrícula según aspecto), modificadores, HUD, guardado, reloj, tutorial, recompensas, verificación |
| `net/backend.js` | Adaptadores `platform` / `supabase` / `local` con la misma interfaz |
| `net/mp.js` | Salas cooperativas y competitivas, presencia, espectador, chat |
| `ui/shell.js` | Capa de videojuego: pantalla de título, fondo animado persistente, HUD (nivel, XP, monedas con contador animado, sobres, ajustes), transición con esquirlas, aparición escalonada, monedas que vuelan al contador, subida de nivel a pantalla completa, notificaciones de logro, navegación con flechas y mando (Gamepad API: cruceta/stick, A, B, Start) |
| `ui/*` | Navegación, pantallas, cinemáticas y diálogos |

## Motor de puzles
- Cada pieza pertenece a un **grupo** con transformación `(x, y, rot∈{0,90,180,270})` del «marco resuelto» al mundo. Dos grupos encajan si son vecinos, tienen la misma rotación y sus orígenes distan menos de `0,27·s`.
- Un grupo en `(0,0)` sin rotación está en su sitio y se fija.
- Las piezas se pre-renderizan una vez (sprite con bisel + sombra a media resolución); con zoom lejano se usan sprites reducidos (LOD) y se omite lo que queda fuera de la vista. Medido: 1000 piezas cargan en ~1 s y se dibujan en 2–4 ms por fotograma (Chrome escritorio).
- Puzles enormes (modo libre hasta 6000 piezas; campaña y multijugador siguen hasta 1000): desde 1200 piezas el motor guarda dos capas. Una con las piezas quietas en coordenadas de pantalla, que se rehace solo si cambia la cámara o una pieza quieta. Y otra de toda la mesa en coordenadas del mundo (máx. 3072 px), que se usa con la vista alejada, así que desplazar y hacer zoom es pintar una imagen. En cada fotograma solo se repintan las piezas en movimiento. Medido en Chrome sin GPU: 6000 piezas cargan en ~3–4 s y el fotograma tarda <1 ms, arrastrando o moviendo la cámara. Coger o soltar una pieza rehace la capa (un fotograma de ~45 ms sin GPU). Las piezas bajan a 34–40 px de textura para no pasar de ~150 MB de memoria.
- **Nunca** se mueve una pieza sin acción del jugador: al soltarla se queda en ese punto; las bandejas solo reciben piezas que el jugador suelta encima o mediante «Clasificar por color».
- Modificadores: rotación (piezas iniciales giradas), sin referencia (sin imagen guía ni imagen tenue), contrarreloj, visibilidad reducida (máscara radial alrededor del puntero) y sin ayudas.
- Multijugador: las acciones se describen como `[grupo, x, y, rot]` + fusiones; las piezas que otro jugador arrastra se pintan en su posición remota sin tocar el estado real.

## Progresión y economía
- XP por puzle: `(15 + piezas·2,1) × multiplicadores` (rotación ×1,25, sin referencia ×1,2, contrarreloj ×1,1, niebla ×1,4, sin ayudas ×1,15; zen ×0,9). Monedas: `(10 + piezas·0,55) × multiplicadores`.
- Una recompensa por partida (identificador de partida), para que repetir la pantalla final no dé más premios.
- Sobres: probabilidades por carta publicadas en la pantalla de Sobres. Garantías: épica o mejor ≤ 10 sobres; legendaria o mejor ≤ 40. Duplicados → polvo `[5,10,25,60,150,400]`; fabricar cuesta `[40,80,200,500,1200,3000]`. Las cartas que no tienes pesan el doble dentro de su rareza. Prueba estadística de 4000 sobres en el informe de pruebas.

## Servicios
Selección automática en `backend.init()`:
1. `config.js` con `supabaseUrl` y `supabaseKey` y fuera de claude.ai → **Supabase**.
2. `window.claude` presente → **plataforma de artefactos** (`db`, `room`, `user`).
3. En otro caso → **local**.

### Plataforma de artefactos (claude.ai)
- Progreso privado en `data/users/<id>/state/profile`.
- Rutas públicas con reglas «cada uno escribe lo suyo»: `scores/{self}`, `pub/{self}` (tarjeta de perfil y lista de seguidos), `outbox/{self}` (invitaciones enviadas), `reports/{self}` (denuncias, legibles solo por propietario/editores).
- Salas: documento `rooms/<código>` (configuración, estado del tablero, salida, resultados) + sala en tiempo real `nx-<código>` (tema `nx`, abierto a Colaboradores).

### Supabase
- Tablas con RLS: `profiles`, `progress`, `runs`, `leaderboard`, `rooms`, `room_messages`, `reports`, `friendships`, `invites`; vistas `board_all`, `board_week`, `board_daily` (`security_invoker`).
- Disparadores: `rooms_guard` (solo el anfitrión cambia puzle/salida; nadie escribe resultados desde el cliente), `rooms_rate` (20 salas/hora), `moderate_message` (limpieza, enlaces, lista de palabras, 5 mensajes/10 s).
- **Partidas verificadas**: `run-start` guarda la hora del servidor y devuelve un token de un solo uso (en la tabla solo su SHA-256). `run-finish` comprueba token y usuario, mide el tiempo real, exige el mínimo humano (`max(4 s, piezas·350 ms)`), que el tiempo declarado no supere el real y un número mínimo de movimientos. Solo entonces suma puntos en `leaderboard` (general, semana y día) y, en carreras, escribe el resultado en la sala. La clave `service_role` solo existe en el servidor.
- Tiempo real: canal `room:<código>` (broadcast + presencia) y cambios de `rooms` y `room_messages`.

## Accesibilidad
Navegación por teclado (Tab, Intro, Escape, atajos en partida), foco visible, `aria-label` en controles, textos de estado con `aria-live`, alto contraste, movimiento reducido (también respeta `prefers-reduced-motion`), escala de texto y tema claro.

## Mesas de juego

`js/engine/tables.js` genera las 10 mesas por código, sin imágenes: madera en tablones (vetas, poros y juntas), fieltro, lino tejido, pizarra, baldosa de terracota, mármol con vetas, cuero granulado (celdas de Worley), terciopelo y tapete astral. Cada textura es periódica: usa ruido de valor con una rejilla que se repite y un hash entero por punto. Se genera a 512 px CSS por la densidad real de la pantalla (hasta 1024 px) y se guarda en caché. El motor añade encima una luz de lámpara y un viñeteado propios de cada mesa. Las miniaturas de la tienda y de la personalización salen del mismo generador.

## Peculiaridades de cada mundo

`js/engine/mechanics.js` añade a cada mundo de la campaña una mecánica ligada a su temática. Se juega en cualquier dificultad, pero solo en la campaña de un jugador; nunca en multijugador ni como espectador. Su estado (hielo, hojas) se guarda con la partida.

| Mundo | Mecánica |
|---|---|
| Santuario | Destellos: brillan dos piezas que encajan |
| Frostheim | Hielo: piezas congeladas, tres toques para liberarlas |
| Nocturnia | Apagón: luz de farol que parpadea y casi se apaga |
| Akharet | Tormenta de arena: una ráfaga arrastra las piezas sueltas |
| Sylvaria | Hojarasca: piezas tapadas por hojas hasta levantarlas |
| Neon City | Interferencia: la imagen falla unos segundos |
| Abismo | Corriente: las piezas sueltas se mueven en remolino |
| Eldoria | Aliento del dragón: una franja de piezas sale chamuscada |
| Cronópolis | Ecos del pasado: la imagen completa aparece un instante |
| La Galería Eterna | Sin color: piezas en gris hasta unirse |
| Cosmos | Ingravidez: las piezas lanzadas siguen flotando |
| El Vacío | Cada puzle junta las mecánicas de los dos mundos que muestra su imagen (hielo + apagón, arena + hojarasca, interferencia + corriente, dragón + ecos). El final añade sin color, corriente y destellos |


### Cartas de la campaña y sobres
Hay dos tipos de cartas de campaña (`NX.catalog.isCampaign`):
- **Ilustraciones de la historia** (`story`): las `a:mundo-*`, colecciones `w:<mundo>`. Se ganan restaurando su fragmento.
- **Inspiraciones reales** (`insp`) de cada mundo, colecciones `i:<mundo>`. Se reparten entre sus cinco fragmentos (`inspFor(mundo, k)`) y se regalan al restaurarlos. Las partidas anteriores las reciben al cargar (`syncCampaignCards`).

Ninguna de las dos entra en sobres ni se fabrica con polvo.

El antiguo «Sobre de los Mundos» (clave interna `mundos`, para no romper partidas guardadas) es ahora el **Sobre de Obras Maestras**: 4 cartas del museo, con al menos una rara.

### Obras maestras del museo
El museo tiene 65 obras: 14 originales y 51 famosas añadidas, de Wikimedia Commons (dominio público) y del Met Open Access (CC0). Las fuentes están en `assets/museum/sources.json` y `LICENSES.md`. Están repartidas en 17 salas de unas 4 obras; solo la Sala de la luz se abre al restaurar la Galería Eterna.

### Habilidades contra las peculiaridades
`NX.MECH.SKILLS` define una habilidad por mecánica, con precio en monedas del juego. Cada mecánica expone `power()`, que devuelve `false` si en ese momento no hay nada que contrarrestar; entonces no se gasta la carga.

| Mecánica | Habilidad | Efecto |
|---|---|---|
| Destellos | Llamada del Nexo | un destello inmediato |
| Hielo | Antorcha | derrite todo el hielo |
| Apagón | Bengala | luz total 30 s |
| Arena | Ancla | sin tormentas 2 min |
| Hojarasca | Soplo de viento | quita todas las hojas |
| Interferencia | Filtro de señal | sin interferencias 2 min |
| Corriente | Calma | corriente parada 90 s |
| Dragón | Escudo ignífugo | limpia lo chamuscado y protege 2 min |
| Ecos | Detener el tiempo | imagen completa 9 s |
| Sin color | Pincel | color 40 s |
| Ingravidez | Gravedad | frena lo que flota y anula la ingravidez 90 s |

Las cargas se compran en la pantalla del mundo o en la partida (botón bajo el título: «comprar y usar»). Se guardan en `profile.skills`. Solo existen en campaña de un jugador, igual que las mecánicas.

### Sobres (diseño)
Cada sobre tiene un solo propósito. Las claves internas no cambian, para no romper los sobres guardados.

**Por tema** (monedas):

| Sobre | Clave | Contenido |
|---|---|---|
| Básico | `restaurador` | de todo |
| Obras Maestras | `mundos` | cuadros del museo, 1 rara+ |
| Estilos | `artistico` | ilustraciones de las colecciones de estilo |
| Fotografía | `historico` | fotos históricas `p:` |

**Por rareza** (fragmentos, cualquier tema):

| Sobre | Clave | Garantía |
|---|---|---|
| Épico | `epico` | todas raras+, 1 épica |
| Legendario | `legendario` | 1 legendaria o mítica |

**Especiales:**
- **Evento** (`temporada`): solo se vende durante un evento.
- **Sorpresa** (`misterioso`): solo cartas nuevas; no se vende.

La tienda muestra de cada sobre qué contiene, cuántas cartas trae, su garantía y cuántas cartas de su contenido tienes ya (`NX.packs.poolOf`).

### Tienda del día (aspectos)
Aspectos, auras y accesorios tienen rareza, de común (0) a mítica (5), con los colores de las cartas. Su precio en monedas depende de la rareza: `SHOP_PRICE` = 300, 500, 900, 1500, 2400 y 4000.

`profile.dailyShop(fecha)` elige cada día, con una semilla según la fecha local:
- 2 destacados: un aspecto épico o mejor y otro artículo raro o mejor;
- 6 diarios: al menos 3 aspectos.

La selección es la misma para todos los jugadores ese día y se renueva a medianoche. `buy()` solo acepta lo que está hoy a la venta (`forSale`). Las mesas, los efectos y los sonidos siguen siempre a la venta, y los aspectos de los mundos son exclusivos de la campaña.

Los retratos pintados se registran en `NX.brand.SKIN_IMG`. Hasta que lleguen, el aspecto se dibuja con el Vesper vectorial.

### Eventos de temporada
Solo se muestra el evento activo (`NX.catalog.activeEvent()`):
- **Menú:** un aviso con su imagen.
- **Desafíos:** una sección con todos sus puzles en miniatura, el tamaño a elegir, tu progreso y una cuenta atrás hasta `eventEnds()`. Los demás eventos aparecen solo como una línea de «próximos eventos».
- **Álbum:** muestra la colección del evento activo y las de eventos pasados de los que ya tienes alguna carta.
- **Tienda:** el Sobre de Evento solo se vende mientras dura.

Cada evento puede tener ilustraciones propias en `C.EVENT_ART`. Navidad tiene 7, como cartas `a:navidad-*.jpg`, además de las 4 litografías de Currier & Ives. Montar un puzle de evento regala su carta, más 15 fragmentos la primera vez.
