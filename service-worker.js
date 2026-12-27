const CACHE_NAME = "digital-studio-v4";

const FILES_TO_CACHE = [
  "./",
  "./index.html",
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
          .filter(key => key !== CACHE_NAME)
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

  // दूसरे डोमेन और Supabase/API requests को Cache न करें
  if (url.origin !== self.location.origin) return;

  const allowedFiles = FILES_TO_CACHE.map(
    file => new URL(file, self.registration.scope).href
  );

  // केवल चुनी हुई Static Files Cache से उपलब्ध होंगी
  if (!allowedFiles.includes(url.href)) return;

  event.respondWith(
    caches.match(request).then(cached => {
      return cached || fetch(request);
    })
  );
});
