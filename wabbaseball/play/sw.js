// written by scripts/web-build.mjs: the web build's cache (one per build; a new build drops the old one)
const CACHE = "wabb-64e4f7352a8b";
const FRESH = /(\/|index\.html|web-index\.json|sw\.js|privacy|privacy\.html|_events\/flags)$/;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("wabb-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin || req.headers.has("range")) return;
  const path = new URL(req.url).pathname;
  if (path.includes("/_online/")) return;
  if (FRESH.test(path)) {
    // network first, the cached copy when offline
    e.respondWith(fetch(req).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((k) => k.put(req, c)); } return r; }).catch(() => caches.match(req).then((r) => r || Response.error())));
    return;
  }
  // music and the studio intro stream by range from the network; everything else: the cache first, then the network (kept for next time)
  if (/\.mp[34]$/.test(path)) return;
  e.respondWith(caches.open(CACHE).then((k) => k.match(req).then((hit) => hit || fetch(req).then((r) => { if (r.ok) k.put(req, r.clone()); return r; }))));
});
