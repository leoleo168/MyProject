const PREFIX = 'dumpling-drop:' + self.registration.scope + ':';
const CACHE = PREFIX + 'v2';
const SCOPE = new URL(self.registration.scope);
const INDEX = new URL('./index.html', SCOPE).href;
const THREE = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';

const LOCAL = [
  './index.html',
  './manifest.webmanifest',
  './icon.svg'
].map(path => new URL(path, SCOPE).href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);

    // 遊戲自己的檔案必須快取成功。
    await cache.addAll(
      LOCAL.map(url => new Request(url, { cache: 'reload' }))
    );

    // Three.js 若暫時無法下載，不阻止 Service Worker 安裝。
    try {
      const response = await fetch(THREE, { cache: 'reload' });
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
      keys
        .filter(key => key.startsWith(PREFIX) && key !== CACHE)
        .map(key => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const isGamePage =
    request.mode === 'navigate' &&
    url.origin === SCOPE.origin &&
    (
      url.pathname === SCOPE.pathname ||
      url.pathname === new URL(INDEX).pathname
    );

  if (isGamePage) {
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
    return (await cache.match(url.href)) || fetch(request);
  })());
});
