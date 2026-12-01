/* ================= おまけ装備「髪染め」: 立ち絵の髪の色だけを変える =================
   立ち絵PNG（ドット絵）のうち、キャラごとの髪色に近い画素だけをHSLで塗り替える（影の濃淡は保つ）。
   画像処理は非同期のため、できあがるまでは元の絵を出し、完成したら再描画する。 */
const HAIR_CFG = {
  // h: 色相の範囲(度) / s: 彩度の範囲 / l: 明度の範囲 / y: この高さ(px)より上だけを対象にする
  ruby:   { h: [[330, 360], [0, 6]], s: [0.40, 1], l: [0.30, 0.86], y: 160 },
  stella: { h: [[28, 58]],           s: [0.45, 1], l: [0.40, 0.86], y: 132 },
  silia:  { h: [[200, 290]],         s: [0.05, 0.38], l: [0.50, 0.93], y: 150 },
  chloe:  { h: [[0, 22], [335, 360]],          s: [0.18, 0.46], l: [0.15, 0.56], y: 118 },
  // ダイン: 兜と髪の境目が色だけでは判別できないため、髪染めの対象外（HAIR_CFGに入れない）
  rio:    { h: [[5, 40]],                     s: [0.3, 1], l: [0.12, 0.6], y: 100 }
};
// 衣装ごとに兜の形が違うので、★5の絵だけ別の範囲を使う
// 衣装の絵ごとの除外範囲（顔の火照り・頬の赤みが髪と同じ色味のため、顔の範囲を染めない）。[x0,y0,x1,y1(,明るさ)]
const HAIR_SKIP = { towel_ruby: { img: [[82, 60, 121, 90], [0, 112, 191, 191], [90, 88, 114, 106], [80, 44, 123, 60, 1], [76, 46, 124, 61, 0.80], [83, 49, 92, 57, 2], [111, 47, 121, 57, 2]], atk: [[72, 60, 110, 88], [0, 112, 191, 191], [88, 88, 112, 106], [116, 88, 191, 191], [70, 42, 114, 60, 1], [70, 46, 114, 61, 0.80], [70, 50, 84, 58, 2], [99, 47, 111, 58, 2]] } };
// 手動で指定した髪の位置（ユーザーが画像に塗った結果）。[x,y,x,y,...] add=髪にする / sub=髪から外す
const HAIR_FIX = { towel_ruby: { img: {"add":[106,36,107,36,97,37,98,37,99,37,92,41,94,41,95,41,92,42,94,42,95,42,97,42,98,42,116,42,94,43,95,43,94,44,92,45,93,45,94,45,92,46,93,46,94,46,95,46,120,46,94,47,95,47,96,47,119,47,120,47,121,47,79,48,94,48,95,48,96,48,97,48,98,48,118,48,120,48,121,48,122,48,78,49,79,49,83,49,84,49,85,49,86,49,94,49,95,49,96,49,97,49,98,49,99,49,119,49,120,49,121,49,122,49,83,50,84,50,85,50,86,50,94,50,95,50,96,50,97,50,99,50,119,50,120,50,121,50,123,50,83,51,84,51,94,51,95,51,96,51,97,51,98,51,99,51,120,51,121,51,124,51,94,52,95,52,96,52,97,52,98,52,99,52,121,52,124,52,83,53,84,53,94,53,95,53,96,53,97,53,98,53,124,53,83,54,84,54,94,54,95,54,96,54,97,54,98,54,121,54,125,54,83,55,94,55,95,55,96,55,97,55,98,55,121,55,95,56,98,56,121,56,98,57,128,61,128,62,128,63,128,64,128,65,128,66,128,67,71,76,121,76,71,77,120,77,121,77,121,78,120,79,121,79,118,80,119,80,120,80,121,80,73,81,119,81,120,81,121,81,73,82,120,82,121,82,120,83,121,83,120,84,121,84,120,85,121,85,120,86,121,86,120,87,121,87,122,87,119,88,120,88,121,88,119,89,120,89,118,90,119,90,120,90,82,91,118,91,119,91,82,92,83,92,84,92,85,92,83,93,84,93,83,94,84,94],"sub":[112,45,112,46,113,46,92,47,93,47,92,48,93,48,112,48,113,48,115,48,116,48,92,49,93,49,111,49,112,49,113,49,93,50,112,50,113,50,115,50,92,51,93,51,111,51,112,51,91,52,93,52,113,52,114,52,115,52,116,52,117,52,86,53,87,53,93,53,117,53,118,53,86,54,87,54,93,54,119,54,92,55,93,55,118,55,119,55,92,56,93,56,94,56,119,56,92,57,93,57,94,57,95,57,96,57,96,58,96,59]}, atk: {"add":[94,34,95,34,92,35,93,35,94,35,95,35,96,35,97,35,98,35,89,36,90,36,91,36,99,36,88,37,89,37,100,37,84,38,85,38,86,38,101,38,102,38,103,38,104,38,83,39,84,39,85,39,104,39,105,39,81,40,82,40,83,40,84,40,105,40,106,40,79,41,80,41,107,41,99,42,75,43,76,43,99,43,73,44,74,44,113,46,114,48,114,49,75,50,114,50,115,50,116,50,70,51,114,51,115,51,99,52,114,52,115,52,116,52,99,53,114,53,115,53,116,53,99,54,114,54,115,54,116,54,117,54,114,55,115,55,117,55,114,56,115,56,114,57,115,57,62,58,114,58,115,58,62,59,62,60,61,61,62,61,60,62,61,62,62,62,59,63,60,63,61,63,119,68,119,69,56,70,57,70,59,70,119,70,58,71,60,71,119,71,60,74,60,75,62,75,60,76,61,76,60,77,61,77,60,78,61,78,118,78,60,79,61,79,62,79,60,80,61,80,62,80,71,80,110,80,60,81,61,81,62,81,71,81,109,81,110,81,60,82,61,82,62,82,63,82,72,82,108,82,109,82,110,82,111,82,60,83,61,83,62,83,63,83,64,83,72,83,73,83,74,83,75,83,107,83,108,83,109,83,110,83,111,83,60,84,61,84,62,84,63,84,64,84,72,84,73,84,74,84,75,84,76,84,103,84,104,84,105,84,106,84,107,84,108,84,109,84,110,84,111,84,59,85,60,85,61,85,62,85,63,85,64,85,72,85,73,85,74,85,75,85,76,85,77,85,102,85,103,85,104,85,105,85,106,85,107,85,108,85,109,85,110,85,59,86,60,86,61,86,62,86,63,86,64,86,65,86,73,86,74,86,75,86,102,86,103,86,104,86,105,86,106,86,107,86,108,86,109,86,110,86,59,87,60,87,61,87,62,87,63,87,64,87,65,87,72,87,75,87,103,87,104,87,105,87,106,87,107,87,108,87,109,87,110,87,111,87,59,88,60,88,61,88,62,88,63,88,64,88,65,88,66,88,72,88,104,88,105,88,106,88,107,88,108,88,109,88,110,88,111,88,112,88,58,89,59,89,60,89,61,89,62,89,63,89,64,89,65,89,66,89,67,89,73,89,105,89,106,89,107,89,108,89,109,89,110,89,111,89,58,90,59,90,60,90,61,90,62,90,63,90,64,90,65,90,66,90,67,90,68,90,73,90,106,90,107,90,108,90,109,90,110,90,57,91,58,91,59,91,60,91,61,91,62,91,63,91,64,91,65,91,66,91,67,91,68,91,69,91,73,91,74,91,107,91,108,91,109,91,57,92,58,92,59,92,60,92,61,92,62,92,63,92,64,92,65,92,66,92,67,92,68,92,69,92,73,92,74,92,108,92,56,93,57,93,58,93,59,93,60,93,61,93,62,93,63,93,64,93,65,93,66,93,67,93,68,93,69,93,74,93,75,93,57,94,58,94,59,94,60,94,61,94,62,94,63,94,64,94,65,94,66,94,67,94,68,94,57,95,58,95,59,95,60,95,61,95,62,95,63,95,64,95,65,95,66,95,67,95,68,95,57,96,58,96,59,96,60,96,61,96,62,96,63,96,64,96,65,96,66,96,67,96,58,97,59,97,60,97,61,97,62,97,63,97,64,97,65,97,66,97,58,98,59,98,60,98,61,98,62,98,63,98,64,98,65,98,66,98,59,99,60,99,61,99,62,99,63,99,64,99,65,99,60,100,61,100,62,100,63,100,64,100,65,100,60,101,61,101,62,101,63,101,64,101,65,101],"sub":[103,43,103,44,104,44,103,45,104,45,83,46,84,46,103,46,104,46,105,46,106,46,83,47,84,47,103,47,104,47,105,47,106,47,82,48,83,48,84,48,106,48,107,48,81,49,82,49,83,49,84,49,107,49,80,50,81,50,82,50,83,50,84,50,107,50,108,50,82,51,84,51,108,51,84,52,107,52,84,53,108,53,109,53,110,55,111,55,83,56,86,56,87,56,95,56,111,56,74,57,75,57,76,57,84,57,85,57,87,57,94,57,95,57,99,57,111,57,74,58,75,58,85,58,87,58,94,58,98,58,110,58,112,58,113,58,71,59,72,59,73,59,74,59,87,59,92,59,93,59,94,59,95,59,96,59,97,59,111,59,112,59,113,59,71,60,112,60,113,60,114,60,113,68,112,69,113,69,114,69,111,70,112,70,113,70,114,70,111,71,112,71,113,71,114,71,111,72,112,72,113,72,114,72,111,73,112,73,113,73,111,74,112,74,113,74,111,75,112,75,113,75,111,76,112,76,113,76,111,77]} } };
function hairFixFor(skinId, src) {
  for (const k in HAIR_FIX) {
    if (k.slice(-skinId.length - 1) !== '_' + skinId) continue;
    const o = typeof OUTFIT_IMG !== 'undefined' && OUTFIT_IMG[k]; if (!o) continue;
    if (src === o.img) return HAIR_FIX[k].img; if (src === o.atk) return HAIR_FIX[k].atk;
  }
  return null;
}
function hairSkipFor(skinId, src) {
  for (const k in HAIR_SKIP) {
    if (k.slice(-skinId.length - 1) !== '_' + skinId) continue;
    const o = typeof OUTFIT_IMG !== 'undefined' && OUTFIT_IMG[k]; if (!o) continue;
    if (src === o.img) return HAIR_SKIP[k].img; if (src === o.atk) return HAIR_SKIP[k].atk;
  }
  return null;
}
function hairCfgFor(skinId, src) {
  const sk0 = hairSkipFor(skinId, src);
  if (sk0) return Object.assign({}, HAIR_CFG[skinId], { skip: sk0, fix: hairFixFor(skinId, src) });
  const c = HAIR_CFG[skinId]; if (!c || !c.alt) return c;
  const sk = CHAR_SKINS.find(x => x.id === skinId), t = sk && sk.tiers && sk.tiers[5];
  if (t && src === t.img && c.alt.t5i) return Object.assign({}, c, c.alt.t5i);
  if (t && src === t.atk && c.alt.t5a) return Object.assign({}, c, c.alt.t5a);
  return c;
}
// 髪染めが効かないキャラか（絵の都合で対象外にしているキャラ）
const hairUnsupported = skinId => !HAIR_CFG[skinId];
const hairCosSelected = id => { const c = id && cosById(id); return !!(c && c.hair); };
const _hairCache = new Map(), _hairBusy = new Set();
let _hairTimer = null;
function cosHair(p) { const c = p && p.gacha && p.gacha.eq && cosById(p.gacha.eq.tint); return c && c.hair ? c : null; }
function _rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function _hsl2rgb(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360;
  if (!s) { const v = Math.round(l * 255); return [v, v, v]; }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = t => { t = (t + 1) % 1; return Math.round(255 * (t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p)); };
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)];
}
function hairRecolorData(data, w, hh, cfg, tg) {
  const H = Math.min(hh, cfg.y), N = w * hh;
  const L = new Float32Array(N), S = new Float32Array(N), HU = new Float32Array(N);
  const mask = new Uint8Array(N);   // 1=髪(判定) 2=髪(ハイライトの穴埋め)
  const op = i => data[i * 4 + 3] >= 128;
  const bxs = cfg.boxes || (cfg.box ? [cfg.box] : null), boxOf = (x, y) => bxs && bxs.find(b => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]), rim = (x, y) => { const r = +cfg.rim || 0; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (!dx && !dy) continue; const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= hh || data[(yy * w + xx) * 4 + 3] < 128) return true; } return false; };   // rim: 外周の輪郭画素は染めない
  const skipBox = (x, y) => cfg.skip && cfg.skip.some(b => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && (b[4] === undefined || ((c) => b[4] === 1 ? (c[0] >= 6 && c[0] <= 60) : b[4] === 2 ? (c[2] < 0.45 || c[2] > 0.74) : c[2] > b[4])(_rgb2hsl(data[(y * w + x) * 4], data[(y * w + x) * 4 + 1], data[(y * w + x) * 4 + 2]))));   // b[4]=1: 肌色（橙寄りの色相）の画素だけ除外 / b[4]<1: その明るさより明るい画素（眉毛の位置の明るい肌）だけ除外（前髪を残して額の肌だけ外す）
  const inBox = (x, y) => (!bxs || boxOf(x, y)) && !rim(x, y) && !skipBox(x, y);   // box: 髪がある範囲だけに限定（兜の縁などを染めない）
  let sumL = 0, cnt = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x; if (!op(k) || !inBox(x, y)) continue;
    const [h, s, l] = _rgb2hsl(data[k * 4], data[k * 4 + 1], data[k * 4 + 2]);
    HU[k] = h; S[k] = s; L[k] = l;
    const bb = boxOf(x, y), l0 = bb && bb[4] !== undefined ? bb[4] : cfg.l[0], l1 = bb && bb[5] !== undefined ? bb[5] : cfg.l[1];   // 範囲ごとに明るさの条件を変えられる（眉・もみあげの黒など）
    if (s < cfg.s[0] || s > cfg.s[1] || l < l0 || l > l1) continue;
    if (!cfg.h.some(([a, b]) => h >= a && h <= b)) continue;
    mask[k] = 1; sumL += l; cnt++;
  }
  if (!cnt) return 0;
  const nb = (k, m) => { // 周囲8マスのうち、髪と判定された数
    const x = k % w, y = (k / w) | 0; let c = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const xx = x + dx, yy = y + dy;
      if (xx >= 0 && xx < w && yy >= 0 && yy < H && mask[yy * w + xx]) c++;
    }
    return c;
  };
  // ① 孤立した画素（ほぼ髪に囲まれていない）は髪から外す → ティアラなど他の飾りのギザギザを防ぐ
  const iso = []; for (let k = 0; k < N; k++) if (mask[k] === 1 && nb(k) < 2) iso.push(k);
  for (const k of iso) { mask[k] = 0; sumL -= L[k]; cnt--; }
  if (cnt <= 0) return 0;
  // ② 髪に囲まれた「光の反射（ハイライト）」の画素を髪に含める（2回まで広げる）
  for (let pass = 0; pass < 2; pass++) {
    const add = [];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < w - 1; x++) {
      const k = y * w + x; if (mask[k] || !op(k) || !inBox(x, y)) continue;
      if (L[k] < 0.2) continue;                                              // 輪郭線は除く
      if (HU[k] >= 8 && HU[k] <= 45 && S[k] > 0.5 && L[k] > 0.7) continue;   // 肌は除く
      if (nb(k) >= 6) add.push(k);
    }
    for (const k of add) mask[k] = 2;
    if (!add.length) break;
  }
  // ③ 髪に囲まれた小さな光の塊（2〜3画素幅のハイライト）も髪に含める
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]], seen = new Uint8Array(N);
  const cand = k => !mask[k] && op(k) && L[k] >= 0.3 && !(HU[k] >= 8 && HU[k] <= 45 && S[k] > 0.5 && L[k] > 0.7) && (S[k] < 0.35 || L[k] > 0.8);
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
    const k0 = y * w + x; if (seen[k0] || !inBox(x, y) || !cand(k0)) continue;
    const comp = [k0], st = [k0]; seen[k0] = 1; let hair = 0, other = 0, dark = 0, big = false;
    const bseen = new Set();
    while (st.length) {
      const k = st.pop(), cx = k % w, cy = (k / w) | 0;
      for (const [dx, dy] of dirs) {
        const xx = cx + dx, yy = cy + dy; if (xx < 0 || xx >= w || yy < 0 || yy >= H) { other++; continue; }
        const q = yy * w + xx;
        if (cand(q)) { if (!seen[q]) { seen[q] = 1; comp.push(q); st.push(q); if (comp.length > 30) big = true; } }
        else if (op(q) && !bseen.has(q)) { bseen.add(q); if (mask[q]) hair++; else { other++; if (L[q] < 0.25) dark++; } }
      }
      if (big) break;
    }
    if (!big && !dark && comp.length <= 30 && hair / Math.max(1, hair + other) >= 0.6) for (const k of comp) mask[k] = 2;
  }
  // ④ 髪の縁にある、髪と近い色味の画素（明るさが範囲外だった縁）を髪に含める
  const hc = (cfg.h[0][0] + cfg.h[0][1]) / 2, near = h => Math.min(Math.abs(h - hc), 360 - Math.abs(h - hc)) <= 35;
  const edge = [];
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < w - 1; x++) {
    const k = y * w + x; if (mask[k] || !op(k) || !inBox(x, y) || L[k] < 0.2 || S[k] < 0.08) continue;
    if (HU[k] >= 8 && HU[k] <= 45 && S[k] > 0.5 && L[k] > 0.7) continue;
    if (near(HU[k]) && nb(k) >= 4) edge.push(k);
  }
  for (const k of edge) mask[k] = 2;
  if (cfg.clean) {
    // ⑤ 髪の中の取りこぼし（穴）を埋めて、荒れを減らす
    const skin = k => HU[k] >= 8 && HU[k] <= 45 && S[k] > 0.3 && L[k] > 0.3;
    for (let pass = 0; pass < 2; pass++) {
      const fill = [];
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < w - 1; x++) {
        const k = y * w + x; if (mask[k] || !op(k) || !inBox(x, y) || skin(k) || L[k] > 0.5) continue;
        if (nb(k) >= 5) fill.push(k);
      }
      for (const k of fill) { mask[k] = 2; }
    }
    // ⑥ 兜（明るい灰色）に接する黒い輪郭線は染めず残す → 甲冑と髪の境目をはっきりさせる
    const rm = [];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < w - 1; x++) {
      const k = y * w + x; if (!mask[k] || L[k] > 0.14) continue;
      for (const [dx, dy] of dirs) { const q = (y + dy) * w + x + dx; if (op(q) && !mask[q] && !skin(q) && L[q] >= 0.3) { rm.push(k); break; } }
    }
    for (const k of rm) mask[k] = 0;
  }
  if (cfg.fix) {
    const ap = (a, v) => { for (let i = 0; i + 1 < a.length; i += 2) { const k = a[i + 1] * w + a[i]; if (k >= 0 && k < N && op(k)) mask[k] = v; } };
    ap(cfg.fix.sub, 0); ap(cfg.fix.add, 1);
  }
  const meanL = sumL / cnt;
  for (let k = 0; k < N; k++) {
    if (!mask[k]) continue;
    const nl = Math.max(0.04, Math.min(0.97, tg.l + (L[k] - meanL) * (cfg.k || 0.95)));
    const sat = mask[k] === 2 ? tg.s * 0.6 : tg.s;
    const [r, g, b] = _hsl2rgb(tg.h, sat, nl);
    data[k * 4] = r; data[k * 4 + 1] = g; data[k * 4 + 2] = b;
  }
  return cnt;
}
// 髪染め済みの画像ができているか（できる前は元の色が出てしまうので、攻撃の絵の差し替えなどで確認に使う）
const hairCached = (src, skinId, c) => !c || !HAIR_CFG[skinId] || _hairCache.has(c.id + '|' + skinId + '|' + src);
function hairSrc(src, skinId, c) {
  if (!c || !HAIR_CFG[skinId]) return src;
  const key = c.id + '|' + skinId + '|' + src;
  const got = _hairCache.get(key);
  if (got) return got;
  if (!_hairBusy.has(key)) {
    _hairBusy.add(key);
    const im = new Image();
    im.onload = () => {
      try {
        const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
        const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0);
        const d = cx.getImageData(0, 0, cv.width, cv.height);
        hairRecolorData(d.data, cv.width, cv.height, hairCfgFor(skinId, src), c.hair);
        cx.putImageData(d, 0, 0);
        _hairCache.set(key, cv.toDataURL('image/png'));
      } catch (e) { _hairCache.set(key, src); }
      _hairBusy.delete(key);
      clearTimeout(_hairTimer); _hairTimer = setTimeout(hairReady, 30);
    };
    im.onerror = () => { _hairCache.set(key, src); _hairBusy.delete(key); };
    im.src = src;
  }
  return src;
}
// 髪染めの画像ができたら、表示中の画面を描き直す
function hairReady() {
  try {
    if (G.headless) return;
    if (G._gc && G.modalOpen && typeof openGachaCollection === 'function') openGachaCollection(null, true);
    else if (typeof renderAll === 'function') renderAll();
  } catch (e) {}
}
