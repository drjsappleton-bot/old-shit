// Caches the app shell so it opens fast. Data always comes live from Supabase.
const V = 'old-shit-v69';
const SHELL = ['./', './index.html', './app.js', './config.js', './import.js', './stub.js', './manifest.webmanifest', './icon-180.png', './icon-192.png', './snark-lines.json'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Network first, and ask GitHub whether the file changed (no-cache) so
  // updates show at once instead of after its 10-minute cache. Offline: cache.
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
