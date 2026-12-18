const CACHE = 'leave-app-v1';
const BASE = location.pathname.indexOf('/leave/sw.js') === 0 ? '/leave' : '';
const ASSETS = [
  BASE + '/', BASE + '/index.html', BASE + '/app.js', BASE + '/styles.css', BASE + '/manifest.webmanifest',
  BASE + '/icons/icon-192.png', BASE + '/icons/icon-512.png', BASE + '/icons/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.pathname.startsWith(BASE + '/api/') || url.origin !== location.origin) return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(event.request, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(event.request).then((r) => r || caches.match(BASE + '/index.html'))),
  );
});
