/* Kolor service worker: cache the app shell; videos stream from the network */
const CACHE = 'kolor-v7';
const SHELL = ['./', 'index.html', 'accessibility.html', 'chumash.html', 'tanya.html', 'podcastanya.html', 'kolor.html', 'series.js', 'style.css', 'app.js', 'fx.js', 'cursor.js', 'intro.js', 'manifest.webmanifest',
  'img/logo-kolor.png', 'img/logo-podcastanya.png', 'img/icon-192.png', 'img/icon-512.png',
  'fonts/Fredoka.ttf', 'fonts/Heebo.ttf'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())) });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kolor-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())) });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.endsWith('.mp4')) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r }).catch(() => caches.match(e.request)));
});
