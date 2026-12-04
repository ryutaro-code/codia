// サービスワーカー（版 4a27088b96）。tools/build-pwa.mjs が作る
const CACHE = 'codia-4a27088b96';
const FONTS = 'codia-fonts';
const PRECACHE = ["./","index.html","manifest.webmanifest","src/archive.js","src/content-web.js","src/content.js","src/fx.js","src/logic.js","src/main.js","src/screens.js","src/storage.js","src/story.js","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","icons/apple-touch-180.png"];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  // 古い版のキャッシュを消す（フォントは残す）
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== FONTS).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Google Fonts：手元にあればそれを使い、裏で新しくする
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then(async (c) => {
      const hit = await c.match(e.request);
      const net = fetch(e.request).then((r) => { c.put(e.request, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  // 自分のファイル：手元のキャッシュを先に使い、無ければネットから
  if (url.origin === self.location.origin) {
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
  }
});
