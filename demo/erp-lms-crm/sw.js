/* service worker — الديمو الكبير: الشبكة الأول، والكاش احتياطي للأوفلاين */
var CACHE = 'erp-demo-v2';
var FILES = ['./', './index.html', './manifest.webmanifest', './assets/app.js', './assets/data.js', './assets/icon-192.png', './assets/icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES).catch(function () {}); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function isLive(u) {
  return u.pathname.indexOf('/assets/licence/') > -1 || /\/codes[^/]*\.js$/.test(u.pathname);
}

self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u; try { u = new URL(r.url); } catch (err) { return; }
  if (u.origin !== self.location.origin) return;
  /* الأكواد والترخيص: من الشبكة الأول دايمًا */
  if (isLive(u)) {
    e.respondWith(fetch(r).then(function (res) {
      if (res && res.ok) { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put(r, cp); }); }
      return res;
    }).catch(function () { return caches.match(r); }));
    return;
  }
  /* الصفحات: من الشبكة الأول، ولو مفيش نت نرجّع الكاش */
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(function (res) {
      if (res && res.ok) { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put('./index.html', cp); }); }
      return res;
    }).catch(function () { return caches.match('./index.html'); }));
    return;
  }
  e.respondWith(caches.match(r).then(function (hit) {
    if (hit) return hit;
    return fetch(r).then(function (res) {
      if (res && res.ok) { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put(r, cp); }); }
      return res;
    }).catch(function () { return caches.match('./index.html'); });
  }));
});
