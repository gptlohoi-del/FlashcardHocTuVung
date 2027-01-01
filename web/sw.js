const CACHE_NAME = "hoctuvung-cache-v1.1.1";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/styles.css",
  "./js/version.js",
  "./js/tts.js",
  "./js/links.js",
  "./js/storage.js",
  "./js/ota.js",
  "./js/app.js",
  "./data/base-words.json",
  "./data/ota-config.json",
  "./data/ota-manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/favicon.png"
];

const NETWORK_FIRST_FILES = [
  "base-words.json",
  "ota-config.json",
  "ota-manifest.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Always network-first for OTA data files so updates arrive immediately
  if (NETWORK_FIRST_FILES.some((name) => url.pathname.endsWith(name))) {
    event.respondWith(
      fetch(event.request, { cache: "no-store" })
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          return res;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
