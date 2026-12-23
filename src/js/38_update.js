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
  setTimeout(() => { checkPlayUpdate(false); }, 5000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { checkForUpdate(false); checkPlayUpdate(false); } });
}

/* ================= Play版の更新案内 =================
   Play版（アプリ内蔵・https://localhost）は Play ストアでしか新しくならない。
   公開ページの app_version.json（Play で配信中の最新 versionCode）と自分の versionCode を比べ、
   古ければ「Google Play から更新できます」のバナーを出す。「更新する」で Play ストアのページ、「あとで」はその日だけ非表示。
   Play に新しい版を出して配信が始まったら、app_version.json の versionCode を上げて公開する。 */
const PLAY_UPDATE = {
  latestUrl: 'https://tomorekey.github.io/rogue-demo/app_version.json',
  storeUrl: 'https://play.google.com/store/apps/details?id=io.github.tomorekey.kanenari'
};
const PLAY_SNOOZE_KEY = 'rogue_play_upd_snooze';
let _playUpdLast = 0, _playUpdShown = false;
const isPlayBuild = () => isNativeApp() && location.hostname === 'localhost';   // テスター用APK（TEST版を読み込む）とウェブ版は対象外
function playSnoozed() { try { return localStorage.getItem(PLAY_SNOOZE_KEY) === todayKey(); } catch (e) { return false; } }
async function ownVersionCode() {
  try { const info = await window.Capacitor.registerPlugin('App').getInfo(); return Number(info && info.build) || 0; } catch (e) { return 0; }
}
async function playLatestCode() {
  const r = await fetch(PLAY_UPDATE.latestUrl + '?chk=' + Date.now(), { cache: 'no-store' });
  if (!r.ok) return 0;
  const j = await r.json();
  return Number(j && j.versionCode) || 0;
}
function showPlayUpdateBanner() {
  if (_playUpdShown || G.headless || document.getElementById('play-upd-banner')) return;
  _playUpdShown = true;
  const d = document.createElement('div'); d.id = 'play-upd-banner'; d.className = 'upd-banner';
  d.innerHTML = `<span>🔔 新しいバージョンがあります。Google Play から更新できます</span><button class="btn small primary" data-act="playUpdOpen">更新する</button><button class="btn small" data-act="playUpdLater">あとで</button>`;
  document.body.appendChild(d);
}
// test: { build, latest } を渡すと、Play版とみなして判定だけ行う（テスト用）
async function checkPlayUpdate(force, test) {
  if (!test && !isPlayBuild()) return { skipped: 'notPlay' };
  if (!force && playSnoozed()) return { skipped: 'snoozed' };
  if (!force && Date.now() - _playUpdLast < UPDATE_CHECK_MIN_MS) return { skipped: 'interval' };
  _playUpdLast = Date.now();
  try {
    const own = test ? test.build : await ownVersionCode();
    const latest = test ? test.latest : await playLatestCode();
    const newer = own > 0 && latest > own;
    if (newer) showPlayUpdateBanner();
    return { own, latest, newer };
  } catch (e) { return { skipped: 'error' }; }
}
function openPlayStore() {
  let ok = false;
  try { ok = !!window.open(PLAY_UPDATE.storeUrl, '_system'); } catch (e) {}
  if (!ok) { try { location.href = PLAY_UPDATE.storeUrl; } catch (e) {} }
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
  shellDialog() { openShellDialog(); },
  playUpdOpen() { openPlayStore(); },
  playUpdLater() { try { localStorage.setItem(PLAY_SNOOZE_KEY, todayKey()); } catch (e) {} const b = document.getElementById('play-upd-banner'); if (b) b.remove(); toast('今日はもう表示しません'); }
}); }
