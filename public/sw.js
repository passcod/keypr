// The service worker that lets an installed Keypr run practice without a connection.
// spec: INST#offline-use

const CACHE = 'keypr';
// The shell a player needs to run practice, cached when the worker is installed so the first offline visit works.
const SHELL = ['/', '/logic.js', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png'];
// The page and the module it imports. They come from one deployment, so they are fetched, stored and answered together.
const PAIR = ['/', '/logic.js'];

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
  const url = new URL(request.url);
  if (isApi(url)) return;
  if (url.origin === self.location.origin && PAIR.includes(url.pathname)) {
    event.respondWith(pairResponse(url.pathname));
    return;
  }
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

// Every file of the pair is fetched in one round. When they all arrive they replace the stored pair, and when any fails the stored pair answers, so a player never runs a page with another deployment's module.
// The pair is answered as a whole, and the file asked for is taken from it.
async function pairResponse(path) {
  const cache = await caches.open(CACHE);
  const requests = PAIR.map(p => new Request(new URL(p, self.location.origin).href));
  let fresh = null;
  try {
    fresh = await Promise.all(requests.map(r => fetch(r)));
  } catch (error) {
    fresh = null;
  }
  const index = PAIR.indexOf(path);
  if (fresh && fresh.every(r => r.ok)) {
    await Promise.all(requests.map((r, i) => cache.put(r, fresh[i].clone())));
    return fresh[index];
  }
  const stored = await Promise.all(requests.map(r => cache.match(r)));
  if (stored.every(Boolean)) return stored[index];
  if (fresh) return fresh[index];
  throw new TypeError('network unavailable');
}
