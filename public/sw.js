/* ============================================================
   단풍 RPG — 서비스 워커 (오프라인 실행 · 빠른 재방문)
   ------------------------------------------------------------
   · 처음 방문 때 게임 본체(HTML·CSS·JS)를 미리 담아 둔다.
   · 페이지(HTML)는 네트워크 먼저 → 실패하면 담아 둔 것 (배포가 바로 보이게).
   · 그 밖의 같은 출처 파일(js/css/이미지)은 담아 둔 것을 먼저 주고
     뒤에서 새 버전을 받아 둔다 (stale-while-revalidate).
   · 협동 WebSocket(/ws/)과 다른 출처 요청은 건드리지 않는다.
   · 배포할 때 CACHE 이름만 올리면 옛 캐시는 activate 때 지워진다.
   ============================================================ */
const CACHE = 'maple-rpg-v48';
const CORE = [
  './',
  'style.css?v=47', 'style-v6.css?v=47', 'touch.css?v=48',
  'js/util.js?v=47', 'js/bgm.js?v=47', 'js/story.js?v=47', 'js/quests.js?v=47',
  'js/art.js?v=47', 'js/entities.js?v=47', 'js/cutscene.js?v=47', 'js/multi.js?v=47',
  'js/touch.js?v=48', 'js/ui.js?v=47', 'js/main.js?v=47',
  'manifest.webmanifest'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      /* 하나가 실패해도 설치는 끝낸다 — 나머지는 방문하면서 채워진다 */
      .then(c => Promise.all(CORE.map(u => c.add(u).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('maple-rpg-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/ws/')) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(res => {
          if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./', copy)); }
          return res;
        })
        .catch(() => caches.match('./').then(r => r || caches.match(req, { ignoreSearch: true })))
    );
    return;
  }

  e.respondWith(
    caches.open(CACHE).then(c => c.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res.ok && res.type === 'basic') c.put(req, res.clone());
        return res;
      }).catch(() => hit);
      if (hit) { e.waitUntil(net); return hit; }
      return net;
    }))
  );
});
