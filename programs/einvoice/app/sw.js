/* ===== نظام الفاتورة الإلكترونية — Service Worker: تشغيل كامل من غير نت ===== */
var CACHE = 'einvoice-shell-v5-r3';

var ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/styles.css',
  './assets/accounting.css',
  './assets/fonts/cairo-local.css',
  './assets/fonts/cairo-1.woff2',
  './assets/fonts/cairo-2.woff2',
  './assets/fonts/cairo-3.woff2',
  './assets/hany.webp',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-192.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/favicon-32.png',
  './assets/seed.js',
  './assets/license.js',
  './assets/core.js',
  './assets/v1-dashboard.js',
  './assets/v2-customers-items.js',
  './assets/v3-invoices.js',
  './assets/v4-credits.js',
  './assets/v5-etax.js',
  './assets/v6-reports.js',
  './assets/v7-settings.js',
  './assets/boot.js',
  './assets/pwa.js'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { return k === CACHE ? null : caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  try{var _u=new URL(e.request.url);if(_u.pathname.indexOf('/assets/licence/')>-1||/\/codes[^\/]*\.js$/.test(_u.pathname)){e.respondWith(fetch(e.request).catch(function(){return caches.match(e.request)}));return;}}catch(_e){}

  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  /* التحقق من كود التفعيل على السيرفر: شبكة فقط، مش بيتخزن */
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put('./index.html', copy); });
        return res;
      }).catch(function () {
        return caches.match('./index.html').then(function (hit) { return hit || caches.match('./'); });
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
      });
    })
  );
});
