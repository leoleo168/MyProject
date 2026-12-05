const SCOPE = new URL(self.registration.scope);
const PREFIX = 'dumpling-drop:' + SCOPE.href + ':';
const CACHE = PREFIX + 'v3';
const INDEX = new URL('./index.html', SCOPE).href;
const THREE = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';

const LOCAL = [
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './music.js'
].map(path => new URL(path, SCOPE).href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(
      LOCAL.map(url => new Request(url, { cache: 'reload' }))
    );

    try {
      const response = await fetch(THREE, { cache: 'reload', mode: 'cors' });
      if (response.ok) await cache.put(THREE, response);
    } catch (error) {
      console.warn('Three.js 尚未完成離線快取', error);
    }

    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter(key => key.startsWith(PREFIX) && key !== CACHE)
          .map(key => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const gamePage = request.mode === 'navigate' &&
    url.origin === SCOPE.origin &&
    (url.pathname === SCOPE.pathname || url.pathname === new URL(INDEX).pathname);

  if (gamePage) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(request);
        if (response.ok) {
          await cache.put(INDEX, response.clone()).catch(() => {});
          return response;
        }
        return (await cache.match(INDEX)) || response;
      } catch {
        return (await cache.match(INDEX)) || Response.error();
      }
    })());
    return;
  }

  if (!LOCAL.includes(url.href) && url.href !== THREE) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(url.href);
    if (cached) return cached;
    const response = url.href === THREE
      ? await fetch(THREE, { mode: 'cors' })
      : await fetch(request);
    if (response.ok) await cache.put(url.href, response.clone()).catch(() => {});
    return response;
  })());
});
