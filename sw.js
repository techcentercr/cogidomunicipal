/* Service worker del Código Municipal CR: navegación red-primero (contenido
   fresco, caché de respaldo offline) y caché-primero para activos estáticos. */
const CACHE = 'cm-cr-v5';
const ARCHIVOS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(ARCHIVOS); }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== 'GET') return;
  const esNavegacion = e.request.mode === 'navigate'
    || (url.pathname.endsWith('/') || url.pathname.endsWith('index.html'));
  if (esNavegacion) {
    // Red primero: el visitante siempre recibe la versión publicada al estar
    // en línea; si no hay red, se sirve la última copia guardada.
    e.respondWith(
      fetch(e.request).then(function (res) {
        const copia = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copia); });
        return res;
      }).catch(function () {
        return caches.match('./index.html', { ignoreSearch: true });
      })
    );
    return;
  }
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(e.request).then(function (res) {
        const copia = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copia); });
        return res;
      }).catch(function () {
        return caches.match('./index.html');
      });
    })
  );
});
