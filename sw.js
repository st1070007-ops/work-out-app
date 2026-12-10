/* Service Worker：讓網站可離線開啟，並快取動作圖片。 */
const SHELL = 'wt-shell-v1';
const IMGS = 'wt-img-v1';
const FILES = [
  './', 'index.html', 'manifest.json', 'css/style.css',
  'js/util.js', 'js/db.js', 'js/data.js', 'js/store.js', 'js/charts.js', 'js/library.js', 'js/views1.js', 'js/views2.js', 'js/app.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== SHELL && k !== IMGS).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 動作圖片：cache-first（以 CORS 模式取得，只快取成功的回應）
  if (url.hostname === 'raw.githubusercontent.com' && /\/exercises\/.+\.jpg$/.test(url.pathname)) {
    e.respondWith(
      caches.open(IMGS).then(async (cache) => {
        const hit = await cache.match(url.href);
        if (hit) return hit;
        try {
          const res = await fetch(url.href, { mode: 'cors' });
          if (res.ok) cache.put(url.href, res.clone());
          return res;
        } catch (err) {
          return Response.error();
        }
      })
    );
    return;
  }

  // 本站檔案：network-first（有網路時一律取最新，離線時用快取）
  if (url.origin === location.origin) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(SHELL).then((c) => c.put(req, copy)); }
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('index.html')))
    );
  }
});
