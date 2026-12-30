// Funciona sin conexión. Con conexión, primero la red: así una versión nueva llega al abrir.
importScripts('grupo.js', 'juntos.js');
const V = 'turnos-1.11', F = ['./', 'index.html', 'estilo.css', 'nucleo.js', 'comida-nucleo.js', 'captura.js', 'qr.js', 'grupo.js', 'juntos.js', 'deslizar.js', 'iconos.js', 'app.js', 'dia.js', 'semana.js', 'alarmas.js', 'avisos.js', 'vista.js', 'plantillas.js', 'informes.js', 'anio.js', 'comida.js', 'juntos-ui.js', 'manifest.webmanifest', 'letras/grotesk.woff2', 'letras/serif.woff2', 'img/papel.webp', 'img/ronin_luna.webp', 'img/pincel_linea.webp', 'img/pincel_mancha.webp', 'img/icono-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('turnos-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // El lector de capturas pesa y no cambia: se baja una vez, al usarlo.
  if (new URL(e.request.url).pathname.includes('/ocr/')) return e.respondWith(caches.open('lector-1').then(async x => { const y = await x.match(e.request); if (y) return y; const r = await fetch(e.request); if (r.ok) await x.put(e.request, r.clone()); return r; }));
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
// El aviso llega vacío: se mira aquí qué ha cambiado. Hay que enseñar siempre algo, o el teléfono deja de avisar.
self.addEventListener('push', e => e.waitUntil((async () => {
  const l = await Juntos.traer().catch(() => []), por = new Map(); for (const { g, x } of l) por.set(g.id, { g, l: [...(por.get(g.id)?.l || []), x] });
  if (!por.size) return self.registration.showNotification('Juntos', { body: 'Hay cambios en un grupo.', tag: 'juntos', icon: 'img/icono-192.png' });
  for (const [id, p] of por) await self.registration.showNotification(Juntos.nombre(p.g), { body: p.l.slice(0, 3).join('\n') + (p.l.length > 3 ? `\ny ${p.l.length - 3} más` : ''), tag: id, icon: 'img/icono-192.png' });
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => l[0] ? l[0].focus() : self.clients.openWindow('./#juntos'))); });
