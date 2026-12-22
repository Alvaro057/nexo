# Limitaciones reales · NEXO · The Multiverse Restorer

Lista honesta de lo que hoy **no** hace el juego o hace con restricciones.

## Servidor y seguridad
1. ~~Supabase aún no está activado.~~ **Resuelto:** base de datos, funciones y acceso con Google activos en la web pública. Texto original: El proyecto `nexo` existe, pero la migración (`supabase/migrations/…_nexo_schema.sql`) y las funciones `run-start` / `run-finish` no se han aplicado: Supabase pide una confirmación que no se pudo mostrar en la sesión de desarrollo. Hasta que se apliquen y se rellene `config.js`, la versión autoalojada funciona en modo local (sin multijugador).
2. **En claude.ai los resultados no los valida un servidor.** La plataforma de artefactos no ejecuta código de servidor: la clasificación y los tiempos de carrera los informa cada cliente. Las reglas de la base de datos impiden escribir en el documento de otro jugador, pero un cliente modificado podría inflar sus propios puntos. La interfaz lo indica («los informa cada jugador»). Con Supabase sí hay validación (tiempo del servidor, mínimo humano por pieza, movimientos y token de un solo uso) y la interfaz marca ✓.
3. **Moderación del chat por lista de palabras** (cliente y, en Supabase, también en la base de datos), con límite de frecuencia, silenciar y denunciar. No hay moderación humana ni por IA. En claude.ai las denuncias solo las ve el propietario y los editores.
4. En claude.ai, las invitaciones guardan el código de sala y el destinatario en un documento legible por cualquier jugador con acceso al juego (no hay mensajes privados en esa plataforma). En Supabase son privadas (RLS).
5. Para jugar en línea en claude.ai cada jugador necesita permiso de **Colaborador** del artefacto; con permiso de solo lectura se puede mirar pero no mover.

## Multijugador
6. El chat en claude.ai no se guarda: quien entra tarde no ve los mensajes anteriores (en Supabase sí, los últimos 30).
7. El espectador ve el tablero cooperativo en tiempo real; en las carreras ve la clasificación y su propia copia del puzle, no las mesas de cada jugador.
8. Probado con dos o tres jugadores por sala; no se ha medido con salas grandes.

## Contenido
9. Las ilustraciones son fotografías y obras reales de dominio público/CC0 (lista completa en `LICENSES.md`). Algunas colecciones son pequeñas (Fantástico, Grabado, Cuento) y el evento de **Halloween usa postales procedurales** porque no se seleccionaron imágenes reales adecuadas.
10. El museo tiene 65 obras famosas, pero no todas las que se buscaron: «¡Sorprendido!» de Rousseau no pudo descargarse (Wikimedia limitaba las descargas) y faltan obras con derechos vigentes (Dalí, Hopper, Picasso…). Las imágenes de Wikimedia están a 1280 px de lado mayor y las del Met a 1800 px, así que en puzles muy grandes las piezas se ven algo blandas.
11. El sobre de «Obras Maestras» reutiliza la ilustración del antiguo Sobre de los Mundos hasta que haya una imagen propia.
12. La música es generativa (sintetizada en el navegador), no orquestal grabada.
13. Las imágenes importadas por el jugador se guardan solo en ese navegador (IndexedDB) y no se sincronizan.

## Plataforma
14. Probado en Chrome de escritorio y en emulación móvil. Safari y Firefox, lectores de pantalla y móviles de gama baja con 1000 piezas están pendientes. Los puzles de 2000–6000 piezas solo se han medido en escritorio; en móviles pueden quedarse sin memoria, y el juego lo avisa al elegirlos. Con 6000 piezas cada pieza usa poca resolución: de cerca se ve algo borrosa, sobre todo con imágenes pequeñas (ver `docs/TEST_REPORT.md`).
15. El artefacto de claude.ai no tiene miniatura; puede añadirse desde el menú Compartir.
16. No hay compras con dinero real ni anuncios (por diseño).
