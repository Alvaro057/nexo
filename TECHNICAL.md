
## Mundos de evento

Cada evento de temporada es un mundo temporal (`NX.EVENT_WORLDS` en `js/data/worlds.js`). Tiene la misma forma que un mundo de campaña: anfitrión, puzles con diálogos antes y después, peculiaridad, misiones, secreto y recompensa final propia (`reward`). Va aparte de la campaña: no sale en el mapa; se entra desde el banner del menú o desde Desafíos, y «Volver» lleva al menú. Su isla pintada (`isleImg`) se ve en la cabecera del mundo y en el banner. El progreso se guarda en `P.campaign['ev-<evento>']` con una marca de temporada (`season`), así que se reinicia cada año, pero las cartas, la skin y los títulos ganados se conservan. Los mundos de evento no cuentan para la etapa de Vesper ni para los logros de mundos restaurados. Al completarlos, los puzles cuentan como modo `event`.

## Pantalla de resultado y compartir

Al completar un puzle aparece una pantalla de celebración. La ilustración sale enmarcada, con un brillo. Las recompensas van apareciendo una a una y sus números cuentan hacia arriba. La barra de nivel se rellena y, si la carta es nueva, se da la vuelta. El botón Compartir (`G.share`) dibuja en un canvas una imagen vertical de 1080 × 1350 con:

- la ilustración;
- el mundo;
- el título, las piezas y el tiempo;
- el nombre del jugador;
- el enlace a la web publicada (`NX.PUBLIC_URL`).

Si el navegador lo permite, la comparte con Web Share. Si no, la descarga y copia al portapapeles un texto con el enlace.

## Móvil

- **Reparto de piezas:** en pantalla vertical las piezas se reparten en franjas encima y debajo del marco (`_spots`). Así la mesa es tan ancha como el marco y las piezas se ven el doble de grandes.
- **Tocar:** un toque cerca de una pieza pequeña la coge, con un margen de 16 px. Un doble toque en la mesa vacía acerca la vista a ese punto, y otro doble toque vuelve a ver toda la mesa (`zoomToggle`).
- **Barra de herramientas:** muestra cuatro botones y un botón «más».
- **Bandeja:** si está vacía, empieza plegada.

## Primeros minutos

- **Partida nueva:** «Nueva partida» lleva del prólogo directamente al Santuario.
- **Menú progresivo:** Modo libre, Desafíos, Colecciones, Tienda y Personalización se abren al completar el primer puzle, y la Galería al completar dos. El multijugador está abierto desde el principio. Lo que se acaba de abrir lleva la etiqueta «Nuevo» hasta que se visita.

## Diálogos

`NX.story.dialogue` muestra al personaje que habla de medio cuerpo desde el borde inferior, con su retrato `pj-*.webp`. El corte del busto queda oculto tras el cuadro de texto. Los demás personajes de la escena se quedan en penumbra, y el nombre aparece en una placa con el color del personaje.

Al llegar a un mundo desde otra pantalla, su personaje te saluda con la frase que toca según el avance. Solo habla cuando tiene algo nuevo que decir: si ya te contó esa parte (al saludarte o al empezar el puzle), al volver no sale otra vez en grande (`campaign[mundo].heard`). Se desactiva con `settings.worldTalk = false`.

## App instalable

La web incluye `manifest.webmanifest` (iconos en `assets/icon-*.png`) y `sw.js`:

- **Código y página:** se piden primero a la red y, sin conexión, se usa la copia guardada.
- **Imágenes y fuentes:** se usa primero la copia guardada y se guardan al usarlas.

En cada publicación hay que cambiar `VERSION` en `sw.js` para renovar la caché de imágenes. El service worker solo se registra en la web publicada (https, fuera de claude.ai y fuera de un marco). El menú muestra «Instalar app» cuando el navegador ofrece instalarla, y en iPhone o iPad explica cómo añadirla a la pantalla de inicio.

## Peculiaridades (revisión)

| Mundo | Mecánica | Habilidad |
|---|---|---|
| Santuario | Destellos (ayuda; se espacia en los últimos puzles) | Llamada del Nexo |
| Frostheim | Hielo: 3 toques | Antorcha |
| Nocturnia | Apagón + Espejos: piezas reflejadas que se enderezan con un toque | Bengala · Reflejo |
| Akharet | Tormenta de arena | Ancla |
| Sylvaria | Enredaderas: lianas atan pares de piezas que no van juntas; un toque corta la liana | Hoz |
| Neon City | Hologramas: piezas falsas que parpadean; al tocarlas se deshacen (`tapEmpty`) | Escáner |
| Abismo | Corriente | Calma |
| Eldoria | Aliento del dragón | Escudo ignífugo |
| Cronópolis | Bucle temporal: piezas en sepia, de otra época, hasta unirlas a una vecina | Reloj maestro |
| La Galería Eterna | Sin color | Pincel |
| Cosmos | Ingravidez | Gravedad |
| El Vacío | Hielo + Apagón · Arena + Enredaderas · Hologramas + Corriente · Dragón + Bucle · Sin color + Espejos + Destellos | las de cada una |
| Evento de invierno | Nevada | Brasero |

La intensidad sube con el número del puzle dentro del mundo (`lvl(e)` = puzle / 4): más piezas afectadas, tormentas y dragones más frecuentes, menos luz, corriente más rápida. Las mecánicas que marcan piezas afectan siempre al menos a 2. Hojarasca, Interferencia y Ecos siguen en el código pero ya no las usa ningún mundo.

