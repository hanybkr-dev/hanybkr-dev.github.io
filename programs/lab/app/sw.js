const CACHE = 'lab-v1.0.10-r2';
const ASSETS = [
  './',
  'index.html',
  'assets/style.css?v=1.0.2',
  'assets/config.js?v=1.0.2',
  'assets/license.js?v=1.0.2',
  'assets/core.js?v=1.0.2',
  'assets/app.js?v=1.0.2',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'assets/apple-touch-icon.png',
  'assets/favicon.png',
  'assets/fonts/Cairo-400.ttf',
  'assets/fonts/Cairo-600.ttf',
  'assets/fonts/Cairo-700.ttf',
  'assets/fonts/Cairo-800.ttf',
  'manifest.webmanifest'
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  try{var _u=new URL(e.request.url);if(_u.pathname.indexOf('/assets/licence/')>-1||/\/codes[^\/]*\.js$/.test(_u.pathname)){e.respondWith(fetch(e.request).catch(function(){return caches.match(e.request)}));return;}}catch(_e){}

  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('index.html', { ignoreSearch: true })));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
    if (res && res.status === 200 && res.type === 'basic') {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
    }
    return res;
  }).catch(() => caches.match('index.html', { ignoreSearch: true }))));
});
