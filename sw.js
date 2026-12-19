/* سرویس ورکر مطلا: همیشه اول نسخه تازه از اینترنت؛ فقط وقتی اینترنت نیست از نسخه ذخیره‌شده */
const CACHE = 'motalla-v3';
/* v79.4 (خواسته صاحب اپ: «بدون اینترنت هم کار کند»): همان نصب اول، فایل‌های اصلی برنامه و فونت‌ها ذخیره می‌شوند تا حتی اولین بار
   بعد از نصب هم بدون اینترنت باز شود. اگر یکی نیامد نصب شکست نمی‌خورد (هر فایل جدا). */
const CORE = ['index.html', 'app.js', 'styles.css', 'manifest.json', 'icon-192.png', 'fonts/Vazirmatn-Regular.woff2', 'fonts/Vazirmatn-Medium.woff2', 'fonts/Vazirmatn-SemiBold.woff2', 'fonts/Vazirmatn-Bold.woff2', 'fonts/Vazirmatn-ExtraBold.woff2', 'fonts/Vazirmatn-Black.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(f => { const u = new URL(f, self.registration.scope).href; return fetch(u, { cache: 'no-cache' }).then(r => r.ok ? c.put(u, r) : 0).catch(() => 0); })))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'motalla-share').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
/* v63.5: «اشتراک‌گذاری» عکس رسید از برنامه‌های دیگر به برنامه نصب‌شده (اندروید/Chrome): عکس‌ها در کش موقت، بعد باز شدن برنامه با ?share=1 */
self.addEventListener('fetch', e => {
  const r0 = e.request, u0 = new URL(r0.url);
  if (r0.method === 'POST' && u0.origin === self.location.origin && u0.pathname.endsWith('/share-in')) {
    e.respondWith((async () => {
      const home = new URL('index.html?share=1', self.registration.scope).href;
      try {
        const f = await r0.formData(), F = f.getAll('rc').filter(x => x && x.type && x.type.startsWith('image/')).slice(0, 10), c = await caches.open('motalla-share');
        let i = 0; for (const x of F) await c.put(new Request(self.registration.scope + '__share/' + Date.now() + '_' + (i++)), new Response(x, { headers: { 'Content-Type': x.type } }));
      } catch (_) {}
      return Response.redirect(home, 303);
    })());
    return;
  }
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== self.location.origin) return;
  const scope = new URL(self.registration.scope).pathname; if (!u.pathname.startsWith(scope) || u.pathname.startsWith('/api/')) return;
  /* v117.5: app.js / styles.css یک نسخه در حافظه (بدون ?v)، همیشه آخرین نسخه‌ای که درست رسید؛ قبلاً هر نسخه جدا می‌ماند و بی‌اینترنت
     «اولین» آن‌ها (کهنه‌ترین) داده می‌شد. فایل اسکریپت/ظاهر هرگز با index.html جایگزین نمی‌شود (فقط صفحه‌ها) */
  const key = /\.(js|css)$/.test(u.pathname) ? u.origin + u.pathname : r;
  e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(key, cp)); } return res; })
    .catch(() => caches.match(key).then(m => m || caches.match(r, { ignoreSearch: true })).then(m => m || (r.mode === 'navigate' ? caches.match(scope + 'index.html') : Response.error()))));
});

// v133.9 خواسته صاحب اپ، نمایش اعلان با برنامه بسته و بازگشت بدون کنار زدن قفل یا کار جاری.
self.addEventListener('push', event => {
  let msg;
  try { msg = event.data?.json(); } catch {}
  const title = 'مطلا' + (msg?.by ? ' · ' + String(msg.by).slice(0,50) : '');
  event.waitUntil(self.registration.showNotification(title, {
    body: String(msg?.body || 'فعالیت تازه در مطلا').slice(0,260),
    dir: 'rtl', lang: 'fa', timestamp: Number(msg?.at) || Date.now(),
    icon: new URL('icon-192.png', self.registration.scope).href,
    data: {motallaPush:true}
  }));
});
self.addEventListener('notificationclick', event => {
  if (!event.notification.data?.motallaPush) return;
  event.notification.close();
  event.waitUntil((async () => {
    const scope = self.registration.scope;
    const windows = await self.clients.matchAll({type:'window', includeUncontrolled:true});
    const app = windows.find(w => w.url.startsWith(scope) && 'focus' in w);
    if (app) return app.focus();
    return self.clients.openWindow(new URL('index.html',scope).href);
  })());
});
