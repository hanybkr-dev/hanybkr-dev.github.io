/* نظام إجازات الموظفين — خدمة العمل أوفلاين بعد أول فتح */
var CACHE = 'leave-app-v2';
var SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/favicon-32.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }).catch(function () {}));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) { if (k !== CACHE) return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function put(req, res) {
  try {
    var copy = res.clone();
    caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
  } catch (e) {}
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.indexOf('/programs/leave/app/') !== 0) return;

  var isDoc = req.mode === 'navigate' || url.pathname.slice(-1) === '/' || /\.html$/.test(url.pathname);

  if (isDoc) {
    // الصفحة نفسها: من النت الأول (عشان التحديثات توصل)، ولو مفيش نت من الكاش
    e.respondWith(
      fetch(req).then(function (r) { if (r && r.ok) put(req, r); return r; })
        .catch(function () { return caches.match(req, { ignoreSearch: true }).then(function (h) { return h || caches.match('./index.html'); }); })
    );
    return;
  }

  // باقي الملفات: من الكاش الأول مع تحديث في الخلفية
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) {
        fetch(req).then(function (r) { if (r && r.ok) put(req, r); }).catch(function () {});
        return hit;
      }
      return fetch(req).then(function (r) { if (r && r.ok) put(req, r); return r; })
        .catch(function () { return caches.match('./index.html'); });
    })
  );
});
