// نسخة التخزين: غيّر الرقم لما تنزّل تحديث جديد عشان الأجهزة تاخد النسخة الجديدة
const VERSION = 'labor-v24';
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './maskable-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;                       // التسجيلات (POST للشيت) مش بتعدّي من هنا
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;             // رابط Apps Script وأي موقع تاني: مباشر من النت
  // الصفحة: النت الأول (عشان التحديث يوصل من أول فتح)، ولو مفيش نت أو بطيء أكتر من 4 ثواني: النسخة المخزّنة
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' ? await c.match('./index.html') : null);
    const net = fetch(req, { cache: 'no-cache' }).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
    if (!hit) return net.then(r => r || new Response('غير متاح بدون نت', { status: 503 }));
    const slow = new Promise(res => setTimeout(() => res(null), 4000));
    const r = await Promise.race([net, slow]);
    return (r && r.ok) ? r : hit;
  }));
});
