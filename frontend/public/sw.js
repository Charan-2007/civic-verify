const CACHE_NAME = "civicverify-shell-v2";
const SHELL_ASSETS = ["/manifest.webmanifest", "/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // NEVER cache legal/API responses — offline must show an explicit offline message, never stale rules
  if (url.pathname.startsWith("/api/") || req.method !== "GET") {
    return;
  }

  // Never intercept hashed assets/fonts — let the browser fetch directly so missing files return 404
  if (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/fonts/")) {
    return;
  }

  // Network-first for HTML navigations so returning visitors never get stale index.html after a deploy
  if (req.mode === "navigate" || url.pathname === "/" || url.pathname === "/index.html") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put("/index.html", copy));
          return res;
        })
        .catch(() => caches.match("/index.html")),
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req);
    }),
  );
});
