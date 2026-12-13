/* ================= 物語（会話シーン） =================
   各ダンジョンの「上級」を初めてクリアすると、リザルトを閉じた後に会話シーンが始まる。
   タップ/Enter/スペースで次へ、スキップボタンまたはEscで終了。見終えたシーンはデータ画面の「物語を見返す」で何度でも見られる。
   自動テスト(navigator.webdriver)では自動再生しない（?story=1 で有効）。表示中は戦闘ループを止める（G._storyUp）。 */
function storySkip() {
  if (G.headless) return true;
  if (/[?&]story=1\b/.test(location.search)) return false;
  try { if (navigator.webdriver) return true; } catch (e) {}
  return false;
}
function storySeen(p, id) { return !!(p && p.story && p.story.seen && p.story.seen[id]); }
// リザルトを閉じた後に再生する場面を、初回クリア時に予約する
function queueStory(p, dId, dfId, firstClear) {
  if (!firstClear || storySkip()) return;
  const q = (id) => { if (STORY[id] && !storySeen(p, id)) (G._storyQueue = G._storyQueue || []).push(id); };
  if (dfId === 'mid') q(dId + '_mid');
  else if (dfId === 'high') q(dId);
  else if (dfId === 'extreme' && dId === 'O') { q('EPI'); q('EPI_' + p.skin); }
}
// 塔・深淵の初到達／初クリアなど、ダンジョン以外の場面を一度だけ予約する
function queueStoryOnce(p, id) {
  if (storySkip() || !STORY[id] || storySeen(p, id)) return;
  G._storyQueue = G._storyQueue || [];
  if (!G._storyQueue.includes(id)) G._storyQueue.push(id);
}
// エンディング後の後日談(EPI)を見逃している人（O極級クリア済み・未視聴）へ、起動後に一度だけ自動で流す
function initEpilogueReplay() {
  let n = 0;
  const t = setInterval(() => {
    if (++n > 40 || G.headless) { clearInterval(t); return; }
    const p = G.p;
    if (!p || !(p.cleared && p.cleared.O && p.cleared.O.extreme)) { clearInterval(t); return; }
    const need = ['EPI', 'EPI_' + p.skin].filter(id => STORY[id] && !storySeen(p, id));   // 共通 → そのキャラ の順
    if (!need.length || storySkip()) { clearInterval(t); return; }
    if (document.getElementById('title-screen') || G.modalOpen || G._storyUp || G.run || (G.tutorial && !G.tutorial.done)) return;
    clearInterval(t);
    G._storyQueue = G._storyQueue || [];
    for (const id of need.slice(1)) if (!G._storyQueue.includes(id)) G._storyQueue.push(id);
    playStory(need[0]);
  }, 1500);
}
// エンディング後、住人の施設を初めて訪ねたときに、その人の「もうひとつの話」を流す（1回に1人ずつ）
function npcSecretMaybe(fac) {
  const id = 'NPC_' + fac, p = G.p;
  if (!p || !p.ending || !STORY[id] || storySeen(p, id) || storySkip() || G._storyUp || G.run || (G.tutorial && !G.tutorial.done)) return;
  setTimeout(() => {
    const q = G.p;
    if (!q || !q.ending || storySeen(q, id) || G._storyUp || G.run || G.modalOpen || G.view !== 'town') return;
    if (fac === 'guide' ? (G.townView && G.townView !== 'plaza') : G.townView !== fac) return;   // もう別の場所へ移っていたら流さない
    playStory(id);
  }, 500);
}
// ルートを初めて選んだとき（ツリーの初SP割り振り）に一言
function queueRouteStory(p, tree) {
  if (!tree || !tree.route || storySkip()) return;
  const id = 'RT_' + p.skin + '_' + tree.route;
  if (STORY[id] && !storySeen(p, id)) {
    (G._storyQueue = G._storyQueue || []).push(id);
    setTimeout(() => { if (!G._storyUp && G._storyQueue && G._storyQueue.length && !G.run) playStoryEntry(G._storyQueue.shift()); }, 500);
  }
}
function storyLineText(line, heroId) {
  const t = line.t;
  return typeof t === 'string' ? t : (t[heroId] || t.ruby || '');
}
const STORY_NAMES = { guide: 'ルル', inn: 'ミレイ', shop: 'トト', smith: 'ガンド', bank: 'ノア' };
// 文を文節ごとに分ける（折り返しを文節の切れ目だけにして読みやすくする）。助詞などのひらがなだけの語は直前にくっつけ、。、は直前、開きかっこは直後にくっつける
function storyPhrases(text) {
  try {
    if (typeof Intl === 'undefined' || !Intl.Segmenter) return null;
    const segs = [...new Intl.Segmenter('ja', { granularity: 'word' }).segment(text)].map(x => x.segment);
    const out = [], isHira = t => /^[぀-ゟ]+$/.test(t), isClose = t => /^[、。，．！？!?）』」…ー―]+$/.test(t), isOpen = t => /^[（『「]+$/.test(t);
    let pendingOpen = '';
    for (const t of segs) {
      if (isOpen(t)) { pendingOpen += t; continue; }
      const prev = out[out.length - 1];
      if (prev !== undefined && (isClose(t) || (isHira(t) && !/[、。！？!?]$/.test(prev) && !pendingOpen))) out[out.length - 1] = prev + t;
      else out.push(pendingOpen + t);
      pendingOpen = '';
    }
    if (pendingOpen) out.push(pendingOpen);
    return out.join('') === text ? out : null;
  } catch (e) { return null; }
}
// キューには 'ID' か、主人公を指定する 'ID@キャラ' を入れられる（くじで衣装を手に入れたキャラが主役の場面用）
function playStoryEntry(e) { const [id, hero] = String(e).split('@'); playStory(id, hero ? { hero, seenId: 'CGS_' + id + '_' + hero } : undefined); }
function playStory(id, opts) {
  const sc = STORY[id]; if (!sc || document.querySelector('#story-screen:not(.out)')) return;
  const p = G.p, heroId = (opts && opts.hero && CHAR_META_OK(opts.hero)) ? opts.hero : (sc.hero && CHAR_META_OK(sc.hero)) ? sc.hero : ((p && p.skin && CHAR_META_OK(p.skin)) ? p.skin : 'ruby');
  const heroMeta = CHAR_CLASS_META[heroId] || { name: '主人公' };
  const heroSkin = CHAR_SKINS.find(s => s.id === heroId);
  const el = document.createElement('div');
  el.id = 'story-screen'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '物語：' + sc.title);
  el.innerHTML = `<div class="stv-bg" style="${sc.bg === 'none' ? 'background:radial-gradient(ellipse at 50% 40%,#1c2a3c,#07080d 75%)' : 'background-image:' + sceneUri(sc.bg || id)}"></div><div class="stv-shade"></div>
    <div class="stv-title">${esc(sc.title)}</div>
    <button class="stv-skip" type="button" id="stv-skip">スキップ ▶▶</button>
    <div class="stv-chara" id="stv-chara" aria-hidden="true"></div>
    <div class="stv-box" id="stv-box"><div class="stv-name" id="stv-name"></div><div class="stv-text" id="stv-text" aria-live="polite"></div><div class="stv-next" id="stv-next" aria-hidden="true">▼</div></div>`;
  if (opts && opts.noFade) el.style.animation = 'none';   // フェードなしで即不透明（直前の画面を見せない）
  const prevFocus = document.activeElement;
  G._storyUp = true;
  document.body.appendChild(el);
  let i = -1, typing = null, full = '', done = false;
  const instant = () => isReducedMotion() || !isFxEnabled() || G.headless;
  const $s = s => el.querySelector(s);
  let phrases = null;
  const put = k => {   // 先頭 k 文字を表示、残りは透明。文節の間に wbr（折り返しできる位置）を入れる
    const tx = $s('#stv-text'); tx.textContent = '';
    const a = document.createElement('span'), r = document.createElement('span'); r.className = 'stv-rest';
    tx.classList.toggle('stv-ph', !!phrases);
    let pos = 0;
    for (const seg of (phrases || [full])) {
      const end = pos + seg.length, wb = phrases ? document.createElement('wbr') : null;
      if (end <= k) { a.append(seg); if (wb) a.append(wb); }
      else if (pos >= k) { r.append(seg); if (wb) r.append(wb); }
      else { a.append(seg.slice(0, k - pos)); r.append(seg.slice(k - pos)); if (wb) r.append(wb); }
      pos = end;
    }
    tx.append(a, r);
  };
  function show(line) {
    const sp = line.sp, name = sp === 'hero' ? heroMeta.name : (sp === 'narr' ? '' : STORY_NAMES[sp] || '');
    $s('#stv-name').textContent = name; $s('#stv-name').style.visibility = name ? 'visible' : 'hidden';
    el.dataset.sp = sp;
    el.classList.toggle('omen', !!line.omen);   // 災いの場面: 赤く暗転して強調
    if (line.omen && !instant() && !el.classList.contains('omen-hit')) { el.classList.add('omen-hit'); setTimeout(() => el.classList.remove('omen-hit'), 700); }
    if (line.bg) {   // 行ごとの背景切り替え（フェード）
      const bgEl = $s('.stv-bg'), uri = sceneUri(line.bg);
      if (bgEl && bgEl.dataset.bg !== line.bg) {
        bgEl.dataset.bg = line.bg;
        const setBg = () => { bgEl.style.background = ''; bgEl.style.backgroundImage = uri; };   // 最初の背景(none)は background 一括指定なので、一旦消してから画像を指定
        if (instant()) setBg();
        else { bgEl.style.opacity = '0'; setTimeout(() => { setBg(); bgEl.style.opacity = ''; }, 400); }
      }
    }
    let img = '';
    const wakeImg = line.wake ? (typeof INN_WAKE !== 'undefined' && INN_WAKE[heroId]) : (line.cg && typeof CG_IMG !== 'undefined' && CG_IMG[line.cg + '_' + heroId]);   // 宿屋の起き上がり絵 / 衣装のCG
    if (wakeImg) img = `<img class="stv-wake" src="${wakeImg}" alt="" draggable="false">`;   // 宿屋の起き上がり絵（なければ立ち絵で代用）
    else if (sp === 'hero' && heroSkin) img = `<img class="stv-hero" src="${standImg(heroSkin)}" alt="" draggable="false">`;
    else if (NPC_PNG[sp]) { npcMet(sp); img = `<img class="stv-npc" src="${NPC_PNG[sp][line.ex && NPC_PNG[sp][line.ex] ? line.ex : 'normal']}" alt="" draggable="false">`; }
    el.classList.toggle('wakecg', !!wakeImg);   // CG表示中は背景をぼかして暗くする
    $s('#stv-chara').innerHTML = img; $s('#stv-chara').className = 'stv-chara ' + (wakeImg ? 'wake' : sp === 'hero' ? 'left' : 'right');
    full = storyLineText(line, heroId); phrases = storyPhrases(full);
    $s('#stv-box').classList.toggle('narr', sp === 'narr');
    $s('#stv-next').style.visibility = 'hidden';
    const tx = $s('#stv-text'); tx.textContent = '';
    if (instant()) { put(full.length); $s('#stv-next').style.visibility = 'visible'; return; }
    // 全文を先に並べ、まだ出していない部分を透明にする（折り返しの位置が文字送りの途中で動かない）。折り返しは文節の切れ目（wbr）だけ
    let n = 0; put(0); typing = setInterval(() => { n++; put(n); if (n >= full.length) { clearInterval(typing); typing = null; $s('#stv-next').style.visibility = 'visible'; } }, 32);
  }
  function finish() {
    if (done) return; done = true;
    if (typing) { clearInterval(typing); typing = null; }
    document.removeEventListener('keydown', onKey, true);
    if (p) { p.story = p.story || { seen: {} }; p.story.seen[(opts && opts.seenId) || id] = true; try { save(); } catch (e) {} }
    G._storyUp = false;
    el.classList.add('out'); setTimeout(() => { try { el.remove(); } catch (e) {} }, 300);
    try { if (prevFocus && prevFocus.focus) prevFocus.focus(); } catch (e) {}
    if (opts && opts.onEnd) opts.onEnd();
    if (G._storyQueue && G._storyQueue.length) { const nx = G._storyQueue.shift(); setTimeout(() => playStoryEntry(nx), 350); }
    else if (typeof renderAll === 'function') renderAll();
  }
  function next() {
    if (done) return;
    if (typing) { clearInterval(typing); typing = null; put(full.length); $s('#stv-next').style.visibility = 'visible'; return; }
    i++; if (i >= sc.lines.length) { finish(); return; }
    show(sc.lines[i]);
  }
  const onKey = e => {
    if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); finish(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); e.preventDefault(); next(); }
  };
  document.addEventListener('keydown', onKey, true);
  el.addEventListener('click', e => { e.stopPropagation(); if (e.target.closest('#stv-skip')) finish(); else next(); });
  next();
  $s('#stv-skip').focus({ preventScroll: true });
}
function CHAR_META_OK(id) { return !!CHAR_CLASS_META[id]; }
// データ画面の「物語を見返す」
function openStoryList() {
  const p = G.p;
  const btn = (id, ok, label, sub) => `<button class="btn small" style="display:block;width:100%;text-align:left;margin:4px 0" data-act="storyPlay" data-id="${id}" ${ok ? '' : 'disabled'}>${ok ? '' : '🔒 '}${label}　${ok ? esc(STORY[id].title) : '？？？'}<small style="opacity:.7">　${esc(sub)}</small></button>`;
  let rows = (STORY.PRO ? btn('PRO', true, '序', 'プロローグ') : '') + DUNGEONS.filter(d => STORY[d.id]).map(d => btn(d.id, storySeen(p, d.id) || (p.cleared && p.cleared[d.id] && p.cleared[d.id].high), d.id, d.name)).join('');
  const ex = [
    ['TWR', (p.tower && towerBestAll(p) >= 10), '塔', '天蓋の塔 10階到達'],
    ['ABY', (p.abyss && p.abyss.cleared && p.abyss.cleared[1]), '深', '深淵 Lv1クリア'],
    ['EPI', (p.cleared && p.cleared.O && p.cleared.O.extreme), '終', '虚空の神殿 極級クリア'],
    ...CHAR_IDS.map(cid => ['EPI_' + cid, !!(IS_DEV_BUILD && G.epiAll) || !!(p.charClear && p.charClear[cid] && p.charClear[cid].ending), '終', (CHAR_CLASS_META[cid] ? CHAR_CLASS_META[cid].name : cid) + 'の後日談（そのキャラで極級クリア）'])
  ].filter(e => STORY[e[0]]);
  rows += ex.map(e => btn(e[0], storySeen(p, e[0]) || e[1], e[2], e[3])).join('');
  $('#m-sheet').innerHTML = `<h2 id="m-title">物語を見返す</h2><p class="sub" style="margin:0 0 6px">各ダンジョンの上級クリア、塔10階到達、深淵・最終ダンジョンのクリアで解放されます。</p><div style="max-height:56vh;overflow:auto">${rows}</div><div class="act"><button class="btn primary" data-act="closeTowerModal">閉じる</button></div>`;
  $('#modal').hidden = false; G.modalOpen = true;
}
