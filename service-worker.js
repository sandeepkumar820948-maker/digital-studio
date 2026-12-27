const CACHE_NAME = "digital-studio-v6";

const FILES_TO_CACHE = [
  "./",
  "./index.html",
  "./customer-app.html",
  "./manifest.json",
  "./icon.svg",
  "./offline-test.html"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(FILES_TO_CACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key =>
            key.startsWith("digital-studio-") &&
            key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;
  if (request.headers.has("Authorization")) return;

  const url = new URL(request.url);
  const scope = new URL(self.registration.scope);

  if (url.origin !== scope.origin) return;
  if (!url.pathname.startsWith(scope.pathname)) return;

  const relativePath = url.pathname.slice(scope.pathname.length);

  let cacheFile = null;

  if (request.mode === "navigate") {
    if (relativePath === "" || relativePath === "index.html") {
      cacheFile = "./index.html";
    } else if (relativePath === "customer-app.html") {
      cacheFile = "./customer-app.html";
    }
  } else {
    const allowedFiles = [
      "manifest.json",
      "icon.svg",
      "offline-test.html"
    ];

    if (allowedFiles.includes(relativePath)) {
      cacheFile = "./" + relativePath;
    }
  }

  if (!cacheFile && request.mode !== "navigate") return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);

    // Online होने पर हमेशा नया पेज लाने की कोशिश
    try {
      const response = await fetch(
        new Request(request, { cache: "no-store" })
      );

      if (response.ok && cacheFile) {
        await cache.put(cacheFile, response.clone());
      }

      return response;
    } catch (error) {
      // Internet न होने पर पुराना सेव किया हुआ पेज
      if (cacheFile) {
        const cached = await cache.match(cacheFile);
        if (cached) return cached;
      }

      if (request.mode === "navigate") {
        const offlinePage = await cache.match("./offline-test.html");
        if (offlinePage) return offlinePage;
      }

      throw error;
    }
  })());
});
