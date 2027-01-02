/* Hanady's Biology Board — service worker
   الطريقة: الصفحة (navigation) بتتجاب من الشبكة الأول وبعدين الكاش،
   فالتحديث بيوصل مع أول reload. باقي الملفات من الكاش وبعدين الشبكة.
   كتب الوزارة (/books/*.pdf) ليها قاعدة لوحدها: كاش ثابت + stale-while-revalidate. */
const VER = 'sb-v82w';
/* كاش الكتب: اسمه ثابت ما يتغيرش مع رقم النسخة، عشان تحديث السبورة ما يمسحش الكتب اللي اتنزلت */
const BOOKS = 'sb-books-v1';
const BOOK_MAX = 5;                 /* أقصى عدد كتب في الكاش — الأقدم بيتشال */
const SHELL = ['./', './index.html', './lazy.js', './games.js', './manifest.json',
               './student.html', './library.html', './install.html', './animals.html', './lab.html',
               './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png',
               './grades-index.json', './grades-eg.json','./qbank/manifest.json', './games-data.json',
               './library-formulas.json', './library-units.json', './curriculum-index.json',
               './vendor/three.min.js', './vendor/GLTFLoader.js'];
/* ملفات CDN (pdf.js مثلًا) بتتخزن أول ما تتحمّل، عشان الكتب تفتح أوفلاين بعد أول فتحة */
const CDN = 'sb-cdn-v1';
const CDN_HOSTS = ['cdn.jsdelivr.net','unpkg.com','raw.githubusercontent.com'];

/* الكتب مش في قايمة التسجيل الأولي (precache) خالص: 164 ميجا هتقتل الفون.
   بتتخزن أول ما تتفتح، وبعد كده بتتقدم من الكاش. */

function isBook(url){
  return url.pathname.indexOf('/books/') !== -1 && /\.pdf$/i.test(url.pathname);
}

self.addEventListener('install', ev => {
  ev.waitUntil((async () => {
    const c = await caches.open(VER);
    await Promise.allSettled(SHELL.map(u => c.add(new Request(u, {cache:'reload'}))));
  })());
});

self.addEventListener('activate', ev => {
  ev.waitUntil((async () => {
    const keys = await caches.keys();
    /* كل الكاشات القديمة تتمسح — ما عدا كاش النسخة الحالية وكاش الكتب */
    await Promise.all(keys.filter(k => k !== VER && k !== BOOKS).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', ev => {
  if (ev.data === 'SKIP_WAITING') self.skipWaiting();
});

/* ===== كتب الوزارة ===== */
async function trimBooks(cache){
  try{
    const keys = await cache.keys();
    if (keys.length <= BOOK_MAX) return;
    const extra = keys.slice(0, keys.length - BOOK_MAX);   /* الأقدم إدخالًا */
    for (const k of extra) { await cache.delete(k); }
  }catch(e){}
}
async function putBook(url, resp){
  try{
    const c = await caches.open(BOOKS);
    await c.put(url, resp);
    await trimBooks(c);
  }catch(e){}
}
/* طلب جزء من الكتاب (Range) من نسخة كاملة مخزّنة: نرجّع 206 مقطوعة من الكاش */
async function rangeFromCache(req, hit){
  let m = /^bytes=(\d*)-(\d*)$/.exec((req.headers.get('range') || '').trim());
  if (!m) return null;
  const blob = await hit.clone().blob();
  const size = blob.size;
  let start, end;
  if (m[1] === '') {
    if (m[2] === '') return null;
    const n = parseInt(m[2], 10);
    start = Math.max(0, size - n); end = size - 1;
  } else {
    start = parseInt(m[1], 10);
    end = (m[2] === '') ? size - 1 : Math.min(parseInt(m[2], 10), size - 1);
  }
  if (!(start >= 0) || start > end || start >= size) {
    return new Response('', {status:416, headers:{'content-range':'bytes */' + size}});
  }
  const part = blob.slice(start, end + 1);
  return new Response(part, {
    status: 206, statusText: 'Partial Content',
    headers: {
      'content-type': 'application/pdf',
      'content-length': String(end - start + 1),
      'content-range': 'bytes ' + start + '-' + end + '/' + size,
      'accept-ranges': 'bytes'
    }
  });
}
/* بعض الردود بترجع من غير Accept-Ranges (نسخة مخزّنة، أو بروكسي)، وساعتها pdf.js
   بيسيب طلب الملف الكامل شغّال وبيحمّل الكتاب كله. بنضمن الهيدر على طول. */
function withRanges(resp){
  try{
    if (!resp || !resp.ok) return resp;
    if ((resp.headers.get('accept-ranges') || '').toLowerCase() === 'bytes') return resp;
    const h = new Headers(resp.headers);
    h.set('accept-ranges', 'bytes');
    return new Response(resp.body, {status: resp.status, statusText: resp.statusText, headers: h});
  }catch(e){ return resp; }
}

function handleBook(ev, req, url){
  const key = url.href;
  const rng = req.headers.get('range');

  ev.respondWith((async () => {
    let cache = null, hit = null;
    try{ cache = await caches.open(BOOKS); hit = await cache.match(key); }catch(e){}

    if (rng) {
      if (hit) {
        try{ const r = await rangeFromCache(req, hit); if (r) return r; }catch(e){}
      }
      /* مفيش نسخة كاملة مخزّنة: الطلب يروح للشبكة زي ما هو (الأجزاء اللي بتتفرج عليها بس) */
      try{ return await fetch(req); }
      catch(e){ return new Response('', {status:504, statusText:'offline'}); }
    }

    if (hit) {
      /* من الكاش فورًا + تحديث في الخلفية (stale-while-revalidate) */
      (async () => {
        try{
          const fresh = await fetch(key, {cache:'no-cache'});
          if (!fresh || !fresh.ok || fresh.status !== 200) return;
          const oldTag = hit.headers.get('etag'), newTag = fresh.headers.get('etag');
          if (oldTag && newTag && oldTag === newTag) return;   /* ما اتغيرش */
          await putBook(key, fresh.clone());
        }catch(e){}
      })();
      return withRanges(hit);
    }

    /* طلب كامل بدون Range: ده طلب pdf.js اللي بيسأل بيه هل السيرفر بيدعم الأجزاء،
       وهو بيلغيه فورًا بعد الهيدرز. لو كاشناه هنا هنرجع ننزّل الكتاب كله (23 ميجا) قبل ما يفتح.
       فبنمرّره زي ما هو من غير تكاش — الكاش بيتملى بس لما حد يطلب الملف كامل ويستهلكه فعلًا. */
    try{
      return withRanges(await fetch(req));
    }catch(e){
      return new Response('', {status:504, statusText:'offline'});
    }
  })());
}

self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) {
    /* مكتبات الـCDN: كاش أول مرة، وبعد كده من الكاش */
    if (CDN_HOSTS.indexOf(url.hostname) === -1) return;
    ev.respondWith((async () => {
      const c = await caches.open(CDN);
      const hit = await c.match(req);
      if (hit) return hit;
      try {
        const r = await fetch(req);
        if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone());
        return r;
      } catch (e) {
        return hit || Response.error();
      }
    })());
    return;
  }

  if (isBook(url)) { handleBook(ev, req, url); return; }

  /* أي طلب Range تاني: ما نتدخلش فيه. الـCache API ما بيدعمش الأجزاء،
     ورد نسخة كاملة على طلب جزء بيكسر قارئ الـPDF. */
  if (req.headers.has('range')) return;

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
