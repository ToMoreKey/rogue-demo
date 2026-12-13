/* ================= タイトル画面 =================
   起動のたびに1回だけ表示。タップ/Enterで閉じる（その瞬間にサウンドも解禁）。
   自動テスト(navigator.webdriver)・BOTでは出さない。テストで見たい時は ?title=1 を付ける。
   表示中は戦闘ループを止める（G._titleUp）。 */
function titleSkip() {
  if (G.headless) return true;
  const force = /[?&]title=1\b/.test(location.search);
  if (force) return false;
  try { if (navigator.webdriver) return true; } catch (e) {}
  return /[?&]notitle\b/.test(location.search);
}
// 新規プレイ（チュートリアル未完了）で未視聴なら、タイトルの後にプロローグを再生する
// 鐘の音（tollBell）が消えるまでの長さ(ms)。音の長さを変えたらこちらも合わせる。この間に画面が暗転していく（CSS の ttlDark も同じ長さ）
const TITLE_BELL_MS = 3200;
function maybePrologue() {
  const p = G.p;
  if (!STORY.PRO || storySkip() || !p || storySeen(p, 'PRO')) return;
  if (!(G.tutorial && !G.tutorial.done && G.tutorial.step === 0)) return;
  // タイトルの下で先に始める（タイトルが消える瞬間に裏のキャラ選択が見えないように。背景は不透明・フェードなし）
  if (!G._storyUp) playStory('PRO', { noFade: true });
}
function showTitle(force) {
  if ((!force && titleSkip()) || document.getElementById('title-screen')) return;
  const p = G.p;
  const hasSave = !!(p && (p.lv > 1 || (p.stats && p.stats.runs > 0) || (G.tutorial && G.tutorial.done)));
  const heroes = ['ruby', 'stella', 'silia', 'chloe', 'dain', 'rio'].map(id => CHAR_SKINS.find(s => s.id === id)).filter(Boolean);
  const bg = (typeof SCENE_IMG !== 'undefined' && SCENE_IMG.I) ? `url('${SCENE_IMG.I}')` : 'none';
  const el = document.createElement('div');
  el.id = 'title-screen'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'タイトル');
  if (document.getElementById('boot-loading')) el.style.animation = 'none';   // Now Loading が覆っている間に出し、フェードで下のゲーム画面を透けさせない
  el.innerHTML = `
    <div class="ttl-bg" style="background-image:${bg}"></div>
    <div class="ttl-shade"></div>
    <div class="ttl-motes" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="--x:${(i * 73) % 100}%;--d:${5 + (i * 7) % 6}s;--w:${(i * 37) % 7}s"></i>`).join('')}</div>
    <div class="ttl-inner">
      <svg class="ttl-bell" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
        <defs><linearGradient id="ttlg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a0"/><stop offset=".6" stop-color="#e9b43c"/><stop offset="1" stop-color="#a8721a"/></linearGradient></defs>
        <path d="M32 6c-2 0-3 1-3 3v2C21 13 17 20 17 29v8c0 3-2 5-5 8h40c-3-3-5-5-5-8v-8c0-9-4-16-12-18V9c0-2-1-3-3-3z" fill="url(#ttlg)" stroke="#5a3a0a" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M26 49a6 6 0 0 0 12 0z" fill="#c98e26" stroke="#5a3a0a" stroke-width="2.5" stroke-linejoin="round"/>
      </svg>
      <div class="ttl-logo"><span class="ttl-l1">鐘鳴りの</span><span class="ttl-l2">ダンジョン</span></div>
      <div class="ttl-sub">BELL-TOLLING DUNGEON</div>
      <div class="ttl-heroes" aria-hidden="true">${heroes.map((s, i) => `<img src="${standImg(s)}" alt="" draggable="false" style="--i:${i}">`).join('')}</div>
      <button class="ttl-start" id="ttl-start" type="button">${hasSave ? 'つづきから' : 'はじめる'}</button>
      <div class="ttl-hint">${hasSave ? `Lv${p.lv} ・ タップでもはじめられます` : 'タップでもはじめられます'}</div>
    </div>
    <button class="ttl-credit" id="ttl-credit" type="button">クレジット</button>
    <button class="ttl-credit ttl-privacy" id="ttl-privacy" type="button">プライバシーポリシー</button>
    <button class="ttl-gear" id="ttl-gear" type="button" aria-label="オプション（音量・クレジット）"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6a.5.5 0 0 0 .1-.6l-2-3.5a.5.5 0 0 0-.6-.2l-2.5 1a7.4 7.4 0 0 0-1.7-1l-.4-2.6a.5.5 0 0 0-.5-.4h-4a.5.5 0 0 0-.5.4l-.4 2.6a7.4 7.4 0 0 0-1.7 1l-2.5-1a.5.5 0 0 0-.6.2l-2 3.5a.5.5 0 0 0 .1.6L4.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6a.5.5 0 0 0-.1.6l2 3.5c.1.2.4.3.6.2l2.5-1c.5.4 1.1.7 1.7 1l.4 2.6c0 .2.2.4.5.4h4c.3 0 .5-.2.5-.4l.4-2.6c.6-.3 1.2-.6 1.7-1l2.5 1c.2.1.5 0 .6-.2l2-3.5a.5.5 0 0 0-.1-.6L19.4 13zM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7z"/></svg></button>
    <div class="ttl-ver">ver ${typeof APP_VERSION === 'string' ? APP_VERSION.replace(/^rogue-/, '') : ''}</div>`;
  document.body.appendChild(el);
  G._titleUp = true;
  // 「はじめる」を押すと鐘が鳴り、音が消えてから次の画面（プロローグ／ゲーム）へ進む（その間タイトルは残る）。自動テストでは待たない
  const wait = () => { try { if (navigator.webdriver && !/[?&]bellwait=1\b/.test(location.search)) return 0; } catch (e) {} return TITLE_BELL_MS; };
  const go = () => {
    G._titleUp = false;
    try { maybePrologue(); } catch (e) {}
    el.classList.add('out');
    setTimeout(() => { el.remove(); try { renderAll(); } catch (e) {} setTimeout(() => { try { loginBonusPrompt(); } catch (e) {} }, 500); }, isReducedMotion() ? 0 : 450);
  };
  let ringing = false;   // このタイトル表示で鐘が鳴り始めたか（表示のたびに新しくする。再表示で押せなくならないように）
  const close = () => {
    if (!G._titleUp || ringing) return;
    ringing = true;
    Sound.play('tollBell');   // ゴォーンと1回
    const btn2 = el.querySelector('#ttl-start'), hint = el.querySelector('.ttl-hint');
    if (btn2) btn2.disabled = true;
    el.querySelectorAll('#ttl-credit, #ttl-privacy, #ttl-gear').forEach(x => { x.disabled = true; });
    if (hint) hint.textContent = '鐘の音が響いています…';
    el.classList.add('ringing');
    const w = wait();
    if (w > 0) setTimeout(go, w); else go();
  };
  el.addEventListener('click', e => { if (ringing && e.target.closest('#ttl-credit, #ttl-privacy, #ttl-gear')) { e.stopPropagation(); return; }   // はじめる後（鐘が鳴っている間）は、クレジット・ポリシー・オプションを開かない
    if (e.target.closest('#ttl-credit')) { e.stopPropagation(); showCredits(); return; } if (e.target.closest('#ttl-privacy')) { e.stopPropagation(); openPrivacyPolicy(); return; } if (e.target.closest('#ttl-gear')) { e.stopPropagation(); showOptions(); return; } close(); });
  el.addEventListener('keydown', e => { if (e.target.id === 'ttl-credit' || e.target.id === 'ttl-privacy' || e.target.id === 'ttl-gear') return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); close(); } });
  const btn = el.querySelector('#ttl-start'); if (btn) btn.focus();
}

/* ================= クレジット（タイトル・データ画面から開く） ================= */
const CREDITS = {
  title: '鐘鳴りのダンジョン',
  groups: [
    { h: '企画・制作', rows: ['ToMoreKey'] },
    { h: 'イラスト（キャラクター・敵・NPC・背景）', rows: ['画像生成 AI（Google Gemini）で生成し、制作者が選定・調整'] },
    { h: 'プログラム・制作補助', rows: ['Claude（Anthropic）'] },
    { h: 'サウンド', rows: ['効果音・BGM はゲーム内で合成（外部の音源は使用していません）'] },
    { h: 'フォント', rows: ['DotGothic16', 'Zen Kaku Gothic New', 'いずれも SIL Open Font License 1.1（Google Fonts より配信）'] }
  ],
  note: 'この作品はフィクションです。登場する人物・団体・出来事は架空のものです。',
  copy: '© 2026 ToMoreKey'
};
function creditsHtml() {
  const c = CREDITS;
  return `<div class="cr-title">${esc(c.title)}</div>` +
    c.groups.map(g => `<section class="cr-g"><h3>${esc(g.h)}</h3>${g.rows.map(r => `<p>${esc(r)}</p>`).join('')}</section>`).join('') +
    `<p class="cr-note">${esc(c.note)}</p><p class="cr-copy">${esc(c.copy)}</p>`;
}
/* ================= オプション（タイトルの歯車から。音量・クレジット） ================= */
function refreshSoundUi() {
  const o = document.getElementById('opt-sound'); if (o) o.innerHTML = soundPanelHtml();
  try { if (G.view === 'status') renderStatus(); } catch (e) {}
}
function showOptions() {
  if (document.getElementById('options-screen')) return;
  const el = document.createElement('div');
  el.id = 'options-screen'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'オプション');
  el.innerHTML = `<div class="cr-box"><div class="cr-scroll" style="text-align:left"><div class="cr-title" style="text-align:center">⚙ オプション</div>
    <section class="cr-g"><h3>音量</h3><div id="opt-sound">${soundPanelHtml()}</div></section>
    <section class="cr-g"><h3>自動設定（回復・薬）</h3><div class="auto-panel">${autoPanelHtml()}</div></section>
    <section class="cr-g"><h3>このゲームについて</h3><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn" id="opt-credit">クレジットを見る</button><button type="button" class="btn" id="opt-privacy">プライバシーポリシー</button></div></section></div>
    <button type="button" class="cr-close" id="opt-close">閉じる</button></div>`;
  const prev = document.activeElement;
  const close = () => { document.removeEventListener('keydown', onKey, true); el.remove(); try { if (prev && prev.focus) prev.focus(); } catch (e) {} };
  const onKey = e => { if (e.key === 'Escape' && !document.getElementById('credits-screen')) { e.stopPropagation(); close(); } };
  el.addEventListener('click', e => {
    if (e.target === el || e.target.id === 'opt-close') { e.stopPropagation(); close(); }
    else if (e.target.id === 'opt-credit') { e.stopPropagation(); showCredits(); }
    else if (e.target.id === 'opt-privacy') { e.stopPropagation(); openPrivacyPolicy(); }
  });
  document.addEventListener('keydown', onKey, true);
  document.body.appendChild(el);
  const b = el.querySelector('#opt-close'); if (b) b.focus();
}
/* プライバシーポリシー（公開ページ。アプリ版は外部ブラウザで開く） */
const PRIVACY_URL = 'https://tomorekey.github.io/rogue-demo/privacy.html';
function openPrivacyPolicy() {
  let w = null;
  try { w = window.open(PRIVACY_URL, isNativeApp() ? '_system' : '_blank'); } catch (e) {}
  if (!w && isNativeApp()) { try { location.href = PRIVACY_URL; } catch (e) {} }   // アプリ版で開けなかったときだけ、この画面で開く
}
function showCredits() {
  if (document.getElementById('credits-screen')) return;
  const el = document.createElement('div');
  el.id = 'credits-screen'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'クレジット');
  el.innerHTML = `<div class="cr-box"><div class="cr-scroll">${creditsHtml()}</div><button type="button" class="cr-close" id="cr-close">閉じる</button></div>`;
  const prev = document.activeElement, prevScene = G._bgmScene;
  try { Sound.setScene('title'); } catch (e) {}
  const close = () => { try { Sound.setScene(prevScene || 'town'); } catch (e) {} document.removeEventListener('keydown', onKey, true); el.remove(); try { if (prev && prev.focus) prev.focus(); } catch (e) {} };
  const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  el.addEventListener('click', e => { e.stopPropagation(); if (e.target === el || e.target.id === 'cr-close') close(); });
  document.addEventListener('keydown', onKey, true);
  document.body.appendChild(el);
  const b = el.querySelector('#cr-close'); if (b) b.focus();
}
