// Funciona sin conexión. Con conexión, primero la red: así una versión nueva llega al abrir.
const V = 'turnos-1.0', F = ['./', 'index.html', 'estilo.css', 'nucleo.js', 'app.js', 'manifest.webmanifest', 'letras/grotesk.woff2', 'letras/serif.woff2', 'img/papel.webp', 'img/ronin_luna.webp', 'img/pincel_linea.webp', 'img/pincel_mancha.webp', 'img/icono-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('turnos-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
