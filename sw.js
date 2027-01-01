// TRX Tracker: precache the complete, self-contained app and installation assets.
// Session data is kept by the app in localStorage, never in the service-worker cache.
const CACHE = "trx-tracker-fullscreen-v2";
const ROOT = new URL("./", self.registration.scope);
const INDEX = new URL("index.html", ROOT);
const ASSETS = ["manifest.webmanifest", "icon-192.png", "icon-512.png"].map(path => new URL(path, ROOT).href);
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Fetch fresh assets so the very first installed launch can work offline.
    await cache.addAll([ROOT.href, ...ASSETS].map(url => new Request(url, {cache:"reload"})));
    await self.skipWaiting();
  })());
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
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== ROOT.origin) return;
  const navigation = request.mode === "navigate" && [ROOT.pathname, INDEX.pathname].includes(url.pathname);
  const asset = ASSETS.includes(url.href);
  if (!navigation && !asset) return;
  const key = navigation ? ROOT.href : url.href;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request);
      if (response.ok) {
        try { await cache.put(key, response.clone()); } catch (_) {}
        return response;
      }
      if (response.status >= 500) return (await cache.match(key)) || response;
      return response;
    } catch (error) {
      const cached = await cache.match(key);
      if (cached) return cached;
      throw error;
    }
  })());
});
