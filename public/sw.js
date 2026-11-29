// The service worker that lets an installed Keypr run practice without a connection.
// spec: INST#offline-use

const CACHE = 'keypr';
// The shell a player needs to run practice, cached when the worker is installed so the first offline visit works.
const SHELL = ['/', '/logic.js', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

// Saves are the server's to hold, so API requests never come from or go into the cache.
const isApi = url => url.origin === self.location.origin && url.pathname.startsWith('/api/');

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  if (isApi(new URL(request.url))) return;
  event.respondWith(networkFirst(request));
});

// The network is tried first, so a deployment reaches the player when online. The stored copy answers only when the network fails.
async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok || response.type === 'opaque') {
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch (error) {
    const stored = await cache.match(request);
    if (stored) return stored;
    throw error;
  }
}
