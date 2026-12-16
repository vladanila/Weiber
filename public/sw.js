const scope = new URL(self.registration.scope);
const prefix = "weiber-assets:" + scope.pathname + ":";
const cacheName = prefix + "__WEIBER_VERSION__";

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(["./", "./settings/", "./icon.svg", "./manifest.webmanifest", "./offline.json"]);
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

function offlineResponse(request) {
  if (request.mode !== "navigate") {
    return new Response("This resource is unavailable offline.", { status: 503 });
  }
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Offline | Weiber</title><style>
    body{margin:12vh auto;max-width:34rem;padding:0 6%;font:17px/1.5 system-ui;color:#202024}
    h1{font-size:clamp(2.5rem,6vw,4rem);letter-spacing:-.06em;line-height:1.05}
    a{color:#103cff;font-weight:650;display:inline-block;padding:12px 20px 12px 0}
    @media(prefers-color-scheme:dark){body{background:#101014;color:#eee}a{color:#88a4ff}}</style>
    <main><strong>weiber</strong><h1>This page isn’t saved offline.</h1>
    <p>Reconnect to open this page, or use a tool you saved earlier.</p>
    <a href="${scope.pathname}settings/#offline">Offline library</a>
    <a href="${scope.pathname}">Home</a></main></html>`, {
    status: 503, headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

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
    return offlineResponse(request);
  }));
});
