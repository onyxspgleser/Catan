// Keeps a copy of the game on the device so it opens with no internet.
// Online, the newest upload is always tried first; the saved copy is the fallback.
const CACHE = 'catan-v1', FILES = ['./', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('catan-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  const key = r.mode === 'navigate' ? './' : r;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const net = fetch(r, { cache: 'no-cache' }).then(async res => { if (res.ok) await cache.put(key, res.clone()); return res; });
    e.waitUntil(net.catch(() => { }));
    const saved = await cache.match(key, { ignoreSearch: true });
    if (!saved) return net;
    // weak signal: don't leave the player staring at a blank screen
    return Promise.race([net.then(res => res.ok ? res : saved).catch(() => saved), new Promise(ok => setTimeout(() => ok(saved), 3500))]);
  })());
});
