/* ================= 課金（倍速・広告スキップ）とリワード広告 =================
   モード:
     'free'   … ウェブ版（PWA）。課金も広告もなし。倍速は全部使える（従来どおり）
     'native' … Capacitor 製アプリ。Play Billing（買い切り）と AdMob（リワード）を使う
     'mock'   … テスト版（dev）で URL に ?monet=mock を付けたとき。購入・広告を画面上で疑似的に再現する（本番ビルドでは無効）
   商品: speed4（4倍速）・adfree（広告スキップ）・bundle（上の2つのセット）。2倍速は無料。価格は表示時にストアから取る。 */
const MONET_PRODUCTS = [
  { id: 'speed4', name: '4倍速', icon: '⏭️', desc: '戦闘を4倍の速さで進められます（買い切り）' },
  { id: 'adfree', name: '広告スキップ', icon: '📺', desc: 'リワード広告を見ずに、報酬をすぐ受け取れます（買い切り）' },
  { id: 'bundle', name: 'お得セット', icon: '🎁', desc: '4倍速＋広告スキップのセット（買い切り）' }
];
const BUNDLE_INCLUDES = ['speed4', 'adfree'];
const AD_CFG = { dropsPerDay: 3, dropsReward: 10, dailyPerDay: 1, charmPerDay: 2 };
const monetProduct = id => MONET_PRODUCTS.find(x => x.id === id);
function monetMode() {
  try { if (IS_DEV_BUILD && /[?&]monet=mock\b/.test(location.search)) return 'mock'; } catch (e) {}   // テスト版のみ。本番ビルドでは無視する
  try { if (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) return 'native'; } catch (e) {}
  return 'free';
}
function ensureIap(p) {
  if (!p.iap || typeof p.iap !== 'object') p.iap = {};
  for (const x of MONET_PRODUCTS) p.iap[x.id] = p.iap[x.id] === true;
  if (!p.ads || typeof p.ads !== 'object') p.ads = {};
  if (p.ads.date !== todayStr()) { p.ads.date = todayStr(); p.ads.drops = 0; p.ads.daily = 0; p.ads.charm = 0; }
  p.ads.drops = Math.max(0, Math.floor(Number(p.ads.drops) || 0)); p.ads.daily = Math.max(0, Math.floor(Number(p.ads.daily) || 0)); p.ads.charm = Math.max(0, Math.floor(Number(p.ads.charm) || 0));
  return p;
}
// 所有しているか（ウェブ版は常に所有扱い）
function ownsIap(id) { if (monetMode() === 'free') return true; const p = G.p; if (!(p && p.iap)) return false; return p.iap[id] === true || (BUNDLE_INCLUDES.includes(id) && p.iap.bundle === true); }
function speedLocked(v) { return v === 4 && !ownsIap('speed4'); }   // ×2は無料
function monetClampSpeed() { if (G.opts && speedLocked(G.opts.speed)) G.opts.speed = 2; }
function monetAdsOn() { return monetMode() !== 'free'; }

