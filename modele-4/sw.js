/* Garde une copie du site sur l'appareil pour qu'il s'ouvre sans connexion. */
var PREFIX = 'ardant-morvan-rdv-';
var CACHE = PREFIX + '2a9712dfbd';
var FILES = [
  "./",
  "404.html",
  "actualites.html",
  "annonces.html",
  "assets/css/style.css?v=19412f16",
  "assets/css/theme.css?v=50741bf2",
  "assets/fonts/instrument-serif-italic.woff2",
  "assets/fonts/instrument-serif.woff2",
  "assets/fonts/manrope.woff2",
  "assets/fonts/merriweather-700.woff2",
  "assets/fonts/source-sans-3.woff2",
  "assets/icons/icon-180.png",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/icon-96.png",
  "assets/img/favicon.svg",
  "assets/img/notaires-de-france-blanc.svg",
  "assets/img/notaires-de-france.svg",
  "assets/js/app.js?v=4739ca13",
  "assets/js/documents.js?v=eeacbfcd",
  "assets/js/main.js?v=ca230b6e",
  "assets/js/rdv.js?v=fb1e63b8",
  "bien-appartement-blois-centre.html",
  "bien-appartement-blois-gare.html",
  "bien-longere-mont-pres-chambord.html",
  "bien-maison-blois-vienne.html",
  "bien-maison-veuzain.html",
  "contact.html",
  "documents.html",
  "expertises.html",
  "faq.html",
  "frais.html",
  "images/appart-1.jpg",
  "images/appart-2.jpg",
  "images/loire.jpg",
  "images/maison-1.jpg",
  "images/maison-2.jpg",
  "images/maison-3.jpg",
  "images/redaction.jpg",
  "images/rendez-vous.jpg",
  "images/signature.jpg",
  "index.html",
  "manifest.webmanifest",
  "mentions-legales.html",
  "office.html"
];

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) {
    return cache.addAll(FILES.map(function (url) { return new Request(url, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    // Ne supprime que les anciennes versions de cette application
    return Promise.all(keys.filter(function (k) { return k.indexOf(PREFIX) === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    // Pages : version en ligne d'abord, copie locale si le réseau manque
    event.respondWith(fetch(request).catch(function () {
      return caches.open(CACHE).then(function (cache) {
        return cache.match(request, { ignoreSearch: true }).then(function (page) { return page || cache.match('404.html'); });
      });
    }));
    return;
  }
  // Images, polices, styles : copie locale d'abord
  event.respondWith(caches.open(CACHE).then(function (cache) {
    return cache.match(request).then(function (hit) { return hit || fetch(request); });
  }));
});
