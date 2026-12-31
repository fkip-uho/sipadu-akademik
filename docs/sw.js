/* Tampilan tetap terbuka saat luring. Data arsip tidak disimpan di sini. */
const CACHE = 'sipadu-8';
const SHELL = ['./', 'index.html', 'styles.css', 'config.js', 'search.js', 'app.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('sipadu-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(u.origin + u.pathname, copy)); }
    return r;
  }).catch(() => caches.match(u.origin + u.pathname)));
});
