const SCOPE = self.registration.scope;
const PREFIX = `3d-paint-studio:${SCOPE}:`;
const CACHE = `${PREFIX}v2`;
const local = file => new URL(file, SCOPE).href;

const PAGE = local('index.html');
const MODULES = [
    'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js',
    'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js'
];
const STATIC = new Set([
    local('manifest.webmanifest'),
    local('icon.svg'),
    ...MODULES
]);
const PRECACHE = [PAGE, ...STATIC];

self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE);
        await cache.addAll(
            PRECACHE.map(url => new Request(url, { cache: 'reload' }))
        );
    })());
});

self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const names = await caches.keys();
        await Promise.all(
            names.filter(name => name.startsWith(PREFIX) && name !== CACHE)
                .map(name => caches.delete(name))
        );
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', event => {
    const request = event.request;
    if (request.method !== 'GET') return;

    const url = new URL(request.url);
    const home = new URL(SCOPE);
    const isAppPage = request.mode === 'navigate' &&
        url.origin === home.origin &&
        (url.pathname === home.pathname || url.pathname === new URL(PAGE).pathname);

    if (isAppPage) {
        event.respondWith((async () => {
            const cache = await caches.open(CACHE);
            try {
                const response = await fetch(request);
                if (response.ok) {
                    try {
                        await cache.put(PAGE, response.clone());
                    } catch (error) {
                        console.warn('Could not refresh offline page:', error);
                    }
                }
                return response;
            } catch {
                return (await cache.match(PAGE)) || new Response(
                    '離線資源尚未下載。請連網開啟 3D 上色工坊一次。',
                    { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
                );
            }
        })());
        return;
    }

    if (STATIC.has(request.url)) {
        event.respondWith((async () => {
            const cache = await caches.open(CACHE);
            return (await cache.match(request.url)) || fetch(request);
        })());
    }
});
