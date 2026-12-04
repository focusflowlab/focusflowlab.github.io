// Offline support for /app/. Network first so updates show at once; the cached copy is used when offline.
const CACHE = 'catchup-v2';
const CORE = ['/app/', '/app/exams.js', '/app/catchup-core.js', '/app/app.js', '/app/manifest.webmanifest', '/assets/icon-192.png', '/assets/site.css', '/study-plan/assets/plan.css'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('/app/'))));
});
