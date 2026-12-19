/* Service worker : permet d'utiliser le jeu sans internet une fois installé.
   - en ligne : on prend toujours la version la plus récente (et on la garde en réserve)
   - hors ligne : on utilise la version gardée en réserve */
const CACHE = 'bingo-3d-v1';

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const base = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];
    await cache.addAll(base);
    // on garde aussi les fichiers du jeu (JS, CSS) cités dans la page d'accueil
    try {
      const html = await (await fetch('./index.html', { cache: 'reload' })).text();
      const fichiers = [...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map(m => m[1]);
      await cache.addAll(fichiers);
    } catch (e) { /* tant pis : ils seront gardés à la première utilisation */ }
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(noms => Promise.all(noms.filter(n => n !== CACHE).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.location.origin)) return;
  event.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok) { const copie = res.clone(); caches.open(CACHE).then(c => c.put(req, copie)); }
        return res;
      })
      .catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
  );
});
