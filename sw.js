/* NEXO · service worker: abre al instante en visitas siguientes y funciona sin conexión con lo ya visto.
   Código, estilos y página: primero la red (para recibir actualizaciones), si no hay red, la copia guardada.
   Imágenes y fuentes: primero la copia guardada; las que no estén se descargan y se guardan al usarlas. */
const VERSION = 'nexo-v' + '202612240232';
const CORE = ['./', 'index.html', 'css/nexo.css', 'manifest.webmanifest', 'assets/icon-192.png', 'assets/art/fondo-titulo.jpg', 'assets/art/vesper-heroe.jpg', 'assets/art/vesper-etapa4.webp', 'assets/art/ui-menu-santuario.jpg',   'config.js',   'js/core/util.js',   'js/core/i18n.js',   'js/art/scenes.js',   'js/art/worlds-art.js',   'js/art/styles.js',   'js/art/brand.js',   'js/data/worlds.js',   'js/data/museum.js',   'js/data/catalog.js',   'js/data/season.js',   'js/core/audio.js',   'js/game/profile.js',   'js/game/packs.js',   'js/game/gacha.js',   'js/net/backend.js',   'js/net/mp.js',   'js/net/push.js',   'js/net/log.js',   'js/engine/shapes.js',   'js/engine/tables.js',   'js/engine/mechanics.js',   'js/engine/engine.js',   'js/game/play.js',   'js/game/survival.js',   'js/ui/core.js',   'js/ui/shell.js',   'js/ui/story.js',   'js/ui/screens-main.js',   'js/ui/screens-collect.js',   'js/ui/screens-social.js',   'js/main.js', ];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k.startsWith('nexo-')).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url); if (url.origin !== location.origin) return;
  const isAsset = /\/assets\//.test(url.pathname) && !/\.json$/.test(url.pathname);
  if (isAsset) {
    e.respondWith(caches.open(VERSION).then(async (c) => { const hit = await c.match(req); if (hit) return hit; const res = await fetch(req); if (res.ok) c.put(req, res.clone()); return res; }));
  } else {
    e.respondWith(fetch(req).then((res) => { if (res.ok) { const cp = res.clone(); caches.open(VERSION).then((c) => c.put(req, cp)); } return res; }).catch(() => caches.match(req).then((r) => r || caches.match('index.html'))));
  }
});

/* avisos push: se muestran aunque el juego esté cerrado; al pulsarlos se abre (o se enfoca) el juego en la pantalla adecuada */
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'NEXO', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'NEXO', { body: d.body || '', icon: 'assets/icon-192.png', badge: 'assets/icon-192.png', tag: d.tag || 'nexo', renotify: !!d.tag, data: { url: d.url || '' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = new URL('./' + ((e.notification.data && e.notification.data.url) || ''), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) if (c.url.startsWith(self.registration.scope)) { c.postMessage({ nexoNav: (e.notification.data && e.notification.data.url) || '' }); return c.focus(); }
    return self.clients.openWindow(target);
  }));
});
