// Saves the whole game on the phone so it runs offline.
// index.html refreshes itself whenever the phone is online.
// If you change any other file in FILES, bump the number in CACHE.
const CACHE = 'sneakers-v5';
const FILES = [
  './',
  'manifest.webmanifest',
  'dynapuff-latin.woff2',
  'dynapuff-latin-ext.woff2',
  'rubik-latin.woff2',
  'rubik-latin-ext.woff2',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'apple-touch-icon.png'
];
const PAGE = new URL('./', self.location).href;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Other apps can share this domain, so only remove our own old caches.
  // The game used to be called Wallflowers.
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => /^(sneakers|wallflowers)-/.test(k) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    if (url.pathname === new URL(PAGE).pathname || url.pathname.endsWith('/index.html')) e.respondWith(page(e));
    return;
  }
  e.respondWith(caches.open(CACHE).then(c => c.match(req)).then(hit => hit || fetch(req)));
});

// Newest page if the network answers within 2.5 seconds, saved page if not.
async function page(e) {
  const cache = await caches.open(CACHE), saved = await cache.match(PAGE);
  const fresh = fetch(PAGE, { cache: 'no-cache' }).then(async r => {
    if (r.ok && !r.redirected) await cache.put(PAGE, r.clone());
    return r;
  });
  if (!saved) return fresh;
  e.waitUntil(fresh.catch(() => {}));
  const wait = new Promise(done => setTimeout(done, 2500, saved.clone()));
  return Promise.race([fresh.then(r => r.ok ? r : saved, () => saved), wait]);
}
