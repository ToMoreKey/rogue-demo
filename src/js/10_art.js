const ACC_EMOJI = { hp: '💍', mp: '📿', gold: '🪙', exp: '🧿', drop: '🍀' };
const itemIcon = it => {
  if (it.slot === 'acc') return `<span class="it-ico" style="font-size:22px">${ACC_EMOJI[it.kind] || '💍'}</span>`;
  const sk = (G.p && G.p.skin) || 'ruby';
  const arr = (ITEM_ICON_CHAR[sk] && ITEM_ICON_CHAR[sk][it.slot]) || ITEM_ICON[it.slot] || [];   // キャラ別アイコン（無ければ共通）
  const ts = tierOf(it), src = arr[ts] || arr[Math.min(ts, 5)];
  const badge = ts >= 6 && !arr[ts] ? `<i class="it-sb">★${ts}</i>` : '';
  return src ? `<span class="it-ico"><img src="${src}" alt="" draggable="false">${badge}</span>` : '';
};

// パッシブボーナス計算
function passiveBonus(p) {
  const passives = (p && p.passiveSkills) || {};
  let atkMult = 1, hpMult = 1, mpMult = 1, mpCostMult = 1, healMult = 1, critAdd = 0, ctRed = 0;
  if (passives.sword15) atkMult *= 1.15;
  if (passives.warrior10) atkMult *= 1.30;
  if (passives.magic15) mpMult *= 1.20;
  if (passives.mage10) { mpCostMult *= 0.80; atkMult *= 1.15; }
  if (passives.life15) hpMult *= 1.20;
  if (passives.cleric10) healMult *= 1.50;
  if (passives.hero10) { atkMult *= 1.25; hpMult *= 1.25; mpMult *= 1.25; }
  if (passives.crit20) critAdd += 0.20;   // R1b: クロエ「急所狙い」
  if (passives.swift10) ctRed += 1;       // R1b: クロエ「疾風」全スキルCT-1（最低1は呼び出し側で保証）
  return { atkMult, hpMult, mpMult, mpCostMult, healMult, critAdd, ctRed };
}
// 極意ボーナス計算（極意を振ったときの増分のみ）
function masteryBonus(p) {
  const m = (p && p.mastery) || {};
  let atkMult = 1, defMult = 1, hpMult = 1, mpMult = 1, healMult = 1;
  let critAdd = 0, dmgMult = 1, takenMult = 1, expMult = 1, goldMult = 1;
  for (const item of MASTERY_LIST) {
    const r = Number(m[item.id]) || 0;
    if (!r) continue;
    const v = item.per * r;
    if (item.key === 'atkPct') atkMult *= (1 + v);
    else if (item.key === 'defPct') defMult *= (1 + v);
    else if (item.key === 'hpPct') hpMult *= (1 + v);
    else if (item.key === 'mpPct') mpMult *= (1 + v);
    else if (item.key === 'critAdd') critAdd += v;
    else if (item.key === 'dmgPct') dmgMult *= (1 + v);
    else if (item.key === 'takenPct') takenMult *= Math.max(0.2, 1 + v);
    else if (item.key === 'healPct') healMult *= (1 + v);
    else if (item.key === 'expPct') expMult *= (1 + v);
    else if (item.key === 'goldPct') goldMult *= (1 + v);
  }
  return { atkMult, defMult, hpMult, mpMult, healMult, critAdd, dmgMult, takenMult, expMult, goldMult };
}
/* 元絵が右向きの敵: プレイヤー（左側）に向くよう左右反転して表示する */
const ENEMY_FLIP = new Set([
  'd_beetle', 'j_lizard', 'h_turret', 'j_hag',
  'a_skel', 'c_witch', 'd_mushroom', 'e_golem', 'f_jelly', 'f_siren', 'g_valkyrie', 'h_android', 'h_drone',
  'h_gear', 'j_banshee', 'j_bog', 'j_wisp', 'k_golem', 'm_moon', 'n_egg', 'n_slayer', 'o_void']);
