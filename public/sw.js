// NovaCalc service worker: makes the web version work offline AND still receive updates.
//
//  - The page (index.html) is network-first: a new release is picked up the next time the app
//    opens online, and the last good copy is used when there is no connection.
//  - Build files in /assets/ have content hashes in their names, so they are cache-first.
//  - Fonts and OCR files from CDNs are cached after first use (stale-while-revalidate).
//  - Everything else passes straight through to the network.
//
// Bump VERSION to force every device to drop its old caches.
const VERSION = 'novacalc-v2';
const SHELL_CACHE = `${VERSION}-shell`;
const RUNTIME_CACHE = `${VERSION}-runtime`;
const MAX_RUNTIME_ENTRIES = 200;
const NAVIGATION_TIMEOUT_MS = 4000;

const CDN_HOSTS = new Set([
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'cdn.jsdelivr.net',
  'unpkg.com',
  'tessdata.projectnaptha.com',
]);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      // allSettled: one missing file must never stop the worker from installing.
      .then((cache) => Promise.allSettled(['/', '/index.html', '/manifest.json'].map((u) => cache.add(u))))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((n) => !n.startsWith(VERSION)).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstPage(request));
    return;
  }
  if (url.origin === self.location.origin) {
    if (url.pathname === '/sw.js') return; // always let the browser check for a new worker
    if (url.pathname.startsWith('/assets/')) {
      event.respondWith(cacheFirst(request));
    } else {
      event.respondWith(staleWhileRevalidate(request));
    }
    return;
  }
  if (CDN_HOSTS.has(url.hostname)) {
    event.respondWith(staleWhileRevalidate(request));
  }
});

async function networkFirstPage(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), NAVIGATION_TIMEOUT_MS);
    const response = await fetch(request, { signal: controller.signal });
    clearTimeout(timer);
    // Every route of this single-page app is served by the same index.html.
    if (response && response.ok) cache.put('/index.html', response.clone());
    return response;
  } catch {
    const cached = (await cache.match('/index.html')) || (await cache.match('/'));
    if (cached) return cached;
    return new Response(
      'NovaCalc has not been opened online on this device yet. Connect once, then it will work offline.',
      { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
    );
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok) {
    cache.put(request, response.clone()).then(() => trimCache(cache)).catch(() => {});
  }
  return response;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  const cached = await cache.match(request);
  const refresh = fetch(request)
    .then((response) => {
      // status 0 = opaque cross-origin response (fonts); it is fine to keep for offline use.
      if (response && (response.ok || response.type === 'opaque')) {
        cache.put(request, response.clone()).then(() => trimCache(cache)).catch(() => {});
      }
      return response;
    })
    .catch(() => undefined);
  if (cached) {
    refresh.catch(() => {});
    return cached;
  }
  const fresh = await refresh;
  return fresh || new Response('', { status: 504, statusText: 'Offline' });
}

async function trimCache(cache) {
  const keys = await cache.keys();
  const extra = keys.length - MAX_RUNTIME_ENTRIES;
  for (let i = 0; i < extra; i++) await cache.delete(keys[i]); // oldest first
}