// ---------- 提供元（プロバイダ） ----------
const MonetMock = {
  price: id => '（テスト）',
  async buy(id) { return true; },
  async restore() { return []; },
  async rewarded() {
    return new Promise(res => {
      const el = document.createElement('div'); el.id = 'mock-ad';
      el.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#000d;color:#fff;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:12px;font-size:16px';
      el.innerHTML = '<div>📺 広告（テスト表示）</div><div id="mock-ad-n">2</div>'; document.body.appendChild(el);
      let n = 2; const t = setInterval(() => { n--; const e = document.getElementById('mock-ad-n'); if (e) e.textContent = String(Math.max(n, 0)); if (n <= 0) { clearInterval(t); el.remove(); res(true); } }, 500);
    });
  }
};
// Capacitor 版（端末上でのみ動く）。プラグイン: @capacitor-community/admob、cordova-plugin-purchase
const MonetNative = {
  _prices: {}, _ready: false, _admobReady: false,
  price(id) { return this._prices[id] || ''; },
  _store() { return window.CdvPurchase && window.CdvPurchase.store; },
  async init() {
    if (this._ready) return; this._ready = true;
    try {
      const S = this._store(), C = window.CdvPurchase; if (!S) return;
      for (const x of MONET_PRODUCTS) S.register({ id: x.id, type: C.ProductType.NON_CONSUMABLE, platform: C.Platform.GOOGLE_PLAY });
      S.when().approved(t => t.verify()).verified(r => r.finish());
      S.when().productUpdated(() => { for (const x of MONET_PRODUCTS) { const pr = S.get(x.id, C.Platform.GOOGLE_PLAY); if (pr && pr.pricing) this._prices[x.id] = pr.pricing.price; } });
      S.when().finished(t => { for (const pr of t.products) if (monetProduct(pr.id) && G.p) { ensureIap(G.p).iap[pr.id] = true; save(); try { renderAll(); } catch (e) {} } });
      await S.initialize([C.Platform.GOOGLE_PLAY]);
      for (const x of MONET_PRODUCTS) { const pr = S.get(x.id, C.Platform.GOOGLE_PLAY); if (pr && pr.owned && G.p) ensureIap(G.p).iap[x.id] = true; }
    } catch (e) { console.warn('billing init', e); }
  },
  async buy(id) {
    try { const S = this._store(), C = window.CdvPurchase, pr = S.get(id, C.Platform.GOOGLE_PLAY); if (!pr) return false; const off = pr.getOffer(); if (!off) return false; const err = await off.order(); return !err; } catch (e) { return false; }
  },
  async restore() { try { await this._store().restorePurchases(); } catch (e) {} const S = this._store(), C = window.CdvPurchase, got = []; try { for (const x of MONET_PRODUCTS) { const pr = S.get(x.id, C.Platform.GOOGLE_PLAY); if (pr && pr.owned) got.push(x.id); } } catch (e) {} return got; },
  async rewarded() {
    try {
      const C = window.Capacitor, A = (C.registerPlugin ? C.registerPlugin('AdMob') : C.Plugins.AdMob); if (!A) return false;
      if (!this._admobReady) { await A.initialize({}); this._admobReady = true; }
      let ok = false; const h = await A.addListener('onRewardedVideoAdReward', () => { ok = true; });
      await A.prepareRewardVideoAd({ adId: MONET_AD_UNIT_REWARDED, isTesting: MONET_AD_TESTING });
      // 報酬の通知は広告が閉じる前に来ることがあるため、広告を閉じた通知まで待ってから戻る
      let hd = null, closedRes = null; const closed = new Promise(r => { closedRes = r; });
      try { hd = await A.addListener('onRewardedVideoAdDismissed', () => closedRes(true)); } catch (e) { closedRes(true); }
      const item = await A.showRewardVideoAd();
      if (item && typeof item.amount === 'number') ok = true;
      await Promise.race([closed, new Promise(r => setTimeout(r, 15000))]);
      try { h && h.remove && h.remove(); hd && hd.remove && hd.remove(); } catch (e) {}
      this.lastInfo = 'reward=' + ok + (item ? ' item=' + JSON.stringify(item) : ' item=none');
      return ok;
    } catch (e) { this.lastInfo = 'error: ' + (e && (e.message || e.code) || e); return false; }
  }
};
const MONET_AD_TESTING = false;   // 公開直前に false にする（false で本番の広告ユニットを使う）。テスト中に本番IDで自分の広告を押すと規約違反になる
const MONET_AD_UNIT_TEST = 'ca-app-pub-3940256099942544/5224354917';   // Google の公開テスト用ID
const MONET_AD_UNIT_PROD = 'ca-app-pub-6781944327338215/9471538510';   // 本番のリワード広告ユニット（AdMob アプリID: ca-app-pub-6781944327338215~3736383142）
const MONET_AD_UNIT_REWARDED = MONET_AD_TESTING ? MONET_AD_UNIT_TEST : MONET_AD_UNIT_PROD;
function monetProvider() { return monetMode() === 'native' ? MonetNative : MonetMock; }
async function monetBoot() {
  if (monetMode() === 'native') { await MonetNative.init(); }
  if (G.p) ensureIap(G.p);
  monetClampSpeed();
}

