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
  registerShellActs();
  setTimeout(() => { checkForUpdate(false); }, 4000);
  setTimeout(() => { checkShellUpdate(); }, 6000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkForUpdate(false); });
}

/* ================= アプリ本体（APK）の更新案内 =================
   Web側は自動で新しくなるが、本体（プラグイン等）は APK を入れ直さないと更新されない。
   古い本体と判定したら案内ポップアップを出し、ボタンでブラウザのダウンロード先を開く。「あとで」は当日だけ非表示。 */
const NATIVE_SHELL = { minBuild: 0, url: 'https://github.com/ToMoreKey/rogue-demo/releases/tag/tester' };   // minBuild: これ未満の本体は古い扱い（0=プラグイン有無だけで判定）
const SHELL_SNOOZE_KEY = 'rogue_shell_snooze';
const isNativeApp = () => { try { const C = window.Capacitor; return !!(C && typeof C.isNativePlatform === 'function' && C.isNativePlatform()); } catch (e) { return false; } };
async function shellStatus() {
  if (!isNativeApp()) return { native: false, outdated: false };
  const C = window.Capacitor;
  if (G.shellPlugin && !(NATIVE_SHELL.minBuild > 0)) return { native: true, outdated: false, why: 'plugin-ok' };   // 戻るボタン用プラグインを登録できた＝新しい本体
  try {
    if (typeof C.isPluginAvailable === 'function' && !C.isPluginAvailable('App')) return { native: true, outdated: true, why: 'noplugin' };
    const info = await C.registerPlugin('App').getInfo();
    const b = Number(info && info.build) || 0;
    return { native: true, outdated: NATIVE_SHELL.minBuild > 0 && b < NATIVE_SHELL.minBuild, build: b, version: info && info.version };
  } catch (e) { return { native: true, outdated: true, why: 'error' }; }
}
const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
function shellSnoozed() { try { return localStorage.getItem(SHELL_SNOOZE_KEY) === todayKey(); } catch (e) { return false; } }
function openShellDialog() {
  if (G.headless || !$('#modal')) return;
  $('#m-sheet').innerHTML = `
    <h2 id="m-title">📲 アプリ本体の更新</h2>
    <p class="sub" style="margin:0 0 8px">アプリの根本データが更新されました。<br>再ダウンロードして更新してください。</p>
    <p class="sub" style="margin:0 0 10px;font-size:12px">ボタンを押すとブラウザでダウンロード先が開きます。ダウンロードした APK を開いてインストールすると、そのまま上書き更新されます（セーブデータは消えません）。<br>※「提供元不明のアプリ」の許可を求められたら、ブラウザに対して許可してください。</p>
    <div class="act" style="gap:8px;flex-wrap:wrap">
      <button class="btn primary" data-act="shellOpen">ダウンロード先を開く</button>
      <button class="btn" data-act="shellLater">あとで</button>
    </div>`;
  $('#modal').hidden = false; G.modalOpen = true;
}
function openShellDownload() {
  let ok = false;
  try { ok = !!window.open(NATIVE_SHELL.url, '_system'); } catch (e) {}
  if (!ok) { try { location.href = NATIVE_SHELL.url; } catch (e) {} }
}
async function checkShellUpdate() {
  if (G.headless || G.modalOpen || (G.tutorial && !G.tutorial.done) || shellSnoozed()) return;
  const st = await shellStatus();
  if (st.outdated && !G.modalOpen) openShellDialog();
}
function registerShellActs() { Object.assign(ACTS, {
  shellOpen() { openShellDownload(); },
  shellLater() { try { localStorage.setItem(SHELL_SNOOZE_KEY, todayKey()); } catch (e) {} closeModal(); toast('今日はもう表示しません（ステータス＞データから開けます）'); },
  shellDialog() { openShellDialog(); }
}); }
