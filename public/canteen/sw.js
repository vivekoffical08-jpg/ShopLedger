const cacheName = 'shopledger-canteen-v1-' + self.registration.scope;
const assets = ['./', './index.html', './style.css', './app.js'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(assets)));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method === 'GET' && assets.some(asset => new URL(asset, self.registration.scope).href === url.href)) {
    event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(event.request)) || fetch(event.request)));
  }
});
