const V = 'teplishe-2', FILES = ['./', 'index.html', 'app.css', 'ear.js', 'songs.js', 'piano.js', 'sound.js', 'worklet.js', 'cat.js', 'town.js', 'app.js', 'manifest.webmanifest', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// спершу мережа (щоб оновлення приходили), без мережі — збережене; шрифти — одразу зі сховища
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return; const font = /fonts\.(googleapis|gstatic)\.com/.test(e.request.url); if (!font && !e.request.url.startsWith(self.location.origin)) return;
  const net = () => fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; });
  e.respondWith(font ? caches.match(e.request).then(r => r || net()) : net().catch(() => caches.match(e.request, { ignoreSearch: true })));
});
