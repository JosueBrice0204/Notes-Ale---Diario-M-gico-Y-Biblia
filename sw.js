/* ==========================================================================
   Notes Ale — Service Worker (PWA Instalable y Offline en Teléfono)
   ========================================================================== */

const CACHE_NAME = 'notes-ale-cache-v5';
const CORE_ASSETS = [
  './',
  './index.html',
  './descargar.html',
  './manifest.json',
  './css/styles.css',
  './css/bible-floral.css',
  './js/db.js',
  './js/pin.js',
  './js/audio.js',
  './js/notifications.js',
  './js/characters.js',
  './js/data/bible-data.js',
  './js/data/bible-rvr60.js',
  './js/data/hp-books.js',
  './js/data/josue-photos.js',
  './js/modules/dashboard.js',
  './js/modules/diary.js',
  './js/modules/alarms.js',
  './js/modules/calendar.js',
  './js/modules/tasks.js',
  './js/modules/gallery.js',
  './js/modules/bible.js',
  './js/modules/hp-library.js',
  './js/modules/josue.js',
  './js/modules/tutorial.js',
  './js/updater.js',
  './js/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('version.json') || url.pathname.endsWith('bundle.zip')) return;

  // Network-first para que siempre muestre los últimos cambios y funcione offline si no hay red
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});

self.addEventListener('notificationclick', (event) => {
  const action = event.action || 'open';
  const extra = (event.notification && event.notification.data) || {};
  event.notification.close();

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      if (clients.length > 0) {
        clients[0].focus();
        clients[0].postMessage({ type: 'NOTIFICATION_ACTION', action, extra });
      } else {
        return self.clients.openWindow('./index.html');
      }
    })
  );
});
