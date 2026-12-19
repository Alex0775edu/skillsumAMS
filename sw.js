/**
 * SkillSum Innovations - Attendance Management System
 * Service Worker: network-first for the app shell (so a deploy reaches users
 * immediately), cache-first for static assets (so the app still opens offline).
 */
const CACHE_NAME = 'skillsum-attendance-v2.5';
const CORE_ASSETS = [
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
  './manifest.json'
];

const CDN_ASSETS = [
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css',
  'https://cdn.jsdelivr.net/npm/chart.js',
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js',
  'https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/9.22.0/firebase-auth-compat.js',
  'https://www.gstatic.com/firebasejs/9.22.0/firebase-database-compat.js'
];

self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function(cache) {
        return cache.addAll(CORE_ASSETS.map(url => new Request(url, { cache: 'reload' })))
          .catch(function(err) {
            console.warn('[SkillSum SW] Some app shell files failed to cache:', err);
          })
          .then(function() {
            return cache.addAll(CDN_ASSETS.map(url => new Request(url, { mode: 'no-cors' })))
              .catch(function(err) {
                console.warn('[SkillSum SW] Some CDN files failed to cache:', err);
              });
          });
      })
      .then(function() {
        return self.skipWaiting();
      })
  );
});

function isNetworkOnly(url) {
  return url.includes('firebaseio.com') ||
    url.includes('googleapis.com') ||
    url.includes('identitytoolkit') ||
    url.includes('securetoken');
}

function isAppShell(request, url) {
  if (request.mode === 'navigate') return true;
  return /\/(index|Login|Register|About|HowToUse)\.html$/.test(url) ||
    /\.(js|css)$/.test(url) ||
    /\/$/.test(url);
}

self.addEventListener('fetch', function(event) {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = request.url;
  if (isNetworkOnly(url)) return;

  // Network-first: always try the live version, fall back to cache when offline.
  if (isAppShell(request, url)) {
    event.respondWith(
      fetch(request)
        .then(function(response) {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
          }
          return response;
        })
        .catch(function() {
          return caches.match(request).then(function(cached) {
            if (cached) return cached;
            if (request.mode === 'navigate') return caches.match('./index.html');
            return Response.error();
          });
        })
    );
    return;
  }

  // Cache-first for everything else (images, fonts, CDN libraries).
  event.respondWith(
    caches.match(request).then(function(cached) {
      if (cached) return cached;
      return fetch(request).then(function(response) {
        if (response && (response.status === 200 || response.type === 'opaque')) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      }).catch(function() {
        return caches.match(request);
      });
    })
  );
});

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(cacheNames) {
      return Promise.all(
        cacheNames.map(function(cacheName) {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    }).then(function() {
      return self.clients.claim();
    })
  );
});
