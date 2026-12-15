// Service Worker: オフライン対応。更新したら CACHE のバージョンを上げる。
const CACHE = 'rogue-v345';
// 絵のデータ（art/ のファイル。名前に内容のハッシュが付く）。tools/build.py が書き換える。版が変わっても、同じ名前のファイルは取り直さない
const ART = ['./art/enemy_images.452b7c3c2e.js', './art/char_frames.a0c57b0de2.js', './art/gif_motion.8643847e2b.js', './art/outfit_frames.2879c9cc0a.js', './art/outfit_images.b40d9724c6.js', './art/scene_images.87483baa04.js', './art/cg_images.5107286315.js', './art/finisher_art.deffe61e52.js'];
const ART_CACHE = CACHE.replace(/v\d+$/, 'art');   // rogue-art（本番）／rogue-dev-art（テスト版）
const FAM = CACHE.replace(/v\d+$/, '');           // rogue-（本番）／rogue-dev-（テスト版）
const CORE = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png', './favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(Promise.all([
    caches.open(CACHE).then(c => c.addAll(CORE)),
    // 絵は、まだ持っていないファイルだけ取る（前の版と同じ絵は、取り直さない）
    caches.open(ART_CACHE).then(c => Promise.all(ART.map(u => c.match(u).then(hit => hit || c.add(u)))))
  ]).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    // 自分（本番 or テスト版）の古い版のキャッシュだけ消す。もう使わない絵のファイルも消す
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== ART_CACHE && k.startsWith(FAM) && /^(v\d+|art)$/.test(k.slice(FAM.length))).map(k => caches.delete(k))))
      .then(() => caches.open(ART_CACHE)).then(c => c.keys().then(rs => {
        const want = new Set(ART.map(u => new URL(u, self.registration.scope).href));
        return Promise.all(rs.filter(r => !want.has(r.url)).map(r => c.delete(r)));
      }))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isPage = req.mode === 'navigate';
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!isPage && !isFont && url.origin !== location.origin) return;
  // 本番の SW は、同じサイトの /dev/（テスト版）には触れない（テスト版は自分の SW が扱う）
  if (!self.registration.scope.includes('/dev/') && url.pathname.includes('/dev/')) return;

  if (isPage) {
    // ページ本体: まずネットワーク(最新を優先)、失敗したらキャッシュ
    e.respondWith(
      fetch(req, { cache: 'no-cache' }).then(res => {   // HTTPキャッシュ(最大10分)を使わず必ず再検証する
        const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); return res;
      }).catch(() => caches.match('./index.html').then(r => r || caches.match('./')))
    );
    return;
  }
  if (url.pathname.includes('/art/')) {
    // 絵のデータ: 名前に内容のハッシュが付いているので、中身は変わらない。キャッシュがあればそれを使う
    e.respondWith(
      caches.open(ART_CACHE).then(c => c.match(req).then(hit => hit || fetch(req).then(res => {
        if (res && res.ok) c.put(req, res.clone());
        return res;
      })))
    );
    return;
  }
  if (url.pathname.endsWith('data/ranking.json')) {
    // ランキング: ネットワーク優先、失敗時のみキャッシュ
    e.respondWith(
      fetch(req).then(res => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }
  // 画像・フォントなど: キャッシュ優先、裏で更新
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
