// 여행책 service worker: 오프라인에서도 앱과 한번 본 지도 타일을 열 수 있게 캐시합니다.
const SHELL_CACHE = 'travelbook-shell-v4';
const TILE_CACHE = 'travelbook-tiles-v1';
const MAX_TILES = 2000;
const SHELL = ['./', './index.html', './css/style.css', './js/app.js', './manifest.webmanifest', './icons/icon.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => ![SHELL_CACHE, TILE_CACHE].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function trimTiles() {
  const c = await caches.open(TILE_CACHE);
  const keys = await c.keys();
  for (let i = 0; i < keys.length - MAX_TILES; i++) await c.delete(keys[i]);
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 장소 검색은 항상 네트워크
  if (url.hostname.includes('nominatim')) return;

  // 벡터 지도 스타일/타일 목록: 버전이 바뀌므로 네트워크 우선, 오프라인이면 캐시
  if (url.hostname === 'tiles.openfreemap.org' && (url.pathname.startsWith('/styles/') || /^\/[\w-]+$/.test(url.pathname))) {
    e.respondWith(
      fetch(req)
        .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(TILE_CACHE).then((c) => c.put(req, copy)); } return res; })
        .catch(() => caches.match(req)),
    );
    return;
  }

  // 지도 타일 · 글꼴 · 아이콘: 캐시 우선 (OpenFreeMap 타일 주소에는 버전이 들어 있음)
  if (url.hostname === 'tile.openstreetmap.org' || url.hostname === 'tiles.openfreemap.org') {
    e.respondWith(caches.open(TILE_CACHE).then(async (c) => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) { c.put(req, res.clone()); trimTiles(); }
      return res;
    }));
    return;
  }

  // 라이브러리 · 폰트: 캐시 우선
  if (['cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname)) {
    e.respondWith(caches.open(SHELL_CACHE).then(async (c) => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') c.put(req, res.clone());
      return res;
    }));
    return;
  }

  // 앱 파일: 네트워크 우선 (업데이트 반영), 오프라인이면 캐시
  if (url.origin === self.location.origin) {
    e.respondWith(
      fetch(req, { cache: 'no-cache' }) // 브라우저 HTTP 캐시(10분)를 건너뛰고 항상 최신 확인
        .then((res) => { if (res.ok) caches.open(SHELL_CACHE).then((c) => c.put(req, res.clone())); return res; })
        .catch(() => caches.match(req).then((r) => r || caches.match('./index.html'))),
    );
  }
});
