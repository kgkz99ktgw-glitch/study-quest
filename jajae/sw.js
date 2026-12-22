// 현장에서 인터넷이 끊겨도 마지막 화면과 단가를 보여 줍니다. 연결되면 항상 새 자료를 먼저 받습니다.
const CACHE = 'jajae-v4';
const SHELL = ['./', './index.html', './match.js', './manifest.webmanifest', './data/prices.json', './data/base.json', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('jajae-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await (await caches.open(CACHE)).match(e.request, { ignoreSearch: true })) || Response.error()));
});
