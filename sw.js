/* Service worker: lets the page open instantly and work offline once installed.

   The version lives in version.js (shared with the page). Bumping it changes the cache name, which
   re-downloads icons, fonts and manifests. The app itself (HTML, JS, CSS) is network-first, so it
   updates without a bump.

   - Navigations and app files: network first, but never wait longer than TIMEOUT_MS when a cached
     copy exists. The network request keeps running and refreshes the cache for next time.
   - Only good responses are cached (200, same origin, not redirected, HTML for pages), and the
     page is always stored under the scope root, so one bad answer (404, captive portal, redirect)
     can't replace the app shell.
   - Icons and fonts: cache first. */
importScripts('version.js');

const CACHE = 'prayer-orbit-' + self.APP_VERSION;
const TIMEOUT_MS = 3000;
const ROOT = new URL('./', self.location).pathname;       // e.g. "/"
const SHELL = new URL('./', self.location).href;          // the cached page: scope root, not /index.html

// App files that must always be fresh when the network is fast enough.
const APP_FILES = ['app.js', 'fiqh.js', 'app.css', 'version.js', 'manifest.webmanifest', 'manifest.en.webmanifest'];
const PRECACHE = [
  './',
  ...APP_FILES.map(f => './' + f),
  './fonts/cairo-arabic.woff2',
  './fonts/cairo-latin.woff2',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
];

const isGood = (res, html) =>
  !!res && res.ok && res.status === 200 && res.type === 'basic' && !res.redirected &&
  (!html || (res.headers.get('content-type') || '').includes('text/html'));

// A redirected response can't be served for a navigation; rebuild it as a plain one.
async function plain(res){
  if (!res.redirected) return res;
  return new Response(await res.blob(), { status:res.status, statusText:res.statusText, headers:res.headers });
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(PRECACHE.map(async url => {
      const res = await fetch(new Request(url, { cache:'reload' }));   // skip the HTTP cache
      if (!res.ok) throw new Error('precache failed: ' + url + ' ' + res.status);
      await cache.put(url, await plain(res));
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE && k.startsWith('prayer-')).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

// Set when the page itself came from the cache, so its JS / CSS come from the same snapshot
// (a stale page must not be paired with freshly downloaded scripts).
let pageFromCache = false;

async function networkFirst(e, key, isPage){
  const cache = await caches.open(CACHE);
  const cached = await cache.match(key);
  if (!isPage && pageFromCache && cached) return cached;

  let bad = null;
  const net = fetch(key, { cache:'no-cache' }).then(res => {   // 'no-cache': revalidate, ignore the host's max-age
    if (isGood(res, isPage)){ e.waitUntil(cache.put(key, res.clone())); return res; }
    bad = res; return null;
  }).catch(() => null);
  e.waitUntil(net);

  if (!cached){
    const res = await net;
    if (res) return res;
    if (isPage) { try { return await fetch(e.request); } catch(_) { /* offline and nothing cached */ } }
    return bad || new Response('Offline', { status:503, headers:{ 'content-type':'text/plain; charset=utf-8' } });
  }

  const winner = await Promise.race([net, new Promise(r => setTimeout(() => r('timeout'), TIMEOUT_MS))]);
  if (winner && winner !== 'timeout'){ if (isPage) pageFromCache = false; return winner; }
  if (isPage) pageFromCache = true;
  return cached;
}

async function cacheFirst(e, req, refresh){
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit){
    if (refresh) e.waitUntil(fetch(req, { cache:'no-cache' }).then(r => isGood(r) && cache.put(req, r)).catch(() => {}));
    return hit;
  }
  const res = await fetch(req);
  if (isGood(res)) e.waitUntil(cache.put(req, res.clone()));
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;                   // never touch other origins

  // The page: "/", "/index.html" or "/?city=london&..." all use the one cached shell.
  if (req.mode === 'navigate'){
    if (url.pathname === ROOT || url.pathname === ROOT + 'index.html') e.respondWith(networkFirst(e, SHELL, true));
    return;                                                     // any other page: plain network
  }

  const path = url.pathname.startsWith(ROOT) ? url.pathname.slice(ROOT.length) : '';
  if (APP_FILES.includes(path)) return void e.respondWith(networkFirst(e, new URL(path, SHELL).href, false));
  if (path.startsWith('fonts/')) return void e.respondWith(cacheFirst(e, req, false));
  if (path.startsWith('icons/')) return void e.respondWith(cacheFirst(e, req, true));
});
