/* 전선관 배관 계산기 v2.7 — 오프라인 service worker
   · HTML / 내비게이션: network-first (온라인이면 항상 최신, 오프라인이면 캐시로 100% 동작)
   · 아이콘 · 매니페스트: cache-first                                                        */
const CACHE = 'pipe-calc-v2.7';
const INDEX_URL = new URL('./index.html', self.location.href).href;
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isHtmlRequest(req, url){
  if (req.mode === 'navigate') return true;
  const acc = req.headers.get('accept') || '';
  if (acc.indexOf('text/html') >= 0) return true;
  const p = url.pathname;
  return p.endsWith('/') || p.endsWith('/index.html');
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (isHtmlRequest(req, url)){
    // network-first: 최신 HTML을 먼저 받고, 실패(오프라인)하면 캐시로
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok){
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(INDEX_URL, copy));
          }
          return res;
        })
        .catch(() => caches.match(INDEX_URL, { ignoreSearch: true })
          .then((hit) => hit || caches.match('./') || new Response('오프라인', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })))
    );
    return;
  }

  // 그 외 동일 출처 자원(아이콘·매니페스트): cache-first + 캐시 갱신
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.ok){
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => caches.match(INDEX_URL));
    })
  );
});
