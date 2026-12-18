/* offline app shell — مركز صيانة (نسخة المسار /siyana) */
const BASE = '/siyana';
const CACHE = 'siyana-shell-v3';
/* عناوين نظيفة بدون .html — Pages بيعمل 308 من /siyana/index.html لـ /siyana/ */
const SHELL = [BASE + '/', BASE + '/admin', BASE + '/manifest.webmanifest', BASE + '/icons/icon-192.png'];

/* الردود اللي جاية من redirect مبتنفعش تترد على navigation، فبنفكها لرد عادي */
async function clean(res) {
  if (!res) return null;
  if (!res.redirected) return res;
  const body = await res.blob();
  return new Response(body, { status: res.status, statusText: res.statusText, headers: new Headers(res.headers) });
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    for (const u of SHELL) {
      try {
        const r = await fetch(new Request(u, { cache: 'reload' }));
        if (r && r.ok) await c.put(u, await clean(r));
      } catch (err) {}
    }
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE && k.indexOf('siyana-') === 0).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === BASE + '/api' || url.pathname.indexOf(BASE + '/api/') === 0) return; // الشبكة بس — مفيش كاش للترخيص أو المزامنة
  if (url.pathname.indexOf(BASE + '/') !== 0 && url.pathname !== BASE) return;              // بره نطاق البرنامج

  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const net = fetch(req).then(async (r) => {
        if (r && r.ok) { try { await c.put(BASE + '/', await clean(r.clone())); } catch (err) {} }
        return r;
      }).catch(() => null);
      const fresh = await net;
      if (fresh) return fresh;
      let cached = await c.match(BASE + '/');
      if (!cached) cached = await c.match(BASE + '/index.html');
      cached = await clean(cached);
      return cached || new Response('<h1>البرنامج محتاج يتفتح مرة واحدة بالنت</h1>', { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
    })());
    return;
  }

  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req);
    if (hit) return hit;
    try {
      const r = await fetch(req);
      if (r && r.ok && r.type === 'basic') { try { await c.put(req, await clean(r.clone())); } catch (err) {} }
      return r;
    } catch (err) {
      return new Response('', { status: 504 });
    }
  })());
});
