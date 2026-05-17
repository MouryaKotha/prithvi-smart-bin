const CACHE_NAME = 'prithvi-v1';
const ASSETS = [
  '/',
  '/index.html',
  '/login.html',
  '/user-dashboard.html',
  '/dashboard-style.css',
  '/style.css',
  '/config.js',
  '/dashboard-script.js',
  '/script.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(ASSETS))
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || event.request.url.includes('/api/')) {
    event.respondWith(fetch(event.request));
    return;
  }
  event.respondWith(
    caches.match(event.request)
      .then(response => response || fetch(event.request))
  );
});

