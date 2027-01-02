/* NEET EDGE 2027 offline shell. Keep authenticated/cloud requests network-only. */
const CACHE_NAME = "neet-edge-shell-v4";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./ncert-data.js",
  "./frontend/config.js",
  "./frontend/guest-session.js",
  "./frontend/password-security.js",
  "./frontend/responsive.css",
  "./frontend/ncert-storage.js?v=20270102-pdf-reader-v20",
  "./frontend/cloud-workspace.js",
  "./frontend/supabase-client.js",
  "./manifest.json",
  "./assets/pwa-icon.svg"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.allSettled(APP_SHELL.map(async path => {
      try {
        const response = await fetch(path, { cache: "reload" });
        if (response.ok && response.type === "basic") await cache.put(path, response);
      } catch (_) { /* A missing optional asset must not block installation. */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("neet-edge-shell-") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes("/auth/") || url.pathname.includes("/rest/") || url.pathname.includes("/storage/")) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put("./index.html", response.clone());
        }
        return response;
      } catch (_) {
        return (await caches.match("./index.html")) || (await caches.match("./")) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const hasVersionQuery = Boolean(url.search);
    const cached = await caches.match(request);
    if (!hasVersionQuery && cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok && response.type === "basic") {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    } catch (_) {
      // A versioned request may use the unversioned shell copy only as an
      // offline fallback; online clients always receive the requested build.
      return cached || (await caches.match(request, { ignoreSearch: true })) || Response.error();
    }
  })());
});
