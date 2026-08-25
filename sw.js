const CACHE = 'seara-central-v10.1-20260825';
const CORE = [
  './','./index.html','./manifest.json',
  './css/variables.css','./css/base.css','./css/layout.css','./css/components.css','./css/responsive.css','./css/functional.css',
  './js/app.js','./js/core/state.js','./js/core/router.js','./js/core/events.js','./js/core/utils.js','./js/core/store.js',
  './js/services/cultosService.js','./js/services/modelosService.js','./js/services/musicasService.js','./js/services/harpaService.js','./js/services/gruposService.js','./js/services/historicoService.js','./js/services/mensagensService.js','./js/services/operacaoMediaService.js','./js/services/centralMediaService.js','./js/config/supabase.js',
  './assets/branding/logo-seara-oficial.jpg','./assets/icons/favicon.svg','./assets/icons/icon-192.svg','./assets/icons/icon-512.svg',
  './assets/logos-cultos/culto-adoracao.png','./assets/logos-cultos/culto-circulo-oracao.png','./assets/logos-cultos/culto-ensino-biblico.png','./assets/logos-cultos/culto-jads.png','./assets/logos-cultos/culto-pai.png','./assets/logos-cultos/culto-santa-ceia.png','./assets/logos-cultos/culto-seara-kids.png','./assets/logos-cultos/culto-umadese.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

function isCodeRequest(request) {
  const url = new URL(request.url);
  return url.pathname.endsWith('.js') || url.pathname.endsWith('.css') || url.pathname.endsWith('.html');
}

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const request = event.request;
  if (isCodeRequest(request)) {
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then(cache => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request).then(cached => cached || caches.match('./index.html')))
    );
    return;
  }
  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(response => {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(request, copy));
      return response;
    }).catch(() => caches.match('./index.html')))
  );
});
