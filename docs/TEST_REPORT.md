# Informe de pruebas · NEXO · The Multiverse Restorer

Fecha de ejecución: 2026-12-21 · Entorno: Chrome (headless, Playwright) en Linux, servidor estático local.

Comando: `python3 -m http.server 8770` en la raíz y `python3 tests/qa.py`. Capturas en `tests/out/`.

## 1. Pruebas EJECUTADAS (76/76 superadas)

| # | Prueba | Resultado | Detalle |
|---|---|---|---|
| 1 | Arranque sin errores (es-ES) | ✅ superada | [] |
| 2 | Menú en el idioma del navegador (es-ES) | ✅ superada |  |
| 3 | Catálogo de ilustraciones cargado (>150 cartas) | ✅ superada | 189 |
| 4 | Toda carta tiene fuente y licencia | ✅ superada | [] |
| 5 | Arranque sin errores (en-US) | ✅ superada | [] |
| 6 | Menú en el idioma del navegador (en-US) | ✅ superada |  |
| 7 | Catálogo de ilustraciones cargado (>150 cartas) | ✅ superada | 189 |
| 8 | Toda carta tiene fuente y licencia | ✅ superada | [] |
| 9 | Pantalla «map» se muestra | ✅ superada |  |
| 10 | Pantalla «world:santuario» se muestra | ✅ superada |  |
| 11 | Pantalla «free» se muestra | ✅ superada |  |
| 12 | Pantalla «album» se muestra | ✅ superada |  |
| 13 | Pantalla «packs» se muestra | ✅ superada |  |
| 14 | Pantalla «museum» se muestra | ✅ superada |  |
| 15 | Pantalla «custom» se muestra | ✅ superada |  |
| 16 | Pantalla «chal» se muestra | ✅ superada |  |
| 17 | Pantalla «multi» se muestra | ✅ superada |  |
| 18 | Ningún botón visible sin acción | ✅ superada | [] |
| 19 | Pantallas sin errores de consola | ✅ superada | [] |
| 20 | Diálogo previo al puzle de campaña | ✅ superada |  |
| 21 | Puzle de campaña cargado con imagen real | ✅ superada | {'n': 15, 'mode': 'campaign', 'src': {'t': 'lib', 'id': 'santuario-ruinas-2'}, 'card': 'sa |
| 22 | La pieza se queda donde se suelta (no vuelve a la bandeja) | ✅ superada | ({'tray': -1, 's': [700.000001816599, 419.99999725574946]}, 3.2910398089905524e-06) |
| 23 | Pieza sigue en su sitio tras 1,5 s | ✅ superada |  |
| 24 | Ventana de fragmento restaurado | ✅ superada | ¡Fragmento restaurado!

El primer fragmento · 15 piezas

0:02
tiempo
+47
experie |
| 25 | Recompensa: experiencia, carta al álbum y progreso de campaña | ✅ superada | {'xp': 47, 'card': True, 'done': [0]} |
| 26 | Vuelve a la pantalla del mundo | ✅ superada |  |
| 27 | El siguiente puzle queda desbloqueado | ✅ superada |  |
| 28 | Campaña sin errores | ✅ superada | [] |
| 29 | Guardado automático al salir | ✅ superada | 1 |
| 30 | «Continuar aventura» reanuda con las piezas en el mismo sitio | ✅ superada | ([-245, 214], [-245, 214]) |
| 31 | Mundo restaurado al completar sus 5 puzles y se abre el siguiente | ✅ superada | {'restored': True, 'next': True, 'stage': 1} |
| 32 | Aparece el secreto del mundo restaurado | ✅ superada |  |
| 33 | Secreto encontrado y título obtenido | ✅ superada |  |
| 34 | Mundo completo sin errores | ✅ superada | [] |
| 35 | Las probabilidades de cada sobre suman 100 % | ✅ superada | {'restaurador': True, 'mundos': True, 'artistico': True, 'historico': True, 'epico': True, |
| 36 | Distribución real de rarezas cercana a la publicada (común 50-62 %) | ✅ superada | {'pct': [57.7, 24.7, 10.8, 5.2, 1.4, 0.3], 'worstEpic': 9} |
| 37 | Garantía: nunca más de 10 sobres seguidos sin épica | ✅ superada | {'pct': [57.7, 24.7, 10.8, 5.2, 1.4, 0.3], 'worstEpic': 9} |
| 38 | Abrir un sobre añade cartas al álbum | ✅ superada | (0, 4) |
| 39 | Fabricar una carta con polvo | ✅ superada | {'ok': True, 'owned': True, 'dust': 60} |
| 40 | Comprar sobre con monedas del juego (sin dinero real) | ✅ superada | {'ok': True, 'coins': 0} |
| 41 | Sobres sin errores | ✅ superada | [] |
| 42 | Obra del museo restaurada y registrada | ✅ superada | {'tiers': [50], 'best': 513, 'at': 1797857021674} |
| 43 | La obra se expone en el museo | ✅ superada |  |
| 44 | Modificadores: niebla, sin referencia, sin ayudas, piezas giradas | ✅ superada | {'fog': True, 'ref': True, 'hint': True, 'sort': True, 'rotated': True} |
| 45 | Dificultad 12 piezas → 12 | ✅ superada | 12 |
| 46 | Dificultad 25 piezas → 24 | ✅ superada | 24 |
| 47 | Dificultad 50 piezas → 48 | ✅ superada | 48 |
| 48 | Dificultad 100 piezas → 99 | ✅ superada | 99 |
| 49 | Dificultad 200 piezas → 208 | ✅ superada | 208 |
| 50 | Dificultad 500 piezas → 500 | ✅ superada | 500 |
| 51 | Dificultad 1000 piezas → 1008 | ✅ superada | 1008 |
| 52 | Desafío diario determinista (mismo puzle para todos el mismo día) | ✅ superada | ('navidad-nieve-1', 'realista-courbet-2') |
| 53 | Primer desafío del día: Sobre Misterioso | ✅ superada | {'daily': ['2026-12-21'], 'pack': 2} |
| 54 | Ajustes: alto contraste, tamaño de texto y volumen de música independiente | ✅ superada | {'c': 'high', 'fs': '1.3', 'm': 0.2, 'a': 0.2} |
| 55 | Cambio de idioma en caliente | ✅ superada |  |
| 56 | Ajustes persistentes tras recargar | ✅ superada |  |
| 57 | Servicios de plataforma detectados | ✅ superada |  |
| 58 | Cooperativo: ambos en la misma sala con el mismo puzle | ✅ superada |  |
| 59 | Cooperativo: presencia real de los dos jugadores | ✅ superada | 2 |
| 60 | Cooperativo: el movimiento de A aparece en C (±2 px) | ✅ superada | ([-900, 752], [-900, 752]) |
| 61 | Chat: llega el mensaje y se modera | ✅ superada | Anahola ••••••, mira [enlace]SilenciarDenunciar |
| 62 | Espectador: ve el tablero en modo solo lectura | ✅ superada |  |
| 63 | Cooperativo: el puzle se completa en ambos | ✅ superada |  |
| 64 | Cooperativo: recompensa compartida | ✅ superada |  |
| 65 | Competitivo: sala de espera en ambos | ✅ superada |  |
| 66 | Competitivo: salida simultánea | ✅ superada |  |
| 67 | Competitivo: un único ganador (el primero en terminar) | ✅ superada | (1, 0) |
| 68 | Clasificación semanal con los dos jugadores | ✅ superada | 2 |
| 69 | Amistad mutua registrada | ✅ superada | 1 |
| 70 | Invitación recibida | ✅ superada | ['abc123'] |
| 71 | Multijugador sin errores | ✅ superada | [] |
| 72 | 500 piezas: carga 0.8 s, dibujo 1.3 ms (mediana) | ✅ superada | (817.7999999998137, 1.3000000002793968) |
| 73 | 1000 piezas: carga 1.3 s, dibujo 2.2 ms (mediana) | ✅ superada | (1282.5, 2.1999999997206032) |
| 74 | Móvil: ninguna pantalla se desborda en horizontal | ✅ superada | [] |
| 75 | Móvil: arrastre táctil de piezas | ✅ superada | [200.00000157092526, 299.99998718420744] |
| 76 | Móvil sin errores | ✅ superada | [] |

El multijugador se ha probado con un *mock* de la plataforma de artefactos (`tests/mock-platform.js`) que reproduce sus APIs `db`, `room` y `user` entre pestañas del mismo navegador (BroadcastChannel + localStorage). No hay jugadores simulados dentro del juego: el mock solo sustituye al servidor en las pruebas.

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
