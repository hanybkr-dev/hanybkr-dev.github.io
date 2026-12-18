/* Service Worker — البرنامج بيفتح من غير نت بعد أول زيارة */
var CACHE = 'taqsit-v5';
var FILES = ['./', './index.html', './assets/css/app.css', './assets/icon.svg',
  './assets/js/logic.js', './assets/js/store.js?v=demo1', './assets/js/ui.js', './assets/js/lic.js',
  './assets/js/guide.js', './assets/js/views1.js?v=demo1', './assets/js/views2.js', './assets/js/app.js?v=demo1'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES).catch(function () {}); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.indexOf('/api/') > -1) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok) { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, cp); }); }
        return res;
      }).catch(function () { return caches.match('./index.html'); });
    })
  );
});
