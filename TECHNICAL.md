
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
