const V = '6', VERSION = 'militaryguide-' + V;
const FILES = ['./', 'index.html', 'cloud.bundle.js', 'firebase-config.js', 'manifest.json', 'stencil.woff2', 'condensed.woff2', 'barlow400.woff2', 'barlow600.woff2', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
// Neue Version komplett holen. Fehlt etwas oder ist index.html noch die alte, bleibt die bisherige App in Betrieb.
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(VERSION);
  await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
  for (const f of ['./', 'index.html']) {
    if (!(await (await c.match(f)).text()).includes('data-v="' + V + '"')) { await caches.delete(VERSION); throw new Error('index.html ist noch alt'); }
  }
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('militaryguide-') && n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())));
// Immer sofort vom Geraet, nie auf das Netz warten
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(u.origin + u.pathname)).then(r => r || fetch(e.request)));
});
