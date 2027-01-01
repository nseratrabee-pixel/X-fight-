/* XFight Service Worker — network-first مع cache احتياطي */
const CACHE_NAME = 'xflight-v10';
const FILES = [
  './',
  './index.html',
  './style.css',
  './config.js',
  './scene.js',
  './fighter.js',
  './audio.js',
  './game.js',
  './ui.js',
  './multiplayer.js',
  './manifest.json','./GLTFLoader.js',
  './icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(FILES))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Network-first: يحاول الشبكة أولاً، ثم الكاش
self.addEventListener('fetch', (event) => {
  // تجاوز طلبات PeerJS و WebRTC (لا تخزنها)
  if (event.request.url.includes('peerjs') ||
      event.request.url.includes('unpkg.com') ||
      event.request.url.includes('cdnjs.cloudflare.com')) {
    return;
  }

  event.respondWith(
    fetch(event.request).then((response) => {
      if (response && response.status === 200 && response.type === 'basic') {
        const clone = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
      }
      return response;
    }).catch(() => caches.match(event.request))
  );
});