// ---------- 購入 ----------
async function monetBuy(id) {
  if (!monetProduct(id) || ownsIap(id)) return;
  const ok = await monetProvider().buy(id);
  if (ok) { ensureIap(G.p).iap[id] = true; save(); toast(`「${monetProduct(id).name}」を購入しました`); renderAll(); if (G.modalOpen) openMonetShop(); }
  else toast('購入できませんでした');
}
async function monetRestore() {
  const got = await monetProvider().restore(); let n = 0;
  for (const id of got) if (monetProduct(id) && !G.p.iap[id]) { ensureIap(G.p).iap[id] = true; n++; }
  save(); renderAll(); toast(n ? `購入を${n}件復元しました` : '復元できる購入はありませんでした'); if (G.modalOpen) openMonetShop();
}
function monetShopHtml(inTown) {
  const showBundle = !BUNDLE_INCLUDES.some(id => ownsIap(id));   // どちらかを持っていたらセットは出さない（二重払い防止）
  return MONET_PRODUCTS.filter(x => x.id !== 'bundle' || showBundle).sort((a, b) => (b.id === 'bundle') - (a.id === 'bundle')).map(x => { const own = ownsIap(x.id), pr = monetProvider().price(x.id);
    return `<div class="smith-item"><div class="it-h"><span class="it-name">${x.icon} ${x.name}</span><span class="sub" style="margin-left:auto">${own ? '✔ 購入済み' : esc(pr || '')}</span></div>
      <div class="it-meta"><span>${x.desc}</span></div>
      <button class="btn small${own ? '' : ' primary'}" data-act="monetBuy" data-id="${x.id}" ${own ? 'disabled' : ''}>${own ? '購入済み' : '購入する'}</button></div>`; }).join('')
    + `<div class="act"><button class="btn small" data-act="monetRestore">購入を復元</button>${inTown ? '' : '<button class="btn" data-act="monetClose">閉じる</button>'}</div>`;
}
function openMonetShop() { $('#m-sheet').innerHTML = '<h2 id="m-title">💎 ショップ</h2><div class="stack" style="gap:8px">' + monetShopHtml() + '</div>'; $('#modal').hidden = false; G.modalOpen = true; }

// ---------- リワード広告 ----------
function adLeft(kind) { const a = ensureIap(G.p).ads; return Math.max(0, (kind === 'drops' ? AD_CFG.dropsPerDay : kind === 'charm' ? AD_CFG.charmPerDay : AD_CFG.dailyPerDay) - (a[kind] || 0)); }
// 画面下にルルのひとこと吹き出しを出す（タップか数秒で消える。モーダルは奪わない）
function luluSay(text, ex = 'joy') {
  // 広告が全画面で出ている間（アプリが裏にいる間）は出さず、ゲーム画面に戻ってから見せる
  if (document.hidden && !ex.startsWith('!')) {
    let done = false;
    const again = () => { if (done || document.hidden) return; done = true; document.removeEventListener('visibilitychange', again); setTimeout(() => luluSay(text, '!' + ex), 500); };
    document.addEventListener('visibilitychange', again);
    setTimeout(() => { if (!done) { done = true; document.removeEventListener('visibilitychange', again); luluSay(text, '!' + ex); } }, 20000);
    return;
  }
  ex = ex.replace(/^!/, '');
  npcMet('guide');
  const old = document.getElementById('lulu-say'); if (old) old.remove();
  const el = document.createElement('div'); el.id = 'lulu-say'; el.className = 'lulu-say';
  el.innerHTML = `<img class="tut-lulu-img" src="${NPC_PNG.guide[ex] || NPC_PNG.guide.normal}" alt="" draggable="false"><div class="tut-say"><span class="tut-name">ルル</span><div class="tut-text">${esc(text)}</div></div>`;
  const off = () => { clearTimeout(t); el.remove(); };
  const t = setTimeout(off, 4500); el.addEventListener('click', off);
  document.body.appendChild(el);
}
function adLoading(on) {
  let el = document.getElementById('ad-loading');
  if (!on) { if (el) el.remove(); return; }
  if (el) return;
  el = document.createElement('div'); el.id = 'ad-loading';
  el.style.cssText = 'position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;color:#fff;font-size:16px';
  el.innerHTML = '<div style="padding:14px 22px;border-radius:12px;background:rgba(20,24,38,.96);border:1px solid #e9b43c">📺 広告を読み込み中…</div>';
  document.body.appendChild(el);
}
async function monetReward(kind) {
  if (!monetAdsOn() || adLeft(kind) <= 0) return;
  if (G._adBusy) return; G._adBusy = true;
  const skip = ownsIap('adfree');
  if (!skip) adLoading(true);   // 広告の読み込み中は「読み込み中」を出して操作を止める
  try {
    const ok = skip ? true : await monetProvider().rewarded(kind);
    adLoading(false);   // 広告スキップ購入済みなら、見ずに受け取れる
    if (!ok) { toast('広告を最後まで見られませんでした' + (IS_DEV_BUILD && MonetNative.lastInfo ? '（' + MonetNative.lastInfo + '）' : '')); return; }
    const p = G.p, a = ensureIap(p).ads;
    if (kind === 'drops') { ensureGacha(p).drops += AD_CFG.dropsReward; a.drops++; luluSay(AD_CFG.dropsReward === 1 ? 'しずくがひとつ増えたよ♪' : `しずくが${AD_CFG.dropsReward}つ増えたよ♪`); }
    else if (kind === 'charm') { p.charms = Math.min(SMITH_RULE.charmMax, (p.charms || 0) + 1); a.charm++; toast('🛡️ 鍛冶の守り札 +1'); }
    else if (kind === 'daily') { const d = ensureDaily(p); d.used = Math.max(0, d.used - 1); a.daily++; toast('限定ダンジョンの挑戦回数 +1'); }
    save(); renderAll();
  } finally { adLoading(false); G._adBusy = false; }
}
function adButtonHtml(kind) {
  if (!monetAdsOn()) return '';
  const left = adLeft(kind), skip = ownsIap('adfree');
  const label = kind === 'drops' ? `鐘のしずく +${AD_CFG.dropsReward}` : kind === 'charm' ? '鍛冶の守り札 +1' : '挑戦回数 +1';
  return `<button class="btn small wide" data-act="monetReward" data-kind="${kind}" ${left > 0 ? '' : 'disabled'}>${skip ? '🎁' : '📺'} ${skip ? '受け取る' : '広告を見て'}：${label}<br><small>（今日 あと${left}回）</small></button>`;
}


