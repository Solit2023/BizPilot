// BizPilot Service Worker - Offline-first caching strategy
// Version: update this when changing cache strategy
const CACHE_VERSION = 'v1.1.0';
const CACHE_NAME = `bizpilot-${CACHE_VERSION}`;

// Assets to cache immediately on install (app shell)
const APP_SHELL_ASSETS = [
  '/',
  '/manifest.json',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
];

// Pages to cache for offline access. Authenticated app pages are
// deliberately excluded: caching them would leak one user's shell/data
// to the next user on a shared device after sign-out.
const OFFLINE_PAGES = [
  '/',
  '/about',
  '/contact',
  '/blog',
  '/features',
  '/privacy',
  '/terms',
];

function isCacheablePage(pathname) {
  return OFFLINE_PAGES.some(
    (page) => pathname === page || pathname.startsWith(page + '/')
  );
}

// API routes that should never be cached
const NO_CACHE_API_PATTERNS = [
  '/api/auth/',
  '/api/contact',
  '/api/webhooks/',
];

// Install event - cache app shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Caching app shell');
      return cache.addAll(APP_SHELL_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

// Activate event - clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name.startsWith('bizpilot-') && name !== CACHE_NAME)
          .map((name) => {
            console.log('[SW] Deleting old cache:', name);
            return caches.delete(name);
          })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch event - network-first for HTML, cache-first for assets
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Skip cross-origin requests (except for known CDN assets)
  if (url.origin !== location.origin) {
    // Allow caching of Google Fonts, etc.
    if (!url.hostname.includes('fonts.googleapis.com') &&
        !url.hostname.includes('fonts.gstatic.com') &&
        !url.hostname.includes('cdn.jsdelivr.net')) {
      return;
    }
  }

  // Skip API routes that shouldn't be cached
  if (NO_CACHE_API_PATTERNS.some(pattern => url.pathname.startsWith(pattern))) {
    return;
  }

  // Handle navigation requests (HTML pages)
  if (request.mode === 'navigate') {
    event.respondWith(networkFirstWithOfflineFallback(request));
    return;
  }

  // Handle static assets (CSS, JS, images, fonts) - cache first
  if (isStaticAsset(url.pathname)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // Default: network first
  event.respondWith(networkFirst(request));
});

// Network-first strategy with offline fallback for pages
async function networkFirstWithOfflineFallback(request) {
  try {
    const networkResponse = await fetch(request);

    // Cache successful responses for offline use (public pages only —
    // never cache authenticated app pages; see OFFLINE_PAGES above).
    if (networkResponse.ok && isCacheablePage(new URL(request.url).pathname)) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }

    return networkResponse;
  } catch (error) {
    console.log('[SW] Network failed, trying cache:', request.url);

    // Try to serve from cache
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }

    // Offline fallback - show cached homepage or offline page
    const offlineCache = await caches.match('/');
    if (offlineCache) {
      return offlineCache;
    }

    // Last resort: return a basic offline response
    return new Response(
      `<!DOCTYPE html>
      <html lang="en-KE">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Offline - BizPilot</title>
        <style>
          body { font-family: system-ui; text-align: center; padding: 2rem; background: #f8fafc; color: #1e293b; }
          .container { max-width: 400px; margin: 0 auto; }
          h1 { color: #059669; }
          .retry { margin-top: 1rem; padding: 0.75rem 1.5rem; background: #059669; color: white; border: none; border-radius: 0.5rem; cursor: pointer; }
        </style>
      </head>
      <body>
        <div class="container">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="color:#059669;margin-bottom:1rem">
            <path d="M1 1l22 22M16.72 11.06A10.94 10.94 0 0 1 19 12.55M5 12.55a10.94 10.94 0 0 1 5.17-2.39m-13.56 0a10.94 10.94 0 0 0 10.56 6.54M19 12.55a10.94 10.94 0 0 1-4.28 2.39"/>
          </svg>
          <h1>You're Offline</h1>
          <p>BizPilot works offline for sales and inventory. Some features need a connection.</p>
          <button class="retry" onclick="window.location.reload()">Try Again</button>
        </div>
      </body>
      </html>`,
      {
        headers: { 'Content-Type': 'text/html' },
        status: 503,
        statusText: 'Service Unavailable',
      }
    );
  }
}

// Cache-first strategy for static assets
async function cacheFirst(request) {
  const cachedResponse = await caches.match(request);
  if (cachedResponse) {
    // Stale-while-revalidate: update cache in background
    fetch(request).then((networkResponse) => {
      if (networkResponse.ok) {
        caches.open(CACHE_NAME).then((cache) => cache.put(request, networkResponse));
      }
    }).catch(() => {});
    return cachedResponse;
  }

  try {
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (error) {
    // Return a placeholder for images
    if (request.destination === 'image') {
      return new Response(
        '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><rect fill="#e2e8f0" width="200" height="200"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#94a3b8" font-family="system-ui" font-size="14">Image unavailable</text></svg>',
        { headers: { 'Content-Type': 'image/svg+xml' } }
      );
    }
    throw error;
  }
}

// Network-first for API calls and other dynamic content
async function networkFirst(request) {
  try {
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (error) {
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    throw error;
  }
}

// Check if URL is a static asset
function isStaticAsset(pathname) {
  return (
    pathname.startsWith('/_next/static/') ||
    pathname.startsWith('/icons/') ||
    pathname.startsWith('/images/') ||
    pathname.match(/\.(css|js|woff2?|png|jpg|jpeg|gif|svg|ico|webp|avif)$/i)
  );
}

// Handle messages from client
self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') {
    self.skipWaiting();
  }
  if (event.data === 'getVersion') {
    event.ports[0].postMessage({ version: CACHE_VERSION });
  }
});

// Periodic background sync for offline queue (if supported)
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'sync-offline-sales') {
    event.waitUntil(syncOfflineSales());
  }
});

async function syncOfflineSales() {
  // This would integrate with the app's offline queue
  // For now, just notify clients
  const clients = await self.clients.matchAll();
  clients.forEach((client) => {
    client.postMessage({ type: 'SYNC_OFFLINE_QUEUE' });
  });
}