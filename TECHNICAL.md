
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

Hay 27 ilustraciones propias (`assets/art/diario-01.jpg` … `diario-27.jpg`, lista `C.DAILY_ART` en `js/data/catalog.js`). Cada día el desafío es una de ellas, en orden (`C.dailyFor(día)`): el 22-12-2026 toca la 1 y a los 27 días vuelve a empezar. Todos los jugadores tienen la misma ese día.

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

## Pase de temporada

El pase es gratuito y no se puede comprar (`js/data/season.js`).

- **Temporadas.** Cada mes natural es una temporada de 30 niveles; cada nivel pide 100 PT. Los 12 temas, uno por mes, tienen nombre, color de marco y de aura y un título.
- **Recompensas.** Se entregan al momento al subir de nivel. Hay monedas en cada nivel, un sobre cada 3 niveles y fragmentos cada 5. Los exclusivos de la temporada son el título (nivel 10), el marco (nivel 20) y el aura con un sobre legendario (nivel 30). Los exclusivos no se venden y vuelven a poder ganarse el mismo mes del año siguiente.
- **Cómo se ganan PT.**
  - Cada puzle terminado da `8 + 2,5·√piezas` (100 piezas ≈ 33).
  - El desafío diario da +40.
  - Cada misión cobrada da +25.
  - Los puzles del evento dan +15.
- **Reinicio.** El día 1 de cada mes el pase vuelve al nivel 0 (`P.pass = {s, pt, lv}`).
- **Dónde se ve.** En la pantalla «Temporada» (menú) y en el resultado de cada puzle.

## Clasificaciones a prueba de trampas

El servidor ya medía el tiempo y daba un token de un solo uso por partida (`run-start`/`run-finish`). Ahora además:

- **Línea de tiempo de uniones.** El cliente manda el instante en que se unió cada pieza (`jt`). El servidor comprueba que:
  - haya unas n−1 uniones;
  - vayan en orden;
  - no haya más de 16 uniones en 3 s (se toleran 3 ráfagas por partida, por las habilidades);
  - la mediana entre uniones sea de al menos 0,25 s;
  - no vayan a intervalos idénticos, como haría un programa.
- **Tiempo mínimo.** Sube a 0,6 s por pieza, con un mínimo de 6 s.
- **Desafío diario.** Tiene que ser el puzle de ese día y empezarse ese día.
- **Clasificación del día.** Lee la vista `board_daily`, que solo contiene partidas validadas. Antes leía un campo que no existía y siempre salía vacía.

## Avisos push

- **En el navegador.** `js/net/push.js` suscribe el navegador y `sw.js` muestra el aviso. Al pulsarlo se abre la sala (`#sala=`) o Desafíos (`#desafios`).
- **En el servidor.** La Edge Function `push` firma los avisos con VAPID. La pareja de claves se genera en el servidor la primera vez y se guarda en `app_secrets` (sin acceso desde el cliente). La clave pública la sirve la propia función.
- **Cuándo se envían.**
  - Al insertar una invitación, un disparador llama a la función con un secreto que solo conoce la base de datos.
  - Cada hora, `pg_cron` revisa quién tiene a las 19:00 de su hora local el desafío del día sin hacer, y a quién le quedan 2 días de evento.
- **Ajustes → Avisos.** Desde ahí se activan, se elige qué avisos llegan y se manda un aviso de prueba.
- **Requisitos.** Solo funciona en la web publicada (https) y con sesión. En iPhone hace falta tener el juego instalado.

## Registro de errores y de uso

`js/net/log.js` manda a la tabla `client_log` los errores de JavaScript y algunos eventos de juego: abrir, entrar en un mundo, empezar, terminar o abandonar un puzle, y activar avisos.

- **Qué se guarda.** Nada personal: ni correos ni textos del chat.
- **Quién puede escribir y leer.** Cada jugador solo puede escribir sus filas; nadie puede leerlas desde el juego. El autor las consulta en Supabase con las vistas `log_errors_7d` y `log_funnel_7d`.
- **Límites.** Como máximo 40 filas por minuto y jugador, y el mismo error una vez por minuto.
- **Desactivarlo.** Se puede en Ajustes.
- **Pruebas.** Las pruebas automáticas no escriben nada.

