/* service worker — السنتر التعليمي */
const C='santer-pwa-v23-r2';
const SHELL=['./','./index.html','./manifest.webmanifest','./icons/pwa-192.png','./icons/pwa-512.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL).catch(()=>{})))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C&&k.indexOf('santer-pwa-')===0).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  try{var _u=new URL(e.request.url);if(_u.pathname.indexOf('/assets/licence/')>-1||/\/codes[^\/]*\.js$/.test(_u.pathname)){e.respondWith(fetch(e.request).catch(function(){return caches.match(e.request)}));return;}}catch(_e){}

  const r=e.request; if(r.method!=='GET') return;
  if(r.mode==='navigate'){ e.respondWith(fetch(r).catch(()=>caches.match('./index.html'))); return; }
  e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{ if(res&&res.ok&&new URL(r.url).origin===location.origin){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))} return res; }).catch(()=>hit)));
});
