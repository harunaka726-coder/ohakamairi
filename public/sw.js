/* Offline shell for Pocket Memorial. Bump CACHE when the caching strategy changes. */
const CACHE = "pm-v2";
const PRECACHE = [
  "/",
  "/help",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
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

function putInCache(req, res) {
  if (!res || !res.ok || res.type === "opaque") return;
  const copy = res.clone();
  caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Payments, verification and other APIs must always hit the network.
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  // Pages: network first so updates and Stripe return URLs work, cache as offline fallback.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          putInCache(url.pathname === "/" ? "/" : req, res);
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE);
          return (
            (await cache.match(req, { ignoreSearch: true })) ||
            (await cache.match("/")) ||
            Response.error()
          );
        })
    );
    return;
  }

  // Hashed build assets and images: cache first.
  if (
    url.pathname.startsWith("/_next/static/") ||
    /\.(png|jpe?g|webp|svg|ico|woff2?)$/i.test(url.pathname)
  ) {
    event.respondWith(
      caches.match(req).then(
        (cached) =>
          cached ||
          fetch(req).then((res) => {
            putInCache(req, res);
            return res;
          })
      )
    );
    return;
  }

  // Everything else: network, falling back to cache.
  event.respondWith(
    fetch(req)
      .then((res) => {
        putInCache(req, res);
        return res;
      })
      .catch(() => caches.match(req).then((c) => c || Response.error()))
  );
});
