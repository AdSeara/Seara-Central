const CACHE_NAME = "seara-central-shell-v1";

const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/variables.css",
  "./css/base.css",
  "./css/layout.css",
  "./css/components.css",
  "./css/responsive.css",
  "./js/app.js",
  "./js/core/state.js",
  "./js/core/router.js",
  "./js/core/events.js",
  "./js/core/utils.js",
  "./js/config/supabase.js",
  "./js/services/cultosService.js",
  "./js/services/modelosService.js",
  "./js/services/musicasService.js",
  "./js/services/historicoService.js",
  "./js/modules/central/index.js",
  "./js/modules/cultos/index.js",
  "./js/modules/modelos/index.js",
  "./js/modules/musica/index.js",
  "./js/modules/historico/index.js",
  "./assets/icons/favicon.svg",
  "./assets/icons/icon-192.svg",
  "./assets/icons/icon-512.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;

      return fetch(event.request).catch(() =>
        caches.match("./index.html")
      );
    })
  );
});
