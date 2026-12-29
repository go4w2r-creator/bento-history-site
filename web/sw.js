// Лёгкий Service Worker Bento_history: кэш статики и шрифтов, офлайн-фолбэк для главной.
// Все пути относительные — работает и в корне, и на GitHub Pages (/bento-history-site/).
const VERSION = 'bh-v3';
const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/fonts.css',
  './css/base.css',
  './css/components.css',
  './css/sections.css',
  './js/config.js',
  './js/data.js',
  './js/slots.js',
  './js/gallery.js',
  './js/order-card.js',
  './js/constructor.js',
  './js/certificate.js',
  './js/main.js',
  './assets/favicon.svg',
  './assets/icons.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/fonts/cormorant-garamond-normal-cyr.woff2',
  './assets/fonts/cormorant-garamond-normal-lat.woff2',
  './assets/fonts/cormorant-garamond-italic-cyr.woff2',
  './assets/fonts/cormorant-garamond-italic-lat.woff2',
  './assets/fonts/manrope-normal-cyr.woff2',
  './assets/fonts/manrope-normal-lat.woff2',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // API и служебные запросы не кэшируем
  if (/\/api(\/|$)/.test(url.pathname)) return;

  // Навигация: сеть → кэш → главная из кэша
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(VERSION).then((cache) => cache.put('./index.html', copy)).catch(() => {});
          }
          return response;
        })
        .catch(async () => (await caches.match(request)) || (await caches.match('./index.html')) || Response.error()),
    );
    return;
  }

  // Статика: кэш → сеть (и обновляем кэш свежим ответом)
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(VERSION).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => cached || Response.error());
      return cached || network;
    }),
  );
});
