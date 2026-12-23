const VERSION = 'militaryguide-4';
const FILES = ['./', 'index.html', 'cloud.bundle.js', 'firebase-config.js', 'manifest.json', 'stencil.woff2', 'condensed.woff2', 'barlow400.woff2', 'barlow600.woff2', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('militaryguide-') && n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())));
// Netz zuerst, bei schlechtem Empfang nach 3 Sekunden die gespeicherte Fassung
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const net = fetch(u.href, { cache: 'no-cache' }).then(async r => { if (r.ok) (await caches.open(VERSION)).put(u.pathname, r.clone()); return r; });
  const saved = () => caches.match(u.pathname, { ignoreSearch: true });
  e.respondWith((async () => {
    const slow = new Promise(ok => setTimeout(() => ok(null), 3000));
    const first = await Promise.race([net.catch(() => null), slow]);
    return first || (await saved()) || net;
  })());
});