/* ================= ストアレビューのお願い（アプリ版のみ・一度だけ） =================
   ダンジョンCの上級を初めて（または未依頼のまま）クリアして、結果画面を閉じたあと、街に戻ったところで一度だけ Google Play のレビュー画面を出す。
   Play 側にも表示回数の制限があるため、出ない場合もある。依頼したかどうかは端末内に記録し、2回目以降は出さない。
   プラグイン: @capacitor-community/in-app-review（InAppReview.requestReview）。ウェブ版では出さない。テスト版は ?monet=mock で疑似表示 */
const REVIEW_CFG = { key: 'rogue_review_asked_v1', dungeon: 'C', diff: 'high', retryMs: 1500, retryMax: 20 };
function reviewAsked() { try { return localStorage.getItem(REVIEW_CFG.key) === '1'; } catch (e) { return false; } }
function reviewMark() { try { localStorage.setItem(REVIEW_CFG.key, '1'); } catch (e) {} }
function reviewEligible(run) { return !!(run && run.d && run.df && run.d.id === REVIEW_CFG.dungeon && run.df.id === REVIEW_CFG.diff && monetMode() !== 'free' && !reviewAsked()); }
async function reviewRequest() {
  const mode = monetMode();
  if (mode === 'free' || reviewAsked()) return false;
  reviewMark();   // 先に記録する（二重に出さない）
  if (mode === 'mock') { try { toast('（テスト）ここで Google Play のレビュー依頼が出ます'); } catch (e) {} return true; }
  try {
    const C = window.Capacitor, P = C.registerPlugin ? C.registerPlugin('InAppReview') : C.Plugins.InAppReview;
    await P.requestReview();
    return true;
  } catch (e) { console.warn('review', e); return false; }
}
// 結果画面や会話シーンが終わって、街で操作できる状態になってから出す
function reviewTry(n) {
  if (!G._reviewPending || G.headless) return;
  if (G.modalOpen || G._storyUp || G._titleUp || G.run) { if ((n || 0) < REVIEW_CFG.retryMax) setTimeout(() => reviewTry((n || 0) + 1), REVIEW_CFG.retryMs); return; }
  G._reviewPending = false;
  reviewRequest();
}
