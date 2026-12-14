/* ================= bugreport ================= */
const _bugErrors = [];

function sanitizeErrPart(s, maxLen = 120) {
  return String(s || '')
    .replace(/https?:\/\/\S+/gi, '[url]')
    .replace(/file:\/\/\S+/gi, '[file]')
    .replace(/[;|]/g, ' ')
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, maxLen);
}
function pushBugError(msg, file, line) {
  const m = sanitizeErrPart(msg || 'Error', 120);
  const f = file ? sanitizeErrPart(String(file).split(/[\\/]/).pop().split('?')[0], 40) : '';
  const loc = f ? `@${f}${line ? ':' + line : ''}` : '';
  const entry = (m + loc).slice(0, 120);
  if (!entry) return;
  _bugErrors.push(entry);
  while (_bugErrors.length > 3) _bugErrors.shift();
}
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('error', e => {
    pushBugError(e && e.message ? e.message : 'ScriptError', e && e.filename, e && e.lineno);
  });
  window.addEventListener('unhandledrejection', e => {
    const r = e && e.reason;
    const msg = r && r.message ? r.message : String(r || 'UnhandledRejection');
    pushBugError(msg, '', 0);
  });
}
function parseUaShort() {
  const ua = (typeof navigator !== 'undefined' && navigator.userAgent) ? navigator.userAgent : '';
  let br = 'Other';
  if (/Edg\//i.test(ua)) br = 'Edge';
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) br = 'Chrome';
  else if (/Firefox\//i.test(ua)) br = 'Firefox';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) br = 'Safari';
  let os = 'Other';
  if (/Android/i.test(ua)) os = 'Android';
  else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';
  return `${br} ${os}`;
}
// アプリ版（Capacitor）の本体バージョン。起動後に1度だけ読み込む（問い合わせの診断に添える）
let _nativeInfo = null;
async function bugLoadNativeInfo() {
  try {
    const C = typeof window !== 'undefined' ? window.Capacitor : null;
    if (!(C && typeof C.isNativePlatform === 'function' && C.isNativePlatform())) return;
    const info = await C.registerPlugin('App').getInfo();
    if (info) _nativeInfo = { v: bugClean(info.version, 20), b: bugClean(info.build, 10) };
  } catch (e) {}
}
if (typeof window !== 'undefined') setTimeout(bugLoadNativeInfo, 1500);
// 問い合わせに添える利用者情報（匿名のID・購入状況・本体の版）。氏名・メール・ニックネームは含めない
function bugUserInfo() {
  let uid = '-'; try { uid = getOrCreateAnonId(); } catch (e) {}
  const iap = G && G.p && G.p.iap ? G.p.iap : {};
  const ap = typeof _nativeInfo === 'object' && _nativeInfo ? `${_nativeInfo.v}(${_nativeInfo.b})` : '-';
  return `uid=${uid}; appv=${ap}; iap=s4:${iap.speed4 ? 1 : 0},af:${iap.adfree ? 1 : 0},bd:${iap.bundle ? 1 : 0}`;
}
function buildBugDiag() {
  const p = G && G.p ? G.p : null;
  const run = G && G.run ? G.run : null;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 0;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 0;
  const b = IS_DEV_BUILD ? 'dev' : 'prod';
  const ver = typeof APP_VERSION === 'string' ? APP_VERSION : 'unknown';
  const lv = p ? (Number(p.lv) || 1) : 1;
  const dg = run && run.d ? run.d.id : '-';
  const fl = run ? (Number(run.floor) || 1) : '-';
  const view = G && G.view ? G.view : '-';
  const err = _bugErrors.length ? _bugErrors.join(' | ') : '-';
  let plat = 'web'; try { plat = typeof monetMode === 'function' ? monetMode() : 'web'; } catch (e) {}
  const df = run && run.df ? run.df.id : '-';
  const tut = G && G.tutorial ? (G.tutorial.done ? 'done' : 's' + G.tutorial.step) : '-';
  const hp = run && p ? `${Math.round(Number(p.hp) || 0)}/${maxHp(p)}` : '-';
  const base = `build=${b}; ver=${ver}; plat=${plat}; vp=${vw}x${vh}; ua=${parseUaShort()}; lv=${lv}; dg=${dg}; df=${df}; fl=${fl}; hp=${hp}; tut=${tut}; spd=${G && G.opts ? G.opts.speed : 1}; paused=${G && G.paused ? 1 : 0}; view=${view}; err=${err}`;
  return base + '; ' + bugUserInfo() + '; ' + bugDeviceInfo() + '; ' + bugSaveInfo();
}
// 値の中の「; 」「=」は区切りと混ざるので置き換える
function bugClean(v, max) { return String(v == null ? '-' : v).replace(/;\s*/g, ',').replace(/[\r\n]+/g, ' ').slice(0, max || 80) || '-'; }
// 端末情報（機種・OS・ブラウザの版・画面・言語・メモリ・通信）。個人を特定する値（IDなど）は含めない
function bugDeviceInfo() {
  const n = typeof navigator !== 'undefined' ? navigator : {}, w = typeof window !== 'undefined' ? window : {};
  const ua = n.userAgent || '';
  const am = /Android\s([\d.]+);\s*([^;)]+)/i.exec(ua), im = /OS\s([\d_]+)\slike Mac OS X/i.exec(ua), cm = /(?:Chrome|CriOS)\/([\d.]+)/i.exec(ua), sm = /Version\/([\d.]+)/i.exec(ua);
  const os = am ? 'Android ' + am[1] : im ? 'iOS ' + im[1].replace(/_/g, '.') : '-';
  const model = am ? am[2].replace(/\sBuild.*$/i, '').trim() : '-';
  const br = cm ? 'Chrome ' + cm[1] : sm ? 'Safari ' + sm[1] : '-';
  const cn = n.connection || {};
  const scr = w.screen ? `${w.screen.width}x${w.screen.height}` : '-';
  const ori = w.screen && w.screen.orientation ? w.screen.orientation.type : '-';
  return [`os=${bugClean(os)}`, `model=${bugClean(model)}`, `br=${bugClean(br)}`, `dpr=${bugClean(w.devicePixelRatio)}`, `scr=${scr}`, `lang=${bugClean(n.language)}`,
    `mem=${bugClean(n.deviceMemory)}GB`, `cpu=${bugClean(n.hardwareConcurrency)}`, `net=${n.onLine === false ? 'offline' : 'online'}/${bugClean(cn.effectiveType)}`, `ori=${bugClean(ori)}`, `uafull=${bugClean(ua, 220)}`].join('; ');
}
// セーブデータの概要（ニックネームやIDは含めない。数値と名前のない状態のみ）
function bugSaveInfo() {
  const p = G && G.p ? G.p : null;
  if (!p) return 'save=none';
  let cells = 0; try { const cl = p.cleared || {}; for (const dg of DUNGEONS) if (cl[dg.id]) for (const df of DIFFS) if (cl[dg.id][df.id]) cells++; } catch (e) {}
  let size = '-'; try { const raw = localStorage.getItem(SAVE_KEY); size = raw ? raw.length : 0; } catch (e) {}
  const it = x => x ? `${x.star || 0}★r${x.rarity || 0}` : '-';
  const ch = p.chars && p.chars[p.skin]; let spt = 0; try { for (const v of Object.values((ch && ch.skillPts) || {})) spt += Number(v) || 0; } catch (e) {}
  const g = p.gacha || {}, a = (G.opts && G.opts.auto) || {};
  const cnt = o => o ? Object.keys(o).length : 0;
  return [`savev=${typeof SAVE_VERSION !== 'undefined' ? SAVE_VERSION : '-'}`, `savesz=${size}`, `hero=${bugClean(p.skin)}`, `exp=${Math.round(Number(p.exp) || 0)}`, `gold=${Math.round(Number(p.gold) || 0)}`, `bank=${Math.round(Number(p.bank) || 0)}`,
    `sp=${Number(p.sp) || 0}`, `spt=${spt}`, `wp=${it(p.weapon)}`, `am=${it(p.armor)}`, `bag=${(p.bag || []).length}/${p.bagCap || '-'}`,
    `pot=${(p.potions && p.potions.hp) || 0}/${(p.potions && p.potions.mp) || 0}`, `clr=${cells}`, `p1=${p.part1Cleared ? 1 : 0}`, `end=${p.ending ? 1 : 0}`,
    `twr=${(p.tower && towerBestAll(p)) || 0}`, `gch=${cnt(g.owned)}`, `dex=${p.dex ? cnt(p.dex.enemies) + '/' + cnt(p.dex.items) : '-'}`,
    `auto=${a.healAt || '-'}/${a.potHp && a.potHp.on ? a.potHp.at : 'off'}/${a.potMp && a.potMp.on ? a.potMp.at : 'off'}/${a.minHp || '-'}`].join('; ');
}
function isBugReportConfigured() {
  return !!(BUGREPORT_CFG.reportUrl && BUGREPORT_CFG.entryKind && BUGREPORT_CFG.entryText && BUGREPORT_CFG.entryDiag);
}
function bugReportWaitSec() {
  try {
    const last = Number(localStorage.getItem(BUGREPORT_CFG.rateKey) || 0);
    if (!last || !isFinite(last)) return 0;
    const rem = Math.ceil((last + BUGREPORT_CFG.rateLimitSec * 1000 - Date.now()) / 1000);
    return rem > 0 ? rem : 0;
  } catch (e) { return 0; }
}
function readBugQueue() {
  try {
    const raw = localStorage.getItem(BUGREPORT_CFG.queueKey);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.slice(-5) : [];
  } catch (e) { return []; }
}
function writeBugQueue(arr) {
  try {
    localStorage.setItem(BUGREPORT_CFG.queueKey, JSON.stringify((arr || []).slice(-5)));
  } catch (e) {}
}
function buildBugFormData(kind, text, diag) {
  const fd = new FormData();
  fd.append(BUGREPORT_CFG.entryKind, kind);
  fd.append(BUGREPORT_CFG.entryText, text);
  fd.append(BUGREPORT_CFG.entryDiag, diag);
  return fd;
}
async function sendBugReport(kind, text, diag) {
  if (!isBugReportConfigured()) return { ok: false, reason: 'not_configured' };
  const cleanText = String(text || '').trim();
  if (cleanText.length < BUGREPORT_CFG.textMin || cleanText.length > BUGREPORT_CFG.textMax) {
    return { ok: false, reason: 'invalid_length' };
  }
  const wait = bugReportWaitSec();
  if (wait > 0) return { ok: false, reason: 'rate_limit', wait };
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  if (offline) {
    const q = readBugQueue();
    q.push({ kind, text: cleanText, diag, ts: Date.now() });
    writeBugQueue(q);
    return { ok: false, queued: true };
  }
  try {
    await fetch(BUGREPORT_CFG.reportUrl, { method: 'POST', mode: 'no-cors', body: buildBugFormData(kind, cleanText, diag) });
    try { localStorage.setItem(BUGREPORT_CFG.rateKey, String(Date.now())); } catch (e) {}
    return { ok: true };
  } catch (e) {
    const q = readBugQueue();
    q.push({ kind, text: cleanText, diag, ts: Date.now() });
    writeBugQueue(q);
    return { ok: false, queued: true };
  }
}
let _flushingQueue = false;
async function flushBugQueue() {
  if (_flushingQueue || !isBugReportConfigured()) return 0;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 0;
  const q = readBugQueue();
  if (!q.length) return 0;
  _flushingQueue = true;
  let sent = 0;
  const remain = [];
  try {
    for (let i = 0; i < q.length; i++) {
      const it = q[i];
      if (!it || !it.text) continue;
      try {
        await fetch(BUGREPORT_CFG.reportUrl, { method: 'POST', mode: 'no-cors', body: buildBugFormData(it.kind || 'その他', it.text, it.diag || '') });
        sent++;
      } catch (e) {
        for (let j = i; j < q.length; j++) remain.push(q[j]);
        break;
      }
    }
    writeBugQueue(remain);
  } finally {
    _flushingQueue = false;
  }
  return sent;
}