## Perfil público y escaparate

- **Escaparate.** En Multijugador → Perfil eliges 3 cartas de tu álbum.
- **Tarjeta pública.** Muestra aspecto, marco, título, nivel, puzles, mundos, cartas, récord del diario, mejor racha y nivel de temporada.
- **Dónde se abre.** Al pulsar el nombre o la foto de un jugador en Amigos, en las clasificaciones o en una sala. «Ver cómo me ven» enseña la tuya.

## Evento de enero: Festival de los Faroles

Va del 7 de enero al 21 de febrero.

- **Lo que ya está en el código.**
  - El mundo `ev-faroles`, con sus 7 puzles (100 a 1000 piezas) y su historia.
  - La anfitriona Lin.
  - La música `faroles`.
  - La mecánica **Farolillos**: algunas piezas cuelgan de un farol que sube por la mesa y se sueltan al tocarlo. Su habilidad son las «Tijeras de papel».
  - Los títulos del evento.
- **Por qué no se abre todavía.** Faltan 10 imágenes, cuyos prompts están en el documento de arte: las 7 de los puzles, el retrato de Lin, la skin de Vesper y la isla. Hasta que lleguen, el evento lleva `art: false` y ni se abre ni crea cartas.

## iPad y Safari

Se ha probado con el motor de Safari (WebKit) en un iPad Pro 11 en horizontal y en vertical, y en un iPad mini. Se usó el identificador que manda Safari en iPad, que dice ser un Mac.

- **Detección.** Safari en iPad se presenta como un Mac. Se reconoce por la pantalla táctil (`NX.isIOS`), así que vuelven a funcionar las instrucciones para instalar la app y el aviso de que en iPad hace falta instalarla para recibir avisos.
- **Mapa.** Safari no admite `ctx.filter`, y los mundos sin restaurar salían en color. Ahora el gris y el oscurecido se hacen con modos de fusión (`saturation` y `multiply`).
- **Bandeja y tablero.** Un `ResizeObserver` vuelve a medir el lienzo cuando cambia su tamaño real: al abrir la bandeja, al girar el iPad o cuando aparece o desaparece la barra de Safari. Antes la bandeja salía estirada en Safari, que termina la animación más tarde.
- **Menú en pantallas bajas** (iPad en horizontal, 834 px). Todo cabe, o la columna se desplaza.
  - Los accesos bloqueados ya no pisan su nombre.
  - La etiqueta de los accesos de abajo va al lado del nombre, no encima.
- **Inventario.** Las pestañas pasan a una segunda línea en lugar de salirse de la pantalla.
- **Tacto.**
  - Sin inclinación 3D ni sonido de «pasar por encima» con el dedo.
  - Sin efectos de hover que se quedan pegados.
  - Botones pequeños de al menos 40 px.
  - Sin menú de mantener pulsado.
  - Sin zoom de página al pellizcar o con doble toque.
- **Mecánicas.**
  - Un holograma (Neon City) se deshace al tocarlo aunque haya una pieza al lado. Antes ganaba la pieza vecina por el margen extra que se da al dedo.
  - La luz de la niebla (apagón de Nocturnia y visibilidad reducida) va a donde se toca, no solo a donde se arrastra.
  - Las demás mecánicas (hielo, espejos, enredaderas, farolillos, nieve, arena, corriente, dragón, bucle, galería en gris e ingravidez) se ven igual que en Chrome y responden al toque.
- **Sonido.** iOS solo arranca el audio en un toque completo y lo pausa al cambiar de app. Ahora se reanuda en el siguiente toque o al volver a la app.
- **App instalada.** Se respetan las zonas seguras (reloj, indicador de inicio), los modales usan `100dvh` y se añade `-webkit-backdrop-filter` para iPadOS anteriores.
- **Memoria.** Un puzle de 6000 piezas ocupa unos 110 MB en lienzos, dentro del margen de un iPad.

La prueba `tests/qa.py ipad` lo comprueba con el motor de Safari.

## Galería de otros jugadores

