/* JagaDetak – service worker: aplikasi tetap bisa dipakai tanpa sinyal */
var CACHE = 'jagadetak-v13';
var FILES = ['./', 'index.html', 'css/style.css', 'js/config.js', 'js/risk.js', 'js/edukasi.js', 'js/qrcode.js', 'js/app.js', 'js/gadar.js', 'js/ekg-engine.js', 'js/ekg-data.js', 'js/ekg-app.js',
  'fonts/pjs-400.woff2', 'fonts/pjs-600.woff2', 'fonts/pjs-700.woff2', 'fonts/pjs-800.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'manifest.webmanifest',
  'img/infografis/arti-warna-hasil.jpg', 'img/infografis/kenali-angka-tensi.jpg', 'img/infografis/patuh-minum-obat.jpg', 'img/infografis/kolesterol.jpg',
  'img/kemenkes/jantung-1.jpg', 'img/kemenkes/jantung-2.jpg', 'img/kemenkes/jantung-3.jpg', 'img/kemenkes/jantung-4.jpg',
  'img/kemenkes/stroke-2.jpg', 'img/kemenkes/diabetes-1.jpg', 'img/kemenkes/diabetes-2.jpg', 'img/kemenkes/diabetes-3.jpg', 'img/kemenkes/diabetes-4.jpg',
  'img/kemenkes/ggl-1.jpg', 'img/kemenkes/ggl-2.jpg', 'img/kemenkes/rokok-1.jpg'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // video Kemenkes & rekap tidak di-cache
  e.respondWith(fetch(e.request).then(function (r) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, cp); }); return r; })
    .catch(function () { return caches.match(e.request).then(function (m) { return m || caches.match('index.html'); }); }));
});
