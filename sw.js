/* Xprove — the service worker.
   The whole app is one HTML file, so there is very little to cache. Two rules:
   - the page itself is served from the cache at once and refreshed behind it, so a new build of the
     app arrives on the next open without anyone touching this file;
   - everything else is cache-first.
   Nothing here reads, writes or clears localStorage. His ticks, meals, weights and the products he
   typed off a label live there, they belong to the app, and a new build must never touch them. */

const CACHE = 'xprove-v77-1';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.png',
  './icon-192.png',
  './badge-96.png',
  './icon-512.png',
  './icon-maskable.png',
  './icon-maskable-192.png',
  './icon-maskable-512.png'
];

// A new build gets a new CACHE name: the old cache is dropped on activate, so the phone cannot keep
// serving an old copy out of a cache nobody updates.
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

  const isPage = req.mode === 'navigate' || req.destination === 'document';
  if (isPage) {
    // Stale-while-revalidate: the page opens instantly from the cache, and the fresh copy is fetched
    // in the background and kept for the next open. That is how a new index.html reaches the phone
    // without a new worker and without a white screen on a slow connection.
    event.respondWith(
      caches.match('./index.html').then((hit) => {
        const fresh = fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('./index.html', copy)).catch(() => {});
          }
          return res;
        }).catch(() => hit);
        return hit || fresh;
      })
    );
    return;
  }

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

/* A tap on a notification has to land in the app, not in a browser tab.
   The notification is shown by this worker, so the worker owns the tap: claim the event, look for a
   window that is already this app and focus it, and only when there is none open the app's own start
   URL. Nothing else is done with the event, so nothing else gets to open a page. */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const scope = self.registration.scope;
  const start = new URL('./', scope).href;
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of open) {
      if (client.url && client.url.indexOf(scope) === 0) {
        try { return await client.focus(); } catch (e) { /* fall through to opening it */ }
      }
    }
    if (self.clients.openWindow) return self.clients.openWindow(start);
    return null;
  })());
});
