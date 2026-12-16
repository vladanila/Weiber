const scope = new URL(self.registration.scope);
const prefix = "weiber-assets:" + scope.pathname + ":";
const cacheName = prefix + "__WEIBER_VERSION__";

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(["./", "./icon.svg", "./manifest.webmanifest", "./offline.json"]);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((name) => name.startsWith(prefix) && name !== cacheName)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || request.headers.has("range") ||
      url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const cache = caches.open(cacheName);
  const response = fetch(request);
  // Keep cache writes within the event lifetime, without delaying the response.
  event.waitUntil(response.then((result) => {
    if (!result.ok || result.redirected) return;
    const copy = result.clone();
    return cache.then((store) => store.put(request, copy));
  }).catch(() => {}));
  event.respondWith(response.catch(async () => {
    const store = await cache;
    const cached = await store.match(request, { ignoreSearch: true, ignoreVary: true });
    if (cached) return cached;
    return new Response("This tool is not saved offline. Reconnect and open Settings to save pinned tools.", {
      status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }));
});
