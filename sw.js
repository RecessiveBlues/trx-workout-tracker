// Scope-limited network-first navigation: preserve live updates; cache only the
// public tracker document as an offline fallback. Workout data stays in localStorage.
const CACHE = "trx-tracker-fullscreen-v1";
const ROOT = new URL("./", self.registration.scope);
const INDEX = new URL("index.html", ROOT);
self.addEventListener("install", event => {
  event.waitUntil(self.skipWaiting());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith("trx-tracker-fullscreen-") && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.mode !== "navigate" || event.request.method !== "GET" ||
      url.origin !== ROOT.origin || ![ROOT.pathname, INDEX.pathname].includes(url.pathname)) return;
  event.respondWith((async () => {
    try {
      const response = await fetch(event.request);
      if (response.ok) {
        try { const cache = await caches.open(CACHE); await cache.put(ROOT.href, response.clone()); } catch (_) {}
      }
      return response;
    } catch (error) {
      const cached = await caches.match(ROOT.href, {cacheName: CACHE});
      if (cached) return cached;
      throw error;
    }
  })());
});
