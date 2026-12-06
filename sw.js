/* Brew service worker: offline shell + font cache */
const VERSION = 'brew-v5';
const SHELL = [
  './', './index.html', './styles.css', './data.js', './app.js', './scene.js', './manifest.webmanifest',
  './vendor/three/three.module.js', './vendor/three/addons/environments/RoomEnvironment.js',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Google Fonts: cache-first
  if (url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith(
      caches.match(request).then(hit => hit || fetch(request).then(res => {
        const copy = res.clone(); caches.open(VERSION).then(c => c.put(request, copy)); return res;
      }))
    );
    return;
  }

  if (url.origin !== location.origin) return;

  // own files: stale-while-revalidate
  e.respondWith(
    caches.match(request, { ignoreSearch: true }).then(hit => {
      const net = fetch(request).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(request, copy)); }
        return res;
      }).catch(() => hit || caches.match('./index.html'));
      return hit || net;
    })
  );
});
