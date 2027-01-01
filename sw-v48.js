/* سبورة العلوم — service worker
   الطريقة: الصفحة (navigation) بتتجاب من الشبكة الأول وبعدين الكاش،
   فالتحديث بيوصل مع أول reload. باقي الملفات من الكاش وبعدين الشبكة. */
const VER = 'sb-v48';
/* الصفحة نفسها مش في القايمة: أول ما تتفتح بتتخزّن من نفس الطلب، فمش محتاجة تنزيل تاني */
const SHELL = ['./lazy.js', './manifest.json',
               './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png'];

self.addEventListener('install', ev => {
  ev.waitUntil((async () => {
    const c = await caches.open(VER);
    await Promise.allSettled(SHELL.map(u => c.add(new Request(u, {cache:'reload'}))));
  })());
});

self.addEventListener('activate', ev => {
  ev.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== VER).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', ev => {
  if (ev.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (req.mode === 'navigate') {
    ev.respondWith((async () => {
      const cache = await caches.open(VER);
      try {
        const fresh = await Promise.race([
          fetch(req),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000))
        ]);
        if (fresh && fresh.ok) { cache.put(req, fresh.clone()); return fresh; }
        throw new Error('bad');
      } catch (e) {
        return (await cache.match(req)) || (await cache.match('./science-board.html')) || (await cache.match('./')) || Response.error();
      }
    })());
    return;
  }

  /* كتب /books/*.pdf: أول ما تفتح تتخزن على الجهاز، وبعدها تتجاب من الكاش
     من غير ما تنزل تاني (أكبر كتاب 23 ميجا). مش precache. */
  if(/\/books\/[^/]+\.pdf$/i.test(url.pathname)){
    ev.respondWith((async () => {
      const cache = await caches.open(VER);
      const hit = await cache.match(req);
      if (hit) return hit;
      try {
        const r = await fetch(req);
        if (r && r.ok) { try { await cache.put(req, r.clone()); } catch(e){} }
        return r;
      } catch(e){ return new Response('', {status: 504, statusText: 'offline'}); }
    })());
    return;
  }

  /* lazy.js و index.html: الشبكة الأول (النسخة بتبدل مع ?v=)، والكاش احتياطي */
  if(/\.js$/.test(url.pathname) && /lazy\.js$/.test(url.pathname)){
    ev.respondWith((async () => {
      const cache = await caches.open(VER);
      try {
        const fresh = await Promise.race([fetch(req), new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),4000))]);
        if(fresh && fresh.ok){ cache.put(req, fresh.clone()); return fresh; }
        throw new Error('bad');
      } catch(e){ return (await cache.match(req)) || Response.error(); }
    })());
    return;
  }
  ev.respondWith((async () => {
    const cache = await caches.open(VER);
    const hit = await cache.match(req);
    if (hit) {
      fetch(req).then(r => { if (r && r.ok) cache.put(req, r.clone()); }).catch(() => {});
      return hit;
    }
    try {
      const r = await fetch(req);
      if (r && r.ok && url.pathname.indexOf('/api/') === -1) cache.put(req, r.clone());
      return r;
    } catch (e) {
      return new Response('', {status: 504, statusText: 'offline'});
    }
  })());
});
