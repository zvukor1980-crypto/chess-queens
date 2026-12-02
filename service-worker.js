const PREFIX = 'cq-' + encodeURIComponent(self.registration.scope) + '-';
const CACHE = PREFIX + 'v11-royal-portraits';
const portraits = ['aida','amara','mina','astrid','lucia','tara','samira','erin','keiko','beatriz']
  .flatMap(id => [0,1,2,3].map(outfit => './club/' + id + '-' + outfit + '.webp'));
const featured = ['aida','amara','mina','astrid','lucia','tara'].map(id => './club/' + id + '-portrait.webp');
const ASSETS = ['./', './index.html', './style.css', './v2.css', './v3.css', './royal-club.css', './royal-menu.css', './pieces.js',
  './chess.js', './engine.js', './engine-worker.js', './audio.js', './app.js', './royal-club.js', './royal-engine.js',
  './stockfish/stockfish-19-lite-single.js', './stockfish/stockfish-19-lite-single.wasm', './club/room.webp', './club/lobby.webp',
  './manifest.webmanifest', './icons/apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png',
  './icons/icon-maskable-512.png', './icons/favicon-32.png', ...portraits, ...featured];
const paths = new Set(ASSETS.map(path => new URL(path, self.registration.scope).pathname));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS.map(path => new Request(path, { cache: 'reload' })))));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !paths.has(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(request, { ignoreSearch: true });
    return hit || fetch(request);
  })());
});
