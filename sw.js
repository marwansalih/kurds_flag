// Service worker (issue #8).
// - Pages: network first (3 s timeout), then the cached index.html.
// - The app's own static files: from the cache, refreshed in the background.
// - Face library and model (lib/): cached on first use, then from the cache.
// - Anything else from this site: network, then the cache. Never index.html in place of a missing file.
// - Other sites (fonts, analytics) are not intercepted. Error responses are never cached.
// - A new version waits until the page asks it to take over (the "Reload" prompt).
const VERSION = 'v26';
const STATIC = 'flag-static-' + VERSION;
const FACE = 'flag-face-v1';
const FILES = [
  './',
  'index.html',
  'app.js',
  'app.css',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'gifenc.esm.js',
  'gif-worker.js',
  'i18n/en.json',
  'i18n/ckb.json',
  'i18n/bdn.json',
  'i18n/kmr.json',
  'i18n/ar.json',
  'src/constants.js',
  'src/i18n.js',
  'src/draw.js',
  'src/frames.js',
  'src/media.js',
  'src/export.js',
  'src/state.js',
  'src/story.js',
  'src/sheet.js',
  'src/sticker.js',
  'src/moments.js',
  'src/keep.js',
  'src/strip.js',
  'fonts/rubik-latin-wght-normal.woff2',
  'fonts/rubik-latin-ext-wght-normal.woff2',
  'fonts/vazirmatn-arabic-wght-normal.woff2',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(STATIC).then((c) => c.addAll(FILES)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== STATIC && k !== FACE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

const put = (name, req, res) => {
  if (res && res.ok && res.type === 'basic') {
    const copy = res.clone();
    caches
      .open(name)
      .then((c) => c.put(req, copy))
      .catch(() => {});
  }
  return res;
};

// The page and its code (app.js, app.css) are network-first, so a new deploy never mixes a new page with old code.
// Offline, or after 3 s without an answer, the cached copy is used.
const FRESH = [
  'app.js',
  'app.css',
  'src/constants.js',
  'src/i18n.js',
  'src/draw.js',
  'src/frames.js',
  'src/media.js',
  'src/export.js',
  'src/state.js',
  'src/story.js',
  'src/sheet.js',
  'src/sticker.js',
  'src/moments.js',
  'src/keep.js',
  'src/strip.js',
  'i18n/en.json',
  'i18n/ckb.json',
  'i18n/bdn.json',
  'i18n/kmr.json',
  'i18n/ar.json',
];
function page(req, key = 'index.html') {
  const network = fetch(req).then((r) => (r.ok ? put(STATIC, key, r) : r));
  const timeout = new Promise((resolve) => setTimeout(resolve, 3000));
  const cached = () => caches.match(key, { cacheName: STATIC });
  return Promise.race([network, timeout.then(cached)])
    .then((r) => r || network)
    .catch(() => cached().then((r) => r || Response.error()));
}

function staleWhileRevalidate(req) {
  return caches.match(req, { cacheName: STATIC }).then((hit) => {
    const fresh = fetch(req).then((r) => put(STATIC, req, r));
    if (hit) {
      fresh.catch(() => {});
      return hit;
    }
    return fresh;
  });
}

function cacheFirst(req, name) {
  return caches.match(req, { cacheName: name }).then((hit) => hit || fetch(req).then((r) => put(name, req, r)));
}

function networkFirst(req) {
  return fetch(req).catch(() => caches.match(req).then((hit) => hit || Response.error()));
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // other sites: not intercepted, not cached
  const scope = new URL(self.registration.scope);
  const rel = url.pathname.startsWith(scope.pathname) ? url.pathname.slice(scope.pathname.length) : null;
  if (req.mode === 'navigate') e.respondWith(page(req));
  else if (rel !== null && FRESH.includes(rel)) e.respondWith(page(req, rel));
  else if (rel !== null && rel.startsWith('lib/')) e.respondWith(cacheFirst(req, FACE));
  else if (rel !== null && FILES.includes(rel)) e.respondWith(staleWhileRevalidate(req));
  else e.respondWith(networkFirst(req));
});
