/* BizPilot service worker: offline shell + static asset caching.
   API/auth requests always go to the network so data is never stale. */
const CACHE = "bizpilot-v1";
const STATIC_DESTINATIONS = new Set(["style", "script", "font", "image"]);

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const isApi =
    url.pathname.startsWith("/rest/") ||
    url.pathname.startsWith("/auth/") ||
    url.hostname.endsWith(".supabase.co");
  if (isApi) return;

  // Navigations: network first, fall back to the cached shell when offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put("/", copy));
          return response;
        })
        .catch(async () => {
          const cached = await caches.match("/");
          if (cached) return cached;
          return new Response(
            "<!doctype html><title>BizPilot is offline</title><body style=\"font-family:system-ui;padding:2rem;background:#0b1730;color:#fff\">You are offline. Reconnect to continue — sales saved offline on this device will sync automatically.</body>",
            { headers: { "Content-Type": "text/html" } }
          );
        })
    );
    return;
  }

  // Static assets: stale-while-revalidate from cache.
  if (STATIC_DESTINATIONS.has(request.destination) || url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const network = fetch(request)
          .then((response) => {
            if (response.ok) cache.put(request, response.clone());
            return response;
          })
          .catch(() => cached);
        return cached || network;
      })
    );
  }
});
