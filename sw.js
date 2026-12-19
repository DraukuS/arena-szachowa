// Zapisuje całą grę w telefonie. Po zmianie plików zmień numer w V, żeby telefony pobrały nową wersję.
const V = 'arena-8919406f';
const FILES = [
  "./",
  "analiza.js",
  "app.js",
  "art.js",
  "engine.js",
  "fonts.css",
  "fonts/alegreya-sans-latin-400-normal.woff2",
  "fonts/alegreya-sans-latin-500-normal.woff2",
  "fonts/alegreya-sans-latin-700-normal.woff2",
  "fonts/alegreya-sans-latin-800-normal.woff2",
  "fonts/alegreya-sans-latin-ext-400-normal.woff2",
  "fonts/alegreya-sans-latin-ext-500-normal.woff2",
  "fonts/alegreya-sans-latin-ext-700-normal.woff2",
  "fonts/alegreya-sans-latin-ext-800-normal.woff2",
  "fonts/grenze-gotisch-latin-800-normal.woff2",
  "fonts/grenze-gotisch-latin-ext-800-normal.woff2",
  "fx.js",
  "icon-180.png",
  "icon-192.png",
  "icon-512.png",
  "icon-mask.png",
  "index.html",
  "install.js",
  "manifest.webmanifest",
  "puzzles.js",
  "sf.js",
  "sf.wasm"
];
addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('arena-') && x !== V).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => { if (e.request.method === 'GET' && e.request.url.startsWith(location.origin)) e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))); });
