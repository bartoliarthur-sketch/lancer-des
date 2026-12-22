// Pages : réseau d'abord. Bibliothèque et polices : copie locale d'abord.
const CACHE = 'autorisation-v1';
const BASE = ['./', 'style.css', 'texte.js', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'vendor/jspdf.umd.min.js', 'vendor/DejaVuSans.ttf', 'vendor/DejaVuSans-Bold.ttf'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const q = e.request;
  if (q.method !== 'GET' || !q.url.startsWith(self.registration.scope)) return;
  const copie = () => caches.open(CACHE).then(c => c.match(q, { ignoreSearch: true }));
  const reseau = () => fetch(q).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(q, k))); } return r; });
  e.respondWith(q.url.includes('/vendor/') ? copie().then(r => r || reseau()) : reseau().catch(() => copie().then(r => r || Response.error())));
});
