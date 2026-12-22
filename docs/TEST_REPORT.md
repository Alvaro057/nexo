# Informe de pruebas · NEXO · The Multiverse Restorer

Fecha de ejecución: 2026-12-21 · Entorno: Chrome (headless, Playwright) en Linux, servidor estático local.

Comando: `python3 -m http.server 8770` en la raíz y `python3 tests/qa.py`. Capturas en `tests/out/`.

## 1. Pruebas EJECUTADAS (91/91 superadas)

| # | Prueba | Resultado | Detalle |
|---|---|---|---|
| 1 | Pantalla de título al arrancar (es-ES) | ✅ superada |  |
| 2 | Arranque sin errores (es-ES) | ✅ superada | [] |
| 3 | Menú en el idioma del navegador (es-ES) | ✅ superada |  |
| 4 | Catálogo de ilustraciones cargado (>150 cartas) | ✅ superada | 189 |
| 5 | Toda carta tiene fuente y licencia | ✅ superada | [] |
| 6 | Pantalla de título al arrancar (en-US) | ✅ superada |  |
| 7 | Arranque sin errores (en-US) | ✅ superada | [] |
| 8 | Menú en el idioma del navegador (en-US) | ✅ superada |  |
| 9 | Catálogo de ilustraciones cargado (>150 cartas) | ✅ superada | 189 |
| 10 | Toda carta tiene fuente y licencia | ✅ superada | [] |
| 11 | Pantalla «map» se muestra | ✅ superada |  |
| 12 | Pantalla «world:santuario» se muestra | ✅ superada |  |
| 13 | Pantalla «free» se muestra | ✅ superada |  |
| 14 | Pantalla «album» se muestra | ✅ superada |  |
| 15 | Pantalla «packs» se muestra | ✅ superada |  |
| 16 | Pantalla «museum» se muestra | ✅ superada |  |
| 17 | Pantalla «custom» se muestra | ✅ superada |  |
| 18 | Pantalla «chal» se muestra | ✅ superada |  |
| 19 | Pantalla «multi» se muestra | ✅ superada |  |
| 20 | Ningún botón visible sin acción | ✅ superada | [] |
| 21 | Pantallas sin errores de consola | ✅ superada | [] |
| 22 | Las probabilidades de cada sobre suman 100 % | ✅ superada | {'restaurador': True, 'mundos': True, 'artistico': True, 'historico': True, 'epico': True, |
| 23 | Distribución real de rarezas cercana a la publicada (común 50-62 %) | ✅ superada | {'pct': [57.9, 24.7, 11, 4.9, 1.3, 0.3], 'worstEpic': 9} |
| 24 | Garantía: nunca más de 10 sobres seguidos sin épica | ✅ superada | {'pct': [57.9, 24.7, 11, 4.9, 1.3, 0.3], 'worstEpic': 9} |
| 25 | Abrir un sobre añade cartas al álbum | ✅ superada | (0, 4) |
| 26 | Fabricar una carta con polvo | ✅ superada | {'ok': True, 'owned': True, 'dust': 60} |
| 27 | Comprar sobre con monedas del juego (sin dinero real) | ✅ superada | {'ok': True, 'coins': 0} |
| 28 | Sobres sin errores | ✅ superada | [] |
| 29 | Modificadores: niebla, sin referencia, sin ayudas, piezas giradas | ✅ superada | {'fog': True, 'ref': True, 'hint': True, 'sort': True, 'rotated': True} |
| 30 | Dificultad 12 piezas → 12 | ✅ superada | 12 |
| 31 | Dificultad 25 piezas → 24 | ✅ superada | 24 |
| 32 | Dificultad 50 piezas → 48 | ✅ superada | 48 |
| 33 | Dificultad 100 piezas → 99 | ✅ superada | 99 |
| 34 | Dificultad 200 piezas → 208 | ✅ superada | 208 |
| 35 | Dificultad 500 piezas → 500 | ✅ superada | 500 |
| 36 | Dificultad 1000 piezas → 1008 | ✅ superada | 1008 |
| 37 | Desafío diario determinista (mismo puzle para todos el mismo día) | ✅ superada | ('navidad-nieve-1', 'realista-courbet-2') |
| 38 | Primer desafío del día: Sobre Misterioso | ✅ superada | {'daily': ['2026-12-21'], 'pack': 2} |
| 39 | Ajustes: alto contraste, tamaño de texto y volumen de música independiente | ✅ superada | {'c': 'high', 'fs': '1.3', 'm': 0.2, 'a': 0.2} |
| 40 | Cambio de idioma en caliente | ✅ superada |  |
| 41 | Ajustes persistentes tras recargar | ✅ superada |  |
| 42 | Diálogo previo al puzle de campaña | ✅ superada |  |
| 43 | Puzle de campaña cargado con imagen real | ✅ superada | {'n': 15, 'mode': 'campaign', 'src': {'t': 'lib', 'id': 'santuario-ruinas-2'}, 'card': 'sa |
| 44 | La pieza se queda donde se suelta (no vuelve a la bandeja) | ✅ superada | ({'tray': -1, 's': [700.000001816599, 419.99999725574946]}, 3.2910398089905524e-06) |
| 45 | Pieza sigue en su sitio tras 1,5 s | ✅ superada |  |
| 46 | Ventana de fragmento restaurado | ✅ superada | ¡Fragmento restaurado!

El primer fragmento · 15 piezas

0:03
tiempo
+47
experie |
| 47 | Recompensa: experiencia, carta al álbum y progreso de campaña | ✅ superada | {'xp': 47, 'card': True, 'done': [0]} |
| 48 | Vuelve a la pantalla del mundo | ✅ superada |  |
| 49 | El siguiente puzle queda desbloqueado | ✅ superada |  |
| 50 | Campaña sin errores | ✅ superada | [] |
| 51 | Guardado automático al salir | ✅ superada | 1 |
| 52 | Pulsar una tecla en el título lleva al menú | ✅ superada |  |
| 53 | «Continuar aventura» reanuda con las piezas en el mismo sitio | ✅ superada | ([107, -374], [107, -374]) |
| 54 | Mundo restaurado al completar sus 5 puzles y se abre el siguiente | ✅ superada | {'restored': True, 'next': True, 'stage': 1} |
| 55 | Aparece el secreto del mundo restaurado | ✅ superada |  |
| 56 | Secreto encontrado y título obtenido | ✅ superada |  |
| 57 | Mundo completo sin errores | ✅ superada | [] |
| 58 | Obra del museo restaurada y registrada | ✅ superada | {'tiers': [50], 'best': 516, 'at': 1797873010201} |
| 59 | La obra se expone en el museo | ✅ superada |  |
| 60 | Servicios de plataforma detectados | ✅ superada |  |
| 61 | Cooperativo: ambos en la misma sala con el mismo puzle | ✅ superada |  |
| 62 | Cooperativo: presencia real de los dos jugadores | ✅ superada | 2 |
| 63 | Cooperativo: el movimiento de A aparece en C (±2 px) | ✅ superada | ([-601, -179], [-601, -179]) |
| 64 | Chat: llega el mensaje y se modera | ✅ superada | Anahola ••••••, mira [enlace]SilenciarDenunciar |
| 65 | Espectador: ve el tablero en modo solo lectura | ✅ superada |  |
| 66 | Cooperativo: el puzle se completa en ambos | ✅ superada |  |
| 67 | Cooperativo: recompensa compartida | ✅ superada |  |
| 68 | Competitivo: sala de espera en ambos | ✅ superada |  |
| 69 | Competitivo: salida simultánea | ✅ superada |  |
| 70 | Competitivo: un único ganador (el primero en terminar) | ✅ superada | (1, 0) |
| 71 | Clasificación semanal con los dos jugadores | ✅ superada | 2 |
| 72 | Amistad mutua registrada | ✅ superada | 1 |
| 73 | Invitación recibida | ✅ superada | ['abc123'] |
| 74 | Multijugador sin errores | ✅ superada | [] |
| 75 | 500 piezas: carga 0.6 s, fotograma 0.9 ms, arrastrando 1.3 ms, moviendo la cámara 1.4 ms | ✅ superada | |
| 76 | 1000 piezas: carga 0.9 s, fotograma 3.3 ms, arrastrando 3.4 ms, moviendo la cámara 3.2 ms | ✅ superada | |
| 77 | 3000 piezas: carga 1.7 s, fotograma 0.2 ms, arrastrando 0.5 ms, moviendo la cámara 0.5 ms | ✅ superada | |
| 78 | 6000 piezas: carga 3.5 s, fotograma 0.4 ms, arrastrando 0.8 ms, moviendo la cámara 0.7 ms | ✅ superada | |
| 79 | Móvil: ninguna pantalla se desborda en horizontal | ✅ superada | [] |
| 80 | Móvil: arrastre táctil de piezas | ✅ superada | [199.99999715288934, 299.999993765642] |
| 81 | Móvil sin errores | ✅ superada | [] |

El multijugador se ha probado con un *mock* de la plataforma de artefactos (`tests/mock-platform.js`) que reproduce sus APIs `db`, `room` y `user` entre pestañas del mismo navegador (BroadcastChannel + localStorage). No hay jugadores simulados dentro del juego: el mock solo sustituye al servidor en las pruebas.
| 82 | Los sobres nunca dan cartas de la campaña: historia ni inspiraciones de los mundos (4000 sobres) | ✅ superada | |
| 83 | Las ilustraciones de la historia no se pueden fabricar | ✅ superada | |
| 84 | Habilidades: se compran con monedas y anulan la peculiaridad en los 11 mundos | ✅ superada | |
| 85 | Tienda de habilidades en la pantalla del mundo | ✅ superada | |
| 86 | Restaurar un fragmento de campaña regala las inspiraciones de su mundo | ✅ superada | |
| 87 | Tienda del día: 8 artículos distintos, iguales todo el día, cambian al siguiente y con precio por rareza | ✅ superada | |
| 88 | Solo se puede comprar lo que está hoy en la tienda | ✅ superada | |
| 89 | La Tienda del día muestra los 8 artículos con cuenta atrás | ✅ superada | |
| 90 | Evento de Navidad: 7 ilustraciones propias, en el Sobre de Evento, activo en diciembre y no en marzo | ✅ superada | |
| 91 | Desafíos muestra solo el evento de temporada con sus puzles | ✅ superada | |

## 2. Pruebas PENDIENTES (no ejecutadas todavía)

| Prueba | Motivo |
|---|---|
| Backend Supabase de extremo a extremo (RLS, moderación en base de datos, `run-start`/`run-finish`, tiempo real) | La migración y las Edge Functions están escritas pero **no aplicadas**: la confirmación que pide Supabase no se pudo mostrar en esta sesión. |
| Multijugador real en claude.ai con dos cuentas y dos dispositivos | Requiere personas reales con permiso de Colaborador. |
| Navegadores Safari (iOS/macOS) y Firefox | Solo se ha probado Chrome; el móvil se ha emulado (390×844, táctil). |
| Rendimiento de 1000 piezas en móviles de gama baja | Solo medido en escritorio. |
| Auditoría con lector de pantalla (VoiceOver/NVDA) | No disponible en este entorno; hay etiquetas ARIA, foco visible y navegación por teclado. |
| Escucha de la música y efectos | Se comprueba que el audio se crea sin errores, no la calidad sonora. |
| Partidas de larga duración (horas) y carga con muchos jugadores simultáneos en una sala | No ejecutado. |