function enemyArt(en, dId) {
  const im = (en && ENEMY_IMG[en.id]) || (en && en.fallbackId && ENEMY_IMG[en.fallbackId]);
  const filterVal = (en && en.raged) ? 'hue-rotate(140deg) saturate(1.6)' : ((en && en.bossFilter) || '');
  const st = filterVal ? ` style="filter:${filterVal}"` : '';
  const flip = en && (ENEMY_FLIP.has(en.id) || ENEMY_FLIP.has(en.fallbackId)) ? ' flip' : '';
  if (im) return `<img class="sprite sprite-img${flip}" src="${im.src}" alt="${en.name}" draggable="false"${st}>`;
  return `<div${st}>${spriteSVG(en.shape, PAL[dId][en.shape])}</div>`;
}

// 衣装（ガチャで入手した★3〜5の装い）に応じた見た目。選んでいなければ基本絵
// 衣装（ガチャで入手）の選択に従う。防具の★では変わらない
// GIF由来の攻撃モーションは、容量を減らすため コマを pics に1回だけ入れて番号で参照している（tools/gif_pick.py）。ここで文字列に戻す
for (const m of Object.values(GIF_MOTION)) if (m.pics) {
  for (const k of ['wind', 'atk', 'follow']) m[k] = m.pics[m[k]];
  if (m.seq) m.seq = m.seq.map(q => [m.pics[q[0]], q[1]]);
  if (m.idle) m.idle = m.idle.map(i => m.pics[i]);   // 戦闘中の待機モーション（コマの並び）
}
function skinFrames(sk) {
  const v = skinSel(sk), fr = !v ? { img: sk.img, atk: sk.atk } : (typeof v === 'number' ? sk.tiers[v] : OUTFIT_IMG[v + '_' + sk.id]);
  // 立ち絵・攻撃絵はGIF由来の絵に差し替え（立ち絵は待機モーションの1コマ目）
  const gm = fr && GIF_MOTION[gifKey(sk)];
  if (!gm || gifStandOff()) return fr;
  return Object.assign({}, fr, gm.idle ? { img: gm.idle[0], atk: gm.atk } : { atk: gm.atk });   // 攻撃絵もGIF由来（トドメ演出の顔・試着・デバッグ表示で、昔の攻撃絵が混ざらないように）
}
function gifStandOff() { return typeof IS_DEV_BUILD !== 'undefined' && IS_DEV_BUILD && typeof G !== 'undefined' && G.gifIdleOff; }   // テスト版だけ: 元の立ち絵に戻して見比べる
// キャラの基本衣装の立ち絵（タイトル・ストーリーなど、衣装を問わず基本絵を出す場所用）
function standImg(sk) { const gm = GIF_MOTION[sk.id]; return gm && gm.idle && !gifStandOff() ? gm.idle[0] : sk.img; }
// 攻撃モーション（GIF由来）の登録キー: 基本衣装は キャラID、衣装を着ているときは t3/t4/t5 または特別衣装キー + _キャラID
function gifKey(sk) { const v = skinSel(sk); return v ? ((typeof v === 'number' ? 't' + v : v) + '_' + sk.id) : sk.id; }
// 追加フレーム（構え・余韻・被弾・勝利・ピンチ）。絵があれば返す（無ければ null ＝その衣装の立ち絵・攻撃絵のまま）
// 衣装を着ているときは OUTFIT_FRAMES（キー: t3/t4/t5 または特別衣装キー + _キャラID）。基本衣装の絵は使わない（服が変わって見えるため）
// 被弾・勝利・ピンチの昔の絵を使わず、GIF由来の立ち絵のままにするキャラ（昔の絵と顔の大きさが違い、混ざると違和感があるため）
const POSE_GIF_ONLY = new Set([]);
function extraFrame(sk, name) {
  if (!sk) return null;
  if (POSE_GIF_ONLY.has(sk.id) && (name === 'hit' || name === 'win' || name === 'pinch')) return null;
  const sel = skinSel(sk);
  const tbl = sel ? (typeof OUTFIT_FRAMES !== 'undefined' && OUTFIT_FRAMES[(typeof sel === 'number' ? 't' + sel : sel) + '_' + sk.id]) : (typeof CHAR_FRAMES !== 'undefined' && CHAR_FRAMES[sk.id]);
  const gm = GIF_MOTION[gifKey(sk)], s = (gm && gm[name]) || (tbl && tbl[name]); if (!s) return null;   // GIF 由来の構え・余韻（基本衣装は キャラID、衣装は 衣装キー_キャラID）があればそれを使う
  const hc = (typeof cosHair === 'function') ? cosHair(G.p) : null;
  if (!hc) return s;
  if (hairCached(s, sk.id, hc)) return hairSrc(s, sk.id, hc);
  hairSrc(s, sk.id, hc);   // 染めを始めておく（できあがるまでは null ＝立ち絵のまま。次の呼び出しから染め済みを返す）
  return null;
}
// 胸ゆれ: 立ち絵(src)に対応する領域を探す（衣装ごとの立ち絵/攻撃絵 → CHEST_SWAY の座標）
let _chestMap = null;
function chestFor(src) {
  if (!_chestMap) {
    _chestMap = new Map();
    const add = (s, c, key, frame) => { if (s && c && c[key] && !(key === 'i' && c.si === 0)) _chestMap.set(s, { s: c.s || 1, r: c[key], atk: key === 'a' }); };
    CHAR_SKINS.forEach(sk => {
      const cs = CHEST_SWAY[sk.id]; if (!cs) return;
      add(sk.img, cs.base, 'i'); add(sk.atk, cs.base, 'a');
      [3, 4, 5].forEach(t => { if (sk.tiers && sk.tiers[t]) { add(sk.tiers[t].img, cs['t' + t], 'i'); add(sk.tiers[t].atk, cs['t' + t], 'a'); } });
      Object.keys(cs).filter(k => !/^(base|t\d)$/.test(k)).forEach(k => { const o = OUTFIT_IMG[k + '_' + sk.id]; if (o) { add(o.img, cs[k], 'i'); add(o.atk, cs[k], 'a'); } });
    });
    // GIF由来の構え・攻撃・余韻のコマ: 立ち絵と同じ足元・同じ大きさに合わせてあるので、まずは立ち絵(i)の領域をそのまま使う（ずれは後で衣装ごとに調整）
    Object.keys(GIF_MOTION).forEach(k => {
      const m = GIF_MOTION[k], at = k.lastIndexOf('_'), cid = at < 0 ? k : k.slice(at + 1), ok = at < 0 ? 'base' : k.slice(0, at);
      const c = CHEST_SWAY[cid] && CHEST_SWAY[cid][ok]; if (!c || !c.i || !m.pics) return;
      // 待機コマ(idle)は立ち絵の範囲 i（si:0 で揺らさない）、構え・攻撃・余韻のコマは g（なければ i）（sg:0 で揺らさない）
      m.pics.forEach(pc => {
        if (_chestMap.has(pc)) return;
        const st = m.idle && m.idle.indexOf(pc) >= 0;
        if (st ? c.si === 0 : c.sg === 0) return;
        _chestMap.set(pc, { s: c.s || 1, r: st ? c.i : (c.g || c.i), atk: false });
      });
    });
  }
  return _chestMap.get(src) || null;
}
const chestVars = cs => `--cx:${(cs.r[0] / 1.92).toFixed(1)};--cy:${(cs.r[1] / 1.92).toFixed(1)};--rx:${(cs.r[2] / 1.92).toFixed(1)};--ry:${(cs.r[3] / 1.92).toFixed(1)};--cs:${cs.s}`;
// 攻撃絵などで立ち絵の src が差し替わったら、重ね絵と領域も追従させる
if (typeof MutationObserver !== 'undefined') new MutationObserver(ms => ms.forEach(m => {
  const t = m.target; if (!t.classList || !t.classList.contains('cw-base')) return;
  const ov = t.nextElementSibling; if (!ov || !ov.classList.contains('cw-ov')) return;
  const cs = chestFor(t.getAttribute('src'));
  if (!cs) { ov.style.visibility = 'hidden'; return; }
  ov.style.visibility = ''; ov.setAttribute('src', t.getAttribute('src'));
  ov.classList.remove('cw-atk'); if (cs.atk) { void ov.offsetWidth; ov.classList.add('cw-atk'); }   // 攻撃絵に切り替わった瞬間、胸が右へ揺れる
  ov.style.cssText = ov.style.cssText.replace(/--(cx|cy|rx|ry|cs):[^;]+;?/g, '') + ';' + chestVars(cs);
})).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['src'] });
function auraClass(p) {
  const s = Math.max((p && p.weapon && p.weapon.star) || 0, (p && p.armor && p.armor.star) || 0);
  return s >= 9 ? ' aura-9' : s === 8 ? ' aura-8' : s === 7 ? ' aura-7' : s === 6 ? ' aura-6' : '';
}
function skinArt(sk, extraStyle) {
  // 画像(img)があれば高品質PNGを、なければ従来のSVGを使う
  const fr = skinFrames(sk), au = auraClass(G.p), hc = (typeof cosHair === 'function') ? cosHair(G.p) : null;
  if (hc && fr.atk) hairSrc(fr.atk, sk.id, hc);   // 攻撃の絵も先に染めておく（初回の攻撃で元の色が出ないように）
  if (fr.img) {
    const src = hc ? hairSrc(fr.img, sk.id, hc) : fr.img, cs = hc ? null : chestFor(src);
    const base = `<img class="sprite sprite-img${au}${cs ? ' cw-base' : ''}" src="${src}" alt="${sk.name}" draggable="false" style="${extraStyle || ''}">`;
    return cs ? `<span class="cw">${base}<img class="cw-ov${au}" src="${src}" alt="" aria-hidden="true" draggable="false" style="${(extraStyle || '') + ';' + chestVars(cs)}"></span>` : base;
  }
  return sk.svg.replace('<svg class="sprite"', `<svg class="sprite${au}" style="width:100%;height:auto;${extraStyle || ''}"`);
}
// 選択中の衣装の「見た目の段階」(0=基本 / 3 / 4 / 5) と、その呼び名
// 選択中の衣装: 0=基本 / 3・4・5=★の装い / 'swim'などの文字=特別衣装
function skinSel(sk) {
  const o = G.p && G.p.gacha && G.p.gacha.outfit, t = o && o[sk.id];
  if (typeof t === 'number') return (t && sk.tiers && sk.tiers[t]) ? t : 0;
  if (typeof t === 'string' && OUTFIT_IMG[t + '_' + sk.id]) return t;
  return 0;
}
// 選択中の衣装の識別キー（戦闘画面などの立ち絵キャッシュが、衣装の変更で描き直されるようにする）
function outfitKey(p) { const sk = CHAR_SKINS.find(s => s.id === ((p && p.skin) || 'ruby')); return sk ? String(skinSel(sk)) : '0'; }
// ★の装いの段階（特別衣装・基本は0）
function skinTier(sk) { const v = skinSel(sk); return typeof v === 'number' ? v : 0; }
const skinLook = sk => { const v = skinSel(sk); return typeof v === 'string' ? ((OUTFIT_SPECIAL.find(x => x.key === v) || {}).name || v) : tierName(sk, v); };
const tierName = (sk, t) => ((TIER_NAMES[sk.id] || {})[t]) || (t ? '★' + t + 'の装い' : '基本の装い');
function getPlayerSVG() {
  const skin = CHAR_SKINS.find(s => s.id === ((G.p && G.p.skin) || 'ruby'));
  if (skin) return skinArt(skin);
  return spriteSVG('hero', PAL.hero);
}

function spriteSVG(shape, pal) {
  const map = SHAPES[shape]; const H = map.length, W = map[0].length;
  let out = '';
  for (let y = 0; y < H; y++) {
    let x = 0;
    while (x < W) {
      const ch = map[y][x];
      if (ch === '.' || !pal[ch]) { x++; continue; }
      let e = x; while (e < W && map[y][e] === ch) e++;
      out += `<rect x="${x}" y="${y}" width="${e - x}" height="1" fill="${pal[ch]}"/>`;
      x = e;
    }
  }
  return `<svg class="sprite" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${out}</svg>`;
}
