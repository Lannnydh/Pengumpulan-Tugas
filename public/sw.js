const CACHE_NAME = 'task-manager-v5';
const OFFLINE_CACHE = 'offline-files-v1';

// Pages to pre-cache for offline shell
const PRECACHE_URLS = [
  '/',
  '/tasks',
  '/notes',
  '/search',
  '/schedule',
  '/settings',
];

// Install: pre-cache app shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_URLS).catch(() => {
        // Ignore failures for individual URLs
      });
    })
  );
  self.skipWaiting();
});

// Activate: clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME && key !== OFFLINE_CACHE)
          .map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// Fetch: network first, fallback to cache
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // For offline-marked files (served from /api/files/download/*)
  if (url.pathname.startsWith('/api/files/download/') && url.searchParams.get('offline') === 'true') {
    event.respondWith(
      caches.open(OFFLINE_CACHE).then((cache) => {
        return fetch(event.request)
          .then((response) => {
            cache.put(event.request, response.clone());
            return response;
          })
          .catch(() => {
            return cache.match(event.request);
          });
      })
    );
    return;
  }

  // For navigation requests: network first, fallback to cache
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => {
        return caches.match(event.request).then((cached) => {
          return cached || caches.match('/');
        });
      })
    );
    return;
  }

  // For other requests: network first with cache fallback
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Cache successful GET requests for static assets
        if (event.request.method === 'GET' && response.status === 200) {
          const shouldCache =
            url.pathname.startsWith('/_next/static/') ||
            url.pathname.endsWith('.css') ||
            url.pathname.endsWith('.js');

          if (shouldCache) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
        }
        return response;
      })
      .catch(() => {
        return caches.match(event.request);
      })
  );
});

// Listen for messages to cache specific files for offline use
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'CACHE_FILE') {
    const fileUrl = event.data.url;
    caches.open(OFFLINE_CACHE).then((cache) => {
      fetch(fileUrl).then((response) => {
        cache.put(fileUrl, response);
        // Notify the client
        event.source.postMessage({ type: 'FILE_CACHED', url: fileUrl });
      });
    });
  }

  if (event.data && event.data.type === 'UNCACHE_FILE') {
    const fileUrl = event.data.url;
    caches.open(OFFLINE_CACHE).then((cache) => {
      cache.delete(fileUrl);
      event.source.postMessage({ type: 'FILE_UNCACHED', url: fileUrl });
    });
  }
});
