// Offline support: the page and scripts are fetched from the network first (so updates show up right away)
// and served from cache only when offline. Fonts are cache-first.
const CACHE = 'brain-blast-__VERSION__';
const CORE = ['/', '/index.html', '/compat.js', '/battle.js', '/dungeon.js', '/core.js', '/banks.js', '/geo_data.js', '/geo_zh.js', '/content_zh.js', '/music.js', '/piano.js', '/anime_more.js', '/games.js', '/science_more.js', '/arcade.js', '/canvas.js', '/online.js', '/sync.js', '/manifest.webmanifest', '/fonts/fredoka-latin-500-normal.woff2', '/fonts/fredoka-latin-600-normal.woff2', '/fonts/fredoka-latin-700-normal.woff2', '/fonts/nunito-latin-400-normal.woff2', '/fonts/nunito-latin-700-normal.woff2', '/fonts/nunito-latin-800-normal.woff2', '/icons/icon-192.png', '/icons/icon-512.png', ...Array.from({ length: 21 }, (_, i) => `/piano/notes/n${36 + 3 * i}.mp3`)];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isPage = req.mode === 'navigate';
  const isFont = url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com');
  if (url.origin !== location.origin && !isFont) return;

  if (isPage) {
    e.respondWith(
      fetch(req)
        .then((res) => { if (res.ok && (url.pathname === '/' || url.pathname === '/index.html')) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('/index.html', copy)); } return res; })
        .catch(() => url.pathname === '/' || url.pathname === '/index.html' ? caches.match('/index.html') : caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('/index.html')))
    );
    return;
  }
  // Scripts: network first so a new deploy shows up right away; cache only when offline.
  if (!isFont) {
    e.respondWith(
      fetch(req)
        .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })
        .catch(() => caches.match(req, { ignoreSearch: true }))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }))
  );
});