La tarjeta pública de cada jugador (`profiles.card.gal`) guarda sus 60 últimos puzles montados: carta, piezas, mejor tiempo y día. Al pulsar el nombre de un amigo, de alguien de la clasificación o de un jugador de la sala, su tarjeta tiene el botón «Ver su galería».

- **Qué se ve.** Sus puzles colgados por paredes en el museo, solo para mirar.
- **Ficha de cada cuadro.** Muestra su puzle más grande, su mejor tiempo, cuándo lo montó y si tú también tienes esa carta.
- **Botones.** «Volver» regresa a donde estabas y «Ver la mía» abre tu galería.

## Sylvaria: la selva vuelve a crecer

A la mecánica de las enredaderas se le suma una dificultad: cada cierto tiempo la selva vuelve a crecer y ata de dos en dos otras piezas sueltas que no van juntas. La segunda pieza se pega al lado de la primera, como si ya estuvieran montadas.

- **Cada cuánto.** Entre 42 y 60 s en los primeros puzles del mundo, y entre 26 y 40 s en los últimos. El primer rebrote llega a los 22–30 s.
- **Cuántas.** Cada rebrote ata de 2 a 5 pares de piezas.
- **Límite.** Nunca hay más de 3 a 7 lianas a la vez, y nunca si quedan menos de 6 piezas sueltas.
- **La Hoz.** Además de cortarlas todas, frena el rebrote 90 s.

## Supervivencia

- `js/game/survival.js` (`NX.surv`) lleva la partida: oleada, vida (100), bajas, tiempo. Cada oleada es un puzle (`mode: 'survival'`) con la mecánica `oleada`; al completarlo cura 15 y carga el siguiente. Tamaños 2, 4, 6, 9, 12, 16, 20, 25, 30, 36, 42, 49 y después +8; la rejilla se adapta a la forma de la imagen y se fuerza a que cada oleada tenga más piezas que la anterior.
- La imagen y la semilla de cada oleada salen de `hash('surv' + semilla + ':' + oleada)`, así que en una sala todos juegan las mismas oleadas.
- Enemigos (`oleada` en `js/engine/mechanics.js`): sombra, veloz (oleada 4+), bruto (7+, más vida cada 8 oleadas) y ladrón (10+, se lleva una pieza suelta). Nacen en el borde de la mesa, van al marco y pegan cada segundo. Tocar un enemigo lo daña (gancho `tapFirst`, que el motor consulta antes de coger piezas); unir piezas lanza una onda que daña a los cercanos. El ritmo y el tope crecen con la oleada (`NX.surv.params()`).
- Al morir, `NX.profile.survival()` guarda récord y da XP, monedas, PT del pase, fragmentos (10+) y un sobre (15+). No se guarda partida ni se envía a la clasificación de tiempos.
- Salas: `kind: 'surv'` (migración `20261223000001_rooms_kind_surv.sql`). Cada jugador publica en presencia `sv: [oleada, vida, muerto, bajas]`; el marcador de la sala y la tabla final se construyen con eso. Salida simultánea como la carrera; el anfitrión puede pedir revancha (nueva semilla).
- Pruebas: grupo `surv` (solo y sala con dos jugadores) y un caso táctil en `ipad`.
- Tutorial guiado la primera vez en solitario (`st.tut`, pasos 1–3; `P.tutorial.seen.surv`), o desde el botón «Tutorial» de Desafíos. Durante el paso 1 no se pueden coger piezas (`canPick`) y los enemigos los pone el guion (`summon`, lentos y sin daño).
- En solitario la partida se congela con un diálogo, el menú o la pestaña oculta (`NX.surv.paused()`): los relojes de aparición y ataque se desplazan.
- Los enemigos salen de un portal (650 ms sin moverse ni atacar), nunca a menos de 3,5 piezas del marco, y los que están fuera de la vista se señalan con una flecha en el borde. Cartela al empezar cada oleada, presentando a los veloces (4), brutos (7) y ladrones (10). Latido con poca vida y racha de enemigos.

## Tus cartas, dominio y tu galería

