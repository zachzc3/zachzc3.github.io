// Lets Otherlives open with no connection. The newest version always wins when there is one.
// Lives are never touched here: they're in the browser's own storage.
const CACHE = 'otherlives-v1', MINE = /^otherlives-/;
const PAGE = new URL('./', self.registration.scope).href;
const CORE = [PAGE, 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', '/projects.js'];
const FONTS = 'https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito:wght@400;600;700&display=swap';
const WAIT = 4000; // with a saved copy to fall back on, how long to give a slow connection

async function saveFonts(cache) { // nice to have, so never a reason to fail
  const res = await fetch(FONTS);
  if (!res.ok) return;
  await cache.put(FONTS, res.clone());
  const css = await res.text();
  const urls = [...new Set([...css.matchAll(/\/\* latin(?:-ext)? \*\/[^}]*?url\((https:[^)]+)\)/g)].map(m => m[1]))];
  await Promise.all(urls.map(u => cache.add(u)));
}

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(CORE.map(u => new Request(u, {cache: 'no-cache'})));
  await saveFonts(cache).catch(() => {});
  await self.skipWaiting();
})()));

// Other projects share this address, so only clear out what's ours.
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (MINE.test(k) && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

async function page(e) {
  const cache = await caches.open(CACHE), saved = await cache.match(PAGE);
  const fresh = fetch(PAGE, {cache: 'no-cache'}).then(res => {
    if (res.ok && !res.redirected) e.waitUntil(cache.put(PAGE, res.clone()).catch(() => {}));
    return res;
  });
  e.waitUntil(fresh.catch(() => {}));
  if (!saved) return fresh;
  const slow = new Promise(ok => setTimeout(ok, WAIT, null));
  const res = await Promise.race([fresh.catch(() => null), slow]);
  return res && res.ok ? res : saved;
}

async function file(e) { // what's saved first, and a newer one for next time
  const cache = await caches.open(CACHE), saved = await cache.match(e.request);
  const fresh = fetch(e.request).then(res => {
    if (res.ok) e.waitUntil(cache.put(e.request, res.clone()).catch(() => {}));
    return res;
  });
  if (!saved) return fresh;
  e.waitUntil(fresh.catch(() => {}));
  return saved;
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url), here = u.origin + u.pathname;
  if (e.request.mode === 'navigate') {
    if (here === PAGE || here === PAGE + 'index.html') e.respondWith(page(e));
  } else if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) || CORE.some(c => new URL(c, PAGE).href === here)) {
    e.respondWith(file(e));
  }
});
