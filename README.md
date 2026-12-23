# NEXO · The Multiverse Restorer

Juego web de puzles con fotografías y obras maestras **reales** de dominio público. Eres Vesper, el último Restaurador: recorre una campaña de 12 mundos, colecciona ilustraciones, restaura el Museo del Multiverso y juega con otras personas en salas cooperativas y competitivas.

- **Motor clásico de puzles** en Canvas 2D: las piezas se quedan donde las sueltas, nunca vuelven solas a la bandeja. Bandejas por color, selección múltiple, rotación, zoom, táctil, 12–6000 piezas (hasta 1000 en campaña y multijugador).
- **Campaña**: 12 mundos, 60 puzles, cinemáticas, diálogos, mapa interactivo, misiones secundarias, secretos, puzle final por mundo y transformación visual al restaurar.
- **Pase de temporada** gratuito: 30 niveles al mes con título, marco y aura exclusivos.
- **Avisos** al móvil u ordenador: invitaciones, desafío diario y fin de evento.
- **Portal de Vesper** (gacha sin dinero real): las cartas se consiguen con destellos que se ganan jugando. Portal destacado cada 14 días con carta estrella (50 % y garantía), portal permanente, probabilidades publicadas, seguridad a las 60 tiradas, tirada de 10 con épica asegurada e historial.
- **Colecciones y tienda**: 428 cartas (13 Colecciones NEXO originales de 10 ilustraciones, que van rotando como destacado del Portal) con 6 rarezas (las de cada mundo solo se ganan en la campaña y 27 solo en el desafío diario), 15 estilos, álbum con siluetas; una tienda con 8 tipos de sobre, aspectos, auras, mesas, efectos y sonidos, todo pagado con monedas del juego; con probabilidades publicadas, garantías, polvo de duplicados y fabricación. Todo se gana jugando; no hay dinero real.
- **Tu galería**: salas propias donde cuelgas los puzles que has montado, eliges marco y ves su ficha (autor, fecha, mejores tiempos, estrellas de dominio y, en las 65 obras maestras, movimiento, contexto y curiosidades). Se abre una sala nueva cada 5 puzles; tus amigos la ven tal como la colocas.
- **Tus cartas importan**: libre, zen y contrarreloj solo se juegan con ilustraciones que tienes (mazo inicial de 8). Cada carta tiene 3 estrellas de dominio (100, 500 y 1000 piezas) y las más raras dan más recompensa.
- **Modos**: campaña, libre, zen, contrarreloj, desafío diario, supervivencia, imagen propia, eventos (Navidad, Halloween, verano).
- **Progresión**: XP y 8 rangos, monedas, fragmentos, polvo, títulos, cosméticos (aspectos, accesorios, auras, marcos, mesas, efectos, sonidos, música), logros, misiones diarias y semanales, rachas.
- **Supervivencia** (solo o en sala): oleadas de puzles que crecen desde 2 piezas mientras las sombras atacan el marco; se tocan para destruirlas y cada unión lanza una onda de luz. En sala, mismas oleadas para todos y gana el último en pie.
- **Multijugador real**: cooperativo con cursores y piezas ajenas en vivo, competitivo con salida simultánea, espectador, chat moderado, reconexión, amigos, invitaciones, clasificación semanal y general, historial y perfil.
- Español/inglés, tres volúmenes independientes, alto contraste, movimiento reducido, tamaño de texto, tema claro.

## Estructura
```
index.html, config.js        página y configuración pública (sin secretos)
css/nexo.css                 sistema visual
js/core/                     utilidades, i18n, audio (Web Audio)
js/engine/                   motor de puzles (formas y Canvas)
js/art/                      marca (Vesper, iconos, sobres), escenas procedurales, filtros de estilo
js/data/                     campaña, museo, catálogo de cartas
js/game/                     perfil y progresión, sobres, controlador de partida
js/net/                      backend (claude.ai | Supabase | local) y multijugador
js/ui/                       pantallas, cinemáticas y diálogos
assets/                      imágenes reales (lib, museum, photo) y tipografías
supabase/                    migración SQL y Edge Functions
tests/                       pruebas E2E con Playwright
docs/                        documentación técnica, informe de pruebas y limitaciones
LICENSES.md                  inventario de licencias de cada imagen y tipografía
```

## Jugar en local
No hay paso de compilación. Sirve la carpeta con cualquier servidor estático:
```bash
python3 -m http.server 8770
# abre http://localhost:8770
```
Sin `config.js` rellenado el juego funciona entero en modo local, salvo multijugador, amigos y clasificación.

## Publicar (hosting estático)
Sube la carpeta tal cual a GitHub Pages, Netlify, Vercel, Cloudflare Pages o similar. En GitHub Pages: *Settings → Pages → Deploy from a branch → main / (root)*.

## Activar el backend de Supabase
1. **Base de datos**: aplica `supabase/migrations/20261221000001_nexo_schema.sql` (SQL Editor del panel, o `supabase db push` con la CLI).
2. **Funciones**: `supabase functions deploy run-start` y `supabase functions deploy run-finish` (usan las variables `SUPABASE_URL`, `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` que Supabase inyecta en el servidor).
3. **Autenticación**: *Authentication → Providers* → activa **Anonymous sign-ins** (y Email si quieres que los jugadores guarden su cuenta con enlace mágico).
4. **Cliente**: en `config.js` pon la URL del proyecto y la **clave publicable** (`sb_publishable_…` o la anon). Nunca la `service_role`.
5. Revisa *Advisors → Security* en el panel.

En claude.ai el mismo código usa automáticamente los servicios de la plataforma de artefactos (db, room, user).

## Pruebas
```bash
pip install playwright && python3 -m playwright install chromium
python3 -m http.server 8770 &
python3 tests/qa.py            # todos los grupos
python3 tests/qa.py multi perf # grupos concretos
```
Resultados en `docs/TEST_REPORT.md`; limitaciones conocidas en `docs/LIMITATIONS.md`; arquitectura en `docs/TECHNICAL.md`.

## Novedades de progresión
- **Camino del restaurador:** premios en cada nivel del 2 al 60, 17 objetos y 6 títulos fijos. Se abre desde el nivel de la cabecera.
- **Colecciones completas:** cada colección NEXO da un título, un marco de galería y un ambiente de sala.
- **Portal de Vesper:** una mesa exclusiva por portal destacado; las cartas repetidas dan esquirlas que se gastan en el Intercambio.
- **Tienda ampliada:** más mesas, marcos, efectos y sonidos.
- Sin dinero real, sin cuentas atrás para meter prisa y sin objetos que desaparezcan para siempre.
