// غيّر رقم الإصدار عند رفع أي تحديث جديد للبرنامج.
const CACHE_PREFIX = 'suppliers-';
const VERSION = CACHE_PREFIX + 'v5-20261214';
const FILES = [
  './', './index.html', './manifest.json',
  './icon-192.png', './icon-512.png', './maskable-512.png', './apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(VERSION)
      .then(cache => cache.addAll(FILES.map(file => new Request(file, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== VERSION).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return; // لا نتدخل في تسجيل البيانات أو طلبات POST.
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // طلبات Google Apps Script تظل مباشرة.

  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const cached = await cache.match(request, { ignoreSearch: true }) ||
      (request.mode === 'navigate' ? await cache.match('./index.html') : null);

    const network = fetch(request, { cache: 'no-cache' })
      .then(response => {
        if (response && response.ok) cache.put(request, response.clone()).catch(() => {});
        return response;
      }).catch(() => null);

    if (!cached) {
      const response = await network;
      return response || new Response('غير متاح بدون اتصال بالإنترنت', {
        status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }

    const timeout = new Promise(resolve => setTimeout(() => resolve(null), 4000));
    const response = await Promise.race([network, timeout]);
    return response && response.ok ? response : cached;
  })());
});
