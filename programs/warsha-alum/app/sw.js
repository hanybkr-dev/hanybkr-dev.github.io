const C = 'warsha-v1';
const FILES = ['./', './index.html', './css/app.css', './js/core.js', './js/data.js', './js/calc.js', './js/views.js', './js/views2.js', './js/views3.js', './js/boot.js', './manifest.webmanifest', './icon.svg', './guide-ar.html', './guide-en.html'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { const cl = res.clone(); caches.open(C).then(c => c.put(e.request, cl)); return res; }).catch(() => caches.match('./index.html'))));
});
