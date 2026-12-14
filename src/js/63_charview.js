/* ================= 図鑑「キャラ」: 持っている衣装の絵を大きく見て、コマ送り・再生するビューア =================
   - 衣装は、基本＋持っているもの（ガチャで入手した★の装い・特別衣装）だけ。
   - 動き: 待機 / 構え / 攻撃 / 余韻 / 被弾 / 勝利 / ピンチ（絵がある動きだけ）。◀▶でコマ送り、▶再生でくり返し。
   - 胸ゆれは戦闘と同じ仕組み（chestFor ＋ 重ね絵）。髪染めは反映しない（元の絵）。 */
const CHR_POSES = [['idle', '待機'], ['wind', '構え'], ['atk', '攻撃'], ['follow', '余韻'], ['hit', '被弾'], ['win', '勝利'], ['pinch', 'ピンチ']];
const CHR_CFG = { idleMs: 220, atkMs: 400, atkGapMs: 500, speeds: [['×0.5', 0.5], ['×1', 1], ['×2', 2]] };

// 見られる衣装: [値(0=基本/3〜5=★の装い/文字=特別衣装), 表示名]。基本は必ず、あとは持っているものだけ
function chrOutfits(sk, p) {
  const owned = (p && p.gacha && p.gacha.owned) || {}, l = [[0, '基本の装い']];
  OUTFITS.forEach(o => { if (o.skin === sk.id && owned['outfit:' + o.id]) l.push([o.tier, o.label || String(o.tier)]); });
  return l;
}
// 衣装ごとの絵の一覧（戦闘と同じ元データ）。{ poses: { idle:[src..], wind:[src], atk:[src..], ... }, atkSeq: [[src, 倍率]..] }
function chrFrames(sk, val) {
  const fr = !val ? { img: sk.img, atk: sk.atk } : (typeof val === 'number' ? (sk.tiers && sk.tiers[val]) : OUTFIT_IMG[val + '_' + sk.id]);
  if (!fr) return null;
  const key = val ? ((typeof val === 'number' ? 't' + val : val) + '_' + sk.id) : sk.id;
  const gm = GIF_MOTION[key];
  const tbl = val ? (typeof OUTFIT_FRAMES !== 'undefined' && OUTFIT_FRAMES[key]) : (typeof CHAR_FRAMES !== 'undefined' && CHAR_FRAMES[sk.id]);
  const pick = n => (gm && gm[n]) || (tbl && tbl[n]) || null;
  const atkImg = (gm && gm.atk) || fr.atk, wind = pick('wind'), follow = pick('follow');
  const seq = gm && gm.seq && gm.seq.length ? gm.seq.map(q => [q[0], q[1]]) : [wind ? [wind, 0.35] : null, atkImg ? [atkImg, 1] : null, follow ? [follow, 0.6] : null].filter(Boolean);
  const idle = gm && gm.idle && gm.idle.length ? gm.idle.slice() : (fr.img ? [fr.img] : []);
  const poses = { idle, wind: wind ? [wind] : [], atk: seq.map(q => q[0]), follow: follow ? [follow] : [], hit: pick('hit') ? [pick('hit')] : [], win: pick('win') ? [pick('win')] : [], pinch: pick('pinch') ? [pick('pinch')] : [] };
  return { poses, atkSeq: seq };
}
function chrStageHtml(src) {
  const cs = src ? chestFor(src) : null;
  return `<span class="cw"><img class="sprite sprite-img cw-base" id="chv-img" src="${src}" alt="" draggable="false"><img class="cw-ov" src="${src}" alt="" aria-hidden="true" draggable="false" style="${cs ? chestVars(cs) : 'visibility:hidden'}"></span>`;
}
// 立ち絵が枠の左右どちらかに寄っているキャラ（ステラなど）を、見た目の中心に揃えるための横ずれ（%）。絵の不透明な範囲の中心から求める
const _chrShift = new Map();
function chrShiftOf(src, cb) {
  if (_chrShift.has(src)) { cb(_chrShift.get(src)); return; }
  const im = new Image();
  im.onload = () => {
    let s = 0;
    try {
      const w = im.naturalWidth, h = im.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, w, h).data; let lo = w, hi = -1;
      for (let y = 0; y < h; y += 2) for (let xx = 0; xx < w; xx++) if (d[(y * w + xx) * 4 + 3] > 40) { if (xx < lo) lo = xx; if (xx > hi) hi = xx; }
      if (hi >= 0) s = clamp((w / 2 - (lo + hi) / 2) / w * 100, -25, 25);
    } catch (e) { s = 0; }
    _chrShift.set(src, s); cb(s);
  };
  im.src = src;
}
let _chv = null;
function chrClose() {
  const el = document.getElementById('chr-viewer'); if (el) el.remove();
  if (_chv) { clearTimeout(_chv.timer); _chv.timer = null; }
  document.removeEventListener('keydown', chrKey, true); _chv = null;
}
function chrKey(e) {
  if (!_chv) return;
  if (e.key === 'Escape') { e.stopPropagation(); chrClose(); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); chrStop(); chrStep(-1); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); chrStop(); chrStep(1); }
}
function chrAvail() { return CHR_POSES.filter(([k]) => _chv.fr.poses[k].length); }
function chrStop() { if (_chv) { clearTimeout(_chv.timer); _chv.timer = null; } chrPaint(); }
function chrStep(d) {
  const v = _chv, L = v.fr.poses[v.pose].length;
  if (L > 1) v.fi = (v.fi + d + L) % L;
  else { const a = chrAvail().map(x => x[0]), i = a.indexOf(v.pose); v.pose = a[(i + d + a.length) % a.length]; v.fi = 0; }
  chrPaint();
}
function chrPaint() {
  const v = _chv, el = document.getElementById('chr-viewer'); if (!v || !el) return;
  const list = v.fr.poses[v.pose], src = list[Math.min(v.fi, list.length - 1)], img = el.querySelector('#chv-img');
  if (img && img.getAttribute('src') !== src) img.src = src;
  const nm = (CHR_POSES.find(x => x[0] === v.pose) || [])[1];
  el.querySelector('#chv-pose').textContent = nm;
  el.querySelector('#chv-cnt').textContent = (v.fi + 1) + ' / ' + list.length;
  el.querySelector('#chv-dots').innerHTML = list.length > 1 ? list.map((_, i) => `<i class="${i === v.fi ? 'on' : ''}"></i>`).join('') : '';
  el.querySelector('#chv-poses').innerHTML = chrAvail().map(([k, n]) => `<button class="chip${k === v.pose ? ' on' : ''}" data-pose="${k}">${n}</button>`).join('');
  const pl = el.querySelector('#chv-play'), can = list.length > 1;
  pl.disabled = !can; pl.textContent = v.timer ? '■ 停止' : '▶ 再生';
  el.querySelectorAll('#chv-spd .chip').forEach(b => b.classList.toggle('on', Number(b.dataset.v) === v.speed));
}
function chrPlay() {
  const v = _chv; if (!v) return; clearTimeout(v.timer); v.timer = null;
  const list = v.fr.poses[v.pose]; if (list.length < 2) { chrPaint(); return; }
  const tick = () => {
    if (!_chv) return;
    const n = v.fr.poses[v.pose].length;
    let wait;
    if (v.pose === 'atk') { wait = Math.round(CHR_CFG.atkMs * (v.fr.atkSeq[v.fi] ? v.fr.atkSeq[v.fi][1] : 0.3) / v.speed); }
    else wait = Math.round(CHR_CFG.idleMs / v.speed);
    v.timer = setTimeout(() => {
      v.fi = (v.fi + 1) % n;
      if (v.pose === 'atk' && v.fi === 0) { v.timer = setTimeout(tick, Math.round(CHR_CFG.atkGapMs / v.speed)); chrPaint(); return; }
      chrPaint(); tick();
    }, wait);
  };
  tick(); chrPaint();
}
function chrApplyShift() {
  const v = _chv; if (!v) return; const base = v.fr.poses.idle[0], fr = v.fr;
  chrShiftOf(base, s => { const cw = _chv && _chv.fr === fr && document.querySelector('#chv-stage .cw'); if (cw) cw.style.transform = s ? `translateX(${s.toFixed(1)}%)` : ''; });
}
function chrSetOutfit(i) {
  const v = _chv, el = document.getElementById('chr-viewer'); if (!v || !el) return;
  clearTimeout(v.timer); v.timer = null; v.oi = i;
  v.fr = chrFrames(v.sk, v.outs[i][0]); v.pose = 'idle'; v.fi = 0;
  el.querySelector('#chv-stage').innerHTML = chrStageHtml(v.fr.poses.idle[0]); chrApplyShift();
  el.querySelectorAll('#chv-outs .chip').forEach((b, k) => b.classList.toggle('on', k === i));
  chrPaint();
}
function openCharViewer(cid) {
  const p = G.p, sk = CHAR_SKINS.find(s => s.id === cid); if (!p || !sk) return;
  chrClose();
  const outs = chrOutfits(sk, p), el = document.createElement('div');
  el.id = 'chr-viewer'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', sk.name + ' の絵');
  _chv = { sk, outs, oi: 0, fr: null, pose: 'idle', fi: 0, timer: null, speed: 1 };
  _chv.fr = chrFrames(sk, 0);
  el.innerHTML = `<div class="chv-in">
    <div class="chv-hd"><b>${esc(sk.name)}</b><button class="btn small" data-close="1">閉じる</button></div>
    <div class="chv-outs" id="chv-outs" role="group" aria-label="衣装">${outs.map((o, i) => `<button class="chip${i ? '' : ' on'}" data-o="${i}">${esc(o[1])}</button>`).join('')}</div>
    <div class="chv-stage" id="chv-stage">${chrStageHtml(_chv.fr.poses.idle[0])}</div>
    <div class="chv-cap"><b id="chv-pose"></b><span id="chv-cnt"></span></div>
    <div class="chv-dots" id="chv-dots"></div>
    <div class="chv-ctrl"><button class="btn" data-step="-1" aria-label="前へ">◀</button><div class="chv-poses" id="chv-poses" role="group" aria-label="動き"></div><button class="btn" data-step="1" aria-label="次へ">▶</button></div>
    <div class="chv-play"><button class="btn primary" id="chv-play">▶ 再生</button><div class="chv-spd" id="chv-spd">${CHR_CFG.speeds.map(([l, s]) => `<button class="chip${s === 1 ? ' on' : ''}" data-v="${s}">${l}</button>`).join('')}</div></div>
    <p class="chv-hint">◀▶ボタン・←→キー・スワイプでコマ送り。「再生」は、選んでいる動きをくり返します（単独の絵は再生できません）。見られるのは、持っている衣装だけです。</p>
  </div>`;
  el.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('button');
    if (b && b.dataset.o !== undefined) { ev.stopPropagation(); chrSetOutfit(Number(b.dataset.o)); return; }
    if (b && b.dataset.step) { ev.stopPropagation(); chrStop(); chrStep(Number(b.dataset.step)); return; }
    if (b && b.dataset.pose) { ev.stopPropagation(); const was = !!_chv.timer; _chv.pose = b.dataset.pose; _chv.fi = 0; clearTimeout(_chv.timer); _chv.timer = null; if (was) chrPlay(); else chrPaint(); return; }
    if (b && b.id === 'chv-play') { ev.stopPropagation(); if (_chv.timer) chrStop(); else chrPlay(); return; }
    if (b && b.dataset.v) { ev.stopPropagation(); const was = !!_chv.timer; _chv.speed = Number(b.dataset.v); if (was) chrPlay(); else chrPaint(); return; }
    if ((b && b.dataset.close) || ev.target === el) chrClose();
  });
  let sx = null;
  el.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  el.addEventListener('touchend', e => { if (sx == null || !_chv) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) { chrStop(); chrStep(dx < 0 ? 1 : -1); } }, { passive: true });
  document.addEventListener('keydown', chrKey, true);
  document.body.appendChild(el);
  chrPaint(); chrApplyShift();
}
// 図鑑「キャラ」タブの本文
function dexCharBodyHtml(p) {
  // 横ずれは、計算済みならそのまま、まだなら描いたあとで当てる
  const shiftStyle = (id, src) => {
    const tr = v => v ? `transform:translateX(${v.toFixed(1)}%)` : '';
    if (_chrShift.has(src)) return tr(_chrShift.get(src));
    chrShiftOf(src, v => { const im = document.getElementById('chc-' + id); if (im && v) im.style.transform = `translateX(${v.toFixed(1)}%)`; });
    return '';
  };
  const total = CHAR_SKINS.length;
  return `<div class="dex-gh"><span class="sub">キャラ <b>${total} / ${total}</b></span></div>
    <div class="dex-hint">タップすると、そのキャラの絵を大きく見られます。コマ送りや再生もできます。見られるのは、持っている衣装だけです。</div>
    <div class="dex-scroll"><div class="npc-grid chr-grid">${CHAR_SKINS.map(sk => { const fr = chrFrames(sk, 0), n = chrOutfits(sk, p).length;
      return `<button class="npc-card" data-act="chrView" data-id="${sk.id}" aria-label="${esc(sk.name)} 衣装${n}着">
        <span class="npc-card-pt"><img id="chc-${sk.id}" src="${fr.poses.idle[0]}" alt="" draggable="false" style="object-fit:contain;object-position:center;${shiftStyle(sk.id, fr.poses.idle[0])}"></span>
        <b>${esc(sk.name)}</b><small>衣装 ${n}着</small></button>`; }).join('')}</div></div>`;
}
