/* オフライン用：はじめに全部をキャッシュし、その後は「キャッシュ→裏で更新」 */
const VERSION = 'asobibako-v245';
importScripts('common/games.js', 'tools/items.js');
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png',
  'common/kit.css', 'common/kit.js', 'common/net.js', 'common/vendor/peerjs.min.js', 'common/games.js', 'common/vendor/three.module.min.js', 'common/vendor/GLTFLoader.js', 'common/vendor/BufferGeometryUtils.js', 'common/chars3d.js', 'common/tilt.js', 'common/vendor/matter.min.js',
  ...self.ASOBI_GAMES.map(g => `games/${g.id}/index.html`), 'games/sandpile/sand3d.js',
  ...Array.from({ length: 12 }, (_, i) => `games/tsuri/${String(i + 1).padStart(2, '0')}.webp`),
  ...Array.from({ length: 6 }, (_, i) => `games/slide/${String(i + 1).padStart(2, '0')}.webp`),
  // 道具と遊び（背景削除のAIは大きいので、初めて使った時にだけ保存する）
  'tools/', 'tools/index.html', 'tools/style.css', 'tools/items.js', 'tools/manifest.webmanifest', 'tools/icon.svg', 'tools/icon-192.png', 'tools/icon-512.png',
  'tools/vendor/qrcode.js',
  ...self.OTONA_ITEMS.map(g => `tools/games/${g.id}/index.html`)];

self.addEventListener('install', e => {
  // cache:'reload'：ブラウザの古いキャッシュを使わず、かならず最新を取りに行く（ファイルどうしの食いちがいを防ぐ）
  // __ver：この版が この端末に 入った 日時（ページの「バージョン」表示に使う）
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))
    .then(() => c.put('__ver', new Response(JSON.stringify({ at: Date.now() }))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', e => {
  if (e.data !== 'ver' || !e.source) return;
  e.waitUntil(caches.open(VERSION).then(c => c.match('__ver')).then(r => r ? r.json() : {}).catch(() => ({}))
    .then(m => e.source.postMessage({ t: 'ver', v: VERSION.replace('asobibako-', ''), at: m.at || 0 })));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(res => {
      if (res && (res.ok || res.type === 'opaque')) cache.put(e.request, res.clone());
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