- Libre, zen y contrarreloj solo ofrecen las ilustraciones que tienes; `startFree` lo comprueba. Las que faltan se ven en silueta (primero las que salen en sobres) y su ficha dice en qué sobres salen o cómo se consiguen. En las salas el anfitrión elige entre las suyas.
- Mazo inicial: `NX.profile.starter()` da cartas comunes hasta tener 8 jugables (una sola vez, `P.starter`).
- Dominio: `starsOf(id)` = cuántos de 100, 500 y 1000 piezas alcanza el puzle más grande montado de esa carta. Al montar una carta: recompensa × `RAR_MULT` [1; 1,1; 1,25; 1,45; 1,7; 2] según rareza, bonificación la primera vez (40 + 20·rareza monedas, 5·rareza fragmentos) y por cada estrella nueva.
- Tu galería (`P.space`): salas de 4 ganchos (`rooms[].s`), nombre por sala y marco por cuadro (`fr`). 2 salas + 1 cada 5 puzles montados (máx. 15). La primera vez que montas una carta se cuelga sola en el primer gancho libre; si no hay, va al almacén. Quien venía de la galería automática ve sus puzles colgados una vez (`mig`).
- La tarjeta pública (`pushCard`) envía la galería sala por sala (`gal` con 0 en los ganchos vacíos, `galR` con los nombres).

## Desafíos

- Desafío diario con cuenta atrás, tamaño y modificadores del día (`dailyParams`), racha y clasificación; misiones con su renovación (medianoche y lunes) y logros filtrables. La primera visita abre «Cómo funciona» (`P.tutorial.seen.chal`).
- Pruebas: grupos `cards`, `chal`, `museum` (tu galería) y `surv` (con el tutorial y la pausa).

## Repaso de pulido (diciembre)

- Colecciones NEXO (`C.NEXO_COLLS`, `assets/art/{retro,agua,moda}-NN.jpg`, 1024×768) con el Sobre de Colecciones NEXO (`nexo`, sobre `sobre-nexo.webp`).
- Imágenes retiradas (`C.RETIRED`): no dan buenos puzles (oscuras, casi en blanco, poca resolución, mucho papel o muy alargadas). `isLocked` las trata como bloqueadas: no salen en sobres, diario ni supervivencia; quien las tenga las conserva y las juega. El Sobre de Fotografía ya no se vende (`hidden`); los que ya tengas se abren con fotos y obras del museo.
- Títulos de catálogo de museo acortados en el juego (`C.shortTitle`); el título completo sale en la ficha (`fullTitle`).
- Supervivencia en solitario: botón de pausa en el marcador, tecla P (o Esc para seguir), menú de pausa con «Cómo se juega» y «Rendirse».
- Interfaz: una conversación se cierra al cambiar de pantalla; avisos de logros a la derecha (no tapan títulos); resultado sin la barra de la pantalla anterior; siluetas del álbum con la ilustración en sombra y su rareza; «Nuevo» del menú sin tapar iconos; tienda en rejilla; en móvil, el resultado no queda bajo la barra y los avisos no tapan los botones de la partida.

## Portal de Vesper (gacha)

- `js/game/gacha.js` (`NX.gacha`). Estado en `P.gacha = { w, pity: {dest, perm}, guar, hist, total }`. Perfiles nuevos empiezan con 5 destellos.
- Probabilidad por tirada: 50 / 28 / 14 / 6 / 1,6 / 0,4 %. Seguridad: desde la tirada 46 sin legendaria o mítica, +6 % por tirada; en la 60, asegurada. Contador por portal.
- Destacado: rota cada 14 días (desde el 21-12-2026) por las Colecciones NEXO; la mitad de cada rareza sale de la colección; legendaria o mítica → 50 % estrella, si no, la siguiente es la estrella (`guar`). Tirada de 10: si no trae épica, la décima se rehace con épica como mínimo (sin contar doble en la seguridad).
- Repetidas → polvo (`DUST`). Destellos: 160 monedas, 10 por 1440 o 1 por 40 fragmentos.
- Recompensas: `grant()` convierte `packs` en destellos (`WISH`: básicos 1, sorpresa 2, épico 3, legendario 5); Supervivencia da 1 por cada 5 oleadas. Los sobres que alguien tuviera sin abrir se siguen abriendo desde la tienda.
- Pruebas (`packs`): simulación de 30 000 + 6 000 tiradas para el reparto, la épica de la tirada de 10, la seguridad y el 50/50.

