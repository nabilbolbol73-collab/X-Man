/* Lean Build — the service worker.
   The whole app is one HTML file, so there is very little to cache and the strategy is cache-first:
   the page opens instantly and opens with no connection at all.
   Nothing here reads, writes or clears localStorage. His ticks, meals, weights and sets live there,
   they belong to the app, and a new build of this worker must never touch them. */

const CACHE = 'lean-build-v56-4';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.png',
  './icon-maskable.png'
];

// A new build gets a new CACHE name: the old cache is dropped on activate, so the phone cannot keep
// serving last week's app out of a cache nobody updates.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Only this app's own files come from the cache. A video link or a source link goes to the network.
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
