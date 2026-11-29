const CACHE_NAME = 'coachx-basketball-shell-v51';
const APP_SHELL = [
  '/',
  '/style.css',
  '/motion.js',
  '/stats-config.js',
  '/app.js',
  '/demo-workspace.js',
  '/manifest.webmanifest',
  '/assets/coachx-wordmark.jpg',
  '/assets/coachx-icon.png'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('coachx-basketball-shell-') && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  const cachedResponse = caches.match(request);
  const refresh = fetch(request).then(async response => {
    if (response.ok) (await caches.open(CACHE_NAME)).put(request, response.clone());
    return response;
  });
  event.waitUntil(refresh.catch(() => {}));
  event.respondWith((async () => {
    try {
      return await refresh;
    } catch {
      const cached = await cachedResponse;
      if (cached) return cached;
      if (request.mode === 'navigate') return (await caches.match('/')) || Response.error();
      return Response.error();
    }
  })());
});