## Colecciones NEXO en hojas

- 13 colecciones de 10 (`C.NEXO_COLLS`): Japón de otro tiempo, Animales en el agua, Moda de todas las épocas, Europa de otra época, Pueblos encantados, Sabores del mundo, Misterios victorianos, Civilizaciones perdidas, Exploradores del cosmos, Animales en la ciudad, Lugares olvidados, Nostalgia de los 80 y Secretos del océano.
- Cada colección es un solo archivo `assets/art/col-<id>.jpg` (2 columnas × 5 filas, 8 px de margen con el borde repetido para que el recorte no tome píxeles vecinos). La carta guarda su id de siempre (`a:<id>-NN.jpg`) y su `src` es `{ t: 'art', id: 'col-<id>.jpg', crop: [x, y, w, h] }`. `C.aspect`, las miniaturas y la vista ampliada respetan el recorte. Así el artefacto de Claude (máximo 512 archivos) admite 100 imágenes más con 10 archivos.
- El portal destacado rota por las 13 colecciones cada 14 días.

## Tamaño máximo según la resolución

- `C.capFor(w, h)`: el tamaño de puzle más grande con al menos 20×20 píxeles de imagen original por pieza (768×512 → 500; 1024×768 → 1000; 1536×1024 → 3000; unos 2,4 Mpx → 6000). El modo libre tacha los tamaños que no caben y explica el tope; `G.make` lo aplica siempre (también a fotos propias).
- Las estrellas de dominio se adaptan: con tope 500 son 100, 200 y 500 (`starTargets`).

## Versiones ampliadas con IA (HD)

- Las 130 ilustraciones de las Colecciones NEXO tienen una versión ×3 en `assets/hd/<id>-NN.jpg` (2304×1536, o 2304×1728 las de 1024×768), hecha con Real-ESRGAN (`realesr-general-x4v3`, ×4 y reducida con Lanczos). Da para 6000 piezas.
- `C.cardCap(card)` usa la HD si existe; `G.make` cambia a `src: { t: 'hd' }` solo cuando el tamaño pedido supera lo que da la imagen normal. Si la copia del juego no trae la carpeta `hd` (el artefacto de Claude tiene un máximo de 512 archivos), se pide a la web del juego (`C.HD_REMOTE`); si tampoco se puede, el tope vuelve al de la imagen normal.

## Fase 1 de pulido: respuesta al jugar
- Racha de uniones (`G.st.streak`, menos de 8 s entre una y otra): el clic sube de tono con la racha y desde ×3 sale un texto flotante en el tablero (`eng.floatText`); cada 5, un campanilleo.
- Hitos del 25, 50 y 75 % en puzles de más de 24 piezas: campanilleo, texto y brillo en la barra.
- Final con ondas de luz desde el centro. Botones principales con relieve y brillo al pasar; fichas y cartas se elevan.

## Fase 2: camino del restaurador
- `NX.profile.path()` devuelve los niveles del 2 al 60 con su premio fijo (`levelReward`: destellos cada nivel, 30 fragmentos cada 3 y un sobre legendario cada 5) y los objetos con `level: N` en COSMETICS más los títulos de `LEVEL_TITLES` (7, 20, 30, 40, 50, 60).
- 17 objetos nuevos: mesas cedro, marfil, burdeos, grafito y la Mesa del Restaurador (60); efectos hojas, polvo, tinta, runas, cometas y costuras del Nexo (definidos en `NX.FX_EXTRA`, que reutiliza el movimiento de un efecto existente con colores propios); marcos cobre, platino y del Maestro; auras menta, polar y nebulosa.
- `unlockCheck()` concede objetos y títulos ya alcanzados, así que quien ya tenía nivel los recibe al abrir el juego.
- `NX.shell.pathView()` (botón del nivel en la cabecera y «Camino del restaurador» en el perfil). La pantalla de subida de nivel enseña los objetos que trae ese nivel (`sh.prizeHtml`).
- Pruebas: grupo `path`.

