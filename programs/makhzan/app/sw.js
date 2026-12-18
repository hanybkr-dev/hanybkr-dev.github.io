/* ===== Service Worker — يخزن كل ملفات البرنامج للعمل بدون نت ===== */
var CACHE = 'makhzan-v9-r3';
var ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/styles.css',
  './assets/app.js',
  './assets/seed.js',
  './assets/license.js',
  './assets/hany.webp',
  './assets/fonts/cairo-local.css',
  './assets/fonts/cairo-1.woff2',
  './assets/fonts/cairo-2.woff2',
  './assets/fonts/cairo-3.woff2',
  './assets/fonts/cairo-4.woff2',
  './assets/fonts/cairo-5.woff2',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/favicon-32.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return c.addAll(ASSETS).catch(function () {
        /* لو ملف واحد فشل، نكمل الباقي بدل ما التسطيب كله يفشل */
        return Promise.all(ASSETS.map(function (u) {
          return c.add(u).catch(function () {});
        }));
      });
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  try{var _u=new URL(e.request.url);if(_u.pathname.indexOf('/assets/licence/')>-1||/\/codes[^\/]*\.js$/.test(_u.pathname)){e.respondWith(fetch(e.request).catch(function(){return caches.match(e.request)}));return;}}catch(_e){}

  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  /* أي طلب لسيرفر تاني (زي التحقق من الكود) يروح للنت مباشرة */
  if (url.origin !== location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put('./index.html', copy); });
        return res;
      }).catch(function () {
        return caches.match('./index.html').then(function (r) { return r || caches.match('./'); });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
    })
  );
});
