const CACHE_NAME = 'skillsum-attendance-v2.4';
const urlsToCache = [
  './',
  './index.html',
  './Login.html',
  './Register.html',
  './About.html',
  './HowToUse.html',
  './config/app-config.js',
  './css/styles.css',
  './css/themes.css',
  './css/components.css',
  './css/docs.css',
  './css/onboarding.css',
  './css/responsive.css',
  './js/utils.js',
  './js/notifications.js',
  './js/auth.js',
  './js/docs.js',
  './js/onboarding.js',
  './js/firebase-config.js',
  './js/reports.js',
  './js/app.js',
  './images/logo/skillsum_logo.png',
  './images/favicon/favicon.ico',
  './images/favicon/favicon.png',
  './images/icons/icon-192.png',
  './images/icons/icon-512.png',
  './images/icons/apple-touch-icon.png',
  './manifest.json',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css',
  'https://cdn.jsdelivr.net/npm/chart.js',
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js',
  'https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/9.22.0/firebase-auth-compat.js',
  'https://www.gstatic.com/firebasejs/9.22.0/firebase-database-compat.js'
];

// Install event
self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function(cache) {
        console.log('[SkillSum SW] Caching app shell');
        return cache.addAll(urlsToCache.map(url => new Request(url, { cache: 'reload' }))).catch(err => {
          console.warn('[SkillSum SW] Some static resources failed to cache during install:', err);
        });
      })
      .then(function() {
        return self.skipWaiting();
      })
  );
});

// Fetch event with stale-while-revalidate / network-first strategy
self.addEventListener('fetch', function(event) {
  // Let Firebase Realtime Database and Auth API calls go straight to network
  if (event.request.url.includes('firebaseio.com') ||
      event.request.url.includes('googleapis.com') ||
      event.request.url.includes('identitytoolkit')) {
    return;
  }

  event.respondWith(
    caches.match(event.request)
      .then(function(cachedResponse) {
        if (cachedResponse) {
          // Fetch updated version in background for next time
          fetch(event.request).then(function(networkResponse) {
            if (networkResponse && networkResponse.status === 200) {
              caches.open(CACHE_NAME).then(function(cache) {
                cache.put(event.request, networkResponse);
              });
            }
          }).catch(function() {
            // Offline - ignore background refresh failure
          });
          return cachedResponse;
        }

        return fetch(event.request).then(function(networkResponse) {
          if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
            return networkResponse;
          }
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then(function(cache) {
            cache.put(event.request, responseToCache);
          });
          return networkResponse;
        }).catch(function() {
          // Offline fallback
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
        });
      })
  );
});

// Activate event - clean up obsolete caches
self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(cacheNames) {
      return Promise.all(
        cacheNames.map(function(cacheName) {
          if (cacheName !== CACHE_NAME) {
            console.log('[SkillSum SW] Deleting obsolete cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(function() {
      return self.clients.claim();
    })
  );
});
