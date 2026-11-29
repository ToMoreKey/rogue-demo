/* ================= 新バージョン検知 ================= */
// 起動時と、アプリに戻ってきた時に sw.js を取り直し、今動いている版より新しければ更新バナーを出す
const UPDATE_CHECK_MIN_MS = 10 * 60 * 1000;
let _updLast = 0, _updShown = false;
const verNum = v => { const m = /v(\d+)/.exec(String(v || '')); return m ? Number(m[1]) : 0; };
function parseSwVersion(txt) { const m = /CACHE\s*=\s*['"]([^'"]+)['"]/.exec(String(txt || '')); return m ? m[1] : ''; }
function isNewerVersion(remote, cur) { const a = verNum(remote), b = verNum(cur); return a > 0 && b > 0 && a > b; }
function showUpdateBanner(remote) {
  if (_updShown || G.headless || document.getElementById('upd-banner')) return;
  _updShown = true;
  const d = document.createElement('div'); d.id = 'upd-banner'; d.className = 'upd-banner';
  d.innerHTML = `<span>🔔 新しいバージョン（${esc(String(remote).replace(/^rogue-/, ''))}）があります</span><button class="btn small primary" data-act="updApply">更新する</button><button class="btn small" data-act="updClose" aria-label="閉じる">✕</button>`;
  document.body.appendChild(d);
}
async function applyUpdate() {
  try { if ('serviceWorker' in navigator) { const rs = await navigator.serviceWorker.getRegistrations(); await Promise.all(rs.map(r => r.unregister())); } } catch (e) {}
  try { if (window.caches) { const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); } } catch (e) {}
  try { save(); } catch (e) {}
  location.reload();
}
async function checkForUpdate(force) {
  if (!/^https?:/.test(location.protocol) || typeof APP_VERSION !== 'string') return { skipped: 'protocol' };
  if (!force && Date.now() - _updLast < UPDATE_CHECK_MIN_MS) return { skipped: 'interval' };
  _updLast = Date.now();
  try {
    const r = await fetch('sw.js?chk=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return { skipped: 'http' };
    const remote = parseSwVersion(await r.text());
    const newer = isNewerVersion(remote, APP_VERSION);
    if (newer) showUpdateBanner(remote);
    return { remote, newer };
  } catch (e) { return { skipped: 'error' }; }
}
function initUpdateCheck() {
  setTimeout(() => { checkForUpdate(false); }, 4000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkForUpdate(false); });
}