## Fase 3: premios por colección completa
- `NX.catalog.COLL_PRIZE[k]`: título, colores del marco y del ambiente de cada una de las 13 colecciones NEXO.
- Al reclamar el premio en el álbum (`P.collRew['n:k']`) se gana además el título `title:col-k`, el marco de galería `col-k` (`NX.profile.framesFor()`) y el ambiente de sala `col-k` (`themesFor()`, `setRoomTheme()`; se guarda en `room.t`).
- El CSS de marcos y ambientes se genera al cargar (`#collStyles`). El álbum enseña el premio y cuántas cartas faltan; la galería tiene el botón «Ambiente».
- Pruebas: grupo `coll`.

## Fase 4: mesa exclusiva de cada portal e Intercambio
- Cada colección destacada tiene una mesa `table:ban-<k>` (colores de `COLL_PRIZE`, creada en tables.js). En el portal destacado sale con un 1,5 % por tirada y es segura en la tirada 50 de esa colección (`gacha.exc[k]`).
- Las repetidas dan además esquirlas de portal (`gacha.esq`, `ESQ = [1, 2, 5, 10, 25, 60]`).
- Pestaña «Intercambio» de la tienda (`NX.gacha.trade`): 1 destello por 25 esquirlas, las cartas que faltan de la colección destacada (30 a 600 según rareza) y las mesas de los portales que ya han salido (300). Las mesas no caducan: siguen a la venta.
- Pruebas: grupo `trade`.

## Fase 5: tienda ampliada
- 8 mesas (arce, esmeralda, ciruela, avellana, perla, carbón, rosada y nebulosa), 6 marcos de perfil (cristal, lava, bosque, medianoche, sakura y arcoíris), 6 efectos de unión (hielo, brasas, pompas, aurora, píxeles y lluvia de oro, en `NX.FX_EXTRA`) y 4 sonidos de pieza hechos con Web Audio (gota, koto, campana y retro, en `audio.js`).
- Prompts de 8 aspectos nuevos de Vesper en el documento de prompts. Cada aspecto se añade a la tienda cuando llegue su retrato.
- Pruebas: grupo `shop5`.

## Limpieza de colecciones (universo NEXO)
- Retiradas (`retired: true` en `C.NEXO_COLLS`): retro, moda, europa, sabores, ciudad y ochenta, por mostrar lugares o épocas reales. Sus cartas entran en `C.RETIRED`: no salen en el Portal ni en sobres y no se fabrican. Quien las tiene las conserva en el grupo «Legado» del álbum (visible solo si tienes alguna), con su premio de colección.
- Las 7 que quedan tienen mundo (`world`) y nombres sin referencias reales: Criaturas de los manantiales (Sylvaria), Aldeas de Eldoria, Misterios de Nocturnia, Reinos bajo la arena (Akharet), Exploradores del cosmos, Lo que borró el Vacío y Secretos del Abismo.
- `FEATURED` del Portal: agua, planetas, victoria, pueblos, cosmos, civil, oceano y olvido. Las mesas y ambientes de las retiradas solo se ven si ya los tienes.
- Nueva colección «Planetas imposibles» (`planetas`, mundo Cosmos): atlas `assets/art/col-planetas.jpg` y versiones HD `assets/hd/planetas-NN.jpg` (Real-ESRGAN ×4 y Lanczos a 2304×1536). Es la siguiente destacada del Portal.
- Nueva colección «Islas del Vacío» (`islas`, mundo El Vacío), con HD. Rotación del Portal: agua, planetas, victoria, islas, objetos, pueblos, cosmos, civil, oceano, olvido.
- «Vistas de los mundos» (`C.VISTAS`): ilustraciones sueltas de cada mundo en un solo atlas (`assets/art/col-vistas.jpg`, HD `assets/hd/vista-NN.jpg`). Cartas con `vista: <mundo>`, grupo `vista` del álbum (`v:<mundo>`), en el Portal permanente. Cuando un mundo junte 10 que vayan juntas, pasan a ser una colección NEXO.
- Nueva colección «Objetos restaurados» (`objetos`, mundo El Santuario del Nexo), con HD.
