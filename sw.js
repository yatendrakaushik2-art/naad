/*
 * Naad service worker: makes the app installable and usable offline.
 *
 * Strategy
 *   - Recordings (audio/): cache first, in their own cache. A recording is fetched once,
 *     the first time it is played, and never again. Bumping SHELL does not throw them away.
 *   - Everything else on this site: network first, so a new release shows at once,
 *     with the cached copy as the fallback when offline.
 *   - Other sites (the font): cache first.
 *
 * Releasing: bump SHELL on every release, and the ?v= on sounds.js and gayatri.js in index.html and the version in the Guide credit. Bump AUDIO only if a recording changes.
 */
const SHELL = 'naad-v13';
const AUDIO = 'naad-audio-v1';
const FILES = ['./', './index.html', './full.html', './v4.html', './sounds.js', './gayatri.js', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== AUDIO).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const own = url.origin === self.location.origin;

  if (own && url.pathname.includes('/audio/')) {
    e.respondWith(caches.open(AUDIO).then(async (cache) => {
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    }));
    return;
  }

  e.respondWith(caches.open(SHELL).then(async (cache) => {
    const keep = (res) => { if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()); return res; };
    if (own) {
      try { return keep(await fetch(req.url, { cache: 'no-cache' })); }   // ask the server every time, so the browser's own cache cannot serve an old release
      catch (err) { return (await cache.match(req, { ignoreSearch: true })) || (await cache.match('./index.html')); }
    }
    return (await cache.match(req)) || keep(await fetch(req));
  }));
});