## Tienda, inventario y progresión

- **Tienda.** Tiene estas pestañas: Tienda del día (aspectos y auras que rotan), Sobres, Mesas (16), Marcos de perfil (5 de compra más los que se ganan jugando) y Efectos y sonidos (9 efectos y 2 sonidos). Cada efecto de encaje se muestra con una animación (`ui.fxPreview`) en la que dos piezas encajan en bucle.
- **Inventario** (antes Personalización). Solo muestra lo que ya tienes, con un contador «X / Y» y un enlace a la pestaña de la tienda que corresponde. Los accesorios y los fondos del prototipo se han eliminado, y a los perfiles guardados se les limpian al cargar.
- **Foto de perfil** (`ui.avatar`). Es el retrato pintado del aspecto que tiene equipado cada jugador, con el color de su marco. Se usa en el HUD, en la lista de amigos y en la lista de jugadores de una sala. Viaja en la tarjeta pública (`skin`, `frame`) y en la presencia de la sala (`sk`, `fr`).
- **Progresión.** Las recompensas crecen con la raíz del número de piezas: experiencia = 15 + 18·√n y monedas = 10 + 6·√n. La curva de niveles es `120·(L−1)^1.85`, así que el nivel 60 (Restaurador legendario) pide unos 226 000 de experiencia.
- **Puzles de la campaña.** Solo se juegan en la campaña o, una vez desbloqueados, en modo libre. No salen en el desafío diario, ni en los sobres, ni en salas multijugador. `mp.create` lo comprueba también.

## Online

- **Salas.** En partida, la cabecera de la sala muestra el código y un botón «Invitar». Ese botón comparte (o copia) un enlace `…/#sala=código`, y quien lo abre entra directamente en la sala (pide su nombre si aún no tiene).
- **Eliminar salas.** Quien crea una sala puede borrarla con la papelera, en la cabecera de la sala o en la lista «Salas abiertas». Antes pide confirmación. La base de datos solo permite borrar una sala a su anfitrión (política `el anfitrion elimina su sala`), y los mensajes del chat se borran en cascada. Quien siga dentro recibe el aviso «El anfitrión ha cerrado la sala» y vuelve a la lista. El aviso llega por dos vías: un mensaje del anfitrión y el borrado en Realtime. Los borrados no admiten filtro en Realtime, así que se escucha la tabla y se compara el código.
- **Presencia sin cortes.** El puntero y la pieza que cada jugador lleva en la mano viajan como mensajes efímeros (`{t:'cur'}`, como mucho uno cada 70 ms). La presencia de Supabase solo guarda lo que cambia despacio: nombre, aspecto, marco, color, progreso y si terminó. Se actualiza como mucho cada 2 s y solo si algo cambió. Antes el puntero iba en la presencia, y Supabase cortaba el canal por superar su límite de actualizaciones (`ClientPresenceRateLimitReached`). Con el canal cortado, los jugadores dejaban de verse.
- **Reacciones.** Hay 6 reacciones rápidas (👏 🔥 😂 😮 ❤️ 🎉) que todos los jugadores de la sala ven flotar sobre la mesa, con el nombre de quien las manda.

## Colecciones depuradas

Se retiraron las ilustraciones flojas: oscuras, borrosas, duplicadas, con recortes raros o que no pegaban con su colección (lista `SKIP` en `js/data/catalog.js`, también para las fotos `p:`). Desaparecen las colecciones «Pixel» y «Cómic», que se hacían con filtros. Las dos acuarelas de nieve de «Minimalista» pasan a «Japonés». Si un jugador tenía alguna carta retirada, se quita de su álbum al arrancar.

## Pantalla de título con el aspecto equipado

Con el aspecto de serie, el título muestra la ilustración completa de Vesper. Con cualquier otro aspecto, muestra el santuario vacío (`fondo-titulo.jpg`) y, delante, el retrato pintado del aspecto equipado.

## Desafío diario con ilustraciones exclusivas

Hay 20 ilustraciones propias (`assets/art/diario-01.jpg` … `diario-20.jpg`, lista `C.DAILY_ART` en `js/data/catalog.js`). Cada día el desafío es una de ellas, en orden (`C.dailyFor(día)`): el 22-12-2026 toca la 1 y a los 20 días vuelve a empezar. Todos los jugadores tienen la misma ese día.

- Solo se consiguen superando el desafío de su día. No salen en sobres ni se pueden fabricar (`C.isLocked`).
- Mientras no la tienes, no se puede jugar en libre ni en salas (`C.canPlay`). Una vez ganada, sí.
- En el álbum tienen su colección «Desafío diario». Si pulsas una que no tienes, se explica cómo conseguirla.
- En la pantalla de Desafíos se indica si la de hoy ya está en tu álbum.

## Selector de imagen de las salas

Ya no es un desplegable. En su lugar hay una tarjeta con la miniatura, el título, la rareza y la colección de la imagen elegida. Al pulsarla se abre una cuadrícula con todas las imágenes de tu álbum que se pueden usar en salas, con:

- búsqueda por título;
- filtro por colección, con el número de imágenes de cada una;
- filtro por rareza;
- un botón «Al azar».

## Partidas guardadas en la nube

Al recuperar una partida de la nube se aplica la misma puesta al día que a la del navegador (`normalize`): se quitan los accesorios del prototipo y un aspecto que ya no existe vuelve al de serie. Antes, una partida antigua de la nube conservaba accesorios. Con accesorios, el menú dibujaba la versión vectorial de Vesper, y Vesper no aparecía.
