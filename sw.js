// Ocre sans reseau : le site d'abord, sinon la derniere copie gardee sur l'appareil
const C = 'ocre';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== self.location.origin) return;
  const cle = u.origin + u.pathname.replace(/index\.html$/, '');
  e.respondWith((async () => {
    const c = await caches.open(C);
    try { const x = await fetch(r.mode === 'navigate' ? u.origin + u.pathname : r, { cache: 'no-cache' }); if (x.status === 200) { const k = x.clone(); e.waitUntil(c.put(cle, k).catch(() => {})); } return x; }
    catch (err) { const k = await c.match(cle); if (k) return k; throw err; }
  })());
});
