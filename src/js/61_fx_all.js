/* ================= 全スキルのエフェクト（型方式）=================
 * 自動生成: python3 tools/fx_all/build_fx_all.py （直接編集しない）
 * FXA = 近接（fx_mock3） / FXB = 魔法・遠距離（fx_mock4） / FXC = 回復・強化・弱体（fx_mock5） / FXD = 大技・奥義（fx_mock6）
 * スキルごとの割り当ては tools/fx_all/skill_map.txt。強撃と通常攻撃は 61_fx_slash2.js / 61_fx_attack3.js のまま。
 */
const FXA = (() => {
// 属性ごとの3色パレット（芯の色・光の色・粒の色）
const FX2_PALETTE = {
  gold:    { core: '#fffdf2', glow: '#f5c242', spark: '#ff9d1c' }, // 金
  fire:    { core: '#fff4eb', glow: '#ff5722', spark: '#ff9e2c' }, // 火
  ice:     { core: '#f2fcff', glow: '#4fd8ff', spark: '#a8ecff' }, // 氷
  thunder: { core: '#fffff0', glow: '#ffe135', spark: '#7df9ff' }, // 雷
  wind:    { core: '#f2fff8', glow: '#38e59d', spark: '#b8ffd8' }, // 風
  holy:    { core: '#ffffff', glow: '#ffe88a', spark: '#fff6cc' }, // 聖
  dark:    { core: '#f4e6ff', glow: '#8b3dff', spark: '#d64bff' }, // 闇
  arcane:  { core: '#f0f4ff', glow: '#5e7bff', spark: '#c06bff' }, // 秘術
  poison:  { core: '#f2ffe8', glow: '#5ee028', spark: '#b8ff3b' }, // 毒
  rainbow: { core: '#ffffff', glow: '#ff66cc', spark: '#5ef2ff' }, // 虹
  earth:   { core: '#fff6e8', glow: '#c8823c', spark: '#e6b16a' }, // 土
  nature:  { core: '#f5fff0', glow: '#4cc95b', spark: '#a4eb57' }  // 自然
};

// 虹属性の循環に使う既存パレットキー一覧
const FX2_RAINBOW_KEYS = ['fire', 'gold', 'wind', 'ice', 'arcane', 'dark'];

// 型ごとの設定テーブル
const FX2_ARCH = {
  slash: {
    label: '斬撃',
    desc: '剣の大きな一撃（三日月の斬撃）',
    durationMs: [340, 660],       // [power1の長さ, power5の長さ]
    defaultHits: 1,               // デモ切替時の推奨ヒット数
    hitRange: [0.24, 0.44],       // ヒット発生の正規化時間範囲
    heavyMinPower: 4,             // heavy=trueになる最小power（nullなら常にfalse）
    maxSparks: [16, 54],          // [power1の粒目安, power5の粒上限]
    scaleRange: [0.70, 1.32],     // [power1の倍率, power5の倍率]
    domCount: 3                   // 直下DOM要素数（canvas + bloom + svg）
  },
  slash_multi: {
    label: '連続斬り',
    desc: '角度を交互に変えた素早い連続斬撃',
    durationMs: [360, 680],
    defaultHits: 4,
    hitRange: [0.12, 0.68],
    heavyMinPower: 5,
    maxSparks: [16, 56],
    scaleRange: [0.68, 1.24],
    domCount: 2                   // canvas + bloom
  },
  slash_cross: {
    label: '十字斬り',
    desc: '2本の斬撃が×に交差し交点で閃光',
    durationMs: [360, 680],
    defaultHits: 2,
    hitRange: [0.18, 0.38],
    heavyMinPower: 4,
    maxSparks: [18, 54],
    scaleRange: [0.70, 1.30],
    domCount: 3                   // canvas + bloom + svg
  },
  thrust: {
    label: '突き',
    desc: '細い一直線が敵を貫き後方へ光が抜ける',
    durationMs: [310, 610],
    defaultHits: 1,
    hitRange: [0.20, 0.56],
    heavyMinPower: 5,
    maxSparks: [14, 52],
    scaleRange: [0.70, 1.28],
    domCount: 3                   // canvas + bloom + ring
  },
  afterimage: {
    label: '残像斬',
    desc: '半透明の斬撃がずれて遅れて重なる',
    durationMs: [360, 680],
    defaultHits: 3,
    hitRange: [0.14, 0.58],
    heavyMinPower: 5,
    maxSparks: [14, 50],
    scaleRange: [0.68, 1.26],
    domCount: 2                   // canvas + bloom
  },
  flurry: {
    label: '千刃・乱舞',
    desc: '周囲に短い斬り傷が連発し最後に小閃光',
    durationMs: [390, 700],
    defaultHits: 8,
    hitRange: [0.08, 0.74],
    heavyMinPower: 5,
    maxSparks: [18, 58],
    scaleRange: [0.68, 1.25],
    domCount: 3                   // canvas + bloom + svg
  },
  smash: {
    label: '叩きつけ',
    desc: '上から強打・横楕円衝撃波・ひび割れ・土ぼこり',
    durationMs: [380, 690],
    defaultHits: 1,
    hitRange: [0.22, 0.58],
    heavyMinPower: 1,             // 常にheavy=true
    maxSparks: [20, 56],
    scaleRange: [0.72, 1.34],
    domCount: 3                   // canvas + bloom + ring
  },
  shield_bash: {
    label: '盾撃',
    desc: '盾の光が押し出され命中して波紋が広がる',
    durationMs: [330, 640],
    defaultHits: 1,
    hitRange: [0.26, 0.56],
    heavyMinPower: 4,
    maxSparks: [14, 48],
    scaleRange: [0.72, 1.28],
    domCount: 3                   // canvas + bloom + svg
  },
  poison_cut: {
    label: '毒・痺刃',
    desc: '細い斬撃のあと泡または痺れ火花が残る',
    durationMs: [360, 680],
    defaultHits: 2,
    hitRange: [0.14, 0.38],
    heavyMinPower: null,          // 軽い異常付与系のため通常はlight
    maxSparks: [18, 54],
    scaleRange: [0.70, 1.24],
    domCount: 2                   // canvas + bloom
  }
};

// 安全上限（仕様固定）
const FX2_LIMITS = {
  maxDomChildren: 10, // レイヤー直下の最大DOM数
  maxParticles: 60,   // canvas同時最大粒数
  minDurationMs: 150, // 2x/4x時の最短長さ
  maxHits: 12         // ヒット数上限
};

// レイヤーごとの再生状態管理
const fx2StateMap = new WeakMap();

// デモ用計測値（最新のDOM最大・粒最大を保持）
const fx2Metrics = { peakDom: 0, peakParticles: 0 };

// 数値補間ユーティリティ
function fx2Lerp(a, b, t) { return a + (b - a) * t; }
function fx2Clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

// 属性パレット取得（虹のみ既存パレットを順番に参照）
function fx2GetColor(elem, index) {
  if (elem === 'rainbow') {
    const key = FX2_RAINBOW_KEYS[Math.abs(index || 0) % FX2_RAINBOW_KEYS.length];
    return FX2_PALETTE[key];
  }
  return FX2_PALETTE[elem] || FX2_PALETTE.gold;
}

// 16進カラーをrgba文字列へ変換
function fx2Rgba(hex, alpha) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${fx2Clamp(alpha, 0, 1).toFixed(3)})`;
}

// 疑似乱数（再現性と軽さの両立）
function fx2MakeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// レイヤー上の演出を即座に停止・全消去する
function stopFx2(layerEl) {
  if (!layerEl) return;
  const st = fx2StateMap.get(layerEl);
  if (st) {
    st.cancelled = true;
    if (st.rafId) cancelAnimationFrame(st.rafId);
    fx2StateMap.delete(layerEl);
  }
  while (layerEl.firstChild) {
    layerEl.removeChild(layerEl.firstChild);
  }
}

// Canvas生成（古いスマホでも60fpsを維持するためDPRは最大2）
function fx2CreateCanvas(layerEl, w, h) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cvs = document.createElement('canvas');
  cvs.className = 'fxa-canvas';
  cvs.width = Math.max(1, Math.round(w * dpr));
  cvs.height = Math.max(1, Math.round(h * dpr));
  layerEl.appendChild(cvs);
  const ctx = cvs.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { cvs, ctx, w, h };
}

// 発光ブルーム用div生成（mix-blend-mode: screen）
function fx2CreateBloom(layerEl, pal) {
  const el = document.createElement('div');
  el.className = 'fxa-bloom';
  el.style.background = `radial-gradient(circle, ${fx2Rgba(pal.core, 0.95)} 0%, ${fx2Rgba(pal.glow, 0.72)} 34%, ${fx2Rgba(pal.spark, 0.18)} 64%, rgba(0,0,0,0) 74%)`;
  layerEl.appendChild(el);
  return el;
}

// ブルーム配置・サイズ・不透明度更新
function fx2SetBloom(el, x, y, size, opacity) {
  if (!el) return;
  if (opacity <= 0.005 || size <= 1) {
    el.style.opacity = '0';
    return;
  }
  el.style.opacity = opacity.toFixed(3);
  el.style.transform = `translate3d(${(x - 60).toFixed(1)}px, ${(y - 60).toFixed(1)}px, 0) scale(${(size / 120).toFixed(3)})`;
}

// 衝撃波リング用div生成（mix-blend-mode: screen）
function fx2CreateRing(layerEl, pal) {
  const el = document.createElement('div');
  el.className = 'fxa-ring';
  el.style.border = `3px solid ${pal.core}`;
  el.style.boxShadow = `0 0 14px ${pal.glow}, inset 0 0 10px ${pal.glow}`;
  layerEl.appendChild(el);
  return el;
}

// リング更新（横長楕円にも使えるscaleX/scaleY対応）
function fx2SetRing(el, x, y, sx, sy, opacity) {
  if (!el) return;
  if (opacity <= 0.005) {
    el.style.opacity = '0';
    return;
  }
  el.style.opacity = opacity.toFixed(3);
  el.style.transform = `translate3d(${(x - 50).toFixed(1)}px, ${(y - 50).toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
}

// ベクター演出用SVG生成
function fx2CreateSvg(layerEl, w, h, innerHtml) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'fxa-svg');
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.innerHTML = innerHtml;
  layerEl.appendChild(svg);
  return svg;
}

// 粒プール管理（同時最大60個を厳守）
function fx2CreateParticlePool(cap) {
  const hardCap = Math.min(cap, FX2_LIMITS.maxParticles);
  const list = [];
  return {
    list,
    // 粒を追加（上限超過時は古い粒から上書き）
    add(p) {
      if (list.length >= hardCap) list.shift();
      list.push(p);
      if (list.length > fx2Metrics.peakParticles) {
        fx2Metrics.peakParticles = list.length;
      }
    },
    // 全粒を更新してcanvasに描画
    stepAndDraw(ctx, dtSec) {
      let alive = 0;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        p.age += dtSec;
        if (p.age >= p.life) continue;
        const u = p.age / p.life;
        const inv = 1 - u;

        // 物理移動
        p.vx *= Math.pow(p.drag || 0.94, dtSec * 60);
        p.vy *= Math.pow(p.drag || 0.94, dtSec * 60);
        p.vy += (p.gravity || 0) * dtSec;
        p.x += p.vx * dtSec;
        p.y += p.vy * dtSec;

        const alpha = (p.alpha || 1) * (p.fadeIn && u < 0.18 ? (u / 0.18) : inv);

        if (p.kind === 'bubble') {
          // 毒の泡（中空リング＋ハイライト）
          const rad = p.size * (0.7 + u * 0.55);
          ctx.beginPath();
          ctx.arc(p.x + Math.sin(p.age * 11 + p.phase) * 3.5, p.y, rad, 0, Math.PI * 2);
          ctx.strokeStyle = fx2Rgba(p.color, alpha * 0.95);
          ctx.lineWidth = Math.max(1.2, rad * 0.22);
          ctx.stroke();
          ctx.fillStyle = fx2Rgba(p.core, alpha * 0.35);
          ctx.fill();
        } else if (p.kind === 'zap') {
          // 痺れの極小ジグザグ火花
          const len = p.size * (0.8 + inv * 0.6);
          const ang = p.angle + Math.sin(p.age * 45 + p.phase) * 0.9;
          const mx = p.x + Math.cos(ang + 0.5) * len * 0.55;
          const my = p.y + Math.sin(ang + 0.5) * len * 0.55;
          const ex = p.x + Math.cos(ang) * len;
          const ey = p.y + Math.sin(ang) * len;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(mx, my);
          ctx.lineTo(ex, ey);
          ctx.strokeStyle = fx2Rgba(p.color, alpha);
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.strokeStyle = fx2Rgba(p.core, alpha * 0.95);
          ctx.lineWidth = 1;
          ctx.stroke();
        } else if (p.kind === 'dust') {
          // 土ぼこり・衝撃煙（柔らかい円）
          const rad = p.size * (0.65 + u * 1.15);
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
          grad.addColorStop(0, fx2Rgba(p.color, alpha * 0.55));
          grad.addColorStop(1, fx2Rgba(p.color, 0));
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'wisp') {
          // 残像用の細長い揺らぎ粒
          const len = p.size * (1.2 + inv * 1.4);
          ctx.strokeStyle = fx2Rgba(p.color, alpha * 0.78);
          ctx.lineWidth = Math.max(1.2, p.size * 0.25 * inv);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x - Math.cos(p.angle) * len, p.y - Math.sin(p.angle) * len);
          ctx.lineTo(p.x + Math.cos(p.angle) * len * 0.35, p.y + Math.sin(p.angle) * len * 0.35);
          ctx.stroke();
        } else {
          // 標準の鋭い火花（進行方向へ伸びる線状スパーク）
          const spd = Math.hypot(p.vx, p.vy);
          const tail = Math.min(26, Math.max(4, spd * 0.032)) * inv;
          const ang = spd > 1 ? Math.atan2(p.vy, p.vx) : (p.angle || 0);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - Math.cos(ang) * tail, p.y - Math.sin(ang) * tail);
          ctx.strokeStyle = fx2Rgba(p.color, alpha * 0.92);
          ctx.lineWidth = Math.max(1.2, p.size * (0.4 + inv * 0.6));
          ctx.stroke();
          ctx.strokeStyle = fx2Rgba(p.core, alpha * 0.9);
          ctx.lineWidth = Math.max(0.8, p.size * 0.35 * inv);
          ctx.stroke();
        }
        list[alive++] = p;
      }
      list.length = alive;
    }
  };
}

// 三日月型の斬撃アークをCanvasに描画（先端の玉は残さない）
function fx2DrawCrescent(ctx, cx, cy, radius, startAng, endAng, prog, maxWidth, pal, alpha, showTipGlow) {
  if (alpha <= 0.01 || prog <= 0.01) return;
  // 進行度に応じて先端が進み、後半で尾が追いついて細く消える
  const head = fx2Clamp(prog * 1.38, 0, 1);
  const tail = fx2Clamp((prog - 0.28) * 1.45, 0, 1);
  if (head <= tail + 0.015) return;

  const segs = 16;
  const a0 = fx2Lerp(startAng, endAng, tail);
  const a1 = fx2Lerp(startAng, endAng, head);

  // 外周と内周の三日月ポリゴンを構築
  const outer = [];
  const inner = [];
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const ang = fx2Lerp(a0, a1, f);
    // 先端と尾が鋭く尖る厚みカーブ
    const belly = Math.sin(f * Math.PI);
    const taper = Math.pow(belly, 0.72) * (1 - tail * 0.62);
    const w = maxWidth * taper;
    outer.push([cx + Math.cos(ang) * (radius + w * 0.55), cy + Math.sin(ang) * (radius + w * 0.55)]);
    inner.push([cx + Math.cos(ang) * (radius - w * 0.72), cy + Math.sin(ang) * (radius - w * 0.72)]);
  }

  // 外側グロウ層
  ctx.beginPath();
  ctx.moveTo(outer[0][0], outer[0][1]);
  for (let i = 1; i <= segs; i++) ctx.lineTo(outer[i][0], outer[i][1]);
  for (let i = segs; i >= 0; i--) ctx.lineTo(inner[i][0], inner[i][1]);
  ctx.closePath();
  ctx.fillStyle = fx2Rgba(pal.glow, alpha * 0.58);
  ctx.fill();

  // 中間エッジ層
  ctx.beginPath();
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const ang = fx2Lerp(a0, a1, f);
    const x = cx + Math.cos(ang) * radius;
    const y = cy + Math.sin(ang) * radius;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = fx2Rgba(pal.spark, alpha * 0.78);
  ctx.lineWidth = Math.max(1.5, maxWidth * 0.45 * (1 - tail * 0.5));
  ctx.lineCap = 'round';
  ctx.stroke();

  // 鋭い白い芯
  ctx.strokeStyle = fx2Rgba(pal.core, alpha * 0.96);
  ctx.lineWidth = Math.max(1, maxWidth * 0.2 * (1 - tail * 0.6));
  ctx.stroke();

  // 先端の小さな光は掃引中のみ表示し、到達後は残さない
  if (showTipGlow && head < 0.96) {
    const tipX = cx + Math.cos(a1) * radius;
    const tipY = cy + Math.sin(a1) * radius;
    const tipR = Math.max(6, maxWidth * 0.75);
    const g = ctx.createRadialGradient(tipX, tipY, 0, tipX, tipY, tipR);
    g.addColorStop(0, fx2Rgba(pal.core, alpha * 0.95));
    g.addColorStop(0.45, fx2Rgba(pal.glow, alpha * 0.5));
    g.addColorStop(1, fx2Rgba(pal.glow, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(tipX, tipY, tipR, 0, Math.PI * 2);
    ctx.fill();
  }
}

// 直線〜微湾曲の鋭い斬撃ストロークを描画
function fx2DrawBladeLine(ctx, x1, y1, x2, y2, curve, prog, thickness, pal, alpha) {
  if (alpha <= 0.01 || prog <= 0.01 || prog >= 0.999) return;
  const head = fx2Clamp(prog * 1.75, 0, 1);
  const tail = fx2Clamp((prog - 0.30) * 1.55, 0, 1);
  if (head <= tail + 0.02) return;

  const mx = (x1 + x2) * 0.5;
  const my = (y1 + y2) * 0.5;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const cpx = mx + nx * curve;
  const cpy = my + ny * curve;

  // 2次ベジェ上の部分区間をサンプリング
  const steps = 10;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const u = fx2Lerp(tail, head, i / steps);
    const iu = 1 - u;
    pts.push([
      iu * iu * x1 + 2 * iu * u * cpx + u * u * x2,
      iu * iu * y1 + 2 * iu * u * cpy + u * u * y2
    ]);
  }

  const wScale = Math.max(0.12, 1 - tail * 0.85);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 外光
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.strokeStyle = fx2Rgba(pal.glow, alpha * 0.65);
  ctx.lineWidth = thickness * 2.2 * wScale;
  ctx.stroke();

  // 芯線
  ctx.strokeStyle = fx2Rgba(pal.core, alpha * 0.98);
  ctx.lineWidth = Math.max(1.2, thickness * 0.68 * wScale);
  ctx.stroke();
}

// ヒット時刻配列（ミリ秒整数・長さ === hits）を算出
function fx2ComputeHitTimes(arch, totalMs, hits, hitRange) {
  const arr = [];
  const [startF, endF] = hitRange;
  if (hits === 1) {
    arr.push(Math.round(totalMs * startF));
    return arr;
  }
  for (let i = 0; i < hits; i++) {
    const f = i / (hits - 1);
    // flurryは後半に向けてわずかに加速するテンポ
    const eased = arch === 'flurry' ? Math.pow(f, 0.92) : f;
    arr.push(Math.round(totalMs * fx2Lerp(startF, endF, eased)));
  }
  return arr;
}

/* ============================================================================
 * 各型の実装関数（すべてFX2_PALETTEから色を取得し直書きしない）
 * ========================================================================== */

// 0. reduced-motion用（閃光・揺れ・粒なしの短いフェードのみ）
function archReducedMotion(env) {
  const { layerEl, hitX, hitY, pal, scale } = env;
  const ring = fx2CreateRing(layerEl, pal);
  const size = 56 * scale;
  return {
    render(u) {
      const alpha = Math.sin(u * Math.PI) * 0.72;
      const sc = (size / 100) * (0.88 + u * 0.24);
      fx2SetRing(ring, hitX, hitY, sc, sc, alpha);
    }
  };
}

// 1. slash: 剣の大きな一撃（三日月斬撃＋火花＋星型閃光）
function archSlash(env) {
  const { layerEl, w, h, hitX, hitY, elem, pal, scale, bright, hits, hitFracs, maxSparks, rng } = env;
  const { ctx } = fx2CreateCanvas(layerEl, w, h);
  const bloom = fx2CreateBloom(layerEl, pal);
  const svg = fx2CreateSvg(layerEl, w, h, `
    <g id="fx2SlashStar" opacity="0">
      <path d="M0,-44 L5,-5 L44,0 L5,5 L0,44 L-5,5 L-44,0 L-5,-5 Z" fill="${pal.core}"/>
      <path d="M0,-58 L9,-9 L58,0 L9,9 L0,58 L-9,9 L-58,0 L-9,-9 Z" fill="${pal.glow}" opacity="0.55"/>
    </g>
  `);
  const starEl = svg.querySelector('#fx2SlashStar');
  const pool = fx2CreateParticlePool(maxSparks);
  const fired = new Array(hits).fill(false);

  // 大きな三日月の基準半径と幅
  const radius = 62 * scale;
  const arcWidth = 22 * scale;
  const cx = hitX - 18 * scale;
  const cy = hitY + 10 * scale;

  return {
    render(u, dtSec) {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';

      // 0.00〜0.17: 振りかぶりの小さな収束光
      if (u < 0.17) {
        const cu = u / 0.17;
        const gx = cx + Math.cos(-2.15) * radius;
        const gy = cy + Math.sin(-2.15) * radius;
        const r = (18 * scale) * (1 - cu * 0.65);
        const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, r);
        grad.addColorStop(0, fx2Rgba(pal.core, cu * 0.9 * bright));
        grad.addColorStop(1, fx2Rgba(pal.glow, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(gx, gy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 各ヒットの火花放出
      const perHit = Math.max(3, Math.floor(maxSparks / Math.max(1, hits)));
      for (let i = 0; i < hits; i++) {
        if (!fired[i] && u >= hitFracs[i]) {
          fired[i] = true;
          const spPal = fx2GetColor(elem, i);
          for (let k = 0; k < perHit; k++) {
            const ang = -0.35 + (rng() - 0.5) * 1.9 + (k % 2 === 0 ? 0 : Math.PI);
            const spd = (110 + rng() * 260) * scale;
            pool.add({
              x: hitX + (rng() - 0.5) * 18,
              y: hitY + (rng() - 0.5) * 18,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 20,
              gravity: 160,
              drag: 0.92,
              size: (2.2 + rng() * 2.8) * scale,
              color: fx2GetColor(elem, i + k).spark,
              core: fx2GetColor(elem, i + k).core,
              life: 0.24 + rng() * 0.26,
              age: 0,
              alpha: bright
            });
          }
        }
      }

      // 0.13〜0.72: メイン三日月斬撃の掃引
      if (u >= 0.13 && u <= 0.74) {
        const su = (u - 0.13) / 0.61;
        const fade = su < 0.72 ? 1 : (1 - (su - 0.72) / 0.28);
        fx2DrawCrescent(ctx, cx, cy, radius, -2.18, 0.78, su, arcWidth, pal, fade * bright, true);
        // powerが高いほど外側に副斬撃ラインを重ねる
        if (env.power >= 3) {
          fx2DrawCrescent(ctx, cx, cy, radius * 1.15, -2.05, 0.68, su, arcWidth * 0.36, fx2GetColor(elem, 1), fade * 0.62 * bright, false);
        }
      }

      // 多段ヒット指定時は追加斬撃線を素早く重ねる
      if (hits > 1) {
        for (let i = 1; i < hits; i++) {
          const lu = (u - hitFracs[i] + 0.04) / 0.18;
          if (lu > 0 && lu < 1) {
            const ang = -0.75 + (i % 2 === 0 ? 0.35 : -0.45);
            const len = 54 * scale;
            fx2DrawBladeLine(
              ctx,
              hitX - Math.cos(ang) * len, hitY - Math.sin(ang) * len,
              hitX + Math.cos(ang) * len, hitY + Math.sin(ang) * len,
              14 * (i % 2 === 0 ? 1 : -1), lu, 5.5 * scale, fx2GetColor(elem, i), (1 - lu) * bright
            );
          }
        }
      }

      // ヒット瞬間の星型閃光（SVG）とブルーム（div）
      const fu = (u - hitFracs[0]) / 0.26;
      if (fu >= 0 && fu <= 1) {
        const flashA = Math.pow(1 - fu, 1.7) * bright;
        const flashS = (0.48 + fu * 0.72) * scale;
        starEl.setAttribute('opacity', flashA.toFixed(3));
        starEl.setAttribute('transform', `translate(${hitX.toFixed(1)},${hitY.toFixed(1)}) rotate(${(-18 + fu * 16).toFixed(1)}) scale(${flashS.toFixed(3)})`);
        fx2SetBloom(bloom, hitX, hitY, (135 + fu * 55) * scale, flashA * 0.92);
      } else {
        starEl.setAttribute('opacity', '0');
        fx2SetBloom(bloom, hitX, hitY, 0, 0);
      }

      pool.stepAndDraw(ctx, dtSec);
    }
  };
}

// 2. slash_multi: 連続斬り（角度を交互に変えた素早い斬撃）
function archSlashMulti(env) {
  const { layerEl, w, h, hitX, hitY, elem, pal, scale, bright, hits, hitFracs, maxSparks, rng } = env;
  const { ctx } = fx2CreateCanvas(layerEl, w, h);
  const bloom = fx2CreateBloom(layerEl, pal);
  const pool = fx2CreateParticlePool(maxSparks);

  // ヒットごとに交互の角度とオフセットを事前決定
  const slashes = [];
  for (let i = 0; i < hits; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const isLast = i === hits - 1;
    const baseAng = dir > 0 ? (-0.68 + (rng() - 0.5) * 0.28) : (0.68 + (rng() - 0.5) * 0.28);
    const len = (50 + (isLast ? 16 : rng() * 10)) * scale;
    const ox = (rng() - 0.5) * 26 * scale;
    const oy = (rng() - 0.5) * 24 * scale;
    slashes.push({
      t0: Math.max(0, hitFracs[i] - 0.045),
      dur: isLast ? 0.22 : 0.145, // 前の斬撃を素早く消す
      x1: hitX + ox - Math.cos(baseAng) * len * dir,
      y1: hitY + oy - Math.sin(baseAng) * len * dir,
      x2: hitX + ox + Math.cos(baseAng) * len * dir,
      y2: hitY + oy + Math.sin(baseAng) * len * dir,
      curve: (16 + rng() * 10) * dir * scale,
      thick: (isLast ? 8.5 : 5.8) * scale,
      pal: fx2GetColor(elem, i),
      fired: false,
      hitU: hitFracs[i],
      ox, oy, baseAng
    });
  }

  return {
    render(u, dtSec) {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';

      let bloomA = 0;
      let bloomX = hitX;
      let bloomY = hitY;
      const perHit = Math.max(3, Math.floor(maxSparks / Math.max(1, hits)));

      for (let i = 0; i < slashes.length; i++) {
        const s = slashes[i];
        // ヒット時の火花放出
        if (!s.fired && u >= s.hitU) {
          s.fired = true;
          for (let k = 0; k < perHit; k++) {
            const ang = s.baseAng + (rng() - 0.5) * 1.1;
            const spd = (120 + rng() * 210) * scale;
            pool.add({
              x: hitX + s.ox,
              y: hitY + s.oy,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              drag: 0.91,
              gravity: 110,
              size: (1.8 + rng() * 2.2) * scale,
              color: fx2GetColor(elem, i + k).spark,
              core: fx2GetColor(elem, i + k).core,
              life: 0.16 + rng() * 0.18,
              age: 0,
              alpha: bright
            });
          }
        }
        // 斬撃線の描画
        const lu = (u - s.t0) / s.dur;
        if (lu > 0 && lu < 1) {
          fx2DrawBladeLine(ctx, s.x1, s.y1, s.x2, s.y2, s.curve, lu, s.thick, s.pal, (1 - lu * 0.35) * bright);
        }
        // ヒット瞬間のブルーム計算
        const bu = (u - s.hitU) / 0.11;
        if (bu >= 0 && bu < 1) {
          const a = (1 - bu) * 0.78 * bright;
          if (a > bloomA) {
            bloomA = a;
            bloomX = hitX + s.ox;
            bloomY = hitY + s.oy;
          }
        }
      }

      fx2SetBloom(bloom, bloomX, bloomY, 105 * scale, bloomA);
      pool.stepAndDraw(ctx, dtSec);
    }
  };
}

// 3. slash_cross: 十字斬り・×字の大技（2本交差＋交点閃光）
function archSlashCross(env) {
  const { layerEl, w, h, hitX, hitY, elem, pal, scale, bright, hits, hitFracs, maxSparks, rng } = env;
  const { ctx } = fx2CreateCanvas(layerEl, w, h);
  const bloom = fx2CreateBloom(layerEl, pal);
  const svg = fx2CreateSvg(layerEl, w, h, `
    <g id="fx2CrossFlare" opacity="0">
      <path d="M0,-54 L6,-6 L54,0 L6,6 L0,54 L-6,6 L-54,0 L-6,-6 Z" fill="${pal.core}"/>
      <path d="M-34,-34 L-4,-8 L0,-66 L4,-8 L34,-34 L8,-4 L66,0 L8,4 L34,34 L4,8 L0,66 L-4,8 L-34,34 L-8,4 L-66,0 L-8,-4 Z" fill="${pal.glow}" opacity="0.62"/>
    </g>
  `);
  const flareEl = svg.querySelector('#fx2CrossFlare');
  const pool = fx2CreateParticlePool(maxSparks);
  const fired = new Array(hits).fill(false);

  const arm = 66 * scale;
  const thick = 10.5 * scale;
  const pal2 = fx2GetColor(elem, 2);
  const crossU = hitFracs[hitFracs.length - 1]; // 交点閃光の基準時刻

  return {
    render(u, dtSec) {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';

      // ヒットごとの火花放出
      const perHit = Math.max(4, Math.floor(maxSparks / Math.max(1, hits)));
      for (let i = 0; i < hits; i++) {
        if (!fired[i] && u >= hitFracs[i]) {
          fired[i] = true;
          const spPal = fx2GetColor(elem, i);
          const isClimax = i === hits - 1;
          for (let k = 0; k < perHit; k++) {
            // 交点閃光時は×字4方向へ勢いよく飛ばす
            const base = isClimax ? (Math.PI * 0.25 + (k % 4) * Math.PI * 0.5) : (i % 2 === 0 ? 0.78 : 2.35);
            const ang = base + (rng() - 0.5) * 0.65;
            const spd = (130 + rng() * 250) * scale;
            pool.add({
              x: hitX + (rng() - 0.5) * 10,
              y: hitY + (rng() - 0.5) * 10,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              drag: 0.92,
              gravity: 90,
              size: (2.2 + rng() * 2.5) * scale,
              color: fx2GetColor(elem, i + k).spark,
              core: fx2GetColor(elem, i + k).core,
              life: 0.24 + rng() * 0.24,
              age: 0,
              alpha: bright
            });
          }
        }
      }

      // 第1斬（左上→右下）
      const s1Start = Math.max(0.02, hitFracs[0] - 0.08);
      const u1 = (u - s1Start) / 0.44;
      if (u1 > 0 && u1 < 1) {
        fx2DrawBladeLine(ctx, hitX - arm, hitY - arm * 0.85, hitX + arm, hitY + arm * 0.85, 10 * scale, u1, thick, pal, (1 - u1 * 0.3) * bright);
      }

      // 第2斬（右上→左下）
      const s2Start = Math.max(0.10, crossU - 0.08);
      const u2 = (u - s2Start) / 0.44;
      if (u2 > 0 && u2 < 1) {
        fx2DrawBladeLine(ctx, hitX + arm, hitY - arm * 0.85, hitX - arm, hitY + arm * 0.85, -10 * scale, u2, thick, pal2, (1 - u2 * 0.3) * bright);
      }

      // 3ヒット以上指定時の追加交差線
      if (hits > 2) {
        for (let i = 1; i < hits - 1; i++) {
          const lu = (u - (hitFracs[i] - 0.04)) / 0.18;
          if (lu > 0 && lu < 1) {
            const ang = (i % 2 === 0 ? 0 : Math.PI * 0.5) + 0.2 * (i % 3 - 1);
            const r = arm * 0.82;
            fx2DrawBladeLine(
              ctx,
              hitX - Math.cos(ang) * r, hitY - Math.sin(ang) * r,
              hitX + Math.cos(ang) * r, hitY + Math.sin(ang) * r,
              0, lu, 5.5 * scale, fx2GetColor(elem, i), (1 - lu) * bright
            );
          }
        }
      }

      // 交点の大閃光＋ひし形衝撃波
      const cu = (u - crossU) / 0.36;
      if (cu >= 0 && cu <= 1) {
        const a = Math.pow(1 - cu, 1.55) * bright;
        const sc = (0.42 + cu * 0.86) * scale;
        flareEl.setAttribute('opacity', a.toFixed(3));
        flareEl.setAttribute('transform', `translate(${hitX.toFixed(1)},${hitY.toFixed(1)}) rotate(${(45 + cu * 18).toFixed(1)}) scale(${sc.toFixed(3)})`);
        fx2SetBloom(bloom, hitX, hitY, (150 + cu * 60) * scale, a * 0.95);

        // 交点からのひし形パルス
        const dr = (24 + cu * 66) * scale;
        ctx.beginPath();
        ctx.moveTo(hitX, hitY - dr);
        ctx.lineTo(hitX + dr, hitY);
        ctx.lineTo(hitX, hitY + dr);
        ctx.lineTo(hitX - dr, hitY);
        ctx.closePath();
        ctx.strokeStyle = fx2Rgba(pal.core, a * 0.72);
        ctx.lineWidth = Math.max(1, 3.2 * (1 - cu) * scale);
        ctx.stroke();
      } else {
        flareEl.setAttribute('opacity', '0');
        fx2SetBloom(bloom, hitX, hitY, 0, 0);
      }

      pool.stepAndDraw(ctx, dtSec);
    }
  };
}

// 4. thrust: 突き・急所突き・影縫い（敵を貫き後方へ抜ける一直線）
function archThrust(env) {
  const { layerEl, w, h, fromX, fromY, hitX, hitY, elem, pal, scale, bright, hits, hitFracs, maxSparks, rng } = env;
  const { ctx } = fx2CreateCanvas(layerEl, w, h);
  const bloom = fx2CreateBloom(layerEl, pal);
  const ring = fx2CreateRing(layerEl, pal);
  const pool = fx2CreateParticlePool(maxSparks);

  const dx = hitX - fromX;
  const dy = hitY - fromY;
  const baseAng = Math.atan2(dy, dx);
  const dist = Math.hypot(dx, dy) || 120;

  // 各ヒットの突きラインを事前生成
  const thrusts = [];
  for (let i = 0; i < hits; i++) {
    const oy = hits === 1 ? 0 : (rng() - 0.5) * 34 * scale;
    const ang = baseAng + (hits === 1 ? 0 : (rng() - 0.5) * 0.14);
    const startX = hitX - Math.cos(ang) * Math.min(dist * 0.62, 130 * scale);
    const startY = hitY + oy - Math.sin(ang) * Math.min(dist * 0.62, 130 * scale);
    // 敵の後方へ突き抜ける終点
    const exitLen = (78 + 46 * (env.power - 1) / 4) * scale;
    const endX = hitX + Math.cos(ang) * exitLen;
    const endY = hitY + oy + Math.sin(ang) * exitLen;
    thrusts.push({
      t0: Math.max(0, hitFracs[i] - 0.08),
      hitU: hitFracs[i],
      dur: hits === 1 ? 0.54 : 0.24,
      startX, startY, endX, endY, ang, oy,
      pal: fx2GetColor(elem, i),
      fired: false
    });
  }

  return {
    render(u, dtSec) {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';

      const perHit = Math.max(4, Math.floor(maxSparks / Math.max(1, hits)));
      let bestBloom = 0;
      let bestRing = 0;

      for (let i = 0; i < thrusts.length; i++) {
        const th = thrusts[i];
        // 貫通時に後方へ抜ける火花を噴射
        if (!th.fired && u >= th.hitU) {
          th.fired = true;
          for (let k = 0; k < perHit; k++) {
            const spread = (rng() - 0.5) * 0.58;
            const ang = th.ang + spread;
            const spd = (190 + rng() * 320) * scale;
            pool.add({
              x: hitX + Math.cos(th.ang) * 14,
              y: hitY + th.oy + Math.sin(th.ang) * 14,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              drag: 0.93,
              gravity: 40,
              size: (1.8 + rng() * 2.2) * scale,
              color: fx2GetColor(elem, i + k).spark,
              core: fx2GetColor(elem, i + k).core,
              life: 0.20 + rng() * 0.22,
              age: 0,
              alpha: bright
            });
          }
        }

        const lu = (u - th.t0) / th.dur;
        if (lu > 0 && lu < 1) {
          const head = fx2Clamp(lu * 2.2, 0, 1);
          const tail = fx2Clamp((lu - 0.26) * 1.45, 0, 1);
          if (head > tail) {
            const x1 = fx2Lerp(th.startX, th.endX, tail);
            const y1 = fx2Lerp(th.startY, th.endY, tail);
            const x2 = fx2Lerp(th.startX, th.endX, head);
            const y2 = fx2Lerp(th.startY, th.endY, head);
            const fade = Math.pow(1 - lu, 0.7) * bright;

            // 外光ビーム
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.strokeStyle = fx2Rgba(th.pal.glow, fade * 0.68);
            ctx.lineWidth = (11 * scale) * (1 - tail * 0.75);
            ctx.stroke();

            // 鋭い白い貫通芯
            ctx.strokeStyle = fx2Rgba(th.pal.core, fade * 0.98);
            ctx.lineWidth = Math.max(1.2, 3.4 * scale * (1 - tail * 0.8));
            ctx.stroke();

            // 後方へ抜ける光のコーン（貫通直後のみ）
            if (head > 0.55 && lu < 0.72) {
              const coneA = (1 - (lu / 0.72)) * 0.55 * bright;
              const backX = hitX + Math.cos(th.ang) * (76 * scale * head);
              const backY = hitY + th.oy + Math.sin(th.ang) * (76 * scale * head);
              const perpX = -Math.sin(th.ang) * 16 * scale * (1 - lu * 0.6);
              const perpY = Math.cos(th.ang) * 16 * scale * (1 - lu * 0.6);
              ctx.beginPath();
              ctx.moveTo(hitX, hitY + th.oy);
              ctx.lineTo(backX + perpX, backY + perpY);
              ctx.lineTo(backX - perpX, backY - perpY);
              ctx.closePath();
              const cg = ctx.createLinearGradient(hitX, hitY + th.oy, backX, backY);
              cg.addColorStop(0, fx2Rgba(th.pal.core, coneA));
              cg.addColorStop(1, fx2Rgba(th.pal.glow, 0));
              ctx.fillStyle = cg;
              ctx.fill();
            }
          }
        }

        // ヒット点の縦楕円衝撃波＋ブルーム
        const hu = (u - th.hitU) / 0.22;
        if (hu >= 0 && hu < 1) {
          const a = Math.pow(1 - hu, 1.5) * bright;
          if (a > bestBloom) bestBloom = a;
          if (i === thrusts.length - 1) bestRing = hu;
        }
      }

      fx2SetBloom(bloom, hitX, hitY, 118 * scale, bestBloom * 0.9);
      if (bestRing > 0 && bestRing < 1) {
        // 進行方向に垂直な縦長リングで貫通感を演出
        const ra = (1 - bestRing) * 0.82 * bright;
        fx2SetRing(ring, hitX, hitY, (0.28 + bestRing * 0.35) * scale, (0.55 + bestRing * 0.85) * scale, ra);
      } else {
        fx2SetRing(ring, hitX, hitY, 0, 0, 0);
      }

      pool.stepAndDraw(ctx, dtSec);
    }
  };
}

// 5. afterimage: 幻影・残像・分身の斬撃（ずれて遅れて重なる半透明斬撃）
function archAfterimage(env) {
  const { layerEl, w, h, hitX, hitY, elem, pal, scale, bright, hits, hitFracs, maxSparks, rng } = env;
  const { ctx } = fx2CreateCanvas(layerEl, w, h);
  const bloom = fx2CreateBloom(layerEl, pal);
  const pool = fx2CreateParticlePool(maxSparks);

  // powerに応じて残像の枚数が増える（2〜3重）
  const ghostLayers = env.power >= 4 ? 3 : 2;
  const cuts = [];
  for (let i = 0; i < hits; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const rad = (54 + (i % 3) * 7) * scale;
    const startA = dir > 0 ? -2.1 : 1.05;
    const endA = dir > 0 ? 0.65 : -1.75;
    cuts.push({
      t0: Math.max(0, hitFracs[i] - 0.06),
      hitU: hitFracs[i],
      dur: 0.28,
      cx: hitX + (dir > 0 ? -16 : 16) * scale + (rng() - 0.5) * 14,
      cy: hitY + (rng() - 0.5) * 16,
      rad, startA, endA, dir,
      pal: fx2GetColor(elem, i),
      fired: false
    });
  }

  return {
    render(u, dtSec) {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';

      const perHit = Math.max(3, Math.floor(maxSparks / Math.max(1, hits)));
      let bloomA = 0;

      for (let i = 0; i < cuts.length; i++) {
        const c = cuts[i];
        // ヒット時に揺らぎ残像ウィスプを発生
        if (!c.fired && u >= c.hitU) {
          c.fired = true;
          for (let k = 0; k < perHit; k++) {
            const ang = (c.dir > 0 ? 0 : Math.PI) + (rng() - 0.5) * 1.4;
            const spd = (65 + rng() * 145) * scale;
            pool.add({
              kind: 'wisp',
              x: hitX + (rng() - 0.5) * 34 * scale,
              y: hitY + (rng() - 0.5) * 34 * scale,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd * 0.55 - 15,
              angle: ang,
              drag: 0.93,
              gravity: -15,
              size: (7 + rng() * 9) * scale,
              color: fx2GetColor(elem, i + k).glow,
              core: fx2GetColor(elem, i + k).core,
              life: 0.28 + rng() * 0.22,
              age: 0,
              alpha: 0.85 * bright
            });
          }
        }

        // 本体斬撃＋遅れて位置ずれする半透明ゴースト斬撃を重ね描画
        for (let g = ghostLayers; g >= 0; g--) {
          const delay = g * 0.055;
          const lu = (u - (c.t0 + delay)) / (c.dur + g * 0.05);
          if (lu > 0 && lu < 1) {
            const ghostAlpha = g === 0 ? 0.92 : (0.44 / g);
            const fade = lu < 0.65 ? 1 : (1 - (lu - 0.65) / 0.35);
            const offX = -c.dir * g * 13 * scale;
            const offY = (g % 2 === 0 ? -1 : 1) * g * 6 * scale;
            const gPal = g === 0 ? c.pal : fx2GetColor(elem, i + g);
            fx2DrawCrescent(
              ctx,
              c.cx + offX,
              c.cy + offY,
              c.rad * (1 + g * 0.04),
              c.startA,
              c.endA,
              lu,
              (g === 0 ? 15 : 11) * scale,
              gPal,
              ghostAlpha * fade * bright,
              g === 0
            );
          }
        }

        const bu = (u - c.hitU) / 0.14;
        if (bu >= 0 && bu < 1) {
          bloomA = Math.max(bloomA, (1 - bu) * 0.68 * bright);
        }
      }

      fx2SetBloom(bloom, hitX, hitY, 112 * scale, bloomA);
      pool.stepAndDraw(ctx, dtSec);
    }
  };
}

// 6. flurry: 千刃・乱舞（周囲に短い斬り傷連発＋最後に小さなまとめ閃光）
function archFlurry(env) {
  const { layerEl, w, h, hitX, hitY, elem, pal, scale, bright, hits, hitFracs, maxSparks, rng } = env;
  const { ctx } = fx2CreateCanvas(layerEl, w, h);
  const bloom = fx2CreateBloom(layerEl, pal);
  const svg = fx2CreateSvg(layerEl, w, h, `
    <g id="fx2FlurryFin" opacity="0">
      <path d="M0,-32 L4,-4 L32,0 L4,4 L0,32 L-4,4 L-32,0 L-4,-4 Z" fill="${pal.core}"/>
      <circle cx="0" cy="0" r="22" fill="none" stroke="${pal.glow}" stroke-width="2.6"/>
    </g>
  `);
  const finEl = svg.querySelector('#fx2FlurryFin');
  const pool = fx2CreateParticlePool(maxSparks);

  // 敵の周囲に散らばる短い斬り傷を事前配置
  const cuts = [];
  for (let i = 0; i < hits; i++) {
    const theta = rng() * Math.PI * 2;
    const dist = (10 + rng() * 36) * scale;
    const cx = hitX + Math.cos(theta) * dist;
    const cy = hitY + Math.sin(theta) * dist * 0.85;
    const ang = rng() * Math.PI * 2;
    const half = (22 + rng() * 18) * scale;
    cuts.push({
      t0: Math.max(0, hitFracs[i] - 0.03),
      hitU: hitFracs[i],
      dur: 0.135,
      x1: cx - Math.cos(ang) * half,
      y1: cy - Math.sin(ang) * half,
      x2: cx + Math.cos(ang) * half,
      y2: cy + Math.sin(ang) * half,
      cx, cy, ang,
      pal: fx2GetColor(elem, i),
      fired: false
    });
  }
  const finU = Math.min(0.84, hitFracs[hits - 1] + 0.04);
  let finFired = false;

  return {
    render(u, dtSec) {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';

      const perHit = Math.max(2, Math.floor((maxSparks - 10) / Math.max(1, hits)));
      let bloomA = 0;

      for (let i = 0; i < cuts.length; i++) {
        const c = cuts[i];
        if (!c.fired && u >= c.hitU) {
          c.fired = true;
          for (let k = 0; k < perHit; k++) {
            const ang = c.ang + (rng() - 0.5) * 1.5;
            const spd = (90 + rng() * 185) * scale;
            pool.add({
              x: c.cx,
              y: c.cy,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              drag: 0.90,
              gravity: 90,
              size: (1.5 + rng() * 1.8) * scale,
              color: fx2GetColor(elem, i + k).spark,
              core: fx2GetColor(elem, i + k).core,
              life: 0.15 + rng() * 0.16,
              age: 0,
              alpha: bright
            });
          }
        }
        const lu = (u - c.t0) / c.dur;
        if (lu > 0 && lu < 1) {
          fx2DrawBladeLine(ctx, c.x1, c.y1, c.x2, c.y2, 5 * scale, lu, 4.4 * scale, c.pal, (1 - lu * 0.25) * bright);
        }
      }

      // 最後の小さなまとめ閃光＋仕上げ火花
      if (!finFired && u >= finU) {
        finFired = true;
        const finSparks = Math.min(8, Math.max(4, env.power * 2 - 2));
        for (let k = 0; k < finSparks; k++) {
          const ang = (k / finSparks) * Math.PI * 2 + rng() * 0.35;
          const spd = (120 + rng() * 140) * scale;
          const fPal = fx2GetColor(elem, k);
          pool.add({
            x: hitX,
            y: hitY,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            drag: 0.90,
            gravity: 60,
            size: (2.0 + rng() * 1.6) * scale,
            color: fPal.spark,
            core: fPal.core,
            life: 0.18 + rng() * 0.14,
            age: 0,
            alpha: bright
          });
        }
      }
      const fu = (u - finU) / 0.24;
      if (fu >= 0 && fu <= 1) {
        const a = Math.pow(1 - fu, 1.6) * bright;
        const sc = (0.45 + fu * 0.72) * scale;
        finEl.setAttribute('opacity', a.toFixed(3));
        finEl.setAttribute('transform', `translate(${hitX.toFixed(1)},${hitY.toFixed(1)}) rotate(${(fu * 35).toFixed(1)}) scale(${sc.toFixed(3)})`);
        bloomA = a * 0.85;
      } else {
        finEl.setAttribute('opacity', '0');
      }

      fx2SetBloom(bloom, hitX, hitY, 110 * scale, bloomA);
      pool.stepAndDraw(ctx, dtSec);
    }
  };
}

// 7. smash: 鎚の叩きつけ（上から強打・横楕円衝撃波・ひび割れ線・土ぼこり）
function archSmash(env) {
  const { layerEl, w, h, hitX, hitY, elem, pal, scale, bright, hits, hitFracs, maxSparks, rng } = env;
  const { ctx } = fx2CreateCanvas(layerEl, w, h);
  const bloom = fx2CreateBloom(layerEl, pal);
  const ring = fx2CreateRing(layerEl, pal);
  const pool = fx2CreateParticlePool(maxSparks);

  const groundY = hitY + 34;
  const fired = new Array(hits).fill(false);

  // 地面に走るひび割れ線（放射状の折れ線）を事前生成
  const crackCount = 4 + env.power; // power 1:5本 〜 power 5:9本
  const cracks = [];
  for (let i = 0; i < crackCount; i++) {
    const ang = (i / crackCount) * Math.PI * 2 + (rng() - 0.5) * 0.35;
    const totalLen = (36 + rng() * 48) * scale;
    const pts = [[hitX, groundY]];
    let px = hitX;
    let py = groundY;
    for (let s = 1; s <= 3; s++) {
      const segLen = totalLen / 3;
      const jit = (rng() - 0.5) * 0.45;
      // 横長の地面遠近（Y方向を0.34倍に圧縮）
      px += Math.cos(ang + jit) * segLen;
      py += Math.sin(ang + jit) * segLen * 0.34;
      pts.push([px, py]);
    }
    cracks.push(pts);
  }

  return {
    render(u, dtSec) {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';

      const perHit = Math.max(6, Math.floor(maxSparks / Math.max(1, hits)));
      let activeSlamU = -1;

      for (let i = 0; i < hits; i++) {
        const hu = hitFracs[i];
        // 上からの叩きつけ軌跡（ヒット直前）
        const dropStart = Math.max(0, hu - 0.16);
        if (u >= dropStart && u <= hu + 0.08) {
          const du = fx2Clamp((u - dropStart) / 0.18, 0, 1);
          const topY = groundY - 125 * scale;
          const curY = fx2Lerp(topY, groundY, Math.pow(du, 2.2));
          const tailY = fx2Lerp(topY, groundY, Math.max(0, du - 0.45));
          const fade = u > hu ? Math.max(0, 1 - (u - hu) / 0.08) : 1;
          const g = ctx.createLinearGradient(hitX, tailY, hitX, curY);
          g.addColorStop(0, fx2Rgba(pal.glow, 0));
          g.addColorStop(0.75, fx2Rgba(pal.glow, 0.72 * fade * bright));
          g.addColorStop(1, fx2Rgba(pal.core, 0.95 * fade * bright));
          ctx.fillStyle = g;
          const bw = 22 * scale;
          ctx.beginPath();
          ctx.moveTo(hitX - bw * 0.45, tailY);
          ctx.lineTo(hitX + bw * 0.45, tailY);
          ctx.lineTo(hitX + bw, curY);
          ctx.lineTo(hitX - bw, curY);
          ctx.closePath();
          ctx.fill();
        }

        // 着弾時の土ぼこり＋火花噴出
        if (!fired[i] && u >= hu) {
          fired[i] = true;
          const spPal = fx2GetColor(elem, i);
          for (let k = 0; k < perHit; k++) {
            const isDust = k % 2 === 0;
            const ang = -Math.PI * (0.1 + rng() * 0.8);
            const spd = (isDust ? (55 + rng() * 120) : (120 + rng() * 230)) * scale;
            pool.add({
              kind: isDust ? 'dust' : 'spark',
              x: hitX + (rng() - 0.5) * 34 * scale,
              y: groundY + (rng() - 0.5) * 8,
              vx: Math.cos(ang) * spd * (isDust ? 1.25 : 1),
              vy: Math.sin(ang) * spd * (isDust ? 0.55 : 0.95),
              drag: isDust ? 0.91 : 0.93,
              gravity: isDust ? 45 : 320,
              size: (isDust ? (10 + rng() * 14) : (2.4 + rng() * 2.6)) * scale,
              color: isDust ? fx2GetColor(elem, i + k).glow : fx2GetColor(elem, i + k).spark,
              core: fx2GetColor(elem, i + k).core,
              life: (isDust ? 0.34 : 0.26) + rng() * 0.22,
              age: 0,
              alpha: bright
            });
          }
        }

        if (u >= hu) {
          const su = (u - hu) / (1 - hu);
          if (su >= 0 && su <= 1) activeSlamU = su;
        }
      }

      // 着弾後の横楕円衝撃波と地面ひび割れ線
      if (activeSlamU >= 0) {
        const waveU = fx2Clamp(activeSlamU / 0.55, 0, 1);
        const waveA = Math.pow(1 - waveU, 1.45) * bright;

        // DOM横長楕円リング（幅広・縦潰れ）
        fx2SetRing(ring, hitX, groundY, (0.45 + waveU * 1.45) * scale, (0.15 + waveU * 0.42) * scale, waveA * 0.92);

        // 2重目の横楕円衝撃波（Canvas描画）
        if (waveU < 0.95) {
          ctx.beginPath();
          ctx.ellipse(hitX, groundY, (24 + waveU * 92) * scale, (8 + waveU * 28) * scale, 0, 0, Math.PI * 2);
          ctx.strokeStyle = fx2Rgba(pal.spark, waveA * 0.72);
          ctx.lineWidth = Math.max(1.2, 4.5 * (1 - waveU) * scale);
          ctx.stroke();
        }

        // 地面のひび割れ線（着弾直後に広がり後半で消える）
        const crackGrow = fx2Clamp(activeSlamU * 4.5, 0, 1);
        const crackFade = activeSlamU < 0.45 ? 1 : Math.max(0, 1 - (activeSlamU - 0.45) / 0.52);
        if (crackFade > 0.01) {
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          for (let c = 0; c < cracks.length; c++) {
            const pts = cracks[c];
            ctx.beginPath();
            ctx.moveTo(pts[0][0], pts[0][1]);
            for (let s = 1; s < pts.length; s++) {
              const segProg = fx2Clamp(crackGrow * 3 - (s - 1), 0, 1);
              if (segProg <= 0) break;
              const nx = fx2Lerp(pts[s - 1][0], pts[s][0], segProg);
              const ny = fx2Lerp(pts[s - 1][1], pts[s][1], segProg);
              ctx.lineTo(nx, ny);
            }
            ctx.strokeStyle = fx2Rgba(pal.glow, crackFade * 0.85 * bright);
            ctx.lineWidth = 3.6 * scale;
            ctx.stroke();
            ctx.strokeStyle = fx2Rgba(pal.core, crackFade * 0.95 * bright);
            ctx.lineWidth = 1.4 * scale;
            ctx.stroke();
          }
        }

        // 着弾中心ブルーム
        const bloomU = fx2Clamp(activeSlamU / 0.34, 0, 1);
        fx2SetBloom(bloom, hitX, groundY - 8, (145 + bloomU * 50) * scale, Math.pow(1 - bloomU, 1.6) * bright);
      } else {
        fx2SetRing(ring, hitX, groundY, 0, 0, 0);
        fx2SetBloom(bloom, hitX, groundY, 0, 0);
      }

      pool.stepAndDraw(ctx, dtSec);
    }
  };
}

// 8. shield_bash: 盾で殴る・盾の光（盾形の光が前へ押し出され波紋が広がる）
function archShieldBash(env) {
  const { layerEl, w, h, fromX, hitX, hitY, elem, pal, scale, bright, hits, hitFracs, maxSparks, rng } = env;
  const { ctx } = fx2CreateCanvas(layerEl, w, h);
  const bloom = fx2CreateBloom(layerEl, pal);
  // 盾シルエットのSVG（パレット色のみ使用）
  const svg = fx2CreateSvg(layerEl, w, h, `
    <g id="fx2Shield" opacity="0">
      <path d="M0,-34 L25,-22 L22,8 C19,22 10,31 0,37 C-10,31 -19,22 -22,8 L-25,-22 Z"
            fill="${fx2Rgba(pal.glow, 0.38)}" stroke="${pal.core}" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M0,-25 L17,-16 L15,5 C13,15 7,22 0,27 C-7,22 -13,15 -15,5 L-17,-16 Z"
            fill="none" stroke="${pal.spark}" stroke-width="1.8" opacity="0.9"/>
      <path d="M0,-22 L0,22 M-14,-4 L14,-4" stroke="${pal.core}" stroke-width="2.2" stroke-linecap="round" opacity="0.88"/>
    </g>
  `);
  const shieldEl = svg.querySelector('#fx2Shield');
  const pool = fx2CreateParticlePool(maxSparks);
  const fired = new Array(hits).fill(false);

  const pushStartX = fx2Lerp(fromX, hitX, 0.32);
  const firstHitU = hitFracs[0];

  return {
    render(u, dtSec) {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';

      // 盾の前進モーション（押し出し→命中停止→跳ね返り消滅）
      const shieldEndU = Math.min(0.88, hitFracs[hits - 1] + 0.24);
      if (u <= shieldEndU) {
        let sx = hitX;
        let sa = 1;
        let sc = scale;
        if (u < firstHitU) {
          const pu = u / Math.max(0.01, firstHitU);
          const eased = 1 - Math.pow(1 - pu, 2.4);
          sx = fx2Lerp(pushStartX, hitX - 8 * scale, eased);
          sa = Math.min(1, pu * 2.5) * bright;
          sc = scale * (0.78 + eased * 0.28);

          // 押し出し時のスピード線
          ctx.lineCap = 'round';
          for (let l = -1; l <= 1; l++) {
            const ly = hitY + l * 18 * scale;
            ctx.beginPath();
            ctx.moveTo(sx - 56 * scale, ly);
            ctx.lineTo(sx - 18 * scale, ly);
            ctx.strokeStyle = fx2Rgba(pal.glow, sa * 0.52);
            ctx.lineWidth = 2.4 * scale;
            ctx.stroke();
          }
        } else {
          const ru = (u - firstHitU) / Math.max(0.05, shieldEndU - firstHitU);
          sx = hitX - 8 * scale - Math.sin(ru * Math.PI) * 10 * scale;
          sa = Math.pow(1 - ru, 1.35) * bright;
          sc = scale * (1.06 + ru * 0.14);
        }
        shieldEl.setAttribute('opacity', sa.toFixed(3));
        shieldEl.setAttribute('transform', `translate(${sx.toFixed(1)},${hitY.toFixed(1)}) scale(${sc.toFixed(3)})`);
      } else {
        shieldEl.setAttribute('opacity', '0');
      }

      // 各ヒットで波紋（2重リング）と弾き飛ばし火花を発生
      const perHit = Math.max(4, Math.floor(maxSparks / Math.max(1, hits)));
      let bloomA = 0;

      for (let i = 0; i < hits; i++) {
        const hu = hitFracs[i];
        const spPal = fx2GetColor(elem, i);
        if (!fired[i] && u >= hu) {
          fired[i] = true;
          for (let k = 0; k < perHit; k++) {
            const ang = (rng() - 0.5) * 2.2;
            const spd = (110 + rng() * 210) * scale;
            pool.add({
              x: hitX,
              y: hitY + (rng() - 0.5) * 28 * scale,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              drag: 0.91,
              gravity: 70,
              size: (2.0 + rng() * 2.2) * scale,
              color: fx2GetColor(elem, i + k).spark,
              core: fx2GetColor(elem, i + k).core,
              life: 0.22 + rng() * 0.20,
              age: 0,
              alpha: bright
            });
          }
        }

        // 命中波紋（2重に広がる同心円）
        const wu = (u - hu) / 0.42;
        if (wu >= 0 && wu <= 1) {
          const wa = Math.pow(1 - wu, 1.45) * bright;
          bloomA = Math.max(bloomA, Math.pow(1 - Math.min(1, wu * 1.8), 1.5) * bright * 0.9);
          for (let rIdx = 0; rIdx < 2; rIdx++) {
            const rw = wu - rIdx * 0.14;
            if (rw > 0 && rw < 1) {
              const rad = (18 + rw * 72) * scale;
              ctx.beginPath();
              ctx.arc(hitX, hitY, rad, 0, Math.PI * 2);
              ctx.strokeStyle = fx2Rgba(rIdx === 0 ? spPal.core : spPal.glow, (1 - rw) * 0.85 * bright);
              ctx.lineWidth = Math.max(1.2, (rIdx === 0 ? 3.8 : 2.6) * (1 - rw) * scale);
              ctx.stroke();
            }
          }
        }
      }

      fx2SetBloom(bloom, hitX, hitY, 128 * scale, bloomA);
      pool.stepAndDraw(ctx, dtSec);
    }
  };
}

// 9. poison_cut: 毒の刃・痺れの刃（細い斬撃のあと泡または痺れ火花が残る）
function archPoisonCut(env) {
  const { layerEl, w, h, hitX, hitY, elem, pal, scale, bright, hits, hitFracs, maxSparks, rng } = env;
  const { ctx } = fx2CreateCanvas(layerEl, w, h);
  const bloom = fx2CreateBloom(layerEl, pal);
  const pool = fx2CreateParticlePool(maxSparks);

  // 毒・自然・闇・氷系は上昇する泡、雷・金などその他は痺れ火花（色はすべてFX2_PALETTEから取得）
  const isBubbleStyle = elem === 'poison' || elem === 'nature' || elem === 'dark' || elem === 'ice';
  const cuts = [];
  for (let i = 0; i < hits; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const ang = dir * (0.55 + (rng() - 0.5) * 0.4);
    const half = (44 + rng() * 14) * scale;
    const oy = (rng() - 0.5) * 24 * scale;
    cuts.push({
      t0: Math.max(0, hitFracs[i] - 0.045),
      hitU: hitFracs[i],
      dur: 0.18,
      x1: hitX - Math.cos(ang) * half * dir,
      y1: hitY + oy - Math.sin(ang) * half * dir,
      x2: hitX + Math.cos(ang) * half * dir,
      y2: hitY + oy + Math.sin(ang) * half * dir,
      curve: 12 * dir * scale,
      pal: fx2GetColor(elem, i),
      fired: false
    });
  }

  // 後半に少しずつ追加で泡・痺れ火花を湧かせるスケジュール
  const lingerCount = Math.min(18, Math.floor(maxSparks * 0.42));
  const lingerSpawned = new Array(lingerCount).fill(false);

  return {
    render(u, dtSec) {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';

      const perHit = Math.max(3, Math.floor((maxSparks - lingerCount) / Math.max(1, hits)));
      let bloomA = 0;

      for (let i = 0; i < cuts.length; i++) {
        const c = cuts[i];
        // 斬撃命中時の初期しぶき／火花
        if (!c.fired && u >= c.hitU) {
          c.fired = true;
          for (let k = 0; k < perHit; k++) {
            if (isBubbleStyle) {
              pool.add({
                kind: 'bubble',
                x: hitX + (rng() - 0.5) * 44 * scale,
                y: hitY + (rng() - 0.5) * 38 * scale,
                vx: (rng() - 0.5) * 28,
                vy: -(28 + rng() * 52) * scale,
                drag: 0.96,
                gravity: -18,
                size: (3.2 + rng() * 4.8) * scale,
                color: c.pal.spark,
                core: c.pal.core,
                phase: rng() * Math.PI * 2,
                life: 0.30 + rng() * 0.24,
                age: 0,
                fadeIn: true,
                alpha: bright
              });
            } else {
              pool.add({
                kind: 'zap',
                x: hitX + (rng() - 0.5) * 46 * scale,
                y: hitY + (rng() - 0.5) * 44 * scale,
                vx: (rng() - 0.5) * 42,
                vy: (rng() - 0.5) * 42,
                angle: rng() * Math.PI * 2,
                drag: 0.90,
                gravity: 0,
                size: (9 + rng() * 11) * scale,
                color: c.pal.glow,
                core: c.pal.core,
                phase: rng() * Math.PI * 2,
                life: 0.22 + rng() * 0.22,
                age: 0,
                alpha: bright
              });
            }
          }
        }

        // 細い鋭利な斬撃線
        const lu = (u - c.t0) / c.dur;
        if (lu > 0 && lu < 1) {
          fx2DrawBladeLine(ctx, c.x1, c.y1, c.x2, c.y2, c.curve, lu, 3.6 * scale, c.pal, (1 - lu * 0.2) * bright);
        }

        const bu = (u - c.hitU) / 0.14;
        if (bu >= 0 && bu < 1) {
          bloomA = Math.max(bloomA, (1 - bu) * 0.72 * bright);
        }
      }

      // 斬撃後に敵の周囲へ残留する泡・痺れ火花（0.24〜0.78で発生）
      for (let m = 0; m < lingerCount; m++) {
        const triggerU = 0.24 + (m / Math.max(1, lingerCount)) * 0.52;
        if (!lingerSpawned[m] && u >= triggerU) {
          lingerSpawned[m] = true;
          const lPal = fx2GetColor(elem, m);
          if (isBubbleStyle) {
            pool.add({
              kind: 'bubble',
              x: hitX + (rng() - 0.5) * 52 * scale,
              y: hitY + 14 * scale + (rng() - 0.5) * 32 * scale,
              vx: (rng() - 0.5) * 18,
              vy: -(34 + rng() * 48) * scale,
              drag: 0.97,
              gravity: -16,
              size: (3.0 + rng() * 5.2) * scale,
              color: lPal.spark,
              core: lPal.core,
              phase: rng() * Math.PI * 2,
              life: 0.22 + rng() * 0.18,
              age: 0,
              fadeIn: true,
              alpha: bright * 0.95
            });
          } else {
            pool.add({
              kind: 'zap',
              x: hitX + (rng() - 0.5) * 54 * scale,
              y: hitY + (rng() - 0.5) * 50 * scale,
              vx: (rng() - 0.5) * 28,
              vy: (rng() - 0.5) * 28,
              angle: rng() * Math.PI * 2,
              drag: 0.88,
              gravity: 0,
              size: (8 + rng() * 12) * scale,
              color: lPal.glow,
              core: lPal.core,
              phase: rng() * Math.PI * 2,
              life: 0.16 + rng() * 0.16,
              age: 0,
              alpha: bright * 0.95
            });
          }
        }
      }

      fx2SetBloom(bloom, hitX, hitY, 96 * scale, bloomA);
      pool.stepAndDraw(ctx, dtSec);
    }
  };
}

// 型名から実装関数を引くディスパッチ表
const FX2_HANDLERS = {
  slash: archSlash,
  slash_multi: archSlashMulti,
  slash_cross: archSlashCross,
  thrust: archThrust,
  afterimage: archAfterimage,
  flurry: archFlurry,
  smash: archSmash,
  shield_bash: archShieldBash,
  poison_cut: archPoisonCut
};

/**
 * 全スキル共通の再生API
 * 敵の白発光・揺れはこの関数内では行わず、hitTimes と heavy を返す。
 */
function playFx2(layerEl, enemyEl, playerEl, opts) {
  const o = opts || {};
  const arch = FX2_ARCH[o.arch] ? o.arch : 'slash';
  const cfg = FX2_ARCH[arch];
  const elem = FX2_PALETTE[o.elem] ? o.elem : 'gold';
  const power = fx2Clamp(Math.round(o.power || 1), 1, 5);
  const hits = fx2Clamp(Math.round(o.hits || cfg.defaultHits || 1), 1, FX2_LIMITS.maxHits);
  const speed = Math.max(0.1, Number(o.speed) || 1);

  // reduced-motion判定（OS設定またはopts指定）
  const sysReduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reducedMotion = Boolean(o.reducedMotion || sysReduced);

  // 連打対応：前の演出を即座に消去
  stopFx2(layerEl);

  // レイヤー寸法とデフォルト座標（左25%縦44% / 右75%縦44%）
  const rect = layerEl ? layerEl.getBoundingClientRect() : { width: 640, height: 360 };
  const w = Math.max(1, rect.width || 640);
  const h = Math.max(1, rect.height || 360);
  const coords = o.coords || {};
  const fromX = typeof coords.fromX === 'number' ? coords.fromX : w * 0.25;
  const fromY = typeof coords.fromY === 'number' ? coords.fromY : h * 0.44;
  const hitX  = typeof coords.hitX  === 'number' ? coords.hitX  : w * 0.75;
  const hitY  = typeof coords.hitY  === 'number' ? coords.hitY  : h * 0.44;

  // power（1〜5）に応じた長さ・大きさ・明るさ・粒数
  const pNorm = (power - 1) / 4;
  const baseMs = reducedMotion ? 240 : Math.round(fx2Lerp(cfg.durationMs[0], cfg.durationMs[1], pNorm));
  // 速度2x/4xは1/2・1/4（最短150ms）、スロー0.25xは4倍
  const totalMs = Math.max(FX2_LIMITS.minDurationMs, Math.round(baseMs / speed));
  const scale = fx2Lerp(cfg.scaleRange[0], cfg.scaleRange[1], pNorm);
  const bright = fx2Lerp(0.66, 1.0, pNorm);
  const maxSparks = reducedMotion ? 0 : Math.min(FX2_LIMITS.maxParticles, Math.round(fx2Lerp(cfg.maxSparks[0], cfg.maxSparks[1], pNorm)));

  // ヒット時刻（ms）と正規化時刻（0..1）
  const hitTimes = fx2ComputeHitTimes(arch, totalMs, hits, cfg.hitRange);
  const hitFracs = hitTimes.map(ms => fx2Clamp(ms / totalMs, 0.01, 0.96));
  const heavy = !reducedMotion && cfg.heavyMinPower !== null && power >= cfg.heavyMinPower;

  // 計測リセット
  fx2Metrics.peakDom = 0;
  fx2Metrics.peakParticles = 0;

  if (!layerEl) {
    return { totalMs, hitTimes, heavy };
  }

  const pal = fx2GetColor(elem, 0);
  const env = {
    layerEl, w, h, fromX, fromY, hitX, hitY,
    arch, elem, pal, power, hits, hitFracs,
    scale, bright, maxSparks, totalMs,
    rng: fx2MakeRng((Date.now() & 0xfffffff) ^ (hits * 997) ^ (power * 31))
  };

  // 型ハンドラを初期化
  const handler = reducedMotion ? archReducedMotion : (FX2_HANDLERS[arch] || archSlash);
  const instance = handler(env);

  // レイヤー直下DOM要素数の確認（上限10を保証）
  fx2Metrics.peakDom = layerEl.children.length;

  const state = { cancelled: false, rafId: 0 };
  fx2StateMap.set(layerEl, state);

  let startTime = 0;
  let lastTime = 0;

  function frame(now) {
    if (state.cancelled) return;
    if (!startTime) {
      startTime = now;
      lastTime = now;
    }
    const elapsed = now - startTime;
    const dtSec = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000)) * speed;
    lastTime = now;

    if (elapsed >= totalMs) {
      // 演出終了時に追加した全要素を消去
      stopFx2(layerEl);
      return;
    }

    const u = fx2Clamp(elapsed / totalMs, 0, 1);
    instance.render(u, dtSec);
    if (layerEl.children.length > fx2Metrics.peakDom) {
      fx2Metrics.peakDom = layerEl.children.length;
    }
    state.rafId = requestAnimationFrame(frame);
  }

  state.rafId = requestAnimationFrame(frame);
  return { totalMs, hitTimes, heavy };
}

return { play: playFx2, stop: stopFx2, ARCH: FX2_ARCH };
})();

const FXB = (() => {
const FX2_PALETTE = {
  gold:    { label: '金',   core: '#fffbe6', glow: '#f59e0b', particle: '#fde68a' },
  fire:    { label: '炎',   core: '#fff7d6', glow: '#ff5a1f', particle: '#ffb347' },
  ice:     { label: '氷',   core: '#f0fbff', glow: '#38bdf8', particle: '#bae6fd' },
  thunder: { label: '雷',   core: '#fffff0', glow: '#facc15', particle: '#7dd3fc' },
  wind:    { label: '風',   core: '#ecfdf5', glow: '#34d399', particle: '#a7f3d0' },
  holy:    { label: '聖',   core: '#ffffff', glow: '#fde047', particle: '#fef9c3' },
  dark:    { label: '闇',   core: '#140826', glow: '#a855f7', particle: '#d8b4fe', isDark: true },
  arcane:  { label: '魔力', core: '#f5f3ff', glow: '#8b5cf6', particle: '#c4b5fd' },
  poison:  { label: '毒',   core: '#f7fee7', glow: '#84cc16', particle: '#bef264' },
  rainbow: { label: '虹',   core: '#ffffff', glow: '#f472b6', particle: '#38bdf8', isRainbow: true,
             stops: ['#f87171', '#fbbf24', '#34d399', '#38bdf8', '#a78bfa', '#f472b6'] },
  earth:   { label: '土',   core: '#fef3c7', glow: '#d97706', particle: '#fbbf24' },
  nature:  { label: '自然', core: '#f0fdf4', glow: '#22c55e', particle: '#86efac' },
};

// 共通の安全上限値
const FX2_LIMITS = {
  maxDom: 10,         // レイヤー直下に追加できる最大DOM数
  maxParticles: 60,   // Canvas上で同時に存在できる最大粒数
  minFastMs: 150,     // 2x / 4x 再生時の最短演出時間(ms)
  maxDpr: 2,          // 古いスマホ向けにDPRを2で頭打ち
};

// ============================================================================
// 2. 共通ユーティリティ・セッション管理
// ============================================================================
const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
const lerp  = (a, b, t) => a + (b - a) * t;
const rand  = (min, max) => min + Math.random() * (max - min);
const easeOutCubic   = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeInCubic    = (t) => Math.pow(clamp(t, 0, 1), 3);
const easeOutQuad    = (t) => 1 - (1 - clamp(t, 0, 1)) * (1 - clamp(t, 0, 1));
const easeInOutQuad  = (t) => { const x = clamp(t, 0, 1); return x < 0.5 ? 2*x*x : 1 - Math.pow(-2*x + 2, 2)/2; };

// パレットから色を取得（虹属性は時間・番号で色を循環）
function pickGlow(pal, seed) {
  if (pal.isRainbow && pal.stops) {
    return pal.stops[Math.abs(Math.floor(seed)) % pal.stops.length];
  }
  return pal.glow;
}
function pickParticle(pal, seed) {
  if (pal.isRainbow && pal.stops) {
    return pal.stops[Math.abs(Math.floor(seed + 2)) % pal.stops.length];
  }
  return pal.particle;
}

// 強さ 1〜5 を演出スケールへ変換
function calcPowerMetrics(power) {
  const p = (clamp(power, 1, 5) - 1) / 4; // 0.0 〜 1.0
  return {
    power: clamp(power, 1, 5),
    t: p,
    scale: 0.62 + p * 0.78,         // 大きさ倍率 (0.62x 〜 1.40x)
    bright: 0.66 + p * 0.44,        // 明るさ倍率 (0.66 〜 1.10)
    partRatio: 0.25 + p * 0.75,     // 粒数の密度比率 (0.25 〜 1.00)
    lineW: 0.7 + p * 0.85,          // 線の太さ倍率
  };
}

// 座標を計算（coords未指定時は味方25%/44%、敵75%/44%を使用）
function resolveCoords(layerEl, opts) {
  const rect = layerEl.getBoundingClientRect();
  const w = Math.max(1, rect.width || layerEl.clientWidth || 640);
  const h = Math.max(1, rect.height || layerEl.clientHeight || 360);
  const c = opts && opts.coords ? opts.coords : null;
  return {
    w, h,
    fromX: c && typeof c.fromX === 'number' ? c.fromX : w * 0.25,
    fromY: c && typeof c.fromY === 'number' ? c.fromY : h * 0.44,
    hitX:  c && typeof c.hitX  === 'number' ? c.hitX  : w * 0.75,
    hitY:  c && typeof c.hitY  === 'number' ? c.hitY  : h * 0.44,
  };
}

// ヒット時刻配列を生成（均等間隔＋指定範囲内）
function buildHitTimes(hits, startRatio, endRatio, totalMs) {
  const list = [];
  if (hits <= 1) {
    list.push(Math.round(totalMs * startRatio));
    return list;
  }
  for (let i = 0; i < hits; i++) {
    const r = lerp(startRatio, endRatio, i / (hits - 1));
    list.push(Math.round(totalMs * r));
  }
  return list;
}

// 進行中の演出を即座に停止・全要素削除
function stopFx2(layerEl) {
  if (!layerEl) return;
  const st = layerEl.__fx2State;
  if (st) {
    st.cancelled = true;
    if (st.rafId) cancelAnimationFrame(st.rafId);
    st.rafId = 0;
  }
  while (layerEl.firstChild) {
    layerEl.removeChild(layerEl.firstChild);
  }
  if (layerEl.__fx2Stats) {
    layerEl.__fx2Stats.liveDom = 0;
    layerEl.__fx2Stats.liveParticles = 0;
  }
}

// Canvas描画・パーティクル管理・DOM上限チェックを担うセッションを生成
function createFxSession(layerEl, coords, pal, pm, totalMs) {
  const dpr = Math.min(window.devicePixelRatio || 1, FX2_LIMITS.maxDpr);
  const canvas = document.createElement('canvas');
  canvas.className = 'fxb-canvas';
  canvas.width = Math.round(coords.w * dpr);
  canvas.height = Math.round(coords.h * dpr);
  layerEl.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const particles = [];
  let domPeak = layerEl.children.length;
  let partPeak = 0;

  const session = {
    layerEl,
    canvas,
    ctx,
    coords,
    pal,
    pm,
    totalMs,
    particles,
    tints: [],
    cancelled: false,
    rafId: 0,

    // 画面全体フラッシュ用divを追加（DOM上限10を厳守）
    addScreenTint(color) {
      if (layerEl.children.length >= FX2_LIMITS.maxDom) return null;
      const div = document.createElement('div');
      div.className = 'fxb-tint';
      div.style.background = color;
      layerEl.appendChild(div);
      domPeak = Math.max(domPeak, layerEl.children.length);
      this.tints.push(div);
      return div;
    },

    // 粒を1個追加（同時最大60個を厳守）
    spawnParticle(p) {
      if (particles.length >= FX2_LIMITS.maxParticles) return;
      particles.push({
        x: p.x, y: p.y,
        vx: p.vx || 0, vy: p.vy || 0,
        ax: p.ax || 0, ay: p.ay || 0,
        drag: p.drag !== undefined ? p.drag : 0.94,
        size: p.size || 3,
        color: p.color || pal.particle,
        core: p.core || null,
        life: 0,
        maxLife: Math.max(40, p.maxLife || 260),
        shape: p.shape || 'dot', // dot | spark | shard | star | orb
        rot: p.rot || 0,
        vrot: p.vrot || 0,
        targetX: p.targetX,
        targetY: p.targetY,
        homing: p.homing || 0,
      });
      if (particles.length > partPeak) partPeak = particles.length;
    },

    // 放射状に粒をまとめて放出
    burstParticles(x, y, count, opts = {}) {
      const n = Math.max(1, Math.round(count));
      for (let i = 0; i < n; i++) {
        if (particles.length >= FX2_LIMITS.maxParticles) break;
        const ang = opts.angle !== undefined
          ? opts.angle + rand(-(opts.spread || 0.5), (opts.spread || 0.5))
          : rand(0, Math.PI * 2);
        const spd = rand(opts.minSpd || 70, opts.maxSpd || 240) * pm.scale;
        this.spawnParticle({
          x: x + rand(-(opts.jitter || 4), (opts.jitter || 4)),
          y: y + rand(-(opts.jitter || 4), (opts.jitter || 4)),
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          ay: opts.gravity || 0,
          drag: opts.drag !== undefined ? opts.drag : 0.92,
          size: rand(opts.minSize || 2, opts.maxSize || 5) * (0.75 + pm.t * 0.45),
          color: opts.color || pickParticle(pal, i),
          core: opts.core || pal.core,
          maxLife: rand(opts.minLife || 140, opts.maxLife || 320),
          shape: opts.shape || 'spark',
          rot: ang,
          vrot: rand(-8, 8),
        });
      }
    },

    // パーティクルを更新して描画（lighter加算で発光）
    stepAndDrawParticles(dtMs) {
      const dt = Math.min(0.05, dtMs / 1000);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dtMs;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        const ratio = p.life / p.maxLife;
        const alpha = (1 - ratio) * clamp(pm.bright, 0.5, 1.0);

        // 吸収系などのホーミング制御
        if (p.homing > 0 && p.targetX !== undefined) {
          const dx = p.targetX - p.x;
          const dy = p.targetY - p.y;
          p.vx += dx * p.homing * dt;
          p.vy += dy * p.homing * dt;
        }
        const damp = Math.pow(p.drag, dt * 60);
        p.vx = (p.vx + p.ax * dt) * damp;
        p.vy = (p.vy + p.ay * dt) * damp;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;

        ctx.save();
        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.translate(p.x, p.y);
        if (p.shape === 'spark') {
          const ang = Math.atan2(p.vy, p.vx);
          const len = clamp(Math.hypot(p.vx, p.vy) * 0.045, p.size * 1.4, p.size * 5.2);
          ctx.rotate(ang);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1.2, p.size * 0.55);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-len, 0);
          ctx.lineTo(len * 0.4, 0);
          ctx.stroke();
        } else if (p.shape === 'shard') {
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(0, -p.size * 1.6);
          ctx.lineTo(p.size * 0.7, 0);
          ctx.lineTo(0, p.size * 1.2);
          ctx.lineTo(-p.size * 0.7, 0);
          ctx.closePath();
          ctx.fill();
        } else if (p.shape === 'star') {
          ctx.rotate(p.rot);
          drawStarPath(ctx, 0, 0, p.size * 1.4, p.size * 0.5, 4);
          ctx.fillStyle = p.color;
          ctx.fill();
        } else if (p.shape === 'orb') {
          const r = p.size * (1.2 - ratio * 0.4);
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.4);
          g.addColorStop(0, p.core || '#fff');
          g.addColorStop(0.4, p.color);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, r * 2.4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(0.8, p.size * (1 - ratio * 0.5)), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();

      // リアルタイム統計を更新
      layerEl.__fx2Stats = {
        liveDom: layerEl.children.length,
        peakDom: Math.max(domPeak, layerEl.children.length),
        liveParticles: particles.length,
        peakParticles: partPeak,
      };
    },
  };

  layerEl.__fx2Stats = {
    liveDom: layerEl.children.length,
    peakDom: domPeak,
    liveParticles: 0,
    peakParticles: 0,
  };
  return session;
}

// ============================================================================
// 3. Canvas 共通描画プリミティブ
// ============================================================================

// 柔らかい発光グロー円を描く
function drawGlowCircle(ctx, x, y, radius, glowColor, coreColor, alpha, isDark) {
  if (radius <= 0.5 || alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, isDark ? glowColor : coreColor);
  g.addColorStop(0.35, glowColor);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  if (isDark) {
    // 闇属性は中央に濃い黒核を重ねる
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.34, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// 衝撃波リングを描く
function drawRing(ctx, x, y, radius, lineWidth, color, alpha, scaleY = 1) {
  if (radius <= 0.5 || alpha <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.translate(x, y);
  ctx.scale(1, scaleY);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(0.8, lineWidth);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// 十字フレアを描く
function drawCrossFlare(ctx, x, y, rx, ry, color, alpha, rot = 0) {
  if (alpha <= 0.01 || rx <= 1) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  for (let k = 0; k < 2; k++) {
    ctx.beginPath();
    ctx.moveTo(-rx, 0);
    ctx.quadraticCurveTo(0, -ry, rx, 0);
    ctx.quadraticCurveTo(0, ry, -rx, 0);
    ctx.fill();
    ctx.rotate(Math.PI / 2);
  }
  ctx.restore();
}

// 星型パスを作成
function drawStarPath(ctx, cx, cy, outerR, innerR, points) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

// 中点変位でジグザグ稲妻パスを生成
function generateZigzagPoints(x1, y1, x2, y2, segments, jitter) {
  const pts = [{ x: x1, y: y1 }];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const env = Math.sin(t * Math.PI); // 両端を収束
    const off = rand(-jitter, jitter) * (0.35 + env * 0.65);
    pts.push({
      x: x1 + dx * t + nx * off,
      y: y1 + dy * t + ny * off,
    });
  }
  pts.push({ x: x2, y: y2 });
  return pts;
}

// 折れ線を発光描画
function strokePolyline(ctx, pts, glowColor, coreColor, width, alpha, isDark) {
  if (pts.length < 2 || alpha <= 0.01) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = clamp(alpha * 0.45, 0, 1);
  ctx.strokeStyle = glowColor;
  ctx.lineWidth = width * 3.1;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();

  ctx.globalAlpha = clamp(alpha * 0.85, 0, 1);
  ctx.lineWidth = width * 1.5;
  ctx.stroke();

  if (isDark) ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.strokeStyle = coreColor;
  ctx.lineWidth = Math.max(1, width * 0.65);
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// 4. 魔法の型（7種）
// ============================================================================

// [1] bolt：弾を撃つ魔法（属性で芯の形状を切替・多段は時間差連射）
function archBolt(session, ctx, cfg, params) {
  const { coords, pal, pm, totalMs } = session;
  const { hits, elem } = params;
  const hitTimes = buildHitTimes(hits, hits === 1 ? 0.56 : 0.34, 0.78, totalMs);
  const travelMs = Math.max(90, totalMs * cfg.travelRatio);

  // 各弾の軌道パラメータを事前決定
  const shots = hitTimes.map((hitMs, i) => ({
    startMs: Math.max(0, hitMs - travelMs),
    hitMs,
    arcY: hits === 1 ? -14 * pm.scale : ((i % 2 === 0 ? -1 : 1) * rand(8, cfg.spreadY) * pm.scale),
    offX: hits === 1 ? 0 : rand(-14, 14),
    offY: hits === 1 ? 0 : rand(-16, 16),
    hitDone: false,
    lastTrailMs: -999,
  }));

  // 属性別の弾コア描画
  function drawBoltHead(x, y, ang, r, timeMs, idx) {
    const glow = pickGlow(pal, idx + timeMs * 0.015);
    drawGlowCircle(ctx, x, y, r * 2.5, glow, pal.core, 0.85 * pm.bright, pal.isDark);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    if (elem === 'fire') {
      // 炎：揺らぐ火の玉（滴型＋揺らぎ）
      const wob = Math.sin(timeMs * 0.06 + idx * 2) * r * 0.28;
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.moveTo(r * 1.45, 0);
      ctx.quadraticCurveTo(r * 0.2, -r * 1.15 + wob, -r * 1.9, wob * 0.6);
      ctx.quadraticCurveTo(r * 0.2, r * 1.15 + wob, r * 1.45, 0);
      ctx.fill();
      ctx.fillStyle = pal.core;
      ctx.beginPath();
      ctx.ellipse(r * 0.15, 0, r * 0.75, r * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (elem === 'ice') {
      // 氷：シャープな結晶ダイヤ＋十字筋
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = pal.core;
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(r * 1.6, 0);
      ctx.lineTo(0, -r * 0.9);
      ctx.lineTo(-r * 1.2, 0);
      ctx.lineTo(0, r * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (elem === 'holy') {
      // 聖：光の玉＋十字フレア
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = pal.core;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      ctx.fill();
      drawCrossFlare(ctx, 0, 0, r * 2.3, r * 0.32, pal.core, 0.95, 0);
    } else if (elem === 'dark') {
      // 闇：黒い核に紫の縁
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = glow;
      ctx.lineWidth = r * 0.42;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = pal.core;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
      ctx.fill();
    } else if (elem === 'arcane') {
      // 魔力：回転する星コア
      ctx.rotate(timeMs * 0.015 + idx);
      ctx.globalCompositeOperation = 'lighter';
      drawStarPath(ctx, 0, 0, r * 1.35, r * 0.52, 5);
      ctx.fillStyle = pal.core;
      ctx.fill();
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else {
      // その他属性：光球コア
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = pal.core;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  return {
    hitTimes,
    update(elapsed, dtMs) {
      const p = elapsed / totalMs;
      const headR = 11 * pm.scale;

      // 発射点の詠唱グロー
      if (p < 0.25) {
        const a = Math.sin((p / 0.25) * Math.PI);
        drawGlowCircle(ctx, coords.fromX, coords.fromY, 26 * pm.scale, pal.glow, pal.core, a * 0.7, pal.isDark);
      }

      const burstPerHit = Math.max(3, Math.floor((lerp(cfg.particleBudget[0], cfg.particleBudget[1], pm.t)) / Math.max(1, Math.min(hits, 6))));

      for (let i = 0; i < shots.length; i++) {
        const s = shots[i];
        const tx = coords.hitX + s.offX;
        const ty = coords.hitY + s.offY;

        if (elapsed >= s.startMs && elapsed < s.hitMs) {
          // 飛翔中の軌道計算（放物線＋弾本体＋尾）
          const u = (elapsed - s.startMs) / Math.max(1, s.hitMs - s.startMs);
          const eu = easeInOutQuad(u);
          const x = lerp(coords.fromX, tx, eu);
          const y = lerp(coords.fromY, ty, eu) + Math.sin(u * Math.PI) * s.arcY;
          const prevU = Math.max(0, u - 0.16);
          const pe = easeInOutQuad(prevU);
          const px = lerp(coords.fromX, tx, pe);
          const py = lerp(coords.fromY, ty, pe) + Math.sin(prevU * Math.PI) * s.arcY;
          const ang = Math.atan2(y - py, x - px);

          // 尾のグラデーション帯
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const grad = ctx.createLinearGradient(px, py, x, y);
          grad.addColorStop(0, 'rgba(0,0,0,0)');
          grad.addColorStop(1, pickGlow(pal, i));
          ctx.strokeStyle = grad;
          ctx.lineWidth = headR * 1.15;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(x, y);
          ctx.stroke();
          ctx.restore();

          drawBoltHead(x, y, ang, headR, elapsed, i);

          // 飛行中の尾粒
          if (elapsed - s.lastTrailMs > 28) {
            s.lastTrailMs = elapsed;
            session.spawnParticle({
              x: x + rand(-4, 4), y: y + rand(-4, 4),
              vx: -Math.cos(ang) * rand(25, 65),
              vy: -Math.sin(ang) * rand(25, 65) + rand(-25, 25),
              size: rand(2, 4.2) * pm.scale,
              color: pickParticle(pal, i),
              maxLife: rand(120, 220),
              shape: elem === 'arcane' ? 'star' : elem === 'ice' ? 'shard' : 'dot',
            });
          }
        } else if (elapsed >= s.hitMs) {
          // 着弾した瞬間に弾は消え、爆発輪と粒のみ残す
          if (!s.hitDone) {
            s.hitDone = true;
            session.burstParticles(tx, ty, burstPerHit, {
              minSpd: 90, maxSpd: 260,
              shape: elem === 'ice' ? 'shard' : elem === 'arcane' ? 'star' : 'spark',
              minLife: 130, maxLife: 280,
            });
          }
          const post = (elapsed - s.hitMs) / Math.max(120, totalMs * 0.28);
          if (post < 1) {
            const ep = easeOutCubic(post);
            const alpha = (1 - post) * pm.bright;
            drawGlowCircle(ctx, tx, ty, (24 + ep * 30) * pm.scale, pickGlow(pal, i), pal.core, alpha * 0.9, pal.isDark);
            drawRing(ctx, tx, ty, (10 + ep * 46) * pm.scale, 3.2 * (1 - post) * pm.lineW, pickGlow(pal, i), alpha);
          }
        }
      }
      session.stepAndDrawParticles(dtMs);
    },
  };
}

// [2] lightning：雷撃（敵の真上からランダムなジグザグ稲妻）
function archLightning(session, ctx, cfg, params) {
  const { coords, pal, pm, totalMs } = session;
  const { hits } = params;
  const hitTimes = buildHitTimes(hits, hits === 1 ? 0.22 : 0.14, 0.72, totalMs);
  const boltLife = Math.max(140, totalMs * cfg.boltLifeRatio);
  const tint = pm.power >= 4 ? session.addScreenTint(pal.glow) : null;

  // 各落雷のランダムパスと枝を事前生成
  const strikes = hitTimes.map((hitMs, i) => {
    const ox = hits === 1 ? 0 : rand(-cfg.spreadX, cfg.spreadX) * pm.scale;
    const tx = coords.hitX + ox;
    const ty = coords.hitY + rand(-10, 14);
    const sx = tx + rand(-24, 24);
    const sy = -8;
    const mainPts = generateZigzagPoints(sx, sy, tx, ty, 9 + pm.power, 18 * pm.scale);
    const branches = [];
    const branchCount = pm.power >= 4 ? 3 : pm.power >= 2 ? 2 : 1;
    for (let b = 0; b < branchCount; b++) {
      const idx = Math.floor(rand(2, mainPts.length - 2));
      const root = mainPts[idx];
      const bx = root.x + rand(-48, 48) * pm.scale;
      const by = root.y + rand(22, 65) * pm.scale;
      branches.push(generateZigzagPoints(root.x, root.y, bx, by, 4, 10 * pm.scale));
    }
    return { hitMs, tx, ty, mainPts, branches, sparked: false };
  });

  return {
    hitTimes,
    update(elapsed, dtMs) {
      const p = elapsed / totalMs;
      let flashPeak = 0;

      // 頭上の帯電予兆
      if (p < 0.75) {
        const a = Math.sin(clamp(p / 0.75, 0, 1) * Math.PI) * 0.45;
        drawGlowCircle(ctx, coords.hitX, 10, 56 * pm.scale, pal.glow, pal.core, a, pal.isDark);
      }

      const burstPerHit = Math.max(4, Math.floor(lerp(cfg.particleBudget[0], cfg.particleBudget[1], pm.t) / Math.max(1, Math.min(hits, 6))));

      for (let i = 0; i < strikes.length; i++) {
        const s = strikes[i];
        if (elapsed < s.hitMs) continue;
        const u = (elapsed - s.hitMs) / boltLife;
        if (u >= 1) continue;

        if (!s.sparked) {
          s.sparked = true;
          session.burstParticles(s.tx, s.ty, burstPerHit, {
            minSpd: 100, maxSpd: 290, shape: 'spark', minLife: 110, maxLife: 240,
          });
        }

        // 瞬間的にちらつく稲妻フラッシュ
        const flicker = u < 0.35 ? (Math.sin(u * 60) > -0.4 ? 1 : 0.45) : (1 - (u - 0.35) / 0.65);
        const alpha = clamp(flicker * pm.bright, 0, 1);
        const glow = pickGlow(pal, i);

        strokePolyline(ctx, s.mainPts, glow, pal.core, 3.2 * pm.lineW, alpha, pal.isDark);
        for (let b = 0; b < s.branches.length; b++) {
          strokePolyline(ctx, s.branches[b], glow, pal.core, 1.5 * pm.lineW, alpha * 0.7, pal.isDark);
        }

        // 落雷点の衝撃輪と閃光
        const eu = easeOutCubic(u);
        drawGlowCircle(ctx, s.tx, s.ty, (26 + eu * 22) * pm.scale, glow, pal.core, alpha * 0.85, pal.isDark);
        drawRing(ctx, s.tx, s.ty + 18, (12 + eu * 48) * pm.scale, 2.6 * (1 - u) * pm.lineW, glow, alpha * 0.8, 0.35);

        if (u < 0.2) flashPeak = Math.max(flashPeak, (1 - u / 0.2) * 0.22 * pm.t);
      }

      if (tint) tint.style.opacity = flashPeak.toFixed(3);
      session.stepAndDrawParticles(dtMs);
    },
  };
}

// [3] pillar：火柱・光の柱（属性で上昇／降下を切替）
function archPillar(session, ctx, cfg, params) {
  const { coords, pal, pm, totalMs } = session;
  const { hits, elem } = params;
  const downward = cfg.downwardElems.includes(elem); // holy は上から降下、炎などは下から上昇
  const hitTimes = buildHitTimes(hits, 0.24, 0.72, totalMs);
  const triggered = new Array(hitTimes.length).fill(false);

  return {
    hitTimes,
    update(elapsed, dtMs) {
      const p = elapsed / totalMs;
      const cx = coords.hitX;
      const footY = coords.hitY + 34;
      const topY = -12;
      const colH = footY - topY;
      const baseW = (34 + pm.t * 36);

      // 魔法陣リング（上昇時は足元、降下時は上空＋足元）
      const ringAlpha = p < 0.15 ? p / 0.15 : p > 0.75 ? (1 - p) / 0.25 : 1;
      drawRing(ctx, cx, footY, baseW * (1.1 + pm.t * 0.25), 2.5 * pm.lineW, pal.glow, ringAlpha * 0.85, 0.34);
      if (downward) {
        drawRing(ctx, cx, 26, baseW * 1.15, 2.2 * pm.lineW, pal.glow, ringAlpha * 0.75, 0.32);
      }

      // 柱の伸縮カーブ（0.10〜0.26で一気に伸び、0.68〜1.0で細く消える）
      let reach = 0;
      let widthFactor = 1;
      let alpha = 0;
      if (p >= 0.10 && p < 0.28) {
        reach = easeOutCubic((p - 0.10) / 0.18);
        alpha = reach;
      } else if (p >= 0.28 && p < 0.70) {
        reach = 1;
        widthFactor = 1 + Math.sin(elapsed * 0.04) * 0.09;
        alpha = 1;
      } else if (p >= 0.70) {
        reach = 1;
        const out = (p - 0.70) / 0.30;
        widthFactor = Math.max(0.05, 1 - easeInCubic(out));
        alpha = 1 - out;
      }

      // ヒットごとの脈動パルス＆粒放出
      let pulse = 0;
      const partPerHit = Math.max(3, Math.floor(lerp(cfg.particleBudget[0], cfg.particleBudget[1], pm.t) / Math.max(1, Math.min(hits, 6))));
      for (let i = 0; i < hitTimes.length; i++) {
        const diff = elapsed - hitTimes[i];
        if (diff >= 0 && !triggered[i]) {
          triggered[i] = true;
          session.burstParticles(cx + rand(-baseW * 0.35, baseW * 0.35), coords.hitY + rand(-22, 22), partPerHit, {
            angle: downward ? Math.PI * 0.5 : -Math.PI * 0.5,
            spread: 0.7,
            minSpd: 80, maxSpd: 260,
            shape: 'spark', minLife: 160, maxLife: 320,
          });
        }
        if (diff >= 0 && diff < 120) {
          pulse = Math.max(pulse, 1 - diff / 120);
        }
      }

      if (reach > 0.01 && alpha > 0.01) {
        const curH = colH * reach;
        const y0 = downward ? topY : footY - curH;
        const w = baseW * (widthFactor + pulse * 0.25);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = clamp(alpha * pm.bright, 0, 1);

        // 外層グロー柱
        const gx = ctx.createLinearGradient(cx - w * 1.2, 0, cx + w * 1.2, 0);
        gx.addColorStop(0, 'rgba(0,0,0,0)');
        gx.addColorStop(0.28, pickGlow(pal, elapsed * 0.02));
        gx.addColorStop(0.5, pal.isDark ? pal.glow : pal.core);
        gx.addColorStop(0.72, pickGlow(pal, elapsed * 0.02 + 1));
        gx.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gx;
        ctx.fillRect(cx - w * 1.2, y0, w * 2.4, curH);

        // 中心の濃い芯
        if (pal.isDark) ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = pal.core;
        ctx.globalAlpha = clamp(alpha * (0.75 + pulse * 0.25), 0, 1);
        ctx.fillRect(cx - w * 0.26, y0, w * 0.52, curH);

        // 内部を走る螺旋ストリーム
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = pal.particle;
        ctx.lineWidth = 2.0 * pm.lineW;
        ctx.globalAlpha = clamp(alpha * 0.75, 0, 1);
        const strands = pm.power >= 4 ? 3 : 2;
        for (let s = 0; s < strands; s++) {
          ctx.beginPath();
          const dir = downward ? 1 : -1;
          for (let k = 0; k <= 14; k++) {
            const ky = y0 + (curH * k) / 14;
            const phase = k * 0.7 + s * 2.1 + dir * elapsed * 0.018;
            const kx = cx + Math.sin(phase) * w * 0.58;
            if (k === 0) ctx.moveTo(kx, ky);
            else ctx.lineTo(kx, ky);
          }
          ctx.stroke();
        }
        ctx.restore();

        // 接地爆発グロー
        drawGlowCircle(ctx, cx, footY - 8, w * 1.35, pal.glow, pal.core, alpha * 0.75, pal.isDark);
      }

      session.stepAndDrawParticles(dtMs);
    },
  };
}

// [4] burst：爆発・爆光（敵中心で閃光と輪が広がり、粒が四方へ飛ぶ）
function archBurst(session, ctx, cfg, params) {
  const { coords, pal, pm, totalMs } = session;
  const { hits } = params;
  const hitTimes = buildHitTimes(hits, 0.22, 0.66, totalMs);
  const triggered = new Array(hitTimes.length).fill(false);
  const rays = Array.from({ length: 8 + pm.power * 2 }, (_, i) => ({
    ang: (i / (8 + pm.power * 2)) * Math.PI * 2 + rand(-0.1, 0.1),
    len: rand(0.7, 1.25),
  }));
  const tint = pm.power >= 4 ? session.addScreenTint(pal.glow) : null;

  return {
    hitTimes,
    update(elapsed, dtMs) {
      const p = elapsed / totalMs;
      const cx = coords.hitX;
      const cy = coords.hitY;

      // 0〜0.20：収束予兆リング
      if (p < 0.22) {
        const u = p / 0.22;
        const r = lerp(58, 6, easeInCubic(u)) * pm.scale;
        drawRing(ctx, cx, cy, r, 2.4 * pm.lineW, pal.glow, u * 0.85);
        drawGlowCircle(ctx, cx, cy, (8 + u * 22) * pm.scale, pal.glow, pal.core, u * 0.8, pal.isDark);
      }

      let flashAmt = 0;
      const partPerHit = Math.max(4, Math.floor(lerp(cfg.particleBudget[0], cfg.particleBudget[1], pm.t) / Math.max(1, Math.min(hits, 5))));

      for (let i = 0; i < hitTimes.length; i++) {
        const diff = elapsed - hitTimes[i];
        if (diff < 0) continue;
        if (!triggered[i]) {
          triggered[i] = true;
          session.burstParticles(cx, cy, partPerHit, {
            minSpd: 110, maxSpd: 330, shape: i % 2 === 0 ? 'spark' : 'orb',
            minLife: 180, maxLife: 360,
          });
        }
        const waveDur = Math.max(180, totalMs * 0.56);
        const u = diff / waveDur;
        if (u >= 1) continue;
        const eu = easeOutCubic(u);
        const alpha = (1 - u) * pm.bright;
        const glow = pickGlow(pal, i);

        // 中心閃光
        drawGlowCircle(ctx, cx, cy, (28 + eu * 72) * pm.scale, glow, pal.core, alpha * 0.95, pal.isDark);
        // 拡大する二重衝撃波リング
        drawRing(ctx, cx, cy, (14 + eu * 105) * pm.scale, (5.5 * (1 - u) + 1) * pm.lineW, glow, alpha);
        if (pm.power >= 3) {
          drawRing(ctx, cx, cy, (8 + eu * 76) * pm.scale, 2.2 * (1 - u) * pm.lineW, pal.core, alpha * 0.75);
        }

        // 放射閃光ライン（初回と最終波）
        if (i === 0 || i === hitTimes.length - 1) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = clamp(alpha * 0.85, 0, 1);
          ctx.translate(cx, cy);
          for (let r = 0; r < rays.length; r++) {
            const ray = rays[r];
            const inner = (12 + eu * 25) * pm.scale;
            const outer = (32 + eu * 98 * ray.len) * pm.scale;
            ctx.strokeStyle = r % 2 === 0 ? pal.core : glow;
            ctx.lineWidth = (2.6 * (1 - u) + 0.6) * pm.lineW;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ray.ang) * inner, Math.sin(ray.ang) * inner);
            ctx.lineTo(Math.cos(ray.ang) * outer, Math.sin(ray.ang) * outer);
            ctx.stroke();
          }
          ctx.restore();
        }

        if (u < 0.25) flashAmt = Math.max(flashAmt, (1 - u / 0.25) * 0.28 * pm.t);
      }

      if (tint) tint.style.opacity = flashAmt.toFixed(3);
      session.stepAndDrawParticles(dtMs);
    },
  };
}

// [5] freeze：氷結（吹雪が横から流れ→氷のとげが下から生え→砕ける。power5は画面青白フラッシュ）
function archFreeze(session, ctx, cfg, params) {
  const { coords, pal, pm, totalMs } = session;
  const shatterRatio = cfg.shatterRatio; // 0.68 で一斉に砕ける
  const hitTimes = [Math.round(totalMs * shatterRatio)];
  let shattered = false;
  let lastSnowMs = -999;

  // power 5 限定の青白い画面フラッシュ用div（通常powerは追加しない）
  const freezeTint = pm.power >= 5 ? session.addScreenTint(pal.particle) : null;

  // 下から生える氷柱（とげ）のレイアウト
  const spikeCount = 3 + pm.power * 2; // power 1: 5本 〜 power 5: 13本
  const spikes = [];
  for (let i = 0; i < spikeCount; i++) {
    const spread = ((i / Math.max(1, spikeCount - 1)) - 0.5) * 2; // -1 〜 +1
    spikes.push({
      bx: coords.hitX + spread * (44 * pm.scale) + rand(-5, 5),
      by: coords.hitY + 38 + Math.abs(spread) * 6,
      h: (52 + (1 - Math.abs(spread) * 0.5) * 46) * pm.scale * rand(0.85, 1.15),
      w: (9 + pm.t * 6) * rand(0.8, 1.15),
      tilt: spread * 0.26 + rand(-0.08, 0.08),
      delay: Math.abs(spread) * 0.12,
    });
  }

  return {
    hitTimes,
    update(elapsed, dtMs) {
      const p = elapsed / totalMs;
      const cx = coords.hitX;
      const cy = coords.hitY;

      // 1) 横から流れる吹雪の帯と粒（0〜0.65）
      if (p < shatterRatio) {
        const windAlpha = Math.sin((p / shatterRatio) * Math.PI) * 0.55 * pm.bright;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = clamp(windAlpha, 0, 1);
        const streamCount = 3 + pm.power;
        for (let s = 0; s < streamCount; s++) {
          const sy = cy - 60 + (s / streamCount) * 120 + Math.sin(p * 12 + s) * 8;
          const sx = lerp(-60, coords.w * 0.85, (p * 1.8 + s * 0.17) % 1);
          const len = (90 + pm.t * 90);
          const g = ctx.createLinearGradient(sx - len, sy + 12, sx, sy);
          g.addColorStop(0, 'rgba(0,0,0,0)');
          g.addColorStop(0.6, pal.glow);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.strokeStyle = g;
          ctx.lineWidth = (2 + pm.t * 2);
          ctx.beginPath();
          ctx.moveTo(sx - len, sy + 14);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        }
        ctx.restore();

        // 吹雪の粒を横から流し込む
        const interval = lerp(38, 14, pm.t);
        if (elapsed - lastSnowMs >= interval) {
          lastSnowMs = elapsed;
          const spawnN = pm.power >= 4 ? 2 : 1;
          for (let k = 0; k < spawnN; k++) {
            session.spawnParticle({
              x: rand(coords.w * 0.1, coords.hitX - 30),
              y: cy + rand(-75, 55),
              vx: rand(260, 460) * (0.8 + pm.t * 0.4),
              vy: rand(-45, 25),
              drag: 0.99,
              size: rand(2, 4.5) * pm.scale,
              color: pal.particle,
              maxLife: rand(180, 320),
              shape: 'shard',
              vrot: rand(-10, 10),
            });
          }
        }
      }

      // 2) 下から生える氷の結晶（0.20〜shatterRatio）
      if (p >= 0.18 && p < shatterRatio) {
        const local = (p - 0.18) / (shatterRatio - 0.18);
        // 足元の凍結オーラ
        drawGlowCircle(ctx, cx, cy + 16, (44 + local * 30) * pm.scale, pal.glow, pal.core, local * 0.65, pal.isDark);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < spikes.length; i++) {
          const sp = spikes[i];
          const grow = easeOutCubic(clamp((local - sp.delay) / (0.55 - sp.delay * 0.5), 0, 1));
          if (grow <= 0.01) continue;
          const h = sp.h * grow;
          const w = sp.w;

          ctx.save();
          ctx.translate(sp.bx, sp.by);
          ctx.rotate(sp.tilt);
          const g = ctx.createLinearGradient(0, 0, 0, -h);
          g.addColorStop(0, pal.glow);
          g.addColorStop(0.65, pal.particle);
          g.addColorStop(1, pal.core);
          ctx.fillStyle = g;
          ctx.globalAlpha = clamp(0.75 * pm.bright, 0, 1);
          ctx.beginPath();
          ctx.moveTo(-w * 0.65, 0);
          ctx.lineTo(-w * 0.35, -h * 0.62);
          ctx.lineTo(0, -h);
          ctx.lineTo(w * 0.35, -h * 0.62);
          ctx.lineTo(w * 0.65, 0);
          ctx.closePath();
          ctx.fill();

          // 結晶エッジのハイライト
          ctx.strokeStyle = pal.core;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }

      // 3) 砕ける瞬間（shatterRatio〜1.0）
      if (p >= shatterRatio) {
        if (!shattered) {
          shattered = true;
          const burstN = Math.round(lerp(cfg.particleBudget[0], cfg.particleBudget[1], pm.t));
          session.burstParticles(cx, cy, burstN, {
            jitter: 24 * pm.scale,
            minSpd: 90, maxSpd: 310, gravity: 240,
            shape: 'shard', minSize: 3, maxSize: 7.5,
            minLife: 180, maxLife: 340,
          });
        }
        const post = (p - shatterRatio) / (1 - shatterRatio);
        const ep = easeOutCubic(post);
        const alpha = (1 - post) * pm.bright;
        drawGlowCircle(ctx, cx, cy, (38 + ep * 52) * pm.scale, pal.glow, pal.core, alpha * 0.9, pal.isDark);
        drawRing(ctx, cx, cy, (18 + ep * 88) * pm.scale, 3.6 * (1 - post) * pm.lineW, pal.core, alpha);
        drawCrossFlare(ctx, cx, cy, (40 + ep * 36) * pm.scale, 6 * (1 - post), pal.core, alpha * 0.85, Math.PI / 4);
      }

      // power 5：一瞬青白く光る画面フラッシュ
      if (freezeTint) {
        const dist = Math.abs(p - shatterRatio);
        const f = dist < 0.16 ? (1 - dist / 0.16) * 0.48 : 0;
        freezeTint.style.opacity = f.toFixed(3);
      }

      session.stepAndDrawParticles(dtMs);
    },
  };
}

// [6] meteor：隕石（左上から斜めに落下し敵位置で爆発、常に heavy）
function archMeteor(session, ctx, cfg, params) {
  const { coords, pal, pm, totalMs } = session;
  const { hits } = params;
  const hitTimes = buildHitTimes(hits, hits === 1 ? 0.50 : 0.36, 0.76, totalMs);
  const fallMs = Math.max(110, totalMs * cfg.fallRatio);
  const tint = session.addScreenTint(pal.glow);

  // 各隕石の落下開始位置と着弾位置を計算
  const rocks = hitTimes.map((hitMs, i) => {
    const tx = coords.hitX + (hits === 1 ? 0 : rand(-36, 36) * pm.scale);
    const ty = coords.hitY + (hits === 1 ? 4 : rand(-18, 22) * pm.scale);
    const sx = tx - (coords.w * 0.36 + rand(-20, 20));
    const sy = -42 - rand(0, 28);
    return {
      startMs: Math.max(0, hitMs - fallMs),
      hitMs,
      sx, sy, tx, ty,
      rad: (17 + pm.t * 15) * (hits > 3 ? 0.82 : 1),
      exploded: false,
      lastTrailMs: -999,
    };
  });

  return {
    hitTimes,
    update(elapsed, dtMs) {
      let flashMax = 0;
      const partPerHit = Math.max(5, Math.floor(lerp(cfg.particleBudget[0], cfg.particleBudget[1], pm.t) / Math.max(1, Math.min(hits, 5))));

      for (let i = 0; i < rocks.length; i++) {
        const r = rocks[i];
        if (elapsed >= r.startMs && elapsed < r.hitMs) {
          // 斜め急降下（加速カーブ）
          const u = (elapsed - r.startMs) / Math.max(1, r.hitMs - r.startMs);
          const eu = lerp(u, u * u, 0.55);
          const x = lerp(r.sx, r.tx, eu);
          const y = lerp(r.sy, r.ty, eu);
          const ang = Math.atan2(r.ty - r.sy, r.tx - r.sx);

          // 着弾地点の危険予兆リング
          drawRing(ctx, r.tx, r.ty + 18, lerp(r.rad * 2.2, r.rad * 0.8, u), 2, pal.glow, u * 0.55, 0.35);

          // 炎の尾（帯状グラデーション）
          const tailLen = r.rad * 5.2;
          const bx = x - Math.cos(ang) * tailLen;
          const by = y - Math.sin(ang) * tailLen;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const tg = ctx.createLinearGradient(bx, by, x, y);
          tg.addColorStop(0, 'rgba(0,0,0,0)');
          tg.addColorStop(0.55, pickGlow(pal, i));
          tg.addColorStop(1, pal.core);
          ctx.strokeStyle = tg;
          ctx.lineWidth = r.rad * 1.9;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(x, y);
          ctx.stroke();
          ctx.restore();

          // 燃える岩塊本体（外周火炎＋暗い多角形岩石核）
          drawGlowCircle(ctx, x, y, r.rad * 2.3, pickGlow(pal, i), pal.core, 0.9 * pm.bright, false);
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(elapsed * 0.008 + i);
          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = '#291a16';
          ctx.strokeStyle = pal.glow;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          for (let k = 0; k < 7; k++) {
            const a = (k / 7) * Math.PI * 2;
            const rr = r.rad * (k % 2 === 0 ? 0.95 : 0.76);
            if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
            else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          // 落下中の火花
          if (elapsed - r.lastTrailMs > 26) {
            r.lastTrailMs = elapsed;
            session.spawnParticle({
              x: x + rand(-8, 8), y: y + rand(-8, 8),
              vx: -Math.cos(ang) * rand(40, 100) + rand(-30, 30),
              vy: -Math.sin(ang) * rand(40, 100) + rand(-30, 30),
              size: rand(2.5, 5) * pm.scale,
              color: pickParticle(pal, i),
              maxLife: rand(140, 240),
              shape: 'spark',
            });
          }
        } else if (elapsed >= r.hitMs) {
          // 着弾爆発（岩は即消滅し爆炎・衝撃波・破片のみ描画）
          if (!r.exploded) {
            r.exploded = true;
            session.burstParticles(r.tx, r.ty, partPerHit, {
              minSpd: 100, maxSpd: 350, gravity: 260,
              shape: 'shard', minSize: 3, maxSize: 6.5,
              minLife: 180, maxLife: 360,
            });
          }
          const post = (elapsed - r.hitMs) / Math.max(180, totalMs * 0.45);
          if (post < 1) {
            const ep = easeOutCubic(post);
            const alpha = (1 - post) * pm.bright;
            const glow = pickGlow(pal, i);
            drawGlowCircle(ctx, r.tx, r.ty, (r.rad * 1.4 + ep * 88 * pm.scale), glow, pal.core, alpha, pal.isDark);
            drawRing(ctx, r.tx, r.ty + 18, (18 + ep * 102 * pm.scale), 5.0 * (1 - post) * pm.lineW, glow, alpha * 0.9, 0.36);
            drawRing(ctx, r.tx, r.ty, (14 + ep * 74 * pm.scale), 3.4 * (1 - post) * pm.lineW, pal.core, alpha * 0.8);
            if (post < 0.24) flashMax = Math.max(flashMax, (1 - post / 0.24) * (0.24 + pm.t * 0.2));
          }
        }
      }

      if (tint) tint.style.opacity = flashMax.toFixed(3);
      session.stepAndDrawParticles(dtMs);
    },
  };
}

// [7] beam：魔力砲（味方から敵へ太い光線がまっすぐ伸び、敵位置で光が渦を巻く）
function archBeam(session, ctx, cfg, params) {
  const { coords, pal, pm, totalMs } = session;
  const { hits } = params;
  const hitTimes = buildHitTimes(hits, 0.26, 0.74, totalMs);
  const triggered = new Array(hitTimes.length).fill(false);

  return {
    hitTimes,
    update(elapsed, dtMs) {
      const p = elapsed / totalMs;
      const fx = coords.fromX + 14;
      const fy = coords.fromY;
      const hx = coords.hitX;
      const hy = coords.hitY;
      const ang = Math.atan2(hy - fy, hx - fx);
      const dist = Math.hypot(hx - fx, hy - fy);
      const beamW = (14 + pm.t * 26);

      // 1) 発射点チャージ（0〜0.24）
      if (p < 0.26) {
        const u = p / 0.26;
        const r = lerp(42, 10, easeInCubic(u)) * pm.scale;
        drawRing(ctx, fx, fy, r, 2.2 * pm.lineW, pal.glow, u * 0.85);
        drawGlowCircle(ctx, fx, fy, (12 + u * 28) * pm.scale, pal.glow, pal.core, u * 0.9, pal.isDark);
      }

      // 2) ビーム照射（0.16〜0.96）
      if (p >= 0.16 && p < 0.96) {
        let lenRatio = 1;
        let thick = 1;
        let alpha = 1;
        if (p < 0.26) {
          lenRatio = easeOutCubic((p - 0.16) / 0.10);
          thick = 0.6 + lenRatio * 0.4;
        } else if (p > 0.76) {
          const out = (p - 0.76) / 0.20;
          thick = Math.max(0.02, 1 - easeInCubic(out));
          alpha = 1 - out;
        } else {
          thick = 1 + Math.sin(elapsed * 0.055) * 0.12;
        }

        // ヒット毎の脈動＆渦スパーク放出
        let pulse = 0;
        const partPerHit = Math.max(3, Math.floor(lerp(cfg.particleBudget[0], cfg.particleBudget[1], pm.t) / Math.max(1, Math.min(hits, 6))));
        for (let i = 0; i < hitTimes.length; i++) {
          const diff = elapsed - hitTimes[i];
          if (diff >= 0 && !triggered[i]) {
            triggered[i] = true;
            session.burstParticles(hx, hy, partPerHit, {
              minSpd: 90, maxSpd: 260, shape: 'spark', minLife: 130, maxLife: 260,
            });
          }
          if (diff >= 0 && diff < 110) pulse = Math.max(pulse, 1 - diff / 110);
        }

        const wNow = beamW * (thick + pulse * 0.28);
        const curLen = (dist + 34) * lenRatio;
        const glow = pickGlow(pal, elapsed * 0.025);

        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(ang);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = clamp(alpha * pm.bright, 0, 1);

        // 外側オーラ帯
        const g = ctx.createLinearGradient(0, -wNow * 1.35, 0, wNow * 1.35);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(0.28, glow);
        g.addColorStop(0.5, pal.isDark ? glow : pal.core);
        g.addColorStop(0.72, glow);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, -wNow * 1.35, curLen, wNow * 2.7);

        // 内側の高輝度芯
        if (pal.isDark) ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = pal.core;
        ctx.fillRect(0, -wNow * 0.28, curLen, wNow * 0.56);

        // ビーム内を走るエネルギー波
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = pal.particle;
        ctx.lineWidth = 2.0 * pm.lineW;
        ctx.beginPath();
        for (let k = 0; k <= 16; k++) {
          const kx = (curLen * k) / 16;
          const ky = Math.sin(k * 0.9 - elapsed * 0.032) * wNow * 0.55;
          if (k === 0) ctx.moveTo(kx, ky);
          else ctx.lineTo(kx, ky);
        }
        ctx.stroke();
        ctx.restore();

        // 発射点の砲口フレア
        drawGlowCircle(ctx, fx, fy, wNow * 1.5, glow, pal.core, alpha * 0.85, pal.isDark);

        // 敵位置で光が渦を巻く演出
        if (lenRatio > 0.85) {
          drawGlowCircle(ctx, hx, hy, (wNow * 1.9 + pulse * 16), glow, pal.core, alpha * 0.9, pal.isDark);
          ctx.save();
          ctx.translate(hx, hy);
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = clamp(alpha * 0.85 * pm.bright, 0, 1);
          const swirlCount = 2 + Math.floor(pm.power * 0.7);
          for (let s = 0; s < swirlCount; s++) {
            const baseA = elapsed * 0.016 + (s * Math.PI * 2) / swirlCount;
            ctx.strokeStyle = s % 2 === 0 ? pal.core : glow;
            ctx.lineWidth = (2.6 * thick) * pm.lineW;
            ctx.beginPath();
            for (let t = 0; t <= 12; t++) {
              const u = t / 12;
              const rad = (8 + u * (36 + pm.t * 28)) * thick;
              const a = baseA + u * 3.1;
              const sx = Math.cos(a) * rad;
              const sy = Math.sin(a) * rad * 0.82;
              if (t === 0) ctx.moveTo(sx, sy);
              else ctx.lineTo(sx, sy);
            }
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      session.stepAndDrawParticles(dtMs);
    },
  };
}

// ============================================================================
// 5. 遠距離・吸収の型（5種）
// ============================================================================

// 共通の属性矢描画ヘルパー（動き終わったら先端を残さない）
function drawArrowProjectile(ctx, sx, sy, ex, ey, u, pal, pm, seed) {
  const x = lerp(sx, ex, u);
  const y = lerp(sy, ey, u);
  const tailU = Math.max(0, u - 0.34);
  const tx = lerp(sx, ex, tailU);
  const ty = lerp(sy, ey, tailU);
  const ang = Math.atan2(ey - sy, ex - sx);
  const glow = pickGlow(pal, seed);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // 属性色の軌跡トレイル
  const tg = ctx.createLinearGradient(tx, ty, x, y);
  tg.addColorStop(0, 'rgba(0,0,0,0)');
  tg.addColorStop(0.7, glow);
  tg.addColorStop(1, pal.core);
  ctx.strokeStyle = tg;
  ctx.lineWidth = 4.2 * pm.lineW;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(x, y);
  ctx.stroke();

  // 矢の鋭い先端
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = pal.core;
  ctx.beginPath();
  ctx.moveTo(10 * pm.scale, 0);
  ctx.lineTo(-5 * pm.scale, -3.6 * pm.scale);
  ctx.lineTo(-2 * pm.scale, 0);
  ctx.lineTo(-5 * pm.scale, 3.6 * pm.scale);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// [8] arrow：矢1本（狙い撃ち）
function archArrow(session, ctx, cfg, params) {
  const { coords, pal, pm, totalMs } = session;
  const fireStart = totalMs * 0.16;
  const hitMs = Math.round(totalMs * 0.48);
  const hitTimes = [hitMs];
  let hitDone = false;

  return {
    hitTimes,
    update(elapsed, dtMs) {
      const p = elapsed / totalMs;
      const sx = coords.fromX + 10;
      const sy = coords.fromY - 4;
      const ex = coords.hitX;
      const ey = coords.hitY;

      // 引き絞りキラリ（0〜0.18）
      if (p < 0.20) {
        const a = Math.sin((p / 0.20) * Math.PI);
        drawCrossFlare(ctx, sx, sy, 22 * pm.scale, 3.5 * pm.scale, pal.core, a * 0.9, 0);
        drawGlowCircle(ctx, sx, sy, 18 * pm.scale, pal.glow, pal.core, a * 0.65, pal.isDark);
      }

      if (elapsed >= fireStart && elapsed < hitMs) {
        const u = easeOutQuad((elapsed - fireStart) / Math.max(1, hitMs - fireStart));
        drawArrowProjectile(ctx, sx, sy, ex, ey, u, pal, pm, 0);
      } else if (elapsed >= hitMs) {
        if (!hitDone) {
          hitDone = true;
          const n = Math.round(lerp(cfg.particleBudget[0], cfg.particleBudget[1], pm.t));
          session.burstParticles(ex, ey, n, {
            angle: 0, spread: 1.35, minSpd: 100, maxSpd: 300,
            shape: 'spark', minLife: 130, maxLife: 270,
          });
        }
        const post = (elapsed - hitMs) / Math.max(100, totalMs - hitMs);
        if (post < 1) {
          const ep = easeOutCubic(post);
          const alpha = (1 - post) * pm.bright;
          // 着弾後の残光トレイル（先端の玉は残さない）
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = clamp(alpha * 0.55, 0, 1);
          const g = ctx.createLinearGradient(lerp(sx, ex, 0.35), lerp(sy, ey, 0.35), ex, ey);
          g.addColorStop(0, 'rgba(0,0,0,0)');
          g.addColorStop(1, pal.glow);
          ctx.strokeStyle = g;
          ctx.lineWidth = 2.6 * (1 - post) * pm.lineW;
          ctx.beginPath();
          ctx.moveTo(lerp(sx, ex, 0.35), lerp(sy, ey, 0.35));
          ctx.lineTo(ex, ey);
          ctx.stroke();
          ctx.restore();

          drawCrossFlare(ctx, ex, ey, (24 + ep * 26) * pm.scale, 4 * (1 - post) * pm.scale, pal.core, alpha, Math.PI / 4);
          drawRing(ctx, ex, ey, (8 + ep * 42) * pm.scale, 2.5 * (1 - post) * pm.lineW, pal.glow, alpha * 0.85);
        }
      }

      session.stepAndDrawParticles(dtMs);
    },
  };
}

// [9] arrow_multi：連射・三連射（時間差で高さを少しずつずらして発射）
function archArrowMulti(session, ctx, cfg, params) {
  const { coords, pal, pm, totalMs } = session;
  const { hits } = params;
  const hitTimes = buildHitTimes(hits, hits === 1 ? 0.44 : 0.26, 0.78, totalMs);
  const flightMs = Math.max(70, totalMs * cfg.flightRatio);

  const arrows = hitTimes.map((hitMs, i) => {
    // 少しずつ高さをずらす配置パターン
    const pattern = hits === 1 ? 0 : ((i % 3) - 1) * cfg.heightStep + rand(-5, 5);
    return {
      startMs: Math.max(0, hitMs - flightMs),
      hitMs,
      sx: coords.fromX + 10,
      sy: coords.fromY + pattern * 0.45,
      ex: coords.hitX + rand(-10, 10),
      ey: coords.hitY + pattern,
      hitDone: false,
    };
  });

  return {
    hitTimes,
    update(elapsed, dtMs) {
      const partPerHit = Math.max(2, Math.floor(lerp(cfg.particleBudget[0], cfg.particleBudget[1], pm.t) / Math.max(1, Math.min(hits, 8))));

      for (let i = 0; i < arrows.length; i++) {
        const a = arrows[i];
        if (elapsed >= a.startMs && elapsed < a.hitMs) {
          const u = easeOutQuad((elapsed - a.startMs) / Math.max(1, a.hitMs - a.startMs));
          if (u < 0.25) {
            drawGlowCircle(ctx, a.sx, a.sy, 13 * pm.scale, pickGlow(pal, i), pal.core, (1 - u / 0.25) * 0.65, pal.isDark);
          }
          drawArrowProjectile(ctx, a.sx, a.sy, a.ex, a.ey, u, pal, pm, i);
        } else if (elapsed >= a.hitMs) {
          if (!a.hitDone) {
            a.hitDone = true;
            session.burstParticles(a.ex, a.ey, partPerHit, {
              angle: 0, spread: 1.2, minSpd: 90, maxSpd: 260,
              shape: 'spark', minLife: 110, maxLife: 220,
            });
          }
          const post = (elapsed - a.hitMs) / Math.max(100, totalMs * 0.24);
          if (post < 1) {
            const ep = easeOutCubic(post);
            const alpha = (1 - post) * pm.bright;
            drawCrossFlare(ctx, a.ex, a.ey, (16 + ep * 18) * pm.scale, 3 * (1 - post), pal.core, alpha * 0.9, (i * 0.4));
            drawRing(ctx, a.ex, a.ey, (6 + ep * 28) * pm.scale, 2 * (1 - post) * pm.lineW, pickGlow(pal, i), alpha * 0.8);
          }
        }
      }
      session.stepAndDrawParticles(dtMs);
    },
  };
}

// [10] arrow_rain：矢の雨・流星矢（敵の上空から多数の光の矢が降り注ぐ）
function archArrowRain(session, ctx, cfg, params) {
  const { coords, pal, pm, totalMs } = session;
  const { hits } = params;
  const hitTimes = buildHitTimes(hits, 0.22, 0.78, totalMs);
  const fallMs = Math.max(85, totalMs * cfg.fallRatio);

  // ヒット用光矢＋見た目を豪華にする装飾光矢
  const extra = 4 + pm.power * 3;
  const rainList = [];
  for (let i = 0; i < hitTimes.length; i++) {
    const tx = coords.hitX + rand(-48, 48) * pm.scale;
    const ty = coords.hitY + rand(-24, 34);
    rainList.push({
      startMs: Math.max(0, hitTimes[i] - fallMs),
      hitMs: hitTimes[i],
      sx: tx - rand(45, 78),
      sy: -20 - rand(0, 35),
      ex: tx, ey: ty,
      isHit: true, done: false,
    });
  }
  for (let i = 0; i < extra; i++) {
    const hms = rand(totalMs * 0.16, totalMs * 0.82);
    const tx = coords.hitX + rand(-68, 68) * pm.scale;
    const ty = coords.hitY + rand(-18, 44);
    rainList.push({
      startMs: Math.max(0, hms - fallMs),
      hitMs: hms,
      sx: tx - rand(45, 78),
      sy: -20 - rand(0, 35),
      ex: tx, ey: ty,
      isHit: false, done: false,
    });
  }

  return {
    hitTimes,
    update(elapsed, dtMs) {
      const p = elapsed / totalMs;
      // 上空の光のカーテン予兆
      if (p < 0.72) {
        const a = Math.sin((p / 0.72) * Math.PI) * 0.55;
        drawGlowCircle(ctx, coords.hitX - 30, 6, 78 * pm.scale, pal.glow, pal.core, a, pal.isDark);
      }

      const partPerHit = Math.max(2, Math.floor(lerp(cfg.particleBudget[0], cfg.particleBudget[1], pm.t) / Math.max(1, Math.min(hits, 8))));

      for (let i = 0; i < rainList.length; i++) {
        const r = rainList[i];
        if (elapsed >= r.startMs && elapsed < r.hitMs) {
          const u = (elapsed - r.startMs) / Math.max(1, r.hitMs - r.startMs);
          drawArrowProjectile(ctx, r.sx, r.sy, r.ex, r.ey, u, pal, pm, i);
        } else if (elapsed >= r.hitMs) {
          if (!r.done) {
            r.done = true;
            if (r.isHit) {
              session.burstParticles(r.ex, r.ey, partPerHit, {
                angle: -Math.PI * 0.5, spread: 1.1, minSpd: 65, maxSpd: 210,
                shape: 'spark', minLife: 110, maxLife: 230,
              });
            }
          }
          const post = (elapsed - r.hitMs) / Math.max(90, totalMs * 0.22);
          if (post < 1) {
            const ep = easeOutCubic(post);
            const alpha = (1 - post) * pm.bright * (r.isHit ? 1 : 0.55);
            drawRing(ctx, r.ex, r.ey + 8, (5 + ep * (r.isHit ? 26 : 16)) * pm.scale, 2 * (1 - post), pickGlow(pal, i), alpha, 0.38);
            if (r.isHit) {
              drawGlowCircle(ctx, r.ex, r.ey, (12 + ep * 14) * pm.scale, pickGlow(pal, i), pal.core, alpha * 0.8, pal.isDark);
            }
          }
        }
      }
      session.stepAndDrawParticles(dtMs);
    },
  };
}

// [11] arrow_pierce：貫通・狙撃（敵の上に照準円が締まり→太く速い一直線が右端まで抜ける）
function archArrowPierce(session, ctx, cfg, params) {
  const { coords, pal, pm, totalMs } = session;
  const lockEnd = totalMs * cfg.lockRatio; // 0.36 まで照準収束
  const hitMs = Math.round(totalMs * 0.45);
  const hitTimes = [hitMs];
  let pierced = false;

  return {
    hitTimes,
    update(elapsed, dtMs) {
      const p = elapsed / totalMs;
      const sx = coords.fromX + 8;
      const sy = coords.fromY;
      const hx = coords.hitX;
      const hy = coords.hitY;
      // 味方→敵を通って画面右端(w + 30)まで一直線に延長
      const slope = (hy - sy) / Math.max(1, hx - sx);
      const endX = coords.w + 30;
      const endY = sy + slope * (endX - sx);

      // 1) 照準の円が出て締まる（0〜lockEnd）
      if (elapsed < lockEnd * 1.12) {
        const u = clamp(elapsed / lockEnd, 0, 1);
        const eu = easeOutCubic(u);
        const fadeOut = elapsed > lockEnd ? 1 - (elapsed - lockEnd) / (lockEnd * 0.12) : 1;
        const rad = lerp(52, 16, eu) * pm.scale;
        const alpha = clamp((u < 0.2 ? u / 0.2 : 1) * fadeOut * pm.bright, 0, 1);

        drawRing(ctx, hx, hy, rad, 2.2 * pm.lineW, pal.glow, alpha);
        drawRing(ctx, hx, hy, rad * 0.52, 1.3 * pm.lineW, pal.core, alpha * 0.85);

        // 照準の十字線（回転しながらロック）
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate((1 - eu) * 0.85);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = pal.core;
        ctx.lineWidth = 1.6 * pm.lineW;
        for (let k = 0; k < 4; k++) {
          ctx.rotate(Math.PI / 2);
          ctx.beginPath();
          ctx.moveTo(rad * 0.45, 0);
          ctx.lineTo(rad * 1.32, 0);
          ctx.stroke();
        }
        ctx.restore();

        // ロック完了の瞬間キラリ
        if (u > 0.85) {
          const k = 1 - Math.abs(u - 0.94) / 0.12;
          drawCrossFlare(ctx, hx, hy, 28 * pm.scale, 3.5, pal.core, clamp(k, 0, 1), 0);
        }
      }

      // 2) 極太・超高速の一直線が敵を貫いて右端まで抜ける
      if (elapsed >= lockEnd) {
        const post = (elapsed - lockEnd) / Math.max(120, totalMs - lockEnd);
        const shootU = clamp(post / 0.18, 0, 1); // 超高速で右端へ到達
        const curEndX = lerp(sx, endX, easeOutCubic(shootU));
        const curEndY = lerp(sy, endY, easeOutCubic(shootU));
        const fade = post < 0.18 ? 1 : clamp(1 - (post - 0.18) / 0.82, 0, 1);
        const lineW = (10 + pm.t * 14) * fade;

        if (elapsed >= hitMs && !pierced) {
          pierced = true;
          const n = Math.round(lerp(cfg.particleBudget[0], cfg.particleBudget[1], pm.t));
          // 貫通方向（右向き）へ鋭く吹き抜ける粒
          session.burstParticles(hx, hy, n, {
            angle: Math.atan2(hy - sy, hx - sx), spread: 0.48,
            minSpd: 180, maxSpd: 440, shape: 'spark', minLife: 140, maxLife: 300,
          });
        }

        if (fade > 0.01) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = clamp(fade * pm.bright, 0, 1);
          ctx.lineCap = 'round';

          // 外光ライン
          ctx.strokeStyle = pal.glow;
          ctx.lineWidth = lineW * 2.2;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(curEndX, curEndY);
          ctx.stroke();

          // 白熱コアライン
          if (pal.isDark) ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle = pal.core;
          ctx.lineWidth = Math.max(1.2, lineW * 0.62);
          ctx.stroke();
          ctx.restore();
        }

        // 貫通点の衝撃リングと斜めフラッシュ
        if (elapsed >= hitMs) {
          const hp = (elapsed - hitMs) / Math.max(100, totalMs - hitMs);
          const eh = easeOutCubic(hp);
          const ha = (1 - hp) * pm.bright;
          drawRing(ctx, hx + 10, hy, (10 + eh * 58) * pm.scale, 3.2 * (1 - hp) * pm.lineW, pal.glow, ha, 1.5);
          drawCrossFlare(ctx, hx, hy, (34 + eh * 44) * pm.scale, 5 * (1 - hp) * pm.scale, pal.core, ha, Math.PI / 4);
        }
      }

      session.stepAndDrawParticles(dtMs);
    },
  };
}

// [12] drain：吸収系（敵に当たった後、小さな光の粒が敵から味方へ戻ってくる）
function archDrain(session, ctx, cfg, params) {
  const { coords, pal, pm, totalMs } = session;
  const { hits } = params;
  const hitTimes = buildHitTimes(hits, 0.16, 0.44, totalMs);
  const triggered = new Array(hitTimes.length).fill(false);

  // 敵から味方へ戻る吸収オーブ（ベジェ曲線で確実に味方へ帰還）
  const orbCount = clamp(Math.round(lerp(cfg.orbCount[0], cfg.orbCount[1], pm.t)) + Math.min(hits, 6), 4, 24);
  const orbs = [];
  for (let i = 0; i < orbCount; i++) {
    const baseHit = hitTimes[i % hitTimes.length];
    const departMs = baseHit + rand(15, 70);
    const arriveMs = Math.min(totalMs * 0.92, departMs + totalMs * rand(0.36, 0.50));
    orbs.push({
      departMs,
      arriveMs,
      sx: coords.hitX + rand(-24, 24),
      sy: coords.hitY + rand(-26, 26),
      ctrlX: lerp(coords.hitX, coords.fromX, rand(0.35, 0.65)),
      ctrlY: coords.hitY + (i % 2 === 0 ? -1 : 1) * rand(28, 74) * pm.scale,
      size: rand(3.5, 6.2) * pm.scale,
      arrived: false,
    });
  }
  let healPulse = 0;

  return {
    hitTimes,
    update(elapsed, dtMs) {
      const fx = coords.fromX;
      const fy = coords.fromY;
      const hx = coords.hitX;
      const hy = coords.hitY;

      // 1) 敵への吸収ヒットパルス
      const sparkPerHit = Math.max(2, Math.floor(lerp(6, 20, pm.t) / Math.max(1, Math.min(hits, 6))));
      for (let i = 0; i < hitTimes.length; i++) {
        const diff = elapsed - hitTimes[i];
        if (diff < 0) continue;
        if (!triggered[i]) {
          triggered[i] = true;
          session.burstParticles(hx, hy, sparkPerHit, {
            minSpd: 50, maxSpd: 150, shape: 'orb',
            minLife: 160, maxLife: 280,
          });
        }
        const u = diff / Math.max(130, totalMs * 0.30);
        if (u < 1) {
          const alpha = (1 - u) * pm.bright;
          // 内側へ吸い込まれる逆リング
          drawRing(ctx, hx, hy, lerp(46, 8, easeOutCubic(u)) * pm.scale, 2.4 * pm.lineW, pickGlow(pal, i), alpha);
          drawGlowCircle(ctx, hx, hy, (26 * (1 - u * 0.5)) * pm.scale, pickGlow(pal, i), pal.core, alpha * 0.8, pal.isDark);
        }
      }

      // 2) 敵から味方へ吸い寄せられて戻る光の粒（ベジェ曲線＋尾）
      healPulse = Math.max(0, healPulse - dtMs * 0.0045);
      for (let i = 0; i < orbs.length; i++) {
        const o = orbs[i];
        if (elapsed < o.departMs) continue;
        if (elapsed < o.arriveMs) {
          const u = (elapsed - o.departMs) / Math.max(1, o.arriveMs - o.departMs);
          const eu = easeInOutQuad(u);
          const inv = 1 - eu;
          const x = inv * inv * o.sx + 2 * inv * eu * o.ctrlX + eu * eu * fx;
          const y = inv * inv * o.sy + 2 * inv * eu * o.ctrlY + eu * eu * fy;

          // 尾の位置
          const pu = easeInOutQuad(Math.max(0, u - 0.14));
          const pinv = 1 - pu;
          const px = pinv * pinv * o.sx + 2 * pinv * pu * o.ctrlX + pu * pu * fx;
          const py = pinv * pinv * o.sy + 2 * pinv * pu * o.ctrlY + pu * pu * fy;

          const glow = pickGlow(pal, i);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const tg = ctx.createLinearGradient(px, py, x, y);
          tg.addColorStop(0, 'rgba(0,0,0,0)');
          tg.addColorStop(1, glow);
          ctx.strokeStyle = tg;
          ctx.lineWidth = o.size * 0.9;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(x, y);
          ctx.stroke();
          ctx.restore();

          drawGlowCircle(ctx, x, y, o.size * 2.1, glow, pal.core, 0.9 * pm.bright, pal.isDark);
        } else if (!o.arrived) {
          o.arrived = true;
          healPulse = Math.min(1, healPulse + 0.35);
          session.spawnParticle({
            x: fx + rand(-14, 14), y: fy + rand(-16, 16),
            vx: rand(-25, 25), vy: rand(-75, -25),
            size: rand(2.2, 4.2) * pm.scale,
            color: pickParticle(pal, i),
            maxLife: rand(130, 220),
            shape: 'orb',
          });
        }
      }

      // 3) 味方への帰還吸収グロー
      if (healPulse > 0.02) {
        drawGlowCircle(ctx, fx, fy, (24 + healPulse * 26) * pm.scale, pal.glow, pal.core, healPulse * 0.7, pal.isDark);
        drawRing(ctx, fx, fy, (18 + (1 - healPulse) * 28) * pm.scale, 2.2 * pm.lineW, pal.particle, healPulse * 0.75);
      }

      session.stepAndDrawParticles(dtMs);
    },
  };
}

// ============================================================================
// 6. 近接の型（前回分 6種 — 同じ playFx2 規格で残す）
// ============================================================================

// 共通：弧を描く斬撃ストローク（刃の先端は終了時に残さない）
function drawSlashArc(ctx, cx, cy, radius, startA, endA, u, pal, pm, widthMul, seed) {
  if (u <= 0 || u >= 1) return;
  const head = lerp(startA, endA, easeOutCubic(Math.min(1, u * 1.45)));
  const tail = lerp(startA, endA, easeInCubic(Math.max(0, (u - 0.16) / 0.84)));
  const alpha = (u < 0.7 ? 1 : (1 - u) / 0.3) * pm.bright;
  const glow = pickGlow(pal, seed);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.lineCap = 'round';
  ctx.strokeStyle = glow;
  ctx.lineWidth = (10 * widthMul) * pm.lineW * (1 - u * 0.45);
  ctx.beginPath();
  ctx.arc(cx, cy, radius, tail, head, endA < startA);
  ctx.stroke();

  if (pal.isDark) ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = pal.core;
  ctx.lineWidth = (3.4 * widthMul) * pm.lineW * (1 - u * 0.45);
  ctx.stroke();
  ctx.restore();
}

// [近接1] slash：単発斬撃
function archSlash(session, ctx, cfg, params) {
  const { coords, pal, pm, totalMs } = session;
  const hitMs = Math.round(totalMs * 0.30);
  let sparked = false;
  return {
    hitTimes: [hitMs],
    update(elapsed, dtMs) {
      const p = elapsed / totalMs;
      if (elapsed >= hitMs && !sparked) {
        sparked = true;
        session.burstParticles(coords.hitX, coords.hitY, Math.round(lerp(8, 36, pm.t)), {
          angle: 0.7, spread: 0.9, minSpd: 100, maxSpd: 290, shape: 'spark',
        });
      }
      drawSlashArc(ctx, coords.hitX - 10, coords.hitY + 6, 56 * pm.scale, -2.2, 0.7, p, pal, pm, 1.0, 0);
      session.stepAndDrawParticles(dtMs);
    },
  };
}

// [近接2] slash_multi：連続斬撃
function archSlashMulti(session, ctx, cfg, params) {
  const { coords, pal, pm, totalMs } = session;
  const { hits } = params;
  const hitTimes = buildHitTimes(hits, 0.16, 0.72, totalMs);
  const arcLife = Math.max(110, totalMs * 0.34);
  const slashes = hitTimes.map((hitMs, i) => ({
    startMs: Math.max(0, hitMs - arcLife * 0.25),
    hitMs,
    cx: coords.hitX + rand(-18, 18),
    cy: coords.hitY + rand(-18, 18),
    r: (42 + rand(-6, 12)) * pm.scale,
    startA: (i % 2 === 0 ? -2.3 : 2.3) + rand(-0.4, 0.4),
    endA: (i % 2 === 0 ? 0.6 : -0.6) + rand(-0.4, 0.4),
    sparked: false,
  }));

  return {
    hitTimes,
    update(elapsed, dtMs) {
      const partPerHit = Math.max(2, Math.floor(lerp(10, 44, pm.t) / Math.max(1, Math.min(hits, 8))));
      for (let i = 0; i < slashes.length; i++) {
        const s = slashes[i];
        const u = (elapsed - s.startMs) / arcLife;
        if (elapsed >= s.hitMs && !s.sparked) {
          s.sparked = true;
          session.burstParticles(s.cx, s.cy, partPerHit, {
            minSpd: 90, maxSpd: 260, shape: 'spark', minLife: 110, maxLife: 220,
          });
        }
        if (u > 0 && u < 1) {
          drawSlashArc(ctx, s.cx, s.cy, s.r, s.startA, s.endA, u, pal, pm, 0.85, i);
        }
      }
      session.stepAndDrawParticles(dtMs);
    },
  };
}

// [近接3] slash_heavy：重斬撃・一閃
function archSlashHeavy(session, ctx, cfg, params) {
  const { coords, pal, pm, totalMs } = session;
  const hitMs = Math.round(totalMs * 0.36);
  let sparked = false;
  const tint = session.addScreenTint(pal.glow);

  return {
    hitTimes: [hitMs],
    update(elapsed, dtMs) {
      const p = elapsed / totalMs;
      if (p < 0.24) {
        drawCrossFlare(ctx, coords.hitX - 38, coords.hitY - 34, 24 * pm.scale, 4, pal.core, Math.sin((p / 0.24) * Math.PI), 0);
      }
      if (elapsed >= hitMs && !sparked) {
        sparked = true;
        session.burstParticles(coords.hitX, coords.hitY, Math.round(lerp(12, 48, pm.t)), {
          minSpd: 120, maxSpd: 340, shape: 'spark',
        });
      }
      if (p >= 0.20) {
        const u = (p - 0.20) / 0.80;
        drawSlashArc(ctx, coords.hitX - 14, coords.hitY + 10, 74 * pm.scale, -2.35, 0.9, u, pal, pm, 1.75, 0);
        if (u > 0.15) {
          const ru = (u - 0.15) / 0.85;
          drawRing(ctx, coords.hitX, coords.hitY, (16 + easeOutCubic(ru) * 86) * pm.scale, 4 * (1 - ru) * pm.lineW, pal.glow, (1 - ru) * pm.bright);
        }
      }
      if (tint) {
        const d = Math.abs(elapsed - hitMs);
        tint.style.opacity = (d < 85 ? (1 - d / 85) * (0.18 + pm.t * 0.16) : 0).toFixed(3);
      }
      session.stepAndDrawParticles(dtMs);
    },
  };
}

// [近接4] thrust：突き・連突き
function archThrust(session, ctx, cfg, params) {
  const { coords, pal, pm, totalMs } = session;
  const { hits } = params;
  const hitTimes = buildHitTimes(hits, 0.18, 0.72, totalMs);
  const life = Math.max(100, totalMs * 0.30);
  const thrusts = hitTimes.map((hitMs, i) => ({
    startMs: Math.max(0, hitMs - life * 0.22),
    hitMs,
    yOff: hits === 1 ? 0 : ((i % 3) - 1) * 14 + rand(-5, 5),
    sparked: false,
  }));

  return {
    hitTimes,
    update(elapsed, dtMs) {
      const partPerHit = Math.max(2, Math.floor(lerp(8, 38, pm.t) / Math.max(1, Math.min(hits, 8))));
      for (let i = 0; i < thrusts.length; i++) {
        const t = thrusts[i];
        const u = (elapsed - t.startMs) / life;
        if (elapsed >= t.hitMs && !t.sparked) {
          t.sparked = true;
          session.burstParticles(coords.hitX + 8, coords.hitY + t.yOff, partPerHit, {
            angle: 0, spread: 0.55, minSpd: 140, maxSpd: 320, shape: 'spark',
          });
        }
        if (u > 0 && u < 1) {
          const sx = coords.hitX - 95 * pm.scale;
          const ex = coords.hitX + 52 * pm.scale;
          const y = coords.hitY + t.yOff;
          const alpha = (1 - u) * pm.bright;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = clamp(alpha, 0, 1);
          const g = ctx.createLinearGradient(sx, y, ex, y);
          g.addColorStop(0, 'rgba(0,0,0,0)');
          g.addColorStop(0.75, pickGlow(pal, i));
          g.addColorStop(1, pal.core);
          ctx.strokeStyle = g;
          ctx.lineWidth = 7 * (1 - u * 0.6) * pm.lineW;
          ctx.beginPath();
          ctx.moveTo(sx, y);
          ctx.lineTo(lerp(sx, ex, easeOutCubic(Math.min(1, u * 2.2))), y);
          ctx.stroke();
          ctx.restore();
        }
      }
      session.stepAndDrawParticles(dtMs);
    },
  };
}

// [近接5] impact：打撃・粉砕
function archImpact(session, ctx, cfg, params) {
  const { coords, pal, pm, totalMs } = session;
  const { hits } = params;
  const hitTimes = buildHitTimes(hits, 0.20, 0.66, totalMs);
  const triggered = new Array(hitTimes.length).fill(false);

  return {
    hitTimes,
    update(elapsed, dtMs) {
      const partPerHit = Math.max(4, Math.floor(lerp(12, 46, pm.t) / Math.max(1, Math.min(hits, 6))));
      for (let i = 0; i < hitTimes.length; i++) {
        const diff = elapsed - hitTimes[i];
        if (diff < 0) continue;
        if (!triggered[i]) {
          triggered[i] = true;
          session.burstParticles(coords.hitX, coords.hitY, partPerHit, {
            minSpd: 100, maxSpd: 310, gravity: 240, shape: 'shard',
          });
        }
        const u = diff / Math.max(140, totalMs * 0.5);
        if (u < 1) {
          const eu = easeOutCubic(u);
          const alpha = (1 - u) * pm.bright;
          drawGlowCircle(ctx, coords.hitX, coords.hitY, (24 + eu * 46) * pm.scale, pickGlow(pal, i), pal.core, alpha * 0.9, pal.isDark);
          drawRing(ctx, coords.hitX, coords.hitY, (12 + eu * 82) * pm.scale, 5 * (1 - u) * pm.lineW, pickGlow(pal, i), alpha);
        }
      }
      session.stepAndDrawParticles(dtMs);
    },
  };
}

// [近接6] spin：回転斬り
function archSpin(session, ctx, cfg, params) {
  const { coords, pal, pm, totalMs } = session;
  const { hits } = params;
  const hitTimes = buildHitTimes(hits, 0.16, 0.72, totalMs);
  const triggered = new Array(hitTimes.length).fill(false);

  return {
    hitTimes,
    update(elapsed, dtMs) {
      const p = elapsed / totalMs;
      const partPerHit = Math.max(2, Math.floor(lerp(10, 42, pm.t) / Math.max(1, Math.min(hits, 8))));
      for (let i = 0; i < hitTimes.length; i++) {
        if (elapsed >= hitTimes[i] && !triggered[i]) {
          triggered[i] = true;
          session.burstParticles(coords.hitX, coords.hitY, partPerHit, {
            minSpd: 90, maxSpd: 260, shape: 'spark',
          });
        }
      }
      const rot = p * Math.PI * (3 + pm.power * 0.6);
      const alpha = (p < 0.75 ? 1 : (1 - p) / 0.25) * pm.bright;
      ctx.save();
      ctx.translate(coords.hitX, coords.hitY);
      ctx.scale(1, 0.42);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = clamp(alpha, 0, 1);
      for (let k = 0; k < 2; k++) {
        ctx.strokeStyle = k === 0 ? pal.glow : pal.core;
        ctx.lineWidth = (k === 0 ? 10 : 3.5) * pm.lineW;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, (66 + k * 4) * pm.scale, rot + k * 0.2, rot + Math.PI * 1.45);
        ctx.stroke();
      }
      ctx.restore();
      session.stepAndDrawParticles(dtMs);
    },
  };
}

// ============================================================================
// 7. 型ごとの設定定義テーブル（FX2_ARCH）
// ============================================================================
const FX2_ARCH = {
  // --- 魔法（7種）---
  bolt: {
    label: '弾魔法', group: 'magic', defaultElem: 'fire',
    durationMs: [380, 680],    // power 1 / 5 の長さ(ms)
    fixedHits: null,           // 複数ヒット可（時間差連射）
    heavyFromPower: 5,         // heavy判定の最小power
    travelRatio: 0.42,         // 弾の飛翔時間比率
    spreadY: 26,               // 連射時の上下ばらつき(px)
    particleBudget: [10, 48],  // power 1 / 5 の粒放出目安
    fn: archBolt,
  },
  lightning: {
    label: '雷撃', group: 'magic', defaultElem: 'thunder',
    durationMs: [360, 680],    // power 1 / 5 の長さ(ms)
    fixedHits: null,           // 複数ヒット可（位置ずらし連続落雷）
    heavyFromPower: 4,         // heavy判定の最小power
    boltLifeRatio: 0.46,       // 1落雷の残光比率
    spreadX: 46,               // 連続落雷の横ばらつき(px)
    particleBudget: [10, 48],  // power 1 / 5 の粒放出目安
    fn: archLightning,
  },
  pillar: {
    label: '火柱・光の柱', group: 'magic', defaultElem: 'fire',
    durationMs: [420, 740],    // power 1 / 5 の長さ(ms)
    fixedHits: null,           // 複数ヒット可（柱の脈動ヒット）
    heavyFromPower: 4,         // heavy判定の最小power
    downwardElems: ['holy'],   // 上から落ちる属性リスト（以外は下から上昇）
    particleBudget: [12, 48],  // power 1 / 5 の粒放出目安
    fn: archPillar,
  },
  burst: {
    label: '爆発・爆光', group: 'magic', defaultElem: 'holy',
    durationMs: [400, 720],    // power 1 / 5 の長さ(ms)
    fixedHits: null,           // 複数ヒット可（連鎖パルス）
    heavyFromPower: 4,         // heavy判定の最小power
    particleBudget: [14, 54],  // power 1 / 5 の粒放出目安
    fn: archBurst,
  },
  freeze: {
    label: '氷結', group: 'magic', defaultElem: 'ice',
    durationMs: [440, 750],    // power 1 / 5 の長さ(ms)
    fixedHits: 1,              // 固定1ヒット（粉砕時）
    heavyFromPower: 4,         // heavy判定の最小power
    shatterRatio: 0.68,        // 氷が砕けるタイミング比率
    particleBudget: [14, 42],  // 粉砕時の粒放出目安（吹雪と合算60以下）
    fn: archFreeze,
  },
  meteor: {
    label: '隕石', group: 'magic', defaultElem: 'fire',
    durationMs: [450, 750],    // power 1 / 5 の長さ(ms)
    fixedHits: null,           // 複数ヒット可（連続落下）
    heavy: true,               // 常にheavy扱い
    fallRatio: 0.40,           // 斜め落下の時間比率
    particleBudget: [16, 52],  // power 1 / 5 の粒放出目安
    fn: archMeteor,
  },
  beam: {
    label: '魔力砲', group: 'magic', defaultElem: 'arcane',
    durationMs: [420, 740],    // power 1 / 5 の長さ(ms)
    fixedHits: null,           // 複数ヒット可（多段照射）
    heavyFromPower: 4,         // heavy判定の最小power
    particleBudget: [12, 48],  // power 1 / 5 の粒放出目安
    fn: archBeam,
  },

  // --- 遠距離・吸収（5種）---
  arrow: {
    label: '矢1本', group: 'ranged', defaultElem: 'wind',
    durationMs: [350, 650],    // power 1 / 5 の長さ(ms)
    fixedHits: 1,              // 固定1ヒット
    heavyFromPower: 5,         // heavy判定の最小power
    particleBudget: [8, 32],   // power 1 / 5 の粒放出目安
    fn: archArrow,
  },
  arrow_multi: {
    label: '連射矢', group: 'ranged', defaultElem: 'wind',
    durationMs: [400, 700],    // power 1 / 5 の長さ(ms)
    fixedHits: null,           // 複数ヒット可（高さをずらし連射）
    heavyFromPower: 5,         // heavy判定の最小power
    flightRatio: 0.26,         // 1本の飛翔時間比率
    heightStep: 15,            // 上下ずらし幅(px)
    particleBudget: [10, 44],  // power 1 / 5 の粒放出目安
    fn: archArrowMulti,
  },
  arrow_rain: {
    label: '矢の雨', group: 'ranged', defaultElem: 'gold',
    durationMs: [420, 740],    // power 1 / 5 の長さ(ms)
    fixedHits: null,           // 複数ヒット可（降り注ぐ光矢）
    heavyFromPower: 4,         // heavy判定の最小power
    fallRatio: 0.26,           // 1本の落下時間比率
    particleBudget: [12, 48],  // power 1 / 5 の粒放出目安
    fn: archArrowRain,
  },
  arrow_pierce: {
    label: '貫通狙撃', group: 'ranged', defaultElem: 'holy',
    durationMs: [420, 720],    // power 1 / 5 の長さ(ms)
    fixedHits: 1,              // 固定1ヒット
    heavyFromPower: 3,         // heavy判定の最小power
    lockRatio: 0.36,           // 照準が締まるまでの比率
    particleBudget: [12, 40],  // power 1 / 5 の粒放出目安
    fn: archArrowPierce,
  },
  drain: {
    label: '吸収', group: 'ranged', defaultElem: 'dark',
    durationMs: [440, 740],    // power 1 / 5 の長さ(ms)
    fixedHits: null,           // 複数ヒット可
    heavyFromPower: 5,         // heavy判定の最小power
    orbCount: [5, 16],         // 味方へ戻る吸収粒の個数目安
    fn: archDrain,
  },

  // --- 近接（前回分 6種）---
  slash: {
    label: '斬撃', group: 'melee', defaultElem: 'gold',
    durationMs: [350, 650], fixedHits: 1, heavyFromPower: 5, fn: archSlash,
  },
  slash_multi: {
    label: '連斬', group: 'melee', defaultElem: 'wind',
    durationMs: [400, 700], fixedHits: null, heavyFromPower: 5, fn: archSlashMulti,
  },
  slash_heavy: {
    label: '重斬撃', group: 'melee', defaultElem: 'fire',
    durationMs: [440, 740], fixedHits: 1, heavy: true, fn: archSlashHeavy,
  },
  thrust: {
    label: '突き', group: 'melee', defaultElem: 'ice',
    durationMs: [360, 660], fixedHits: null, heavyFromPower: 5, fn: archThrust,
  },
  impact: {
    label: '打撃', group: 'melee', defaultElem: 'earth',
    durationMs: [400, 700], fixedHits: null, heavyFromPower: 3, fn: archImpact,
  },
  spin: {
    label: '回転斬り', group: 'melee', defaultElem: 'nature',
    durationMs: [420, 720], fixedHits: null, heavyFromPower: 4, fn: archSpin,
  },
};

// ============================================================================
// 8. 統一エントリポイント：playFx2(layerEl, enemyEl, playerEl, opts)
// ============================================================================
let FX2_FORCE_REDUCED_MOTION = false; // デモのトグル確認用フラグ

function isReducedMotion() {
  if (FX2_FORCE_REDUCED_MOTION) return true;
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

// reduced-motion 専用の穏やかな短フェード演出
function runReducedMotionFade(session, hitTimes) {
  const { ctx, coords, pal, totalMs } = session;
  return {
    hitTimes,
    update(elapsed) {
      const p = clamp(elapsed / totalMs, 0, 1);
      const alpha = Math.sin(p * Math.PI) * 0.55;
      drawGlowCircle(ctx, coords.hitX, coords.hitY, 54, pal.glow, pal.core, alpha, pal.isDark);
    },
  };
}

function playFx2(layerEl, enemyEl, playerEl, opts = {}) {
  if (!layerEl) return { totalMs: 0, hitTimes: [], heavy: false };

  // 連打されたら前の演出を即座に消去
  stopFx2(layerEl);

  const archKey = FX2_ARCH[opts.arch] ? opts.arch : 'bolt';
  const cfg = FX2_ARCH[archKey];
  const elemKey = FX2_PALETTE[opts.elem] ? opts.elem : cfg.defaultElem;
  const pal = FX2_PALETTE[elemKey];
  const pm = calcPowerMetrics(opts.power || 3);
  const hits = cfg.fixedHits ? cfg.fixedHits : clamp(Math.round(opts.hits || 1), 1, 12);
  const speed = typeof opts.speed === 'number' && opts.speed > 0 ? opts.speed : 1;

  // power 1〜5 で長さを補間し、2x/4xは1/2・1/4（最短150ms）に調整
  const rawMs = Math.round(lerp(cfg.durationMs[0], cfg.durationMs[1], pm.t));
  let totalMs = speed >= 1
    ? Math.max(FX2_LIMITS.minFastMs, Math.round(rawMs / speed))
    : Math.round(rawMs / speed);

  const heavy = cfg.heavy === true || (cfg.heavyFromPower != null && pm.power >= cfg.heavyFromPower);
  const coords = resolveCoords(layerEl, opts);

  // reduced-motion 時は閃光・揺れ・粒を出さず短いフェードのみ
  const reduced = isReducedMotion();
  if (reduced) {
    totalMs = Math.min(totalMs, speed >= 1 ? Math.max(FX2_LIMITS.minFastMs, Math.round(240 / speed)) : Math.round(240 / speed));
  }

  const session = createFxSession(layerEl, coords, pal, pm, totalMs);
  layerEl.__fx2State = session;

  const runner = reduced
    ? runReducedMotionFade(session, buildHitTimes(hits, 0.35, 0.65, totalMs))
    : cfg.fn(session, session.ctx, cfg, { hits, elem: elemKey, power: pm.power, speed });

  const startTs = performance.now();
  let lastTs = startTs;

  function frame(now) {
    if (session.cancelled) return;
    const elapsed = now - startTs;
    const dtMs = now - lastTs;
    lastTs = now;

    // 演出終了時に追加要素をすべて破棄
    if (elapsed >= totalMs) {
      stopFx2(layerEl);
      return;
    }

    session.ctx.clearRect(0, 0, coords.w, coords.h);
    runner.update(elapsed, dtMs);
    session.rafId = requestAnimationFrame(frame);
  }

  session.rafId = requestAnimationFrame(frame);

  // 敵の反応は関数内では行わず、戻り値だけを返す
  return {
    totalMs,
    hitTimes: runner.hitTimes,
    heavy,
  };
}

return { play: playFx2, stop: stopFx2, ARCH: FX2_ARCH };
})();

const FXC = (() => {
const FX2_PALETTE = {
  gold:    { core: '#fff9dc', glow: '#f5b82e', spark: '#ffd86b' },
  fire:    { core: '#fff1d6', glow: '#ff5722', spark: '#ffab40' },
  ice:     { core: '#ecfbff', glow: '#38bdf8', spark: '#93e5ff' },
  thunder: { core: '#ffffe0', glow: '#facc15', spark: '#fde047' },
  wind:    { core: '#eafff5', glow: '#34d399', spark: '#86efac' },
  holy:    { core: '#ffffff', glow: '#fde68a', spark: '#fef3c7' },
  dark:    { core: '#f3e8ff', glow: '#9333ea', spark: '#c084fc' },
  arcane:  { core: '#eef2ff', glow: '#6366f1', spark: '#a5b4fc' },
  poison:  { core: '#ecfccb', glow: '#65a30d', spark: '#a3e635' },
  rainbow: { core: '#ffffff', glow: '#ec4899', spark: '#38bdf8', rainbow: true },
  earth:   { core: '#fef3c7', glow: '#d97706', spark: '#fbbf24' },
  nature:  { core: '#ecfdf5', glow: '#22c55e', spark: '#86efac' }
};

// 型ごとの設定テーブル
const FX2_ARCH = {
  // --- 回復（味方位置・優しい温かさ） ---
  heal_motes: {
    label: '小回復', category: 'heal', target: 'player', defaultElem: 'nature',
    durationMs: [400, 760], effectAt: 0.42, heavyAt: 6, singleHit: true,
    particleRange: [12, 48] // 粒の最小〜最大数
  },
  heal_ring: {
    label: '回復', category: 'heal', target: 'player', defaultElem: 'nature',
    durationMs: [400, 820], effectAt: 0.36, heavyAt: 5, singleHit: true,
    particleRange: [14, 52], ringCount: [1, 1, 2, 2, 3] // powerごとの輪の数
  },
  heal_column: {
    label: '大回復', category: 'heal', target: 'player', defaultElem: 'holy',
    durationMs: [420, 880], effectAt: 0.38, heavyAt: 4, singleHit: true,
    particleRange: [16, 54], columnWidth: [38, 96] // 光柱の幅px
  },
  heal_revive: {
    label: '復活系', category: 'heal', target: 'player', defaultElem: 'holy',
    durationMs: [450, 900], effectAt: 0.72, heavyAt: 4, singleHit: true,
    particleRange: [14, 56], featherRange: [5, 16] // 舞う羽根の数
  },
  heal_halo: {
    label: '最上位回復', category: 'heal', target: 'player', defaultElem: 'gold',
    durationMs: [460, 900], effectAt: 0.54, heavyAt: 3, singleHit: true,
    particleRange: [18, 60], screenVeilAt: 5 // 画面全体を淡く染めるpower閾値
  },

  // --- 強化（味方位置・力がみなぎる） ---
  buff_power: {
    label: '攻撃UP', category: 'buff', target: 'player', defaultElem: 'fire',
    durationMs: [400, 860], effectAt: 0.40, heavyAt: 4, singleHit: true,
    particleRange: [14, 56], flameCount: [5, 14] // 揺らぐ炎オーラの束数
  },
  buff_guard: {
    label: '防御UP', category: 'buff', target: 'player', defaultElem: 'gold',
    durationMs: [400, 820], effectAt: 0.52, heavyAt: 4, singleHit: true,
    particleRange: [10, 42], hexLayers: [1, 1, 2, 2, 3] // 六角パネルの層数
  },
  buff_barrier: {
    label: 'バリア', category: 'buff', target: 'player', defaultElem: 'ice',
    durationMs: [400, 840], effectAt: 0.36, heavyAt: 4, singleHit: true,
    particleRange: [10, 44], sweepCount: [1, 3] // 表面を走る光の帯数
  },
  buff_speed: {
    label: '素早さ・回避', category: 'buff', target: 'player', defaultElem: 'wind',
    durationMs: [400, 800], effectAt: 0.34, heavyAt: 5, singleHit: true,
    particleRange: [12, 46], ghostCount: [1, 3] // キャラ残像の数
  },
  buff_focus: {
    label: '集中・会心', category: 'buff', target: 'player', defaultElem: 'thunder',
    durationMs: [400, 800], effectAt: 0.42, heavyAt: 5, singleHit: true,
    particleRange: [10, 40], eyeOffsetY: -26 // 目の高さオフセットpx
  },
  buff_mana: {
    label: '魔力', category: 'buff', target: 'player', defaultElem: 'arcane',
    durationMs: [400, 860], effectAt: 0.68, heavyAt: 4, singleHit: true,
    particleRange: [16, 56], armCount: [2, 5] // 渦の腕数
  },
  buff_reflect: {
    label: '反射・反撃', category: 'buff', target: 'player', defaultElem: 'holy',
    durationMs: [400, 840], effectAt: 0.48, heavyAt: 4, singleHit: true,
    particleRange: [12, 44], sheenCount: [1, 2] // 斜めに走る光の回数
  },
  buff_awaken: {
    label: '降臨・覚醒', category: 'buff', target: 'player', defaultElem: 'gold',
    durationMs: [480, 900], effectAt: 0.44, heavyAt: 3, singleHit: true,
    particleRange: [20, 60], screenVeilAt: 4 // 最派手強化の画面演出閾値
  },

  // --- 弱体（敵位置・じわっと嫌な感じ） ---
  debuff_poison: {
    label: '毒', category: 'debuff', target: 'enemy', defaultElem: 'poison',
    durationMs: [420, 600], effectAt: 0.44, heavyAt: 6, singleHit: true,
    particleRange: [10, 56], bubbleCount: [7, 24] // 浮く泡の数
  },
  debuff_paralyze: {
    label: '痺れ', category: 'debuff', target: 'enemy', defaultElem: 'thunder',
    durationMs: [400, 580], effectAt: 0.35, heavyAt: 6, singleHit: true,
    particleRange: [10, 46], boltCount: [3, 8] // 走る電気の本数
  },
  debuff_mark: {
    label: '印・弱点', category: 'debuff', target: 'enemy', defaultElem: 'fire',
    durationMs: [400, 600], effectAt: 0.58, heavyAt: 5, singleHit: true,
    particleRange: [8, 32], ringLayers: [1, 2] // 照準リングの重数
  },
  debuff_break: {
    label: '防御ダウン', category: 'debuff', target: 'enemy', defaultElem: 'earth',
    durationMs: [420, 600], effectAt: 0.54, heavyAt: 4, singleHit: true,
    particleRange: [12, 54], shardCount: [6, 18] // 砕ける盾の破片数
  }
};

// 同時実行管理・上限値
const FX2_MAX_DOM = 10;
const FX2_MAX_PARTICLES = 60;
const fx2StateMap = new WeakMap();
let fx2ForceReducedMotion = false; // デモ用reduced-motion強制フラグ

// --- ユーティリティ ---
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeInOutSine = (t) => -(Math.cos(Math.PI * clamp(t, 0, 1)) - 1) / 2;
const easeOutQuad = (t) => 1 - (1 - clamp(t, 0, 1)) * (1 - clamp(t, 0, 1));
const easeInQuad = (t) => { const x = clamp(t, 0, 1); return x * x; };

// 決定論的疑似乱数（毎フレームのチラつきを防ぐ）
function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// 16進色 -> RGBA文字列変換（rainbow時は位相に応じて虹色生成）
function palRgba(pal, role, alpha, hueShift = 0) {
  const a = clamp(alpha, 0, 1);
  if (pal.rainbow && role !== 'core') {
    const h = ((hueShift % 360) + 360) % 360;
    const l = role === 'spark' ? 74 : 58;
    return `hsla(${h.toFixed(0)}, 92%, ${l}%, ${a.toFixed(3)})`;
  }
  const hex = pal[role] || pal.glow;
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${a.toFixed(3)})`;
}

// 4芒星（きらり光点）描画
function drawStar4(ctx, x, y, r, color, alpha, rot = 0) {
  if (r <= 0.4 || alpha <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.beginPath();
  const inner = r * 0.22;
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : inner;
    const ang = (i * Math.PI) / 4;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// 柔らかい発光ドット描画
function drawGlowDot(ctx, x, y, r, pal, alpha, hueShift = 0) {
  if (r <= 0.5 || alpha <= 0.01) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, palRgba(pal, 'core', alpha, hueShift));
  g.addColorStop(0.42, palRgba(pal, 'spark', alpha * 0.72, hueShift));
  g.addColorStop(1, palRgba(pal, 'glow', 0, hueShift));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// 正六角形パス描画
function pathHex(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

// 盾シルエットパス描画
function pathShield(ctx, cx, cy, w, h) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy - hh);
  ctx.lineTo(cx + hw, cy - hh * 0.65);
  ctx.lineTo(cx + hw * 0.92, cy + hh * 0.12);
  ctx.quadraticCurveTo(cx + hw * 0.6, cy + hh * 0.75, cx, cy + hh);
  ctx.quadraticCurveTo(cx - hw * 0.6, cy + hh * 0.75, cx - hw * 0.92, cy + hh * 0.12);
  ctx.lineTo(cx - hw, cy - hh * 0.65);
  ctx.closePath();
}

// 羽根シルエット描画
function drawFeather(ctx, x, y, size, angle, pal, alpha, hueShift = 0) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = clamp(alpha, 0, 1);
  // 羽の本体
  ctx.fillStyle = palRgba(pal, 'spark', 0.85, hueShift);
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size * 0.55, -size * 0.15, 0, size * 0.85);
  ctx.quadraticCurveTo(-size * 0.55, -size * 0.15, 0, -size);
  ctx.fill();
  // 中心の羽軸
  ctx.strokeStyle = palRgba(pal, 'core', 0.95, hueShift);
  ctx.lineWidth = Math.max(1, size * 0.11);
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.88);
  ctx.lineTo(0, size);
  ctx.stroke();
  ctx.restore();
}

// 画面全体フェードベール要素を追加（power高時の最上位演出用）
function addScreenVeil(layerEl, state, pal, maxAlpha) {
  if (layerEl.childElementCount >= FX2_MAX_DOM) return null;
  const div = document.createElement('div');
  div.className = 'fxc-veil';
  div.style.background = `radial-gradient(ellipse at 35% 44%, ${palRgba(pal, 'core', 0.55)}, ${palRgba(pal, 'glow', 0.35)} 55%, ${palRgba(pal, 'glow', 0.16)} 100%)`;
  layerEl.appendChild(div);
  state.nodes.push(div);
  return {
    el: div,
    set(t) {
      // ふわりと広がり静かに引く
      const a = Math.sin(clamp(t, 0, 1) * Math.PI) * maxAlpha;
      div.style.opacity = a.toFixed(3);
    }
  };
}

// 粒数計算（必ず上限60個以内に丸める）
function calcParticleCount(cfg, power) {
  const ratio = (power - 1) / 4;
  const raw = Math.round(lerp(cfg.particleRange[0], cfg.particleRange[1], ratio));
  return clamp(raw, 0, FX2_MAX_PARTICLES);
}

// ============================================================================
// 各型の描画ファクトリ（関数は型ごとに分離）
// すべて (env) => (t) => void 形式（t は 0..1 の正規化経過時間）
// ============================================================================

/** 1. 小回復：足元から光の粒がふわっと上がる */
function archHealMotes(env) {
  const { ctx, tx, ty, pal, power, pRatio, cfg } = env;
  const rng = makeRng(101 + power * 17);
  const count = calcParticleCount(cfg, power);
  const footY = ty + 38;
  const spreadX = lerp(24, 52, pRatio);
  const riseH = lerp(64, 126, pRatio);
  const motes = [];
  for (let i = 0; i < count; i++) {
    motes.push({
      ox: (rng() - 0.5) * 2 * spreadX,
      delay: rng() * 0.42,
      life: lerp(0.45, 0.72, rng()),
      rise: riseH * lerp(0.65, 1.15, rng()),
      r: lerp(3.2, 7.2 + pRatio * 3.5, rng()),
      swayAmp: lerp(3, 10, rng()),
      swayFreq: lerp(2, 4.5, rng()),
      phase: rng() * Math.PI * 2,
      star: rng() > 0.62,
      hue: rng() * 360
    });
  }
  env.reportParticles(count);

  return (t) => {
    ctx.globalCompositeOperation = 'lighter';
    // 足元の温かい光だまり
    const glowA = Math.sin(t * Math.PI) * lerp(0.32, 0.65, pRatio);
    ctx.save();
    ctx.translate(tx, footY);
    ctx.scale(1, 0.34);
    drawGlowDot(ctx, 0, 0, lerp(36, 72, pRatio), pal, glowA, t * 240);
    ctx.restore();

    // ふわりと上昇する粒
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      const lt = (t - m.delay) / m.life;
      if (lt <= 0 || lt >= 1) continue;
      const a = Math.sin(lt * Math.PI) * lerp(0.65, 1.0, pRatio);
      const x = tx + m.ox + Math.sin(lt * Math.PI * m.swayFreq + m.phase) * m.swayAmp;
      const y = footY - easeOutQuad(lt) * m.rise;
      drawGlowDot(ctx, x, y, m.r, pal, a, m.hue + t * 180);
      if (m.star && pRatio >= 0.25) {
        drawStar4(ctx, x, y, m.r * 0.85, palRgba(pal, 'core', 1, m.hue), a * 0.9, lt * 1.4);
      }
    }
  };
}

/** 2. 回復：足元に光の輪が広がり、輪から粒が上がる（powerで二重・三重） */
function archHealRing(env) {
  const { ctx, tx, ty, pal, power, pRatio, cfg } = env;
  const rng = makeRng(202 + power * 19);
  const count = calcParticleCount(cfg, power);
  const rings = cfg.ringCount[power - 1];
  const footY = ty + 38;
  const maxR = lerp(38, 76, pRatio);
  const motes = [];
  for (let i = 0; i < count; i++) {
    const ringIdx = i % rings;
    motes.push({
      ang: rng() * Math.PI * 2,
      ringIdx,
      delay: ringIdx * 0.12 + rng() * 0.32,
      life: lerp(0.42, 0.68, rng()),
      rise: lerp(55, 120, pRatio) * lerp(0.7, 1.15, rng()),
      r: lerp(3, 6.5 + pRatio * 3, rng()),
      hue: rng() * 360
    });
  }
  env.reportParticles(count);

  return (t) => {
    ctx.globalCompositeOperation = 'lighter';
    // 足元の光輪（powerで1〜3重）
    for (let k = 0; k < rings; k++) {
      const rt = (t - k * 0.11) / (0.76 - k * 0.05);
      if (rt <= 0 || rt >= 1) continue;
      const rad = lerp(12, maxR * (1 + k * 0.16), easeOutCubic(rt));
      const a = Math.sin(rt * Math.PI) * lerp(0.55, 0.95, pRatio);
      ctx.save();
      ctx.translate(tx, footY);
      ctx.scale(1, 0.36);
      ctx.strokeStyle = palRgba(pal, 'glow', a * 0.85, k * 60 + t * 200);
      ctx.lineWidth = lerp(4, 9, pRatio) * (1 - rt * 0.4);
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = palRgba(pal, 'core', a, k * 60);
      ctx.lineWidth = lerp(1.5, 3, pRatio);
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 輪の縁から上昇する粒
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      const lt = (t - m.delay) / m.life;
      if (lt <= 0 || lt >= 1) continue;
      const rad = maxR * (0.48 + m.ringIdx * 0.18 + lt * 0.22);
      const x = tx + Math.cos(m.ang + lt * 0.6) * rad;
      const baseY = footY + Math.sin(m.ang) * rad * 0.36;
      const y = baseY - easeOutQuad(lt) * m.rise;
      const a = Math.sin(lt * Math.PI) * lerp(0.65, 1.0, pRatio);
      drawGlowDot(ctx, x, y, m.r, pal, a, m.hue + t * 220);
    }
  };
}

/** 3. 大回復：上から柔らかい光の柱が降り、キャラを包む */
function archHealColumn(env) {
  const { ctx, tx, ty, h, pal, power, pRatio, cfg } = env;
  const rng = makeRng(303 + power * 23);
  const count = calcParticleCount(cfg, power);
  const colW = lerp(cfg.columnWidth[0], cfg.columnWidth[1], pRatio);
  const footY = ty + 42;
  const motes = [];
  for (let i = 0; i < count; i++) {
    motes.push({
      ox: (rng() - 0.5) * colW * 1.15,
      delay: 0.1 + rng() * 0.45,
      life: lerp(0.38, 0.65, rng()),
      rise: lerp(65, 145, pRatio) * lerp(0.6, 1.2, rng()),
      r: lerp(2.8, 6.8 + pRatio * 2.5, rng()),
      hue: rng() * 360
    });
  }
  env.reportParticles(count);

  return (t) => {
    ctx.globalCompositeOperation = 'lighter';
    // 上から降りてくる進捗
    const drop = easeOutCubic(clamp(t / 0.28, 0, 1));
    const fade = t < 0.72 ? 1 : 1 - easeInQuad((t - 0.72) / 0.28);
    const botY = lerp(-10, footY, drop);
    const curW = colW * (0.85 + Math.sin(t * Math.PI) * 0.25);

    // 外側の柔らかい光のカーテン
    const grad = ctx.createLinearGradient(tx - curW * 0.75, 0, tx + curW * 0.75, 0);
    grad.addColorStop(0, palRgba(pal, 'glow', 0, t * 180));
    grad.addColorStop(0.28, palRgba(pal, 'glow', fade * lerp(0.22, 0.48, pRatio), t * 180));
    grad.addColorStop(0.5, palRgba(pal, 'core', fade * lerp(0.42, 0.82, pRatio)));
    grad.addColorStop(0.72, palRgba(pal, 'glow', fade * lerp(0.22, 0.48, pRatio), t * 180 + 60));
    grad.addColorStop(1, palRgba(pal, 'glow', 0, t * 180 + 60));
    ctx.fillStyle = grad;
    ctx.fillRect(tx - curW * 0.75, 0, curW * 1.5, botY);

    // 芯の細い光筋（高powerで追加）
    if (pRatio >= 0.25) {
      const coreW = curW * 0.24;
      const g2 = ctx.createLinearGradient(0, 0, 0, botY);
      g2.addColorStop(0, palRgba(pal, 'core', fade * 0.55));
      g2.addColorStop(0.85, palRgba(pal, 'spark', fade * 0.45, t * 220));
      g2.addColorStop(1, palRgba(pal, 'glow', 0));
      ctx.fillStyle = g2;
      ctx.fillRect(tx - coreW * 0.5, 0, coreW, botY);
    }

    // 着地時の柔らかい足元ブルーム
    if (drop > 0.6) {
      const ba = ((drop - 0.6) / 0.4) * fade * lerp(0.45, 0.9, pRatio);
      ctx.save();
      ctx.translate(tx, footY);
      ctx.scale(1, 0.34);
      drawGlowDot(ctx, 0, 0, curW * 0.9, pal, ba, t * 200);
      ctx.restore();
    }

    // 光柱の中を舞い上がる粒
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      const lt = (t - m.delay) / m.life;
      if (lt <= 0 || lt >= 1) continue;
      const x = tx + m.ox + Math.sin(lt * 7 + i) * 5;
      const y = footY - easeOutQuad(lt) * m.rise;
      const a = Math.sin(lt * Math.PI) * lerp(0.65, 1.0, pRatio);
      drawGlowDot(ctx, x, y, m.r, pal, a, m.hue + t * 200);
    }
  };
}

/** 4. 復活系：光の十字と羽根の形が舞い、最後に一瞬強く光る */
function archHealRevive(env) {
  const { ctx, tx, ty, pal, power, pRatio, cfg } = env;
  const rng = makeRng(404 + power * 29);
  const totalParts = calcParticleCount(cfg, power);
  const featherCount = Math.round(lerp(cfg.featherRange[0], cfg.featherRange[1], pRatio));
  const moteCount = Math.max(0, totalParts - featherCount);
  const feathers = [];
  for (let i = 0; i < featherCount; i++) {
    feathers.push({
      ox: (rng() - 0.5) * lerp(58, 128, pRatio),
      oy: lerp(38, -10, rng()),
      delay: rng() * 0.36,
      life: lerp(0.46, 0.72, rng()),
      rise: lerp(54, 118, pRatio) * lerp(0.7, 1.15, rng()),
      size: lerp(7, 12 + pRatio * 4, rng()),
      sway: lerp(8, 20, rng()),
      phase: rng() * Math.PI * 2,
      hue: rng() * 360
    });
  }
  const motes = [];
  for (let i = 0; i < moteCount; i++) {
    motes.push({
      ang: rng() * Math.PI * 2,
      dist: lerp(14, 72 + pRatio * 34, rng()),
      delay: 0.1 + rng() * 0.52,
      life: lerp(0.32, 0.55, rng()),
      r: lerp(2.5, 6.2, rng()),
      hue: rng() * 360
    });
  }
  env.reportParticles(featherCount + moteCount);

  return (t) => {
    ctx.globalCompositeOperation = 'lighter';
    // 光の十字（0〜0.82で展開し輝き、最後に収束フラッシュ）
    const crossIn = easeOutCubic(clamp(t / 0.25, 0, 1));
    const crossOut = t < 0.76 ? 1 : 1 - easeInQuad((t - 0.76) / 0.24);
    const crossA = crossIn * crossOut * lerp(0.55, 0.98, pRatio);
    const crossH = lerp(66, 132, pRatio) * crossIn;
    const crossW = lerp(42, 86, pRatio) * crossIn;
    const thick = lerp(5, 13, pRatio);
    const cy = ty - 6;

    // 十字の外光と芯
    const drawBar = (x1, y1, x2, y2, w, col) => {
      ctx.strokeStyle = col;
      ctx.lineCap = 'round';
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };
    drawBar(tx, cy - crossH * 0.62, tx, cy + crossH * 0.45, thick * 2.2, palRgba(pal, 'glow', crossA * 0.42, t * 180));
    drawBar(tx - crossW * 0.5, cy - crossH * 0.14, tx + crossW * 0.5, cy - crossH * 0.14, thick * 2.1, palRgba(pal, 'glow', crossA * 0.42, t * 180 + 40));
    drawBar(tx, cy - crossH * 0.62, tx, cy + crossH * 0.45, thick * 0.7, palRgba(pal, 'core', crossA));
    drawBar(tx - crossW * 0.5, cy - crossH * 0.14, tx + crossW * 0.5, cy - crossH * 0.14, thick * 0.65, palRgba(pal, 'core', crossA));

    // 舞う羽根
    for (let i = 0; i < feathers.length; i++) {
      const f = feathers[i];
      const lt = (t - f.delay) / f.life;
      if (lt <= 0 || lt >= 1) continue;
      const sway = Math.sin(lt * Math.PI * 3 + f.phase);
      const x = tx + f.ox + sway * f.sway;
      const y = ty + f.oy - easeOutQuad(lt) * f.rise;
      const a = Math.sin(lt * Math.PI) * lerp(0.65, 1.0, pRatio);
      drawFeather(ctx, x, y, f.size, sway * 0.55, pal, a, f.hue + t * 200);
    }

    // 光の粒
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      const lt = (t - m.delay) / m.life;
      if (lt <= 0 || lt >= 1) continue;
      const x = tx + Math.cos(m.ang) * m.dist * (0.5 + lt * 0.65);
      const y = cy + Math.sin(m.ang) * m.dist * 0.7 - lt * 28;
      drawGlowDot(ctx, x, y, m.r, pal, Math.sin(lt * Math.PI) * 0.9, m.hue + t * 240);
    }

    // 最後の一瞬の強い光（復活フラッシュ：0.64〜0.96）
    if (t > 0.64) {
      const ft = clamp((t - 0.64) / 0.32, 0, 1);
      const peak = Math.sin(ft * Math.PI);
      const flashR = lerp(52, 118, pRatio) * (0.45 + easeOutCubic(ft) * 0.75);
      drawGlowDot(ctx, tx, cy, flashR, pal, peak * lerp(0.7, 1.0, pRatio), t * 300);
      drawStar4(ctx, tx, cy, flashR * 0.92, palRgba(pal, 'core', 1), peak * lerp(0.7, 1.0, pRatio), ft * 0.35);
      // 広がる復活リング
      ctx.strokeStyle = palRgba(pal, 'spark', peak * 0.85, t * 260);
      ctx.lineWidth = lerp(2, 5, pRatio) * (1 - ft * 0.5);
      ctx.beginPath();
      ctx.arc(tx, cy, lerp(16, 95, easeOutCubic(ft)), 0, Math.PI * 2);
      ctx.stroke();
    }
  };
}

/** 5. 最上位回復：頭上に光輪、背後に大きな光の円、らせん上昇粒、power 5は画面全体が淡く金色に */
function archHealHalo(env) {
  const { ctx, tx, ty, pal, power, pRatio, cfg, layerEl, state } = env;
  const rng = makeRng(505 + power * 31);
  const count = calcParticleCount(cfg, power);
  const footY = ty + 42;
  const haloY = ty - 46;
  const backR = lerp(42, 84, pRatio);
  const spiralCount = pRatio >= 0.5 ? 2 : 1; // 高powerで二重らせん
  const motes = [];
  for (let i = 0; i < count; i++) {
    motes.push({
      strand: i % spiralCount,
      delay: (i / count) * 0.52,
      life: lerp(0.42, 0.62, rng()),
      r: lerp(3.2, 6.8 + pRatio * 2.5, rng()),
      radScale: lerp(0.72, 1.15, rng()),
      hue: (i / count) * 360
    });
  }
  env.reportParticles(count);

  // power 5 は画面全体が淡く金色（または選択属性色）に染まる
  const veil = power >= cfg.screenVeilAt ? addScreenVeil(layerEl, state, pal, 0.34) : null;

  return (t) => {
    if (veil) veil.set(t);
    ctx.globalCompositeOperation = 'lighter';
    const envA = Math.sin(t * Math.PI);
    const open = easeOutCubic(clamp(t / 0.28, 0, 1));

    // 背後の大きな光の円（聖光輪）
    const curBackR = backR * (0.75 + open * 0.25);
    drawGlowDot(ctx, tx, ty - 6, curBackR * 1.15, pal, envA * lerp(0.28, 0.58, pRatio), t * 180);
    ctx.save();
    ctx.translate(tx, ty - 6);
    ctx.rotate(t * 0.85);
    ctx.strokeStyle = palRgba(pal, 'glow', envA * lerp(0.55, 0.92, pRatio), t * 200);
    ctx.lineWidth = lerp(2.5, 5.5, pRatio);
    ctx.beginPath();
    ctx.arc(0, 0, curBackR, 0, Math.PI * 2);
    ctx.stroke();

    // 高powerで内円と放射光線を追加
    if (pRatio >= 0.4) {
      ctx.strokeStyle = palRgba(pal, 'core', envA * 0.72);
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, curBackR * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      const rays = 8;
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * Math.PI * 2;
        ctx.strokeStyle = palRgba(pal, 'spark', envA * 0.35, i * 45);
        ctx.lineWidth = lerp(1.5, 3, pRatio);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * curBackR * 0.78, Math.sin(a) * curBackR * 0.78);
        ctx.lineTo(Math.cos(a) * curBackR * 1.18, Math.sin(a) * curBackR * 1.18);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 頭上の光輪（天使の輪）
    const haloW = lerp(22, 40, pRatio) * open;
    ctx.save();
    ctx.translate(tx, haloY - Math.sin(t * Math.PI) * 5);
    ctx.scale(1, 0.32);
    ctx.strokeStyle = palRgba(pal, 'glow', envA * 0.9, t * 220);
    ctx.lineWidth = lerp(5, 10, pRatio);
    ctx.beginPath();
    ctx.arc(0, 0, haloW, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = palRgba(pal, 'core', envA);
    ctx.lineWidth = lerp(1.8, 3.2, pRatio);
    ctx.beginPath();
    ctx.arc(0, 0, haloW, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // らせん状に昇る光の粒
    const helixH = lerp(85, 146, pRatio);
    const helixR = lerp(24, 54, pRatio);
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      const lt = (t - m.delay) / m.life;
      if (lt <= 0 || lt >= 1) continue;
      const ang = lt * Math.PI * 4.2 + m.strand * Math.PI;
      const rad = helixR * m.radScale * (1 - lt * 0.25);
      const x = tx + Math.cos(ang) * rad;
      const y = footY - easeOutQuad(lt) * helixH + Math.sin(ang) * 7;
      const a = Math.sin(lt * Math.PI) * lerp(0.7, 1.0, pRatio);
      drawGlowDot(ctx, x, y, m.r, pal, a, m.hue + t * 260);
      if (i % 5 === 0 && pRatio >= 0.5) {
        drawStar4(ctx, x, y, m.r * 0.9, palRgba(pal, 'core', 1), a * 0.85, lt * 2);
      }
    }
  };
}

/** 6. 攻撃UP：オーラが足元から炎のように揺らいで立ち上がる */
function archBuffPower(env) {
  const { ctx, tx, ty, pal, power, pRatio, cfg } = env;
  const rng = makeRng(606 + power * 37);
  const count = calcParticleCount(cfg, power);
  const flames = Math.round(lerp(cfg.flameCount[0], cfg.flameCount[1], pRatio));
  const footY = ty + 42;
  const auraW = lerp(28, 60, pRatio);
  const auraH = lerp(64, 134, pRatio);

  const tongues = [];
  for (let i = 0; i < flames; i++) {
    const u = flames > 1 ? (i / (flames - 1)) * 2 - 1 : 0;
    tongues.push({
      ox: u * auraW * 0.85,
      hScale: (1 - Math.abs(u) * 0.42) * lerp(0.75, 1.18, rng()),
      w: lerp(10, 22, pRatio) * lerp(0.75, 1.2, rng()),
      phase: rng() * Math.PI * 2,
      speed: lerp(8, 15, rng()),
      hue: rng() * 120
    });
  }
  const sparks = [];
  for (let i = 0; i < count; i++) {
    sparks.push({
      ox: (rng() - 0.5) * auraW * 2.1,
      delay: rng() * 0.5,
      life: lerp(0.32, 0.56, rng()),
      rise: lerp(70, 155, pRatio) * lerp(0.7, 1.2, rng()),
      r: lerp(2.2, 5.5 + pRatio * 2, rng()),
      drift: (rng() - 0.5) * 26,
      hue: rng() * 360
    });
  }
  env.reportParticles(count);

  return (t) => {
    ctx.globalCompositeOperation = 'lighter';
    const riseIn = easeOutCubic(clamp(t / 0.24, 0, 1));
    const fadeOut = t < 0.72 ? 1 : 1 - easeInQuad((t - 0.72) / 0.28);
    const powerA = riseIn * fadeOut;

    // 揺らぐ炎オーラの束
    for (let i = 0; i < tongues.length; i++) {
      const f = tongues[i];
      const sway = Math.sin(t * f.speed + f.phase) * lerp(6, 14, pRatio);
      const h = auraH * f.hScale * riseIn * (0.88 + Math.sin(t * 14 + f.phase) * 0.12);
      const bx = tx + f.ox;
      const tipX = bx + sway;
      const tipY = footY - h;

      const grad = ctx.createLinearGradient(bx, footY, tipX, tipY);
      grad.addColorStop(0, palRgba(pal, 'core', powerA * lerp(0.55, 0.9, pRatio)));
      grad.addColorStop(0.45, palRgba(pal, 'glow', powerA * lerp(0.55, 0.85, pRatio), f.hue + t * 240));
      grad.addColorStop(1, palRgba(pal, 'glow', 0, f.hue + t * 240));

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(bx - f.w * 0.65, footY);
      ctx.quadraticCurveTo(bx - f.w * 0.55 + sway * 0.4, footY - h * 0.5, tipX, tipY);
      ctx.quadraticCurveTo(bx + f.w * 0.55 + sway * 0.4, footY - h * 0.5, bx + f.w * 0.65, footY);
      ctx.closePath();
      ctx.fill();
    }

    // 気合の衝撃リング（足元）
    const rt = clamp(t / 0.58, 0, 1);
    if (rt < 1) {
      ctx.save();
      ctx.translate(tx, footY);
      ctx.scale(1, 0.34);
      ctx.strokeStyle = palRgba(pal, 'spark', (1 - rt) * lerp(0.5, 0.95, pRatio), t * 260);
      ctx.lineWidth = lerp(2.5, 6.5, pRatio) * (1 - rt * 0.5);
      ctx.beginPath();
      ctx.arc(0, 0, lerp(14, auraW * 1.65, easeOutCubic(rt)), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 勢いよく舞い上がる火の粉
    for (let i = 0; i < sparks.length; i++) {
      const s = sparks[i];
      const lt = (t - s.delay) / s.life;
      if (lt <= 0 || lt >= 1) continue;
      const x = tx + s.ox + s.drift * lt + Math.sin(lt * 10 + i) * 4;
      const y = footY - easeOutCubic(lt) * s.rise;
      const a = Math.sin(lt * Math.PI) * lerp(0.7, 1.0, pRatio);
      drawGlowDot(ctx, x, y, s.r, pal, a, s.hue + t * 240);
    }
  };
}

/** 7. 防御UP：六角形パネルが集まって盾の形になり、一瞬光って消える */
function archBuffGuard(env) {
  const { ctx, tx, ty, pal, power, pRatio, cfg } = env;
  const rng = makeRng(707 + power * 41);
  const layers = cfg.hexLayers[power - 1];
  const hexR = lerp(11, 14, pRatio);
  const dx = hexR * Math.sqrt(3) * 1.04;
  const dy = hexR * 1.54;
  const cx = tx + 16; // キャラの前方寄りに盾展開
  const cy = ty - 2;

  // 六角格子で盾シルエットのパネル群を生成
  const cells = [];
  const maxRing = layers;
  for (let row = -maxRing; row <= maxRing; row++) {
    for (let col = -maxRing; col <= maxRing; col++) {
      const x = (col + (row % 2 !== 0 ? 0.5 : 0)) * dx;
      const y = row * dy;
      const dist = Math.hypot(x * 1.05, y * 0.88);
      if (dist <= hexR * (1.2 + layers * 1.28)) {
        const ang = Math.atan2(y, x) + (rng() - 0.5) * 0.4;
        const flyDist = lerp(42, 92, pRatio) * lerp(0.7, 1.2, rng());
        cells.push({
          tx: cx + x, ty: cy + y,
          sx: cx + x + Math.cos(ang) * flyDist,
          sy: cy + y + Math.sin(ang) * flyDist,
          delay: (dist / 80) * 0.14,
          hue: rng() * 360
        });
      }
    }
  }
  const sparkCount = calcParticleCount(cfg, power);
  const sparks = [];
  for (let i = 0; i < sparkCount; i++) {
    const a = rng() * Math.PI * 2;
    sparks.push({
      ang: a,
      dist: lerp(24, 68 + pRatio * 24, rng()),
      r: lerp(2.2, 5.0, rng()),
      hue: rng() * 360
    });
  }
  env.reportParticles(sparkCount);

  return (t) => {
    ctx.globalCompositeOperation = 'lighter';
    const assembleEnd = 0.44;
    const flashT = clamp((t - 0.44) / 0.22, 0, 1);
    const fadeOut = t < 0.68 ? 1 : 1 - easeInQuad((t - 0.68) / 0.32);

    // 六角形パネルの集結と発光
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      const mt = easeOutCubic(clamp((t - c.delay) / (assembleEnd - c.delay * 0.5), 0, 1));
      const x = lerp(c.sx, c.tx, mt);
      const y = lerp(c.sy, c.ty, mt);
      const scale = lerp(0.45, 1.0, mt);
      const flashBoost = t >= 0.44 ? Math.sin(flashT * Math.PI) * 0.55 : 0;
      const a = mt * fadeOut;

      ctx.save();
      pathHex(ctx, x, y, hexR * 0.92 * scale);
      ctx.fillStyle = palRgba(pal, 'glow', a * (0.24 + flashBoost), c.hue + t * 180);
      ctx.fill();
      ctx.strokeStyle = palRgba(pal, flashBoost > 0.2 ? 'core' : 'spark', a * (0.75 + flashBoost * 0.4), c.hue + t * 180);
      ctx.lineWidth = lerp(1.2, 2.2, pRatio);
      ctx.stroke();
      ctx.restore();
    }

    // 組み上がった瞬間の盾の輪郭フラッシュ
    if (t >= 0.42) {
      const st = clamp((t - 0.42) / 0.36, 0, 1);
      const peak = Math.sin(st * Math.PI);
      const sw = lerp(52, 92, pRatio);
      const sh = lerp(64, 112, pRatio);
      pathShield(ctx, cx, cy, sw, sh);
      ctx.strokeStyle = palRgba(pal, 'core', peak * lerp(0.75, 1.0, pRatio));
      ctx.lineWidth = lerp(2.5, 5.5, pRatio);
      ctx.stroke();
      ctx.fillStyle = palRgba(pal, 'spark', peak * lerp(0.18, 0.38, pRatio), t * 240);
      ctx.fill();

      // ロック時の飛び散り粒
      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        const x = cx + Math.cos(s.ang) * s.dist * easeOutCubic(st);
        const y = cy + Math.sin(s.ang) * s.dist * easeOutCubic(st);
        drawGlowDot(ctx, x, y, s.r, pal, (1 - st) * 0.9, s.hue + t * 240);
      }
    }
  };
}

/** 8. バリア：半透明の泡（球体）がキャラを包み、表面に光が走る */
function archBuffBarrier(env) {
  const { ctx, tx, ty, pal, power, pRatio, cfg } = env;
  const rng = makeRng(808 + power * 43);
  const count = calcParticleCount(cfg, power);
  const sweeps = Math.round(lerp(cfg.sweepCount[0], cfg.sweepCount[1], pRatio));
  const maxR = lerp(42, 68, pRatio);
  const motes = [];
  for (let i = 0; i < count; i++) {
    motes.push({
      ang: rng() * Math.PI * 2,
      speed: lerp(1.5, 3.6, rng()) * (rng() > 0.5 ? 1 : -1),
      tilt: lerp(-0.5, 0.5, rng()),
      r: lerp(2, 4.8, rng()),
      hue: rng() * 360
    });
  }
  env.reportParticles(count);

  return (t) => {
    ctx.globalCompositeOperation = 'lighter';
    const open = easeOutCubic(clamp(t / 0.26, 0, 1));
    const fade = t < 0.74 ? 1 : 1 - easeInQuad((t - 0.74) / 0.26);
    const rad = maxR * (0.45 + open * 0.55) * (1 + Math.sin(t * Math.PI * 2) * 0.03);
    const cy = ty - 2;

    // 球体の半透明グラデーション（リムが明るく中央は透明寄り）
    const g = ctx.createRadialGradient(tx - rad * 0.24, cy - rad * 0.26, rad * 0.1, tx, cy, rad);
    g.addColorStop(0, palRgba(pal, 'core', fade * lerp(0.08, 0.18, pRatio)));
    g.addColorStop(0.62, palRgba(pal, 'glow', fade * lerp(0.14, 0.28, pRatio), t * 180));
    g.addColorStop(0.92, palRgba(pal, 'spark', fade * lerp(0.45, 0.8, pRatio), t * 220));
    g.addColorStop(1, palRgba(pal, 'core', 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(tx, cy, rad, 0, Math.PI * 2);
    ctx.fill();

    // 外周リム線
    ctx.strokeStyle = palRgba(pal, 'core', fade * lerp(0.55, 0.95, pRatio));
    ctx.lineWidth = lerp(1.5, 3.2, pRatio);
    ctx.beginPath();
    ctx.arc(tx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();

    // 表面を走る光の帯（クリップして球面ハイライト）
    ctx.save();
    ctx.beginPath();
    ctx.arc(tx, cy, rad, 0, Math.PI * 2);
    ctx.clip();
    for (let s = 0; s < sweeps; s++) {
      const st = clamp((t - 0.14 - s * 0.16) / 0.44, 0, 1);
      if (st <= 0 || st >= 1) continue;
      const sx = lerp(tx - rad * 1.4, tx + rad * 1.4, easeInOutSine(st));
      const bandW = lerp(10, 22, pRatio);
      ctx.save();
      ctx.translate(sx, cy);
      ctx.rotate(-0.42 + s * 0.28);
      const sg = ctx.createLinearGradient(-bandW, 0, bandW, 0);
      sg.addColorStop(0, palRgba(pal, 'core', 0));
      sg.addColorStop(0.5, palRgba(pal, 'core', Math.sin(st * Math.PI) * lerp(0.55, 0.92, pRatio)));
      sg.addColorStop(1, palRgba(pal, 'core', 0));
      ctx.fillStyle = sg;
      ctx.fillRect(-bandW, -rad * 1.5, bandW * 2, rad * 3);
      ctx.restore();
    }
    ctx.restore();

    // 球面を巡る光の粒
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      const ang = m.ang + t * Math.PI * m.speed;
      const x = tx + Math.cos(ang) * rad * 0.96;
      const y = cy + Math.sin(ang) * rad * (0.42 + m.tilt * 0.4);
      const a = Math.sin(t * Math.PI) * lerp(0.55, 0.95, pRatio);
      drawGlowDot(ctx, x, y, m.r, pal, a, m.hue + t * 240);
    }
  };
}

/** 9. 素早さ・回避：横に流れる風の線と、キャラの残像 */
function archBuffSpeed(env) {
  const { ctx, tx, ty, pal, power, pRatio, cfg } = env;
  const rng = makeRng(909 + power * 47);
  const count = calcParticleCount(cfg, power);
  const ghosts = Math.round(lerp(cfg.ghostCount[0], cfg.ghostCount[1], pRatio));
  const lineCount = Math.round(lerp(5, 15, pRatio));
  const lines = [];
  for (let i = 0; i < lineCount; i++) {
    lines.push({
      oy: (rng() - 0.5) * lerp(64, 118, pRatio),
      len: lerp(44, 130 + pRatio * 50, rng()),
      delay: rng() * 0.45,
      life: lerp(0.28, 0.48, rng()),
      w: lerp(1.5, 3.8, rng()),
      hue: rng() * 360
    });
  }
  const flecks = [];
  for (let i = 0; i < count; i++) {
    flecks.push({
      oy: (rng() - 0.5) * 96,
      delay: rng() * 0.55,
      life: lerp(0.25, 0.45, rng()),
      speed: lerp(85, 195, pRatio) * lerp(0.7, 1.3, rng()),
      r: lerp(2, 4.5, rng()),
      hue: rng() * 360
    });
  }
  env.reportParticles(count);

  return (t) => {
    ctx.globalCompositeOperation = 'lighter';
    // キャラ残像（横にブレて戻る光シルエット）
    for (let g = 0; g < ghosts; g++) {
      const gt = clamp((t - g * 0.08) / 0.62, 0, 1);
      if (gt <= 0 || gt >= 1) continue;
      const dir = g % 2 === 0 ? -1 : 1;
      const offset = dir * Math.sin(gt * Math.PI) * lerp(24, 52, pRatio) * (1 + g * 0.25);
      const a = Math.sin(gt * Math.PI) * lerp(0.32, 0.58, pRatio);
      const gx = tx + offset;
      ctx.save();
      ctx.fillStyle = palRgba(pal, 'spark', a, g * 80 + t * 240);
      // キャラシルエット簡易形（頭＋体＋マント）
      ctx.beginPath();
      ctx.arc(gx, ty - 18, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(gx - 15, ty - 6);
      ctx.lineTo(gx + 15, ty - 6);
      ctx.lineTo(gx + 20, ty + 32);
      ctx.lineTo(gx - 22, ty + 32);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 横に流れる風のスピードライン
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      const lt = (t - l.delay) / l.life;
      if (lt <= 0 || lt >= 1) continue;
      const sx = tx - 90 + easeOutQuad(lt) * 190;
      const y = ty + l.oy;
      const a = Math.sin(lt * Math.PI) * lerp(0.55, 0.95, pRatio);
      const grad = ctx.createLinearGradient(sx - l.len, y, sx, y);
      grad.addColorStop(0, palRgba(pal, 'glow', 0, l.hue + t * 240));
      grad.addColorStop(0.65, palRgba(pal, 'spark', a * 0.85, l.hue + t * 240));
      grad.addColorStop(1, palRgba(pal, 'core', a));
      ctx.strokeStyle = grad;
      ctx.lineCap = 'round';
      ctx.lineWidth = l.w;
      ctx.beginPath();
      ctx.moveTo(sx - l.len, y);
      ctx.quadraticCurveTo(sx - l.len * 0.5, y - 5, sx, y);
      ctx.stroke();
    }

    // 風に乗る粒
    for (let i = 0; i < flecks.length; i++) {
      const f = flecks[i];
      const lt = (t - f.delay) / f.life;
      if (lt <= 0 || lt >= 1) continue;
      const x = tx - 56 + lt * f.speed;
      const y = ty + f.oy + Math.sin(lt * 8 + i) * 4;
      drawGlowDot(ctx, x, y, f.r, pal, Math.sin(lt * Math.PI) * 0.9, f.hue + t * 240);
    }
  };
}

/** 10. 集中・会心：目の高さに小さな光がきらりと光り、細い線が前方へ伸びる */
function archBuffFocus(env) {
  const { ctx, tx, ty, w, pal, power, pRatio, cfg } = env;
  const rng = makeRng(1010 + power * 53);
  const count = calcParticleCount(cfg, power);
  const eyeX = tx + 6;
  const eyeY = ty + cfg.eyeOffsetY;
  const beamLen = lerp(w * 0.24, w * 0.56, pRatio);
  const sparks = [];
  for (let i = 0; i < count; i++) {
    sparks.push({
      dist: rng() * beamLen,
      oy: (rng() - 0.5) * lerp(8, 22, pRatio),
      delay: 0.26 + rng() * 0.35,
      life: lerp(0.24, 0.44, rng()),
      r: lerp(1.8, 4.4, rng()),
      hue: rng() * 360
    });
  }
  env.reportParticles(count);

  return (t) => {
    ctx.globalCompositeOperation = 'lighter';
    // 収束リング（0〜0.34）
    if (t < 0.42) {
      const ct = clamp(t / 0.38, 0, 1);
      const rad = lerp(42 + pRatio * 24, 4, easeOutCubic(ct));
      const a = Math.sin(ct * Math.PI) * lerp(0.5, 0.9, pRatio);
      ctx.strokeStyle = palRgba(pal, 'spark', a, t * 240);
      ctx.lineWidth = lerp(1.4, 2.8, pRatio);
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 目の高さの「きらり」光点（0.16〜0.88）
    if (t > 0.14 && t < 0.92) {
      const gt = clamp((t - 0.14) / 0.76, 0, 1);
      const peak = Math.pow(Math.sin(gt * Math.PI), 0.75);
      const starR = lerp(16, 36, pRatio) * (0.65 + peak * 0.55);
      drawGlowDot(ctx, eyeX, eyeY, starR * 0.95, pal, peak * 0.85, t * 260);
      drawStar4(ctx, eyeX, eyeY, starR, palRgba(pal, 'core', 1), peak, gt * 0.45);
      if (pRatio >= 0.5) {
        drawStar4(ctx, eyeX, eyeY, starR * 0.65, palRgba(pal, 'spark', 1, t * 280), peak * 0.8, Math.PI / 4 + gt * 0.45);
      }
    }

    // 前方へ鋭く伸びる細い光線（0.24〜0.94）
    if (t > 0.24) {
      const bt = clamp((t - 0.24) / 0.68, 0, 1);
      const reach = easeOutCubic(clamp(bt / 0.35, 0, 1));
      const fade = bt < 0.55 ? 1 : 1 - easeInQuad((bt - 0.55) / 0.45);
      const ex = eyeX + beamLen * reach;

      // 外側の細い光線
      const g = ctx.createLinearGradient(eyeX, eyeY, ex, eyeY);
      g.addColorStop(0, palRgba(pal, 'core', fade * 0.95));
      g.addColorStop(0.55, palRgba(pal, 'spark', fade * 0.78, t * 260));
      g.addColorStop(1, palRgba(pal, 'glow', 0, t * 260));
      ctx.strokeStyle = g;
      ctx.lineCap = 'round';
      ctx.lineWidth = lerp(2.6, 6.2, pRatio);
      ctx.beginPath();
      ctx.moveTo(eyeX, eyeY);
      ctx.lineTo(ex, eyeY);
      ctx.stroke();

      // 芯のレーザー線
      ctx.strokeStyle = palRgba(pal, 'core', fade);
      ctx.lineWidth = lerp(1.0, 2.2, pRatio);
      ctx.beginPath();
      ctx.moveTo(eyeX, eyeY);
      ctx.lineTo(ex, eyeY);
      ctx.stroke();
    }

    // 光線沿いの微細スパーク
    for (let i = 0; i < sparks.length; i++) {
      const s = sparks[i];
      const lt = (t - s.delay) / s.life;
      if (lt <= 0 || lt >= 1) continue;
      const x = eyeX + s.dist * (0.4 + lt * 0.6);
      const y = eyeY + s.oy * (1 - lt * 0.4);
      drawGlowDot(ctx, x, y, s.r, pal, Math.sin(lt * Math.PI) * 0.9, s.hue + t * 280);
    }
  };
}

/** 11. 魔力：青紫の光の渦がキャラの周りを回り、中心に吸い込まれる */
function archBuffMana(env) {
  const { ctx, tx, ty, pal, power, pRatio, cfg } = env;
  const rng = makeRng(1111 + power * 59);
  const count = calcParticleCount(cfg, power);
  const arms = Math.round(lerp(cfg.armCount[0], cfg.armCount[1], pRatio));
  const maxR = lerp(52, 96, pRatio);
  const orbs = [];
  for (let i = 0; i < count; i++) {
    orbs.push({
      ang0: (i / count) * Math.PI * 2 + rng() * 0.4,
      radScale: lerp(0.65, 1.15, rng()),
      delay: rng() * 0.25,
      r: lerp(2.6, 5.8 + pRatio * 2.2, rng()),
      hue: (i / count) * 360
    });
  }
  env.reportParticles(count);

  return (t) => {
    ctx.globalCompositeOperation = 'lighter';
    const cy = ty - 2;
    const pull = easeInQuad(clamp(t / 0.72, 0, 1));
    const vortexA = t < 0.74 ? Math.sin(clamp(t / 0.74, 0, 1) * Math.PI) : 0;

    // 回転しながら収束する光の渦アーム
    if (vortexA > 0.01) {
      for (let a = 0; a < arms; a++) {
        const baseAng = (a / arms) * Math.PI * 2 + t * Math.PI * 3.6;
        ctx.strokeStyle = palRgba(pal, 'glow', vortexA * lerp(0.45, 0.85, pRatio), a * 65 + t * 220);
        ctx.lineWidth = lerp(2.2, 5.2, pRatio);
        ctx.lineCap = 'round';
        ctx.beginPath();
        const steps = 16;
        for (let s = 0; s <= steps; s++) {
          const u = s / steps; // 0:外 -> 1:内
          const rad = maxR * (1 - pull * 0.82) * (1 - u * 0.72);
          const ang = baseAng + u * 2.1;
          const x = tx + Math.cos(ang) * rad;
          const y = cy + Math.sin(ang) * rad * 0.62;
          if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }

    // 渦に沿って中心に吸い込まれる魔力粒
    for (let i = 0; i < orbs.length; i++) {
      const o = orbs[i];
      const lt = clamp((t - o.delay) / 0.66, 0, 1);
      if (lt <= 0 || lt >= 1) continue;
      const rad = maxR * o.radScale * (1 - easeInQuad(lt));
      const ang = o.ang0 + lt * Math.PI * 3.8;
      const x = tx + Math.cos(ang) * rad;
      const y = cy + Math.sin(ang) * rad * 0.62;
      const a = Math.sin(lt * Math.PI) * lerp(0.68, 1.0, pRatio);
      drawGlowDot(ctx, x, y, o.r, pal, a, o.hue + t * 240);
    }

    // 吸収完了時のコア閃光（0.60〜0.96）
    if (t > 0.60) {
      const pt = clamp((t - 0.60) / 0.36, 0, 1);
      const peak = Math.sin(pt * Math.PI);
      const r = lerp(24, 62, pRatio) * (0.5 + easeOutCubic(pt) * 0.6);
      drawGlowDot(ctx, tx, cy, r, pal, peak * lerp(0.65, 1.0, pRatio), t * 280);
      ctx.strokeStyle = palRgba(pal, 'core', peak * 0.85);
      ctx.lineWidth = lerp(1.8, 3.8, pRatio);
      ctx.beginPath();
      ctx.arc(tx, cy, r * 0.9, 0, Math.PI * 2);
      ctx.stroke();
    }
  };
}

/** 12. 反射・反撃：キャラの前に鏡のような光の板が現れ、斜めに光が走る */
function archBuffReflect(env) {
  const { ctx, tx, ty, pal, power, pRatio, cfg } = env;
  const rng = makeRng(1212 + power * 61);
  const count = calcParticleCount(cfg, power);
  const sheens = Math.round(lerp(cfg.sheenCount[0], cfg.sheenCount[1], pRatio));
  const mx = tx + 34;
  const my = ty - 2;
  const mw = lerp(26, 44, pRatio);
  const mh = lerp(66, 108, pRatio);
  const sparks = [];
  for (let i = 0; i < count; i++) {
    sparks.push({
      ox: (rng() - 0.5) * mw * 1.1,
      oy: (rng() - 0.5) * mh * 0.95,
      delay: 0.22 + rng() * 0.45,
      life: lerp(0.24, 0.42, rng()),
      r: lerp(2.2, 5.5, rng()),
      hue: rng() * 360
    });
  }
  env.reportParticles(count);

  const pathMirror = (w, h) => {
    const hw = w * 0.5, hh = h * 0.5, cut = w * 0.26;
    ctx.beginPath();
    ctx.moveTo(mx - hw + cut, my - hh);
    ctx.lineTo(mx + hw, my - hh + cut * 0.8);
    ctx.lineTo(mx + hw - cut, my + hh);
    ctx.lineTo(mx - hw, my + hh - cut * 0.8);
    ctx.closePath();
  };

  return (t) => {
    ctx.globalCompositeOperation = 'lighter';
    const open = easeOutCubic(clamp(t / 0.22, 0, 1));
    const fade = t < 0.74 ? 1 : 1 - easeInQuad((t - 0.74) / 0.26);
    const curW = mw * open;
    const curH = mh * (0.65 + open * 0.35);

    // 鏡面の本体
    ctx.save();
    pathMirror(curW, curH);
    const mg = ctx.createLinearGradient(mx - curW, my - curH * 0.5, mx + curW, my + curH * 0.5);
    mg.addColorStop(0, palRgba(pal, 'core', fade * lerp(0.22, 0.42, pRatio)));
    mg.addColorStop(0.5, palRgba(pal, 'glow', fade * lerp(0.25, 0.5, pRatio), t * 200));
    mg.addColorStop(1, palRgba(pal, 'spark', fade * lerp(0.22, 0.42, pRatio), t * 200 + 60));
    ctx.fillStyle = mg;
    ctx.fill();

    // 鏡の枠
    ctx.strokeStyle = palRgba(pal, 'core', fade * lerp(0.65, 1.0, pRatio));
    ctx.lineWidth = lerp(1.8, 3.5, pRatio);
    ctx.stroke();

    // 斜めに走る反射光（鏡面でクリップ）
    ctx.clip();
    for (let s = 0; s < sheens; s++) {
      const st = clamp((t - 0.22 - s * 0.22) / 0.34, 0, 1);
      if (st <= 0 || st >= 1) continue;
      const py = lerp(my - curH * 0.9, my + curH * 0.9, easeInOutSine(st));
      ctx.save();
      ctx.translate(mx, py);
      ctx.rotate(-0.55);
      const bw = lerp(7, 16, pRatio);
      const sg = ctx.createLinearGradient(0, -bw, 0, bw);
      sg.addColorStop(0, palRgba(pal, 'core', 0));
      sg.addColorStop(0.5, palRgba(pal, 'core', Math.sin(st * Math.PI) * 0.95));
      sg.addColorStop(1, palRgba(pal, 'core', 0));
      ctx.fillStyle = sg;
      ctx.fillRect(-curW * 2, -bw, curW * 4, bw * 2);
      ctx.restore();
    }
    ctx.restore();

    // 高powerで背面に二重枠
    if (pRatio >= 0.5) {
      pathMirror(curW * 1.24, curH * 1.12);
      ctx.strokeStyle = palRgba(pal, 'spark', fade * 0.42, t * 220);
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // 鏡面きらめき粒
    for (let i = 0; i < sparks.length; i++) {
      const s = sparks[i];
      const lt = (t - s.delay) / s.life;
      if (lt <= 0 || lt >= 1) continue;
      const a = Math.sin(lt * Math.PI) * lerp(0.65, 1.0, pRatio);
      drawStar4(ctx, mx + s.ox, my + s.oy, s.r * 1.35, palRgba(pal, 'core', 1, s.hue), a, lt * 1.2);
    }
  };
}

/** 13. 降臨・覚醒：金色の大きな光の柱＋オーラ＋足元の魔法陣（強化で一番派手） */
function archBuffAwaken(env) {
  const { ctx, tx, ty, pal, power, pRatio, cfg, layerEl, state } = env;
  const rng = makeRng(1313 + power * 67);
  const count = calcParticleCount(cfg, power);
  const footY = ty + 42;
  const circleR = lerp(42, 86, pRatio);
  const colW = lerp(44, 114, pRatio);
  const sparks = [];
  for (let i = 0; i < count; i++) {
    sparks.push({
      ox: (rng() - 0.5) * colW * 1.35,
      delay: rng() * 0.48,
      life: lerp(0.38, 0.62, rng()),
      rise: lerp(90, 185, pRatio) * lerp(0.7, 1.25, rng()),
      r: lerp(2.8, 7.2 + pRatio * 2.5, rng()),
      star: rng() > 0.55,
      hue: rng() * 360
    });
  }
  env.reportParticles(count);

  const veil = power >= cfg.screenVeilAt ? addScreenVeil(layerEl, state, pal, lerp(0.18, 0.36, pRatio)) : null;

  return (t) => {
    if (veil) veil.set(t);
    ctx.globalCompositeOperation = 'lighter';
    const open = easeOutCubic(clamp(t / 0.22, 0, 1));
    const fade = t < 0.74 ? 1 : 1 - easeInQuad((t - 0.74) / 0.26);
    const aMain = open * fade;

    // 1) 足元の回転する魔法陣（二重円＋六芒星幾何）
    ctx.save();
    ctx.translate(tx, footY);
    ctx.scale(1, 0.35);
    ctx.rotate(t * 1.8);
    const cr = circleR * open;
    ctx.strokeStyle = palRgba(pal, 'glow', aMain * 0.9, t * 200);
    ctx.lineWidth = lerp(2.5, 5.2, pRatio);
    ctx.beginPath();
    ctx.arc(0, 0, cr, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = palRgba(pal, 'core', aMain * 0.85);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, cr * 0.76, 0, Math.PI * 2);
    ctx.stroke();

    // 六芒星（2つの正三角形）
    for (let tri = 0; tri < 2; tri++) {
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const ang = (i * Math.PI * 2) / 3 + tri * Math.PI;
        const px = Math.cos(ang) * cr * 0.76;
        const py = Math.sin(ang) * cr * 0.76;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = palRgba(pal, 'spark', aMain * 0.85, tri * 90 + t * 240);
      ctx.lineWidth = lerp(1.5, 2.8, pRatio);
      ctx.stroke();
    }
    ctx.restore();

    // 2) 天へ突き抜ける大きな光の柱（0.12〜）
    if (t > 0.10) {
      const pt = clamp((t - 0.10) / 0.88, 0, 1);
      const colOpen = easeOutCubic(clamp(pt / 0.18, 0, 1));
      const curW = colW * colOpen * (0.92 + Math.sin(t * 18) * 0.08);
      const colFade = pt < 0.68 ? 1 : 1 - easeInQuad((pt - 0.68) / 0.32);
      const cg = ctx.createLinearGradient(tx - curW * 0.75, 0, tx + curW * 0.75, 0);
      cg.addColorStop(0, palRgba(pal, 'glow', 0, t * 200));
      cg.addColorStop(0.25, palRgba(pal, 'glow', colFade * lerp(0.32, 0.62, pRatio), t * 200));
      cg.addColorStop(0.5, palRgba(pal, 'core', colFade * lerp(0.58, 0.96, pRatio)));
      cg.addColorStop(0.75, palRgba(pal, 'glow', colFade * lerp(0.32, 0.62, pRatio), t * 200 + 80));
      cg.addColorStop(1, palRgba(pal, 'glow', 0, t * 200 + 80));
      ctx.fillStyle = cg;
      ctx.fillRect(tx - curW * 0.75, 0, curW * 1.5, footY + 6);
    }

    // 3) 立ち上る覚醒オーラと衝撃波リング
    drawGlowDot(ctx, tx, ty, lerp(44, 96, pRatio), pal, aMain * lerp(0.45, 0.85, pRatio), t * 240);
    const waveT = clamp((t - 0.16) / 0.5, 0, 1);
    if (waveT > 0 && waveT < 1) {
      const wr = lerp(18, circleR * 1.75, easeOutCubic(waveT));
      ctx.save();
      ctx.translate(tx, footY);
      ctx.scale(1, 0.35);
      ctx.strokeStyle = palRgba(pal, 'core', (1 - waveT) * 0.9);
      ctx.lineWidth = lerp(2.5, 6, pRatio) * (1 - waveT * 0.5);
      ctx.beginPath();
      ctx.arc(0, 0, wr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4) 天へ昇る光の粒と星
    for (let i = 0; i < sparks.length; i++) {
      const s = sparks[i];
      const lt = (t - s.delay) / s.life;
      if (lt <= 0 || lt >= 1) continue;
      const x = tx + s.ox + Math.sin(lt * 8 + i) * 6;
      const y = footY - easeOutCubic(lt) * s.rise;
      const a = Math.sin(lt * Math.PI) * lerp(0.75, 1.0, pRatio);
      drawGlowDot(ctx, x, y, s.r, pal, a, s.hue + t * 260);
      if (s.star && pRatio >= 0.4) {
        drawStar4(ctx, x, y, s.r * 1.1, palRgba(pal, 'core', 1), a * 0.9, lt * 1.8);
      }
    }
  };
}

/** 14. 毒（敵）：緑の泡がぽこぽこ浮いて消える */
function archDebuffPoison(env) {
  const { ctx, tx, ty, pal, power, pRatio, cfg } = env;
  const rng = makeRng(1414 + power * 71);
  const totalParts = calcParticleCount(cfg, power);
  const bCount = Math.round(lerp(cfg.bubbleCount[0], cfg.bubbleCount[1], pRatio));
  const dropCount = Math.max(0, totalParts - bCount);
  const spreadX = lerp(26, 56, pRatio);
  const bubbles = [];
  for (let i = 0; i < bCount; i++) {
    bubbles.push({
      ox: (rng() - 0.5) * 2 * spreadX,
      oy: lerp(28, -8, rng()),
      delay: rng() * 0.45,
      life: lerp(0.36, 0.56, rng()),
      rise: lerp(34, 72, pRatio) * lerp(0.7, 1.2, rng()),
      r: lerp(4.5, 10.5 + pRatio * 3.5, rng()),
      wobble: lerp(3, 8, rng()),
      phase: rng() * Math.PI * 2,
      hue: rng() * 360
    });
  }
  const drops = [];
  for (let i = 0; i < dropCount; i++) {
    const parent = bubbles[i % bCount];
    drops.push({
      parent,
      ang: rng() * Math.PI * 2,
      spd: lerp(10, 24, rng()),
      r: lerp(1.6, 3.2, rng())
    });
  }
  env.reportParticles(bCount + dropCount);

  return (t) => {
    // じわっと漂う瘴気ベース（通常ブレンドで不気味な濁りを出す）
    ctx.globalCompositeOperation = 'source-over';
    const hazeA = Math.sin(t * Math.PI) * lerp(0.22, 0.46, pRatio);
    const hg = ctx.createRadialGradient(tx, ty + 14, 4, tx, ty + 14, lerp(40, 74, pRatio));
    hg.addColorStop(0, palRgba(pal, 'glow', hazeA, t * 180));
    hg.addColorStop(1, palRgba(pal, 'glow', 0, t * 180));
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(tx, ty + 14, lerp(40, 74, pRatio), 0, Math.PI * 2);
    ctx.fill();

    // ぽこぽこ浮いて弾ける毒の泡
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < bubbles.length; i++) {
      const b = bubbles[i];
      const lt = (t - b.delay) / b.life;
      if (lt <= 0 || lt >= 1) continue;
      const x = tx + b.ox + Math.sin(lt * 9 + b.phase) * b.wobble;
      const y = ty + b.oy - easeOutQuad(lt) * b.rise;

      if (lt < 0.78) {
        // 膨らんで浮上
        const grow = easeOutCubic(clamp(lt / 0.25, 0, 1));
        const rad = b.r * (0.4 + grow * 0.65);
        ctx.fillStyle = palRgba(pal, 'glow', 0.28, b.hue + t * 200);
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = palRgba(pal, 'spark', 0.85, b.hue + t * 200);
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // 泡のツヤ点
        ctx.fillStyle = palRgba(pal, 'core', 0.85);
        ctx.beginPath();
        ctx.arc(x - rad * 0.32, y - rad * 0.32, rad * 0.24, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 弾けるリング
        const pt = (lt - 0.78) / 0.22;
        ctx.strokeStyle = palRgba(pal, 'spark', (1 - pt) * 0.9, b.hue + t * 200);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(x, y, b.r * (1.05 + pt * 0.75), 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 泡が弾けた飛沫
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      const b = d.parent;
      const lt = (t - b.delay) / b.life;
      if (lt < 0.78 || lt >= 1) continue;
      const pt = (lt - 0.78) / 0.22;
      const bx = tx + b.ox + Math.sin(0.78 * 9 + b.phase) * b.wobble;
      const by = ty + b.oy - easeOutQuad(0.78) * b.rise;
      const x = bx + Math.cos(d.ang) * d.spd * pt;
      const y = by + Math.sin(d.ang) * d.spd * pt;
      drawGlowDot(ctx, x, y, d.r, pal, (1 - pt) * 0.9, b.hue + t * 200);
    }
  };
}

/** 15. 痺れ（敵）：敵の周りに黄色の小さな電気がぱちぱち走る */
function archDebuffParalyze(env) {
  const { ctx, tx, ty, pal, power, pRatio, cfg } = env;
  const rng = makeRng(1515 + power * 73);
  const count = calcParticleCount(cfg, power);
  const bolts = Math.round(lerp(cfg.boltCount[0], cfg.boltCount[1], pRatio));
  const radBase = lerp(34, 58, pRatio);
  const boltDefs = [];
  for (let i = 0; i < bolts; i++) {
    boltDefs.push({
      startAng: rng() * Math.PI * 2,
      arcSpan: lerp(0.7, 1.5, rng()) * (rng() > 0.5 ? 1 : -1),
      slot: i % 3,
      seed: Math.floor(rng() * 10000),
      hue: rng() * 360
    });
  }
  const sparks = [];
  for (let i = 0; i < count; i++) {
    sparks.push({
      ang: rng() * Math.PI * 2,
      dist: lerp(18, radBase * 1.25, rng()),
      delay: rng() * 0.6,
      life: lerp(0.16, 0.34, rng()),
      r: lerp(2, 4.6, rng()),
      hue: rng() * 360
    });
  }
  env.reportParticles(count);

  return (t) => {
    ctx.globalCompositeOperation = 'lighter';
    const tick = Math.floor(t * 14); // ぱちぱち切り替わる電気の刻み
    const envA = Math.sin(t * Math.PI);

    // 淡い帯電グロー
    drawGlowDot(ctx, tx, ty, radBase * 0.95, pal, envA * lerp(0.22, 0.45, pRatio), t * 260);

    // ギザギザの小さな放電アーク
    for (let i = 0; i < boltDefs.length; i++) {
      const b = boltDefs[i];
      // パルス状に点滅させて「ぱちぱち感」を強調
      if ((tick + b.slot) % 2 !== 0 && pRatio < 0.75) continue;
      const rLocal = makeRng(b.seed + tick * 97);
      const segs = 6;
      const pts = [];
      for (let s = 0; s <= segs; s++) {
        const u = s / segs;
        const ang = b.startAng + b.arcSpan * u + tick * 0.25;
        const jitterR = radBase * lerp(0.62, 1.12, rLocal());
        pts.push({
          x: tx + Math.cos(ang) * jitterR + (rLocal() - 0.5) * 10,
          y: ty + Math.sin(ang) * jitterR * 1.05 + (rLocal() - 0.5) * 10
        });
      }
      // 外光
      ctx.strokeStyle = palRgba(pal, 'glow', envA * 0.75, b.hue + t * 260);
      ctx.lineWidth = lerp(3.2, 5.8, pRatio);
      ctx.lineJoin = 'miter';
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
      // 芯線
      ctx.strokeStyle = palRgba(pal, 'core', envA);
      ctx.lineWidth = lerp(1.1, 2.0, pRatio);
      ctx.stroke();
    }

    // ぱちっと弾ける静電気スパーク
    for (let i = 0; i < sparks.length; i++) {
      const s = sparks[i];
      const lt = (t - s.delay) / s.life;
      if (lt <= 0 || lt >= 1) continue;
      const x = tx + Math.cos(s.ang) * (s.dist + lt * 16);
      const y = ty + Math.sin(s.ang) * (s.dist + lt * 16);
      drawGlowDot(ctx, x, y, s.r, pal, Math.sin(lt * Math.PI), s.hue + t * 260);
    }
  };
}

/** 16. 印・弱点（敵）：照準の円が出て、締まって固定される */
function archDebuffMark(env) {
  const { ctx, tx, ty, pal, power, pRatio, cfg } = env;
  const rng = makeRng(1616 + power * 79);
  const count = calcParticleCount(cfg, power);
  const dual = pRatio >= 0.45;
  const startR = lerp(58, 92, pRatio);
  const lockR = lerp(24, 34, pRatio);
  const sparks = [];
  for (let i = 0; i < count; i++) {
    sparks.push({
      ang: (i / count) * Math.PI * 2,
      dist: lerp(lockR * 0.9, lockR * 1.85, rng()),
      r: lerp(2, 4.4, rng()),
      hue: rng() * 360
    });
  }
  env.reportParticles(count);

  return (t) => {
    ctx.globalCompositeOperation = 'lighter';
    // 0〜0.56で締まり、0.56〜0.80で固定ホールド、0.80〜1.0で消える
    const lockT = easeOutCubic(clamp(t / 0.56, 0, 1));
    const fade = t < 0.78 ? 1 : 1 - easeInQuad((t - 0.78) / 0.22);
    const snapPulse = t >= 0.54 && t <= 0.76 ? Math.sin(((t - 0.54) / 0.22) * Math.PI) : 0;
    const rad = lerp(startR, lockR, lockT) * (1 - snapPulse * 0.08);
    const rot = lerp(-0.85, 0, lockT);
    const a = clamp(t / 0.14, 0, 1) * fade;

    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(rot);

    // メイン照準円
    ctx.strokeStyle = palRgba(pal, snapPulse > 0.25 ? 'core' : 'glow', a * 0.95, t * 220);
    ctx.lineWidth = lerp(2, 3.6, pRatio) + snapPulse * 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.stroke();

    // 4方向の照準目盛り
    const tickIn = rad * 0.62;
    const tickOut = rad * 1.24;
    ctx.strokeStyle = palRgba(pal, 'core', a);
    ctx.lineWidth = lerp(1.6, 2.8, pRatio);
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * tickIn, Math.sin(ang) * tickIn);
      ctx.lineTo(Math.cos(ang) * tickOut, Math.sin(ang) * tickOut);
      ctx.stroke();
    }

    // 高powerで逆回転する外枠ブラケットを追加
    if (dual) {
      ctx.save();
      ctx.rotate(-rot * 2.1);
      ctx.strokeStyle = palRgba(pal, 'spark', a * 0.75, t * 240);
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 4; i++) {
        const startA = (i * Math.PI) / 2 + 0.28;
        ctx.beginPath();
        ctx.arc(0, 0, rad * 1.32, startA, startA + 0.95);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 中心の弱点ダイヤモンド点
    drawStar4(ctx, 0, 0, lerp(7, 13, pRatio) * (0.7 + snapPulse * 0.65), palRgba(pal, 'core', 1), a, Math.PI / 4);
    ctx.restore();

    // ロック固定瞬間のスパーク
    if (t >= 0.54) {
      const st = clamp((t - 0.54) / 0.36, 0, 1);
      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        const x = tx + Math.cos(s.ang) * lerp(lockR, s.dist, easeOutCubic(st));
        const y = ty + Math.sin(s.ang) * lerp(lockR, s.dist, easeOutCubic(st));
        drawGlowDot(ctx, x, y, s.r, pal, (1 - st) * 0.9, s.hue + t * 240);
      }
    }
  };
}

/** 17. 防御ダウン（敵）：盾の形が出て、ひびが入って割れる */
function archDebuffBreak(env) {
  const { ctx, tx, ty, pal, power, pRatio, cfg } = env;
  const rng = makeRng(1717 + power * 83);
  const totalParts = calcParticleCount(cfg, power);
  const shardCount = Math.round(lerp(cfg.shardCount[0], cfg.shardCount[1], pRatio));
  const dustCount = Math.max(0, totalParts - shardCount);
  const sw = lerp(42, 72, pRatio);
  const sh = lerp(52, 88, pRatio);
  const sx = tx - 8;
  const sy = ty - 2;

  // 砕け散る角張った破片
  const shards = [];
  for (let i = 0; i < shardCount; i++) {
    const ang = (i / shardCount) * Math.PI * 2 + (rng() - 0.5) * 0.4;
    const spd = lerp(34, 86, pRatio) * lerp(0.6, 1.25, rng());
    shards.push({
      ox: (rng() - 0.5) * sw * 0.55,
      oy: (rng() - 0.5) * sh * 0.55,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 14,
      rot0: rng() * Math.PI * 2,
      vrot: (rng() - 0.5) * 10,
      size: lerp(5, 11 + pRatio * 3, rng()),
      hue: rng() * 360
    });
  }
  const dusts = [];
  for (let i = 0; i < dustCount; i++) {
    const ang = rng() * Math.PI * 2;
    dusts.push({
      ang,
      dist: lerp(18, 74 + pRatio * 24, rng()),
      r: lerp(2, 4.8, rng()),
      hue: rng() * 360
    });
  }
  env.reportParticles(shardCount + dustCount);

  return (t) => {
    ctx.globalCompositeOperation = 'lighter';
    const breakAt = 0.52;

    if (t < breakAt) {
      // 出現（0〜0.26）→ ひび割れ（0.26〜0.52）
      const appear = easeOutCubic(clamp(t / 0.22, 0, 1));
      const crackT = clamp((t - 0.24) / (breakAt - 0.24), 0, 1);
      const shakeX = crackT > 0 ? Math.sin(t * 95) * lerp(1.5, 4, pRatio) * crackT : 0;

      ctx.save();
      ctx.translate(shakeX, 0);
      pathShield(ctx, sx, sy, sw * appear, sh * appear);
      ctx.fillStyle = palRgba(pal, 'glow', 0.26 * appear, t * 180);
      ctx.fill();
      ctx.strokeStyle = palRgba(pal, 'spark', 0.9 * appear, t * 180);
      ctx.lineWidth = lerp(2.2, 3.8, pRatio);
      ctx.stroke();

      // 走るひび線
      if (crackT > 0) {
        const cracks = [
          [[0, -0.35], [-0.08, -0.05], [0.12, 0.14], [-0.05, 0.42]],
          [[-0.08, -0.05], [-0.32, 0.08], [-0.42, 0.22]],
          [[0.12, 0.14], [0.35, -0.08], [0.42, -0.22]]
        ];
        ctx.strokeStyle = palRgba(pal, 'core', 0.95);
        ctx.lineWidth = lerp(1.5, 2.8, pRatio);
        const countLines = pRatio >= 0.35 ? 3 : 2;
        for (let c = 0; c < countLines; c++) {
          const pts = cracks[c];
          ctx.beginPath();
          for (let k = 0; k < pts.length; k++) {
            const segLimit = k / (pts.length - 1);
            if (segLimit > crackT + 0.05 && k > 0) break;
            const px = sx + pts[k][0] * sw;
            const py = sy + pts[k][1] * sh;
            if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
      }
      ctx.restore();
    } else {
      // 破砕（0.52〜1.0）：フラッシュ＋破片の飛散落下
      const bt = clamp((t - breakAt) / (1 - breakAt), 0, 1);
      const flashA = Math.max(0, 1 - bt * 3.2);
      if (flashA > 0.01) {
        drawGlowDot(ctx, sx, sy, lerp(36, 74, pRatio), pal, flashA * 0.9, t * 240);
      }

      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];
        const x = sx + s.ox + s.vx * easeOutQuad(bt);
        const y = sy + s.oy + s.vy * bt + bt * bt * 68; // 重力で落ちる
        const a = 1 - easeInQuad(bt);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(s.rot0 + s.vrot * bt);
        ctx.beginPath();
        ctx.moveTo(0, -s.size);
        ctx.lineTo(s.size * 0.85, s.size * 0.35);
        ctx.lineTo(-s.size * 0.65, s.size * 0.7);
        ctx.closePath();
        ctx.fillStyle = palRgba(pal, 'glow', a * 0.55, s.hue + t * 200);
        ctx.fill();
        ctx.strokeStyle = palRgba(pal, 'core', a * 0.92);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }

      for (let i = 0; i < dusts.length; i++) {
        const d = dusts[i];
        const x = sx + Math.cos(d.ang) * d.dist * easeOutCubic(bt);
        const y = sy + Math.sin(d.ang) * d.dist * easeOutCubic(bt) + bt * 14;
        drawGlowDot(ctx, x, y, d.r, pal, (1 - bt) * 0.85, d.hue + t * 220);
      }
    }
  };
}

// 型名 -> 実行関数の対応表
const FX2_ARCH_FN = {
  heal_motes:      archHealMotes,
  heal_ring:       archHealRing,
  heal_column:     archHealColumn,
  heal_revive:     archHealRevive,
  heal_halo:       archHealHalo,
  buff_power:      archBuffPower,
  buff_guard:      archBuffGuard,
  buff_barrier:    archBuffBarrier,
  buff_speed:      archBuffSpeed,
  buff_focus:      archBuffFocus,
  buff_mana:       archBuffMana,
  buff_reflect:    archBuffReflect,
  buff_awaken:     archBuffAwaken,
  debuff_poison:   archDebuffPoison,
  debuff_paralyze: archDebuffParalyze,
  debuff_mark:     archDebuffMark,
  debuff_break:    archDebuffBreak
};

// ============================================================================
// 公開API: stopFx2(layerEl) / playFx2(layerEl, enemyEl, playerEl, opts)
// ============================================================================

/** 実行中の演出を即座に停止し、追加要素をすべて削除 */
function stopFx2(layerEl) {
  if (!layerEl) return;
  const st = fx2StateMap.get(layerEl);
  if (st) {
    if (st.rafId) cancelAnimationFrame(st.rafId);
    for (let i = 0; i < st.timers.length; i++) clearTimeout(st.timers[i]);
    for (let i = 0; i < st.nodes.length; i++) {
      const n = st.nodes[i];
      if (n && n.parentNode === layerEl) layerEl.removeChild(n);
    }
    fx2StateMap.delete(layerEl);
  }
}

/** 全スキル共通エフェクト再生関数 */
function playFx2(layerEl, enemyEl, playerEl, opts = {}) {
  stopFx2(layerEl);
  if (!layerEl) return { totalMs: 0, hitTimes: [], heavy: false };

  const arch = FX2_ARCH[opts.arch] ? opts.arch : 'heal_motes';
  const cfg = FX2_ARCH[arch];
  const elem = FX2_PALETTE[opts.elem] ? opts.elem : cfg.defaultElem;
  const pal = FX2_PALETTE[elem];
  const power = clamp(Math.round(opts.power ?? 3), 1, 5);
  const hits = clamp(Math.round(opts.hits ?? 1), 1, 12);
  const speed = typeof opts.speed === 'number' && opts.speed > 0 ? opts.speed : 1;
  const pRatio = (power - 1) / 4;

  // reduced-motion 判定（OS設定またはデモ確認スイッチ）
  const isReduced = fx2ForceReducedMotion ||
    (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // 長さ計算（2x/4x時は最短150ms、スロー時は素直に延長）
  const baseMs = isReduced ? 240 : Math.round(lerp(cfg.durationMs[0], cfg.durationMs[1], pRatio));
  const totalMs = speed >= 1 ? Math.max(150, Math.round(baseMs / speed)) : Math.round(baseMs / speed);

  // 座標計算（coords未指定時は味方左25%縦44%、敵右75%縦44%）
  const rect = layerEl.getBoundingClientRect();
  const w = Math.max(1, rect.width);
  const h = Math.max(1, rect.height);
  const coords = opts.coords || {
    fromX: w * 0.25,
    fromY: h * 0.44,
    hitX:  w * 0.75,
    hitY:  h * 0.44
  };
  // 回復・強化は味方位置、弱体は敵位置
  const tx = cfg.target === 'player' ? coords.fromX : coords.hitX;
  const ty = cfg.target === 'player' ? coords.fromY : coords.hitY;

  // hitTimes計算（回復・強化・弱体は効果が出た瞬間の1回のみ）
  let hitTimes;
  if (cfg.singleHit) {
    hitTimes = [Math.round(totalMs * cfg.effectAt)];
  } else {
    hitTimes = [];
    for (let i = 0; i < hits; i++) {
      const frac = hits === 1 ? cfg.effectAt : lerp(0.18, 0.85, i / (hits - 1));
      hitTimes.push(Math.round(totalMs * frac));
    }
  }
  const heavy = !isReduced && power >= cfg.heavyAt;

  const state = { rafId: 0, timers: [], nodes: [], maxParticles: 0, maxDom: 0 };
  fx2StateMap.set(layerEl, state);

  // reduced-motion時は閃光・揺れ・粒を出さず短いフェードのみ
  if (isReduced) {
    const div = document.createElement('div');
    div.className = 'fxc-fade';
    const size = lerp(74, 126, pRatio);
    div.style.left = `${tx}px`;
    div.style.top = `${ty}px`;
    div.style.width = `${size}px`;
    div.style.height = `${size}px`;
    div.style.background = `radial-gradient(circle, ${palRgba(pal, 'core', 0.65)}, ${palRgba(pal, 'glow', 0.35)} 58%, transparent 100%)`;
    div.style.opacity = '0';
    layerEl.appendChild(div);
    state.nodes.push(div);
    state.maxDom = layerEl.childElementCount;

    const start = performance.now();
    const tick = (now) => {
      if (fx2StateMap.get(layerEl) !== state) return;
      const t = clamp((now - start) / totalMs, 0, 1);
      div.style.opacity = (Math.sin(t * Math.PI) * 0.75).toFixed(3);
      if (t < 1) {
        state.rafId = requestAnimationFrame(tick);
      } else {
        stopFx2(layerEl);
      }
    };
    state.rafId = requestAnimationFrame(tick);
    return { totalMs, hitTimes, heavy: false, _debug: { dom: state.maxDom, particles: 0 } };
  }

  // Canvas生成（古いスマホ向けにDPRは最大2に制限）
  const canvas = document.createElement('canvas');
  canvas.className = 'fxc-canvas';
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  layerEl.appendChild(canvas);
  state.nodes.push(canvas);

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const env = {
    ctx, w, h, tx, ty, coords, pal, elem, power, pRatio, hits, speed, cfg,
    layerEl, state,
    reportParticles(n) { state.maxParticles = Math.min(FX2_MAX_PARTICLES, Math.max(state.maxParticles, n)); }
  };

  const renderFn = FX2_ARCH_FN[arch](env);
  state.maxDom = layerEl.childElementCount;

  const start = performance.now();
  const loop = (now) => {
    if (fx2StateMap.get(layerEl) !== state) return;
    const elapsed = now - start;
    const t = clamp(elapsed / totalMs, 0, 1);
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    renderFn(t);
    ctx.restore();
    if (elapsed < totalMs) {
      state.rafId = requestAnimationFrame(loop);
    } else {
      stopFx2(layerEl);
    }
  };
  state.rafId = requestAnimationFrame(loop);

  return {
    totalMs,
    hitTimes,
    heavy,
    _debug: { dom: state.maxDom, particles: state.maxParticles }
  };
}

return { play: playFx2, stop: stopFx2, ARCH: FX2_ARCH };
})();

const FXD = (() => {
const FX2_PALETTE = {
    gold:    { core: '#fffbe6', glow: '#ffbf2e', particle: '#ffe07d' }, // 金・覇道
    fire:    { core: '#fff5e0', glow: '#ff4e1a', particle: '#ff9d3b' }, // 炎
    ice:     { core: '#f0fdff', glow: '#29c7ff', particle: '#9ceeff' }, // 氷
    thunder: { core: '#fffff0', glow: '#ffe119', particle: '#fff27a' }, // 雷
    wind:    { core: '#ecfff5', glow: '#2be38a', particle: '#8effc4' }, // 風
    holy:    { core: '#ffffff', glow: '#ffe999', particle: '#fff7d1' }, // 聖・光
    dark:    { core: '#f3d9ff', glow: '#8d2bff', particle: '#c37dff' }, // 闇
    arcane:  { core: '#f2e8ff', glow: '#6652ff', particle: '#b1a3ff' }, // 秘術・星
    poison:  { core: '#f0ffe0', glow: '#78e024', particle: '#b9ff6b' }, // 毒
    rainbow: { core: '#ffffff', glow: '#ff5ec4', particle: '#5ceeff', rainbow: true }, // 虹
    earth:   { core: '#fff0d6', glow: '#d47c2a', particle: '#f2b872' }, // 土・岩
    nature:  { core: '#eaffea', glow: '#36c959', particle: '#99f5a8' }  // 自然・森
  };

  /* 幕や闇球など共通の無彩色定数（型関数に直書きしないための参照） */
  const FX2_NEUTRAL = {
    veilBg: '#03040a',
    voidCore: '#040208',
    flashWhite: '#ffffff'
  };

  /* 上限ルール */
  const FX2_MAX_DOM = 10;       // レイヤー直下要素の上限
  const FX2_MAX_PARTICLES = 60; // canvas同時粒数の上限
  const FX2_MAX_MS = 1200;      // 通常速度での大技上限時間

  /* =========================================================================
   * 2. 大技・奥義の型定義（FX2_ARCH）
   * ========================================================================= */
  const FX2_ARCH = {
    ult_cleave: {
      label: '巨大一閃',
      example: '破軍の剣・剣神の一閃',
      durationMs: [760, 1140],   // power1〜5の長さ
      chargeRatio: 0.24,         // ため割合
      hitRatio: 0.56,            // 一拍遅れて爆ぜるヒット位置
      hitMode: 'single',         // 単発1ヒット
      heavy: true,               // 強揺れ
      veilPeak: 0.58,            // 幕の暗転濃さ
      particleBase: 56,          // power5時の粒上限
      fn: archUltCleave
    },
    ult_blades: {
      label: '星剣降臨',
      example: '星剣の極意・蒼穹星剣',
      durationMs: [780, 1180],   // power1〜5の長さ
      chargeRatio: 0.22,         // 上空召喚のため割合
      hitRange: [0.30, 0.80],    // 連続突き刺し区間
      hitMode: 'multi',          // hits連動
      heavy: true,               // 最終ヒット強揺れ
      veilPeak: 0.56,            // 幕の暗転濃さ
      particleBase: 60,          // power5時の粒上限
      fn: archUltBlades
    },
    ult_storm: {
      label: '刃の嵐',
      example: '千刃・百鬼夜行・切り札',
      durationMs: [780, 1180],   // power1〜5の長さ
      chargeRatio: 0.20,         // 渦巻き発生のため割合
      hitRange: [0.24, 0.78],    // 周回連斬〜最終炸裂区間
      hitMode: 'multi',          // hits連動
      heavy: true,               // 最終ヒット強揺れ
      veilPeak: 0.55,            // 幕の暗転濃さ
      particleBase: 60,          // power5時の粒上限
      fn: archUltStorm
    },
    ult_sigil: {
      label: '魔法陣大技',
      example: '天魔滅殺斬・終焉の大魔法',
      durationMs: [800, 1180],   // power1〜5の長さ
      chargeRatio: 0.26,         // 魔法陣展開のため割合
      hitRange: [0.30, 0.80],    // 光噴出のヒット区間
      hitMode: 'multi',          // hits連動
      heavy: true,               // 最終ヒット強揺れ
      veilPeak: 0.62,            // 幕の暗転濃さ
      particleBase: 58,          // power5時の粒上限
      fn: archUltSigil
    },
    ult_void: {
      label: '闇の収束',
      example: 'アルテマ',
      durationMs: [760, 1160],   // power1〜5の長さ
      chargeRatio: 0.46,         // 吸引・臨界圧縮のため割合
      hitRatio: 0.52,            // 限界で白く弾ける位置
      hitMode: 'single',         // 単発1ヒット
      heavy: true,               // 強揺れ
      veilPeak: 0.72,            // 深い暗転
      particleBase: 60,          // power5時の粒上限
      fn: archUltVoid
    },
    ult_nova: {
      label: '星の爆発',
      example: 'コズミックノヴァ',
      durationMs: [740, 1140],   // power1〜5の長さ
      chargeRatio: 0.34,         // 星集束のため割合
      hitRatio: 0.38,            // 超新星爆発位置
      hitMode: 'single',         // 単発1ヒット
      heavy: true,               // 強揺れ
      veilPeak: 0.68,            // 宇宙暗転
      particleBase: 60,          // power5時の粒上限
      fn: archUltNova
    },
    ult_meteor_swarm: {
      label: '流星群',
      example: 'メテオノヴァ・蒼穹の流星群',
      durationMs: [800, 1180],   // power1〜5の長さ
      chargeRatio: 0.20,         // 夜空暗転のため割合
      hitRange: [0.28, 0.84],    // 流星着弾区間
      hitMode: 'multi',          // hits連動
      heavy: true,               // 最終メテオ強揺れ
      veilPeak: 0.62,            // 幕の暗転濃さ
      particleBase: 60,          // power5時の粒上限
      fn: archUltMeteorSwarm
    },
    ult_genesis: {
      label: '聖なる大光柱',
      example: '創世の光・神罰',
      durationMs: [720, 1140],   // power1〜5の長さ
      chargeRatio: 0.26,         // 天門展開のため割合
      hitRatio: 0.28,            // 大光柱降臨位置
      hitMode: 'single',         // 単発1ヒット
      heavy: true,               // 強揺れ
      veilPeak: 0.56,            // 荘厳な暗転
      particleBase: 54,          // power5時の粒上限（羽根+光粒）
      fn: archUltGenesis
    },
    ult_arrow_storm: {
      label: '矢の嵐',
      example: '矢の嵐・星の雨',
      durationMs: [760, 1160],   // power1〜5の長さ
      chargeRatio: 0.20,         // 上空展開のため割合
      hitRange: [0.24, 0.82],    // 矢の雨着弾区間
      hitMode: 'multi',          // hits連動
      heavy: true,               // 最終斉射強揺れ
      veilPeak: 0.52,            // 幕の暗転濃さ
      particleBase: 60,          // power5時の粒上限
      fn: archUltArrowStorm
    },
    ult_giant_hammer: {
      label: '巨大な鎚',
      example: '巨人の鉄槌・巨神の鉄槌',
      durationMs: [800, 1180],   // power1〜5の長さ
      chargeRatio: 0.28,         // 振りかぶりのため割合
      hitRange: [0.34, 0.78],    // 振り下ろし・追撃粉砕区間
      hitMode: 'multi',          // hits連動
      heavy: true,               // 最終衝撃強揺れ
      veilPeak: 0.58,            // 幕の暗転濃さ
      particleBase: 56,          // power5時の粒上限
      fn: archUltGiantHammer
    }
  };

  /* =========================================================================
   * 3. 共通ユーティリティ・軽量Canvasパーティクル制御
   * ========================================================================= */
  const activeRuns = new WeakMap(); // レイヤーごとの稼働状態（連打停止用）
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0 || 1e-6), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const easeOutCubic = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeInCubic = t => { const x = clamp(t, 0, 1); return x * x * x; };
  const easeOutQuart = t => 1 - Math.pow(1 - clamp(t, 0, 1), 4);
  const easeInExpo = t => (t <= 0 ? 0 : Math.pow(2, 10 * (clamp(t, 0, 1) - 1)));

  /* 決定論的な擬似乱数（フレーム再現性と軽量化） */
  function makeRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  /* 虹属性の色相回転を含むパレット色取得 */
  function pickColor(pal, role, phase = 0) {
    if (!pal.rainbow) return pal[role];
    if (role === 'core') return pal.core;
    const hue = ((phase * 360) + (role === 'particle' ? 55 : 0)) % 360;
    return `hsl(${hue.toFixed(0)}, 95%, ${role === 'glow' ? 60 : 72}%)`;
  }

  /* hex色をrgbaへ変換（幕やグラデーション用） */
  function hexToRgba(hex, alpha) {
    if (!hex || hex[0] !== '#') return `rgba(255,255,255,${alpha})`;
    let c = hex.slice(1);
    if (c.length === 3) c = c[0]+c[0]+c[1]+c[1]+c[2]+c[2];
    const n = parseInt(c, 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return `rgba(${r},${g},${b},${alpha})`;
  }

  /* 強さ1〜5の段階スケール計算 */
  function getPowerMetrics(power, cfg) {
    const p = clamp(Math.round(Number(power) || 3), 1, 5);
    const k = (p - 1) / 4; // 0.0〜1.0
    const baseMs = Math.min(FX2_MAX_MS, Math.round(lerp(cfg.durationMs[0], cfg.durationMs[1], k)));
    return {
      power: p,
      k,
      baseMs,
      scale: lerp(0.68, 1.32, k),         // 大きさ（1と5で約2倍差）
      bright: lerp(0.62, 1.12, k),        // 明るさ・線太さ補正
      veilAlpha: lerp(cfg.veilPeak * 0.62, cfg.veilPeak, k),
      maxParticles: Math.min(FX2_MAX_PARTICLES, Math.max(12, Math.round(cfg.particleBase * lerp(0.36, 1.0, k))))
    };
  }

  /* 要素生成ヘルパー（直下10個上限を監視） */
  function createEl(layerEl, tag, className, isSvg = false) {
    if (layerEl.childElementCount >= FX2_MAX_DOM) return null;
    const el = isSvg ? document.createElementNS(SVG_NS, tag) : document.createElement(tag);
    if (className) {
      if (isSvg) el.setAttribute('class', className);
      else el.className = className;
    }
    layerEl.appendChild(el);
    return el;
  }

  /* SVG子要素生成ヘルパー */
  function svgChild(parent, tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    parent.appendChild(el);
    return el;
  }

  /* 画面暗転・色かけ用の幕（div 1枚）を生成 */
  function createVeil(layerEl, pal, coords) {
    const veil = createEl(layerEl, 'div', 'fxd-veil');
    if (veil) {
      const cx = coords ? `${Math.round(coords.hitX)}px` : '75%';
      const cy = coords ? `${Math.round(coords.hitY)}px` : '44%';
      veil.style.background =
        `radial-gradient(ellipse 80% 70% at ${cx} ${cy}, ${hexToRgba(pal.glow, 0.24)} 0%, ${hexToRgba(FX2_NEUTRAL.veilBg, 0.94)} 78%)`;
      veil.style.opacity = '0';
    }
    return veil;
  }

  /* 閃光用divを生成 */
  function createFlash(layerEl, pal, coords) {
    const fl = createEl(layerEl, 'div', 'fxd-flash');
    if (fl) {
      const cx = coords ? `${Math.round(coords.hitX)}px` : '75%';
      const cy = coords ? `${Math.round(coords.hitY)}px` : '44%';
      fl.style.background =
        `radial-gradient(circle at ${cx} ${cy}, ${pal.core} 0%, ${hexToRgba(pal.glow, 0.55)} 36%, transparent 74%)`;
      fl.style.opacity = '0';
    }
    return fl;
  }

  /* 衝撃波リングdivを生成 */
  function createRing(layerEl, x, y, color, borderPx) {
    const el = createEl(layerEl, 'div', 'fxd-ring');
    if (el) {
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.style.width = '120px';
      el.style.height = '120px';
      el.style.border = `${borderPx}px solid ${color}`;
      el.style.boxShadow = `0 0 18px ${color}, inset 0 0 10px ${color}`;
      el.style.opacity = '0';
      el.style.transform = 'translate(-50%, -50%) scale(0.05)';
    }
    return el;
  }

  /* 高DPI対応の軽量Canvasをセットアップ（DPRは2上限） */
  function createCanvas(layerEl, w, h) {
    const canvas = createEl(layerEl, 'canvas', 'fxd-canvas');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { canvas, ctx, w, h };
  }

  /* 粒描画を60fpsに保つ軽量パーティクルプール（同時最大60個厳守） */
  class ParticlePool {
    constructor(cap) {
      this.cap = Math.min(FX2_MAX_PARTICLES, cap);
      this.list = [];
      this.peak = 0;
    }
    spawn(p) {
      if (this.list.length >= this.cap) {
        // 上限到達時は最も寿命が近い粒を置換し60個を超えない
        let oldestIdx = 0, maxAge = -1;
        for (let i = 0; i < this.list.length; i++) {
          const ratio = this.list[i].age / this.list[i].life;
          if (ratio > maxAge) { maxAge = ratio; oldestIdx = i; }
        }
        this.list[oldestIdx] = p;
      } else {
        this.list.push(p);
      }
      if (this.list.length > this.peak) this.peak = this.list.length;
    }
    updateAndDraw(ctx, dt, pal, globalPhase) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = this.list.length - 1; i >= 0; i--) {
        const p = this.list[i];
        p.age += dt;
        if (p.age >= p.life) {
          this.list.splice(i, 1);
          continue;
        }
        const u = p.age / p.life;
        // 吸引モードまたは通常移動
        if (p.attractX !== undefined) {
          p.x = lerp(p.startX, p.attractX, easeInCubic(u));
          p.y = lerp(p.startY, p.attractY, easeInCubic(u));
        } else {
          const dMul = Math.pow(p.drag ?? 0.96, dt * 60);
          p.vx *= dMul;
          p.vy = p.vy * dMul + (p.gravity ?? 0) * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }
        const alpha = (p.fadeIn ? smoothstep(0, 0.18, u) : 1) * (1 - u) * (p.alpha ?? 1);
        if (alpha <= 0.01) continue;
        const col = p.color || pickColor(pal, p.role || 'particle', globalPhase + (p.hueOff || 0));
        const r = Math.max(0.6, p.size * (p.shrink ? (1 - u * 0.7) : 1));

        ctx.globalAlpha = clamp(alpha, 0, 1);
        if (p.shape === 'spark') {
          // 速度方向へ伸びる光の火花線
          const len = (p.len || 12) * (1 - u * 0.5);
          const ang = Math.atan2(p.vy, p.vx);
          ctx.strokeStyle = col;
          ctx.lineWidth = r;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x - Math.cos(ang) * len, p.y - Math.sin(ang) * len);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        } else if (p.shape === 'feather') {
          // 聖なる羽根（揺らめきながら上昇）
          const sway = Math.sin(u * 8 + (p.phase || 0)) * 0.45;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rot || -0.4) + sway);
          ctx.fillStyle = pal.core;
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 2.4, r * 0.72, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = clamp(alpha * 0.45, 0, 1);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 3.1, r * 1.15, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (p.shape === 'star') {
          // 十字星粒
          ctx.strokeStyle = pal.core;
          ctx.lineWidth = Math.max(1, r * 0.45);
          ctx.beginPath();
          ctx.moveTo(p.x - r * 2, p.y); ctx.lineTo(p.x + r * 2, p.y);
          ctx.moveTo(p.x, p.y - r * 2); ctx.lineTo(p.x, p.y + r * 2);
          ctx.stroke();
          ctx.globalAlpha = clamp(alpha * 0.55, 0, 1);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r * 1.35, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // ソフトな光粒（2層円でshadowBlurを使わず高速描画）
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r * 1.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = clamp(alpha * 0.9, 0, 1);
          ctx.fillStyle = pal.core;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r * 0.75, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  /* 汎用グロー線描画（外光＋芯線の2パス・軽量） */
  function drawGlowLine(ctx, x1, y1, x2, y2, width, coreCol, glowCol, alpha = 1) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.globalAlpha = clamp(alpha * 0.42, 0, 1);
    ctx.strokeStyle = glowCol;
    ctx.lineWidth = width * 2.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.strokeStyle = coreCol;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  /* 十字閃光（クロスフレア）描画 */
  function drawStarFlare(ctx, x, y, radius, coreCol, glowCol, alpha, rot = 0) {
    if (alpha <= 0.01 || radius <= 1) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalCompositeOperation = 'lighter';
    const rays = [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4];
    rays.forEach((ang, idx) => {
      const len = idx < 2 ? radius : radius * 0.56;
      const w = idx < 2 ? radius * 0.09 : radius * 0.05;
      ctx.save();
      ctx.rotate(ang);
      ctx.globalAlpha = clamp(alpha * 0.55, 0, 1);
      ctx.fillStyle = glowCol;
      ctx.beginPath();
      ctx.moveTo(-len, 0); ctx.quadraticCurveTo(0, w * 1.9, len, 0);
      ctx.quadraticCurveTo(0, -w * 1.9, -len, 0);
      ctx.fill();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.fillStyle = coreCol;
      ctx.beginPath();
      ctx.moveTo(-len * 0.85, 0); ctx.quadraticCurveTo(0, w * 0.75, len * 0.85, 0);
      ctx.quadraticCurveTo(0, -w * 0.75, -len * 0.85, 0);
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }

  /* ヒットタイミング配列を生成（ため明けから配置） */
  function buildHitTimes(cfg, totalMs, reqHits) {
    if (cfg.hitMode === 'single') {
      const t = Math.round(totalMs * cfg.hitRatio);
      return { hitTimes: [t], heavyIndex: 0 };
    }
    const count = clamp(Math.round(Number(reqHits) || 1), 1, 12);
    const [r0, r1] = cfg.hitRange;
    const hitTimes = [];
    if (count === 1) {
      hitTimes.push(Math.round(totalMs * lerp(r0, r1, 0.55)));
    } else {
      for (let i = 0; i < count; i++) {
        const u = i / (count - 1);
        // 最後の1撃だけ一拍溜めるリズム
        const eased = u < 0.85 ? u * 0.92 : lerp(0.782, 1.0, (u - 0.85) / 0.15);
        hitTimes.push(Math.round(totalMs * lerp(r0, r1, eased)));
      }
    }
    return { hitTimes, heavyIndex: count - 1 };
  }

  /* =========================================================================
   * 4. 大技・奥義 10型の実装（型ごとに関数分離）
   * ========================================================================= */

  /* 1) ult_cleave: 巨大な一撃の斬撃（斬った後に一拍遅れて線が光って爆ぜる） */
  function archUltCleave(ctxObj) {
    const { layerEl, w, h, coords, pal, pm, cfg, totalMs, baseSec, hitTimes } = ctxObj;
    const veil = createVeil(layerEl, pal, coords);
    const { ctx } = createCanvas(layerEl, w, h);
    const svg = createEl(layerEl, 'svg', 'fxd-svg', true);
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const flash = createFlash(layerEl, pal, coords);
    const pool = new ParticlePool(pm.maxParticles);
    const rng = makeRng(101);

    // 敵中心を通る画面横断の斜め斬撃ライン
    const ang = -0.34;
    const span = Math.hypot(w, h) * 0.62;
    const x1 = coords.hitX - Math.cos(ang) * span;
    const y1 = coords.hitY - Math.sin(ang) * span;
    const x2 = coords.hitX + Math.cos(ang) * span;
    const y2 = coords.hitY + Math.sin(ang) * span;

    const gGlow = svgChild(svg, 'line', { x1, y1, x2, y2, stroke: pal.glow, 'stroke-width': 0, 'stroke-linecap': 'round', opacity: 0 });
    const gCore = svgChild(svg, 'line', { x1, y1, x2, y2, stroke: pal.core, 'stroke-width': 0, 'stroke-linecap': 'round', opacity: 0 });

    const hitU = hitTimes[0] / totalMs;
    let chargeSpawned = false;
    let burstDone = false;

    return {
      pool,
      frame(u, dt) {
        const glowCol = pickColor(pal, 'glow', u * 1.4);
        // 幕：ためで暗転→爆ぜ後にゆっくり復帰
        const veilA = u < cfg.chargeRatio
          ? smoothstep(0, cfg.chargeRatio, u) * pm.veilAlpha
          : (1 - smoothstep(0.76, 1.0, u)) * pm.veilAlpha;
        veil.style.opacity = veilA.toFixed(3);

        // ためフェーズ（0〜0.24）：味方側・斬撃起点へ光粒が収束
        if (!chargeSpawned) {
          chargeSpawned = true;
          const cnt = Math.round(16 * (pm.maxParticles / 56));
          for (let i = 0; i < cnt; i++) {
            const a = rng() * Math.PI * 2;
            const d = (45 + rng() * 90) * pm.scale;
            pool.spawn({
              startX: coords.fromX + Math.cos(a) * d,
              startY: coords.fromY + Math.sin(a) * d,
              attractX: coords.fromX,
              attractY: coords.fromY,
              x: coords.fromX, y: coords.fromY,
              age: 0, life: baseSec * cfg.chargeRatio * 0.95,
              size: (2 + rng() * 2.5) * pm.scale,
              fadeIn: true, role: 'particle', hueOff: i * 0.04
            });
          }
        }

        ctx.clearRect(0, 0, w, h);

        // ため中心の光球（ため終了で消滅）
        if (u < cfg.chargeRatio) {
          const cu = u / cfg.chargeRatio;
          drawStarFlare(ctx, coords.fromX, coords.fromY, (18 + cu * 34) * pm.scale, pal.core, glowCol, cu * pm.bright, cu * 1.2);
        }

        // 巨大斬撃の閃走（0.24〜0.43）
        if (u >= cfg.chargeRatio && u < hitU) {
          const su = clamp((u - cfg.chargeRatio) / 0.19, 0, 1);
          const headT = easeOutQuart(su);
          const tailT = easeInCubic(clamp(su * 1.15 - 0.15, 0, 1));
          const hx = lerp(x1, x2, headT), hy = lerp(y1, y2, headT);
          const tx = lerp(x1, x2, tailT), ty = lerp(y1, y2, tailT);

          // 閃走する巨大刃の弧（動き終わったら先端光は残さない）
          if (su < 0.96) {
            const bladeA = (1 - smoothstep(0.75, 0.96, su)) * pm.bright;
            drawGlowLine(ctx, tx, ty, hx, hy, 13 * pm.scale, pal.core, glowCol, bladeA);
          }

          // 斬撃後に残る緊張した傷跡ライン（一拍のタメで細く白熱）
          const waitU = clamp((u - 0.40) / (hitU - 0.40), 0, 1);
          const pulse = 1 + Math.sin(waitU * Math.PI * 4) * 0.25;
          gGlow.setAttribute('stroke', glowCol);
          gGlow.setAttribute('stroke-width', (8 * pm.scale * pulse * (1 - waitU * 0.35)).toFixed(1));
          gGlow.setAttribute('opacity', (smoothstep(0.28, 0.42, u) * 0.85).toFixed(3));
          gCore.setAttribute('stroke-width', (2.6 * pm.scale * (1 + waitU * 0.5)).toFixed(1));
          gCore.setAttribute('opacity', smoothstep(0.28, 0.42, u).toFixed(3));
        }

        // 一拍遅れて斬撃線が爆ぜる（hitU〜1.0）
        if (u >= hitU) {
          const bu = clamp((u - hitU) / (1 - hitU), 0, 1);
          if (!burstDone) {
            burstDone = true;
            const sparkCnt = Math.min(40, pm.maxParticles);
            for (let i = 0; i < sparkCnt; i++) {
              const along = lerp(0.18, 0.86, rng());
              const bx = lerp(x1, x2, along);
              const by = lerp(y1, y2, along);
              // 斬撃線と垂直方向中心に弾け飛ぶ
              const perp = ang + (rng() < 0.5 ? Math.PI / 2 : -Math.PI / 2) + (rng() - 0.5) * 1.1;
              const spd = (120 + rng() * 340) * pm.scale;
              pool.spawn({
                x: bx, y: by,
                vx: Math.cos(perp) * spd,
                vy: Math.sin(perp) * spd,
                age: 0, life: (0.28 + rng() * 0.32) * baseSec,
                size: (2.2 + rng() * 2.8) * pm.scale,
                len: (14 + rng() * 22) * pm.scale,
                shape: i % 3 === 0 ? 'star' : 'spark',
                drag: 0.93, shrink: true, hueOff: i * 0.03
              });
            }
          }
          // 斬撃線が一気に膨張して爆裂消滅
          const expand = easeOutQuart(bu);
          const fade = 1 - smoothstep(0.12, 0.72, bu);
          gGlow.setAttribute('stroke', glowCol);
          gGlow.setAttribute('stroke-width', ((28 + expand * 54) * pm.scale).toFixed(1));
          gGlow.setAttribute('opacity', (fade * 0.92).toFixed(3));
          gCore.setAttribute('stroke-width', ((12 + expand * 20) * pm.scale * (1 - bu)).toFixed(1));
          gCore.setAttribute('opacity', (fade).toFixed(3));

          // 敵中心の十字大閃光＋衝撃波
          drawStarFlare(ctx, coords.hitX, coords.hitY, (72 + expand * 55) * pm.scale, pal.core, glowCol, fade * pm.bright, 0.25);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = clamp(fade * 0.85, 0, 1);
          ctx.strokeStyle = glowCol;
          ctx.lineWidth = Math.max(1.5, 6 * pm.scale * (1 - bu));
          ctx.beginPath();
          ctx.arc(coords.hitX, coords.hitY, (18 + expand * 135) * pm.scale, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          flash.style.opacity = ((1 - smoothstep(0, 0.32, bu)) * 0.72 * pm.bright).toFixed(3);
        }

        pool.updateAndDraw(ctx, dt, pal, u);
      }
    };
  }

  /* 2) ult_blades: 上空に光の剣が並び、ヒットごとに敵へ突き刺さる */
  function archUltBlades(ctxObj) {
    const { layerEl, w, h, coords, pal, pm, cfg, totalMs, baseSec, hitTimes, heavyIndex } = ctxObj;
    const veil = createVeil(layerEl, pal, coords);
    const { ctx } = createCanvas(layerEl, w, h);
    const svg = createEl(layerEl, 'svg', 'fxd-svg', true);
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const flash = createFlash(layerEl, pal, coords);
    const pool = new ParticlePool(pm.maxParticles);
    const rng = makeRng(202);

    // 上空の召喚光輪（SVG）
    const gateY = Math.max(26, coords.hitY - 108 * Math.min(1.1, pm.scale));
    const gateEllipse = svgChild(svg, 'ellipse', {
      cx: coords.hitX - 18, cy: gateY,
      rx: 110 * pm.scale, ry: 20 * pm.scale,
      fill: 'none', stroke: pal.glow, 'stroke-width': 2.5 * pm.scale,
      'stroke-dasharray': '10 6', opacity: 0
    });

    const count = hitTimes.length;
    const blades = [];
    for (let i = 0; i < count; i++) {
      const isFinal = i === heavyIndex;
      const spread = count === 1 ? 0 : (i / (count - 1) - 0.5);
      const sx = coords.hitX - 24 + spread * 185 * pm.scale + (rng() - 0.5) * 14;
      const sy = gateY + Math.abs(spread) * 26 - (isFinal ? 18 : 0);
      const tx = coords.hitX + (isFinal ? 0 : (rng() - 0.5) * 44 * pm.scale);
      const ty = coords.hitY + (isFinal ? 0 : (rng() - 0.5) * 34 * pm.scale);
      const hitU = hitTimes[i] / totalMs;
      const launchU = Math.max(cfg.chargeRatio * 0.7, hitU - 0.12);
      const appearU = (i / Math.max(1, count)) * cfg.chargeRatio * 0.85;
      blades.push({ sx, sy, tx, ty, appearU, launchU, hitU, isFinal, hitDone: false, hueOff: i / Math.max(1, count) });
    }

    const impacts = [];

    return {
      pool,
      frame(u, dt) {
        const glowCol = pickColor(pal, 'glow', u * 1.5);
        const veilA = u < cfg.chargeRatio
          ? smoothstep(0, cfg.chargeRatio, u) * pm.veilAlpha
          : (1 - smoothstep(0.82, 1.0, u)) * pm.veilAlpha;
        veil.style.opacity = veilA.toFixed(3);

        // 上空ゲート光輪
        const gateA = smoothstep(0.02, 0.18, u) * (1 - smoothstep(0.75, 0.94, u));
        gateEllipse.setAttribute('stroke', glowCol);
        gateEllipse.setAttribute('opacity', (gateA * 0.85).toFixed(3));
        gateEllipse.setAttribute('stroke-dashoffset', (u * 140).toFixed(1));

        ctx.clearRect(0, 0, w, h);
        let flashPeak = 0;

        for (const b of blades) {
          const bGlow = pickColor(pal, 'glow', u + b.hueOff);
          const bLen = (b.isFinal ? 56 : 36) * pm.scale;
          const bWid = (b.isFinal ? 6.5 : 3.8) * pm.scale;
          const ang = Math.atan2(b.ty - b.sy, b.tx - b.sx);

          // 出現＆待機（appearU 〜 launchU）
          if (u >= b.appearU && u < b.launchU) {
            const au = smoothstep(b.appearU, Math.min(b.launchU, b.appearU + 0.08), u);
            drawSword(ctx, b.sx, b.sy, ang, bLen * (0.7 + au * 0.3), bWid, pal.core, bGlow, au * pm.bright);
          }
          // 降下突き刺し（launchU 〜 hitU）※着弾したら刃先光を残さない
          else if (u >= b.launchU && u < b.hitU) {
            const lu = clamp((u - b.launchU) / (b.hitU - b.launchU), 0, 1);
            const posT = easeInCubic(lu);
            const cx = lerp(b.sx, b.tx, posT);
            const cy = lerp(b.sy, b.ty, posT);
            const tailT = Math.max(0, posT - 0.35);
            drawGlowLine(ctx, lerp(b.sx, b.tx, tailT), lerp(b.sy, b.ty, tailT), cx, cy, bWid * 0.9, pal.core, bGlow, 0.85);
            drawSword(ctx, cx, cy, ang, bLen * 1.15, bWid, pal.core, bGlow, pm.bright);
          }
          // 着弾瞬間
          else if (u >= b.hitU && !b.hitDone) {
            b.hitDone = true;
            impacts.push({ x: b.tx, y: b.ty, startU: b.hitU, isFinal: b.isFinal, hueOff: b.hueOff });
            const n = b.isFinal ? Math.min(24, Math.ceil(pm.maxParticles * 0.45)) : Math.max(3, Math.floor(pm.maxParticles / Math.max(4, count + 2)));
            for (let k = 0; k < n; k++) {
              const a = rng() * Math.PI * 2;
              const spd = (b.isFinal ? 150 + rng() * 290 : 80 + rng() * 170) * pm.scale;
              pool.spawn({
                x: b.tx, y: b.ty,
                vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
                age: 0, life: (b.isFinal ? 0.34 : 0.22) * baseSec,
                size: (b.isFinal ? 3.0 : 2.0) * pm.scale,
                len: (b.isFinal ? 20 : 12) * pm.scale,
                shape: b.isFinal && k % 3 === 0 ? 'star' : 'spark',
                drag: 0.92, shrink: true, hueOff: b.hueOff
              });
            }
          }
        }

        // 着弾フレア＆衝撃波リング描画
        for (const imp of impacts) {
          const span = imp.isFinal ? 0.24 : 0.14;
          const iu = (u - imp.startU) / span;
          if (iu < 0 || iu > 1) continue;
          const fade = 1 - easeOutCubic(iu);
          const col = pickColor(pal, 'glow', u + imp.hueOff);
          const rad = (imp.isFinal ? 125 : 44) * pm.scale * easeOutQuart(iu);

          drawStarFlare(ctx, imp.x, imp.y, (imp.isFinal ? 86 : 36) * pm.scale * (0.4 + iu * 0.6), pal.core, col, fade * pm.bright, 0.35);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = clamp(fade * 0.85, 0, 1);
          ctx.strokeStyle = col;
          ctx.lineWidth = Math.max(1.2, (imp.isFinal ? 5 : 2.5) * pm.scale * (1 - iu));
          ctx.beginPath();
          ctx.arc(imp.x, imp.y, rad, 0, Math.PI * 2);
          ctx.stroke();
          if (imp.isFinal) {
            ctx.strokeStyle = pal.core;
            ctx.lineWidth = Math.max(1, 3 * pm.scale * (1 - iu));
            ctx.beginPath();
            ctx.arc(imp.x, imp.y, rad * 0.65, 0, Math.PI * 2);
            ctx.stroke();
            flashPeak = Math.max(flashPeak, fade * 0.65 * pm.bright);
          } else {
            flashPeak = Math.max(flashPeak, fade * 0.18 * pm.bright);
          }
          ctx.restore();
        }

        flash.style.opacity = clamp(flashPeak, 0, 0.85).toFixed(3);
        pool.updateAndDraw(ctx, dt, pal, u);
      }
    };
  }

  /* 光の剣シルエット描画ヘルパー */
  function drawSword(ctx, x, y, angle, len, wid, coreCol, glowCol, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalCompositeOperation = 'lighter';
    // 外光
    ctx.globalAlpha = clamp(alpha * 0.45, 0, 1);
    ctx.fillStyle = glowCol;
    ctx.beginPath();
    ctx.moveTo(len * 0.6, 0);
    ctx.lineTo(-len * 0.35, wid * 1.4);
    ctx.lineTo(-len * 0.55, 0);
    ctx.lineTo(-len * 0.35, -wid * 1.4);
    ctx.closePath();
    ctx.fill();
    // 芯
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillStyle = coreCol;
    ctx.beginPath();
    ctx.moveTo(len * 0.55, 0);
    ctx.lineTo(-len * 0.32, wid * 0.55);
    ctx.lineTo(-len * 0.45, 0);
    ctx.lineTo(-len * 0.32, -wid * 0.55);
    ctx.closePath();
    ctx.fill();
    // 十字の鍔
    ctx.strokeStyle = glowCol;
    ctx.lineWidth = Math.max(1.5, wid * 0.45);
    ctx.beginPath();
    ctx.moveTo(-len * 0.32, -wid * 2.1);
    ctx.lineTo(-len * 0.32, wid * 2.1);
    ctx.stroke();
    ctx.restore();
  }

  /* 3) ult_storm: 刃が渦のように回りながら次々に斬り、最後にまとめて弾ける */
  function archUltStorm(ctxObj) {
    const { layerEl, w, h, coords, pal, pm, cfg, totalMs, baseSec, hitTimes, heavyIndex } = ctxObj;
    const veil = createVeil(layerEl, pal, coords);
    const { ctx } = createCanvas(layerEl, w, h);
    const flash = createFlash(layerEl, pal, coords);
    const pool = new ParticlePool(pm.maxParticles);
    const rng = makeRng(303);

    const finalU = hitTimes[heavyIndex] / totalMs;
    const orbitCount = Math.min(12, Math.max(5, Math.round(5 + pm.power * 1.4)));
    const hitStates = hitTimes.map((ms, idx) => ({
      u: ms / totalMs,
      isFinal: idx === heavyIndex,
      done: false,
      ang: (idx * 1.15) - 0.8 + (rng() - 0.5) * 0.4,
      ox: (rng() - 0.5) * 34 * pm.scale,
      oy: (rng() - 0.5) * 28 * pm.scale
    }));

    return {
      pool,
      frame(u, dt) {
        const glowCol = pickColor(pal, 'glow', u * 1.8);
        const veilA = u < cfg.chargeRatio
          ? smoothstep(0, cfg.chargeRatio, u) * pm.veilAlpha
          : (1 - smoothstep(0.84, 1.0, u)) * pm.veilAlpha;
        veil.style.opacity = veilA.toFixed(3);

        ctx.clearRect(0, 0, w, h);

        // 渦の軌道＋周回する刃（0〜finalU、最終炸裂で一気に収束して消滅）
        if (u < finalU + 0.04) {
          const gather = u < cfg.chargeRatio
            ? smoothstep(0, cfg.chargeRatio, u)
            : 1;
          const squeeze = u > finalU - 0.08
            ? 1 - smoothstep(finalU - 0.08, finalU, u) * 0.65
            : 1;
          const fadeOut = 1 - smoothstep(finalU, finalU + 0.04, u);
          const rx = (88 * pm.scale) * squeeze;
          const ry = (48 * pm.scale) * squeeze;

          // 風渦リング
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = clamp(gather * fadeOut * 0.45 * pm.bright, 0, 1);
          ctx.strokeStyle = glowCol;
          ctx.lineWidth = 2.4 * pm.scale;
          for (let r = 0; r < 2; r++) {
            ctx.beginPath();
            const startA = u * 18 + r * Math.PI;
            ctx.ellipse(coords.hitX, coords.hitY, rx * (1 - r * 0.22), ry * (1 - r * 0.22), -0.18, startA, startA + Math.PI * 1.45);
            ctx.stroke();
          }
          ctx.restore();

          // 渦を巻いて回る光刃
          for (let i = 0; i < orbitCount; i++) {
            const theta = (i / orbitCount) * Math.PI * 2 + u * 16.5;
            const bx = coords.hitX + Math.cos(theta) * rx;
            const by = coords.hitY + Math.sin(theta) * ry;
            const tangent = Math.atan2(Math.cos(theta) * ry, -Math.sin(theta) * rx);
            const bCol = pickColor(pal, 'glow', u + i * 0.08);
            const prevTheta = theta - 0.42;
            const px = coords.hitX + Math.cos(prevTheta) * rx;
            const py = coords.hitY + Math.sin(prevTheta) * ry;
            drawGlowLine(ctx, px, py, bx, by, 3.2 * pm.scale, pal.core, bCol, gather * fadeOut * 0.9);
            // 刃の弧
            drawSword(ctx, bx, by, tangent, 26 * pm.scale, 3.2 * pm.scale, pal.core, bCol, gather * fadeOut * pm.bright);
          }
        }

        // 各ヒットの斬撃線と最終一斉炸裂
        let flashA = 0;
        for (const hs of hitStates) {
          if (u >= hs.u && !hs.done) {
            hs.done = true;
            const cnt = hs.isFinal ? Math.min(36, pm.maxParticles) : Math.max(3, Math.floor(pm.maxParticles / (hitStates.length + 3)));
            for (let k = 0; k < cnt; k++) {
              const a = hs.isFinal ? (k / cnt) * Math.PI * 2 + (rng() - 0.5) * 0.25 : hs.ang + (rng() - 0.5) * 0.9;
              const spd = (hs.isFinal ? 170 + rng() * 320 : 100 + rng() * 160) * pm.scale;
              pool.spawn({
                x: coords.hitX + (hs.isFinal ? 0 : hs.ox),
                y: coords.hitY + (hs.isFinal ? 0 : hs.oy),
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd,
                age: 0, life: (hs.isFinal ? 0.32 : 0.18) * baseSec,
                size: (hs.isFinal ? 2.8 : 2.0) * pm.scale,
                len: (hs.isFinal ? 24 : 15) * pm.scale,
                shape: 'spark', drag: 0.92, shrink: true, hueOff: k * 0.03
              });
            }
          }

          const span = hs.isFinal ? 0.22 : 0.11;
          const lu = (u - hs.u) / span;
          if (lu < 0 || lu > 1) continue;
          const fade = 1 - easeOutCubic(lu);
          const col = pickColor(pal, 'glow', u + hs.u);

          if (!hs.isFinal) {
            const len = 62 * pm.scale * (0.65 + lu * 0.45);
            const cx = coords.hitX + hs.ox, cy = coords.hitY + hs.oy;
            drawGlowLine(ctx,
              cx - Math.cos(hs.ang) * len, cy - Math.sin(hs.ang) * len,
              cx + Math.cos(hs.ang) * len, cy + Math.sin(hs.ang) * len,
              4.2 * pm.scale * (1 - lu * 0.5), pal.core, col, fade * pm.bright);
            flashA = Math.max(flashA, fade * 0.14 * pm.bright);
          } else {
            // 最終：まとめて弾ける放射斬撃バースト＋衝撃波
            const expand = easeOutQuart(lu);
            for (let s = 0; s < 6; s++) {
              const a = (s / 6) * Math.PI + 0.2;
              const len = (50 + expand * 95) * pm.scale;
              drawGlowLine(ctx,
                coords.hitX - Math.cos(a) * len, coords.hitY - Math.sin(a) * len,
                coords.hitX + Math.cos(a) * len, coords.hitY + Math.sin(a) * len,
                5.5 * pm.scale * (1 - lu), pal.core, pickColor(pal, 'glow', u + s * 0.12), fade * pm.bright);
            }
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = clamp(fade * 0.9, 0, 1);
            ctx.strokeStyle = glowCol;
            ctx.lineWidth = Math.max(1.5, 6 * pm.scale * (1 - lu));
            ctx.beginPath();
            ctx.arc(coords.hitX, coords.hitY, (22 + expand * 140) * pm.scale, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
            drawStarFlare(ctx, coords.hitX, coords.hitY, (95 * pm.scale) * (0.5 + expand * 0.5), pal.core, glowCol, fade * pm.bright, lu);
            flashA = Math.max(flashA, fade * 0.72 * pm.bright);
          }
        }

        flash.style.opacity = clamp(flashA, 0, 0.85).toFixed(3);
        pool.updateAndDraw(ctx, dt, pal, u);
      }
    };
  }

  /* 4) ult_sigil: 敵の足元に大きな魔法陣が回りながら現れ、陣から光が噴き上がる */
  function archUltSigil(ctxObj) {
    const { layerEl, w, h, coords, pal, pm, cfg, totalMs, baseSec, hitTimes, heavyIndex } = ctxObj;
    const veil = createVeil(layerEl, pal, coords);

    // 敵の足元の3Dパース魔法陣（SVG 1要素）
    const svg = createEl(layerEl, 'svg', 'fxd-svg', true);
    svg.setAttribute('viewBox', '-120 -120 240 240');
    const footY = coords.hitY + 36;
    const sigilSize = Math.round(210 * pm.scale);
    svg.style.left = `${coords.hitX}px`;
    svg.style.top = `${footY}px`;
    svg.style.width = `${sigilSize}px`;
    svg.style.height = `${sigilSize}px`;
    svg.style.right = 'auto'; svg.style.bottom = 'auto';

    const gRot = svgChild(svg, 'g', {});
    const cOuter = svgChild(gRot, 'circle', { cx: 0, cy: 0, r: 108, fill: 'none', stroke: pal.glow, 'stroke-width': 4 });
    const cMid   = svgChild(gRot, 'circle', { cx: 0, cy: 0, r: 92, fill: 'none', stroke: pal.core, 'stroke-width': 2, 'stroke-dasharray': '14 8' });
    const cInner = svgChild(gRot, 'circle', { cx: 0, cy: 0, r: 58, fill: 'none', stroke: pal.glow, 'stroke-width': 2.5 });
    // 六芒星（2つの正三角形）
    const tri1 = svgChild(gRot, 'polygon', { points: '0,-92 79.7,46 -79.7,46', fill: 'none', stroke: pal.core, 'stroke-width': 2.4 });
    const tri2 = svgChild(gRot, 'polygon', { points: '0,92 79.7,-46 -79.7,-46', fill: 'none', stroke: pal.glow, 'stroke-width': 2.4 });
    // 12方向のルーン刻み
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      svgChild(gRot, 'line', {
        x1: Math.cos(a) * 94, y1: Math.sin(a) * 94,
        x2: Math.cos(a) * 106, y2: Math.sin(a) * 106,
        stroke: pal.core, 'stroke-width': 2.5
      });
    }

    const { ctx } = createCanvas(layerEl, w, h);
    const ring = createRing(layerEl, coords.hitX, footY, pal.glow, Math.max(2, Math.round(3 * pm.scale)));
    const flash = createFlash(layerEl, pal, coords);
    const pool = new ParticlePool(pm.maxParticles);
    const rng = makeRng(404);

    const hitStates = hitTimes.map((ms, idx) => ({
      u: ms / totalMs,
      isFinal: idx === heavyIndex,
      done: false
    }));
    const finalU = hitStates[heavyIndex].u;
    let emitAcc = 0;

    return {
      pool,
      frame(u, dt) {
        const glowCol = pickColor(pal, 'glow', u * 1.4);
        const veilA = u < cfg.chargeRatio
          ? smoothstep(0, cfg.chargeRatio, u) * pm.veilAlpha
          : (1 - smoothstep(0.84, 1.0, u)) * pm.veilAlpha;
        veil.style.opacity = veilA.toFixed(3);

        // 魔法陣の拡大・回転・消滅
        const appear = easeOutCubic(clamp(u / cfg.chargeRatio, 0, 1));
        const fade = 1 - smoothstep(0.82, 1.0, u);
        const rotDeg = u * 210;
        svg.style.opacity = (appear * fade * pm.bright).toFixed(3);
        svg.style.transform = `translate(-50%, -50%) scaleY(0.42) scale(${(0.35 + appear * 0.65).toFixed(3)}) rotate(${rotDeg.toFixed(1)}deg)`;
        cOuter.setAttribute('stroke', glowCol);
        cInner.setAttribute('stroke', glowCol);
        tri2.setAttribute('stroke', glowCol);

        ctx.clearRect(0, 0, w, h);

        // 陣から立ち昇る光粒（ため中も継続）
        if (u < 0.85) {
          emitAcc += dt * (u >= cfg.chargeRatio ? 45 : 22) * (pm.maxParticles / 58);
          while (emitAcc >= 1) {
            emitAcc -= 1;
            const rx = (rng() - 0.5) * 140 * pm.scale;
            pool.spawn({
              x: coords.hitX + rx,
              y: footY + (rng() - 0.5) * 20,
              vx: (rng() - 0.5) * 22,
              vy: -(160 + rng() * 260) * pm.scale,
              age: 0, life: (0.28 + rng() * 0.24) * baseSec,
              size: (2.2 + rng() * 2.2) * pm.scale,
              len: (16 + rng() * 18) * pm.scale,
              shape: rng() < 0.45 ? 'spark' : 'dot',
              drag: 0.97, shrink: true, hueOff: rng() * 0.4
            });
          }
        }

        // 噴き上がる光の奔流（ため明け〜終盤）
        if (u >= cfg.chargeRatio * 0.9) {
          const eruptIn = smoothstep(cfg.chargeRatio * 0.9, cfg.chargeRatio + 0.08, u);
          const eruptOut = 1 - smoothstep(0.78, 0.96, u);
          const beamA = eruptIn * eruptOut * pm.bright;
          const baseW = (44 + (u >= finalU ? 28 * (1 - smoothstep(finalU, 0.95, u)) : 0)) * pm.scale;

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const grad = ctx.createLinearGradient(coords.hitX, footY, coords.hitX, 0);
          grad.addColorStop(0, hexToRgba(pal.core, 0.95));
          grad.addColorStop(0.35, hexToRgba(pal.glow, 0.65));
          grad.addColorStop(1, hexToRgba(pal.glow, 0));
          ctx.globalAlpha = clamp(beamA * 0.85, 0, 1);
          ctx.fillStyle = grad;
          ctx.fillRect(coords.hitX - baseW * 0.95, 0, baseW * 1.9, footY);

          ctx.globalAlpha = clamp(beamA, 0, 1);
          ctx.fillStyle = pal.core;
          ctx.fillRect(coords.hitX - baseW * 0.34, 0, baseW * 0.68, footY);

          // 螺旋の光条が陣から上昇
          for (let s = 0; s < 2; s++) {
            ctx.beginPath();
            ctx.strokeStyle = s === 0 ? pal.core : glowCol;
            ctx.lineWidth = (s === 0 ? 2.4 : 4.2) * pm.scale;
            ctx.globalAlpha = clamp(beamA * 0.8, 0, 1);
            for (let y = footY; y >= 0; y -= 14) {
              const prog = (footY - y) / Math.max(1, footY);
              const sx = coords.hitX + Math.sin(prog * 11 - u * 26 + s * Math.PI) * baseW * 0.72;
              if (y === footY) ctx.moveTo(sx, y);
              else ctx.lineTo(sx, y);
            }
            ctx.stroke();
          }
          ctx.restore();
        }

        // 各ヒットの噴出パルス＋最終大爆光
        let flashA = 0;
        for (const hs of hitStates) {
          if (u >= hs.u && !hs.done) {
            hs.done = true;
            const n = hs.isFinal ? 18 : 4;
            for (let k = 0; k < n; k++) {
              const a = rng() * Math.PI * 2;
              const spd = (hs.isFinal ? 140 + rng() * 260 : 70 + rng() * 120) * pm.scale;
              pool.spawn({
                x: coords.hitX + (rng() - 0.5) * 40 * pm.scale,
                y: coords.hitY + (rng() - 0.5) * 30,
                vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 90,
                age: 0, life: 0.32 * baseSec,
                size: (hs.isFinal ? 3.0 : 2.2) * pm.scale,
                shape: 'star', drag: 0.93, shrink: true, hueOff: k * 0.05
              });
            }
          }
          const span = hs.isFinal ? 0.22 : 0.11;
          const lu = (u - hs.u) / span;
          if (lu >= 0 && lu <= 1) {
            const f = 1 - easeOutCubic(lu);
            drawStarFlare(ctx, coords.hitX, coords.hitY, (hs.isFinal ? 96 : 44) * pm.scale, pal.core, glowCol, f * pm.bright, lu);
            flashA = Math.max(flashA, f * (hs.isFinal ? 0.68 : 0.18) * pm.bright);
          }
        }

        // 最終ヒット時の接地衝撃波リング
        if (ring && u >= finalU) {
          const ru = clamp((u - finalU) / (1 - finalU), 0, 1);
          const sc = 0.2 + easeOutQuart(ru) * (2.5 * pm.scale);
          ring.style.borderColor = glowCol;
          ring.style.opacity = ((1 - ru) * 0.9).toFixed(3);
          ring.style.transform = `translate(-50%, -50%) scaleY(0.42) scale(${sc.toFixed(3)})`;
        }

        flash.style.opacity = clamp(flashA, 0, 0.85).toFixed(3);
        pool.updateAndDraw(ctx, dt, pal, u);
      }
    };
  }

  /* 5) ult_void: 敵中心に黒い球が生まれ、周りの光を吸い込み、限界で白く弾ける */
  function archUltVoid(ctxObj) {
    const { layerEl, w, h, coords, pal, pm, cfg, totalMs, baseSec, hitTimes } = ctxObj;
    const veil = createVeil(layerEl, pal, coords);
    const { ctx } = createCanvas(layerEl, w, h);
    const ring = createRing(layerEl, coords.hitX, coords.hitY, pal.core, Math.max(2, Math.round(4 * pm.scale)));
    const flash = createFlash(layerEl, pal, coords);
    const pool = new ParticlePool(pm.maxParticles);
    const rng = makeRng(505);

    const hitU = hitTimes[0] / totalMs;
    let suckAcc = 0;
    let burstDone = false;

    return {
      pool,
      frame(u, dt) {
        const glowCol = pickColor(pal, 'glow', u * 1.3);
        // 収束中に最も暗く沈み込む
        const veilA = u < hitU
          ? smoothstep(0, cfg.chargeRatio * 0.75, u) * pm.veilAlpha
          : (1 - smoothstep(hitU + 0.18, 1.0, u)) * pm.veilAlpha;
        veil.style.opacity = veilA.toFixed(3);

        ctx.clearRect(0, 0, w, h);

        // 吸引フェーズ（0〜hitU）：黒球生成＋周囲の光を吸い込む
        if (u < hitU) {
          const su = u / hitU;
          // 最後の12%で限界までギュッと極小収縮
          const collapse = smoothstep(0.84, 1.0, su);
          const baseR = lerp(8, 52 * pm.scale, easeOutCubic(Math.min(1, su / 0.84)));
          const voidR = baseR * (1 - collapse * 0.78);
          const jitterX = collapse > 0 ? (rng() - 0.5) * 6 * pm.scale : 0;
          const jitterY = collapse > 0 ? (rng() - 0.5) * 6 * pm.scale : 0;
          const cx = coords.hitX + jitterX;
          const cy = coords.hitY + jitterY;

          // 周囲から吸い込まれる光粒
          if (su < 0.88) {
            suckAcc += dt * 78 * (pm.maxParticles / 60);
            while (suckAcc >= 1) {
              suckAcc -= 1;
              const a = rng() * Math.PI * 2;
              const dist = (90 + rng() * 130) * pm.scale;
              pool.spawn({
                startX: coords.hitX + Math.cos(a) * dist,
                startY: coords.hitY + Math.sin(a) * dist,
                attractX: coords.hitX,
                attractY: coords.hitY,
                x: coords.hitX, y: coords.hitY,
                age: 0, life: Math.max(0.12, (hitU - u) * baseSec * 0.82),
                size: (2 + rng() * 2.5) * pm.scale,
                fadeIn: true, role: 'particle', hueOff: rng()
              });
            }
          }

          // 吸い込み歪みライン（放射状に中心へ引き込まれる線）
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = glowCol;
          ctx.globalAlpha = clamp(su * 0.65 * pm.bright, 0, 1);
          ctx.lineWidth = 1.8 * pm.scale;
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2 + u * 3.5;
            const rOut = (145 - (su * 85)) * pm.scale;
            const rIn = voidR * 1.15;
            if (rOut > rIn) {
              ctx.beginPath();
              ctx.moveTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
              ctx.lineTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
              ctx.stroke();
            }
          }
          ctx.restore();

          // 降着コロナ（外輪の光）
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const halo = ctx.createRadialGradient(cx, cy, voidR * 0.7, cx, cy, voidR * 2.35);
          halo.addColorStop(0, pal.core);
          halo.addColorStop(0.32, hexToRgba(pal.glow, 0.85));
          halo.addColorStop(1, hexToRgba(pal.glow, 0));
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(cx, cy, voidR * 2.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // 中心の漆黒球（source-overで完全に黒く抜く）
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = FX2_NEUTRAL.voidCore;
          ctx.beginPath();
          ctx.arc(cx, cy, voidR, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = pal.core;
          ctx.lineWidth = (1.5 + collapse * 3.5) * pm.scale;
          ctx.stroke();
          ctx.restore();
        }
        // 限界突破：白く弾ける大爆発（hitU〜1.0）
        else {
          const bu = clamp((u - hitU) / (1 - hitU), 0, 1);
          if (!burstDone) {
            burstDone = true;
            const cnt = pm.maxParticles;
            for (let i = 0; i < cnt; i++) {
              const a = (i / cnt) * Math.PI * 2 + (rng() - 0.5) * 0.16;
              const spd = (140 + rng() * 340) * pm.scale;
              pool.spawn({
                x: coords.hitX, y: coords.hitY,
                vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
                age: 0, life: (0.30 + rng() * 0.25) * baseSec,
                size: (2.4 + rng() * 2.8) * pm.scale,
                len: (18 + rng() * 24) * pm.scale,
                shape: i % 3 === 0 ? 'spark' : 'dot',
                drag: 0.93, shrink: true, hueOff: i * 0.02
              });
            }
          }

          const expand = easeOutQuart(bu);
          const fade = 1 - smoothstep(0.15, 0.92, bu);
          // 白熱球状爆発
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const blastR = (30 + expand * 165) * pm.scale;
          const g = ctx.createRadialGradient(coords.hitX, coords.hitY, 0, coords.hitX, coords.hitY, blastR);
          g.addColorStop(0, hexToRgba(FX2_NEUTRAL.flashWhite, fade));
          g.addColorStop(0.42, hexToRgba(pal.core, fade * 0.85));
          g.addColorStop(0.75, hexToRgba(pal.glow, fade * 0.55));
          g.addColorStop(1, hexToRgba(pal.glow, 0));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(coords.hitX, coords.hitY, blastR, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          drawStarFlare(ctx, coords.hitX, coords.hitY, (115 * pm.scale) * (0.5 + expand * 0.7), FX2_NEUTRAL.flashWhite, glowCol, fade * pm.bright, bu * 0.8);

          if (ring) {
            ring.style.borderColor = pal.core;
            ring.style.boxShadow = `0 0 24px ${glowCol}, inset 0 0 14px ${pal.core}`;
            ring.style.opacity = (fade * 0.95).toFixed(3);
            ring.style.transform = `translate(-50%, -50%) scale(${(0.2 + expand * 3.1 * pm.scale).toFixed(3)})`;
          }
          // 白く弾ける全画面フラッシュ
          flash.style.background = `radial-gradient(circle at ${Math.round(coords.hitX)}px ${Math.round(coords.hitY)}px, ${FX2_NEUTRAL.flashWhite} 0%, ${hexToRgba(pal.core, 0.78)} 48%, ${hexToRgba(pal.glow, 0.35)} 100%)`;
          flash.style.opacity = ((1 - smoothstep(0, 0.42, bu)) * 0.88 * pm.bright).toFixed(3);
        }

        pool.updateAndDraw(ctx, dt, pal, u);
      }
    };
  }

  /* 6) ult_nova: 星が集まり、超新星のように大きく爆発。輪が二重に広がる */
  function archUltNova(ctxObj) {
    const { layerEl, w, h, coords, pal, pm, cfg, totalMs, baseSec, hitTimes } = ctxObj;
    const veil = createVeil(layerEl, pal, coords);
    const { ctx } = createCanvas(layerEl, w, h);
    const ringOuter = createRing(layerEl, coords.hitX, coords.hitY, pal.glow, Math.max(2, Math.round(4 * pm.scale)));
    const ringInner = createRing(layerEl, coords.hitX, coords.hitY, pal.core, Math.max(2, Math.round(3 * pm.scale)));
    const flash = createFlash(layerEl, pal, coords);
    const pool = new ParticlePool(pm.maxParticles);
    const rng = makeRng(606);

    const hitU = hitTimes[0] / totalMs;
    let starsInit = false;
    let burstDone = false;

    return {
      pool,
      frame(u, dt) {
        const glowCol = pickColor(pal, 'glow', u * 1.6);
        const veilA = u < hitU
          ? smoothstep(0, cfg.chargeRatio * 0.85, u) * pm.veilAlpha
          : (1 - smoothstep(hitU + 0.25, 1.0, u)) * pm.veilAlpha;
        veil.style.opacity = veilA.toFixed(3);

        ctx.clearRect(0, 0, w, h);

        // ため（0〜hitU）：四方から星粒が集束し、中心の恒星コアが膨張
        if (!starsInit) {
          starsInit = true;
          const cnt = Math.min(28, Math.round(pm.maxParticles * 0.5));
          for (let i = 0; i < cnt; i++) {
            const a = (i / cnt) * Math.PI * 2 + rng() * 0.3;
            const d = (110 + rng() * 140) * pm.scale;
            pool.spawn({
              startX: coords.hitX + Math.cos(a) * d,
              startY: coords.hitY + Math.sin(a) * d,
              attractX: coords.hitX,
              attractY: coords.hitY,
              x: coords.hitX, y: coords.hitY,
              age: 0, life: hitU * baseSec * 0.96,
              size: (2.2 + rng() * 2.5) * pm.scale,
              shape: 'star', fadeIn: true, hueOff: i * 0.04
            });
          }
        }

        if (u < hitU) {
          const su = u / hitU;
          const coreR = (10 + easeInCubic(su) * 34) * pm.scale;
          drawStarFlare(ctx, coords.hitX, coords.hitY, coreR * 2.4, pal.core, glowCol, (0.35 + su * 0.65) * pm.bright, su * 2.2);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = pal.core;
          ctx.globalAlpha = clamp(0.4 + su * 0.6, 0, 1);
          ctx.beginPath();
          ctx.arc(coords.hitX, coords.hitY, coreR * 0.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        // 超新星大爆発＋二重の衝撃波リング（hitU〜1.0）
        else {
          const bu = clamp((u - hitU) / (1 - hitU), 0, 1);
          if (!burstDone) {
            burstDone = true;
            const cnt = pm.maxParticles;
            for (let i = 0; i < cnt; i++) {
              const a = (i / cnt) * Math.PI * 2 + (rng() - 0.5) * 0.2;
              const spd = (110 + rng() * 340) * pm.scale;
              pool.spawn({
                x: coords.hitX, y: coords.hitY,
                vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
                age: 0, life: (0.35 + rng() * 0.35) * baseSec,
                size: (2.2 + rng() * 2.8) * pm.scale,
                len: (16 + rng() * 20) * pm.scale,
                shape: i % 2 === 0 ? 'star' : 'spark',
                drag: 0.94, shrink: true, hueOff: i * 0.03
              });
            }
          }

          const ex1 = easeOutQuart(bu);
          const ex2 = easeOutQuart(clamp((bu - 0.09) / 0.91, 0, 1));
          const fade = 1 - smoothstep(0.18, 0.92, bu);

          // 超新星コア＆8方向光芒
          const novaR = (38 + ex1 * 145) * pm.scale;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const grad = ctx.createRadialGradient(coords.hitX, coords.hitY, 0, coords.hitX, coords.hitY, novaR);
          grad.addColorStop(0, hexToRgba(pal.core, fade));
          grad.addColorStop(0.45, hexToRgba(pal.glow, fade * 0.72));
          grad.addColorStop(1, hexToRgba(pal.glow, 0));
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(coords.hitX, coords.hitY, novaR, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          drawStarFlare(ctx, coords.hitX, coords.hitY, (120 + ex1 * 55) * pm.scale, pal.core, glowCol, fade * pm.bright, bu * 0.6);

          // 二重リング（外輪＝光色、内輪＝芯色・わずかに遅れて広がる）
          if (ringOuter) {
            ringOuter.style.borderColor = glowCol;
            ringOuter.style.boxShadow = `0 0 22px ${glowCol}, inset 0 0 12px ${glowCol}`;
            ringOuter.style.opacity = ((1 - smoothstep(0.1, 0.92, bu)) * 0.95).toFixed(3);
            ringOuter.style.transform = `translate(-50%, -50%) scale(${(0.2 + ex1 * 3.4 * pm.scale).toFixed(3)})`;
          }
          if (ringInner) {
            ringInner.style.borderColor = pal.core;
            ringInner.style.boxShadow = `0 0 18px ${pal.core}, inset 0 0 10px ${glowCol}`;
            ringInner.style.opacity = (bu > 0.07 ? (1 - smoothstep(0.18, 0.96, bu)) * 0.95 : 0).toFixed(3);
            ringInner.style.transform = `translate(-50%, -50%) scale(${(0.15 + ex2 * 2.45 * pm.scale).toFixed(3)})`;
          }

          flash.style.opacity = ((1 - smoothstep(0, 0.36, bu)) * 0.76 * pm.bright).toFixed(3);
        }

        pool.updateAndDraw(ctx, dt, pal, u);
      }
    };
  }

  /* 7) ult_meteor_swarm: 多数の隕石が時間差で斜めに降り、それぞれ爆発する */
  function archUltMeteorSwarm(ctxObj) {
    const { layerEl, w, h, coords, pal, pm, cfg, totalMs, baseSec, hitTimes, heavyIndex } = ctxObj;
    const veil = createVeil(layerEl, pal, coords);
    const { ctx } = createCanvas(layerEl, w, h);
    const flash = createFlash(layerEl, pal, coords);
    const pool = new ParticlePool(pm.maxParticles);
    const rng = makeRng(707);

    const count = hitTimes.length;
    const meteors = hitTimes.map((ms, i) => {
      const isFinal = i === heavyIndex;
      const hitU = ms / totalMs;
      const fallDur = isFinal ? 0.20 : 0.16;
      const startU = Math.max(0.06, hitU - fallDur);
      const tx = coords.hitX + (isFinal ? 0 : (rng() - 0.5) * 95 * pm.scale);
      const ty = coords.hitY + (isFinal ? 4 : (rng() - 0.5) * 65 * pm.scale);
      // 左上（味方側上空）から斜めに降下
      const dx = 180 + rng() * 60;
      const dy = 210 + rng() * 55;
      return {
        sx: tx - dx, sy: ty - dy, tx, ty,
        startU, hitU, isFinal, hitDone: false,
        rad: (isFinal ? 22 : 10 + rng() * 4) * pm.scale,
        hueOff: i / Math.max(1, count)
      };
    });
    const blasts = [];

    return {
      pool,
      frame(u, dt) {
        const glowCol = pickColor(pal, 'glow', u * 1.5);
        const veilA = u < cfg.chargeRatio
          ? smoothstep(0, cfg.chargeRatio, u) * pm.veilAlpha
          : (1 - smoothstep(0.86, 1.0, u)) * pm.veilAlpha;
        veil.style.opacity = veilA.toFixed(3);

        ctx.clearRect(0, 0, w, h);

        // ためフェーズ：上空に流星出現の閃光予兆
        if (u < cfg.chargeRatio + 0.06) {
          const cu = smoothstep(0, cfg.chargeRatio, u) * (1 - smoothstep(cfg.chargeRatio, cfg.chargeRatio + 0.06, u));
          drawStarFlare(ctx, coords.hitX - 165, Math.max(24, coords.hitY - 125), 55 * pm.scale * cu, pal.core, glowCol, cu * 0.85, u * 2);
        }

        // 各隕石の斜め降下＆着弾爆発
        for (const m of meteors) {
          const mGlow = pickColor(pal, 'glow', u + m.hueOff);
          if (u >= m.startU && u < m.hitU) {
            const mu = clamp((u - m.startU) / (m.hitU - m.startU), 0, 1);
            const pt = easeInCubic(mu * 0.65 + 0.35 * mu);
            const cx = lerp(m.sx, m.tx, pt);
            const cy = lerp(m.sy, m.ty, pt);
            const tailT = Math.max(0, pt - 0.42);
            const lx = lerp(m.sx, m.tx, tailT);
            const ly = lerp(m.sy, m.ty, tailT);

            // 炎・光の尾
            drawGlowLine(ctx, lx, ly, cx, cy, m.rad * 0.85, pal.core, mGlow, 0.9 * pm.bright);
            // 隕石コア（着弾で即消滅し残らない）
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, m.rad * 1.8);
            g.addColorStop(0, pal.core);
            g.addColorStop(0.5, hexToRgba(pal.glow, 0.85));
            g.addColorStop(1, hexToRgba(pal.glow, 0));
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(cx, cy, m.rad * 1.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else if (u >= m.hitU && !m.hitDone) {
            m.hitDone = true;
            blasts.push({ x: m.tx, y: m.ty, startU: m.hitU, isFinal: m.isFinal, hueOff: m.hueOff });
            const n = m.isFinal ? Math.min(26, Math.round(pm.maxParticles * 0.45)) : Math.max(3, Math.floor(pm.maxParticles / Math.max(4, count + 2)));
            for (let k = 0; k < n; k++) {
              const a = -Math.PI + rng() * Math.PI * 2;
              const spd = (m.isFinal ? 130 + rng() * 280 : 75 + rng() * 150) * pm.scale;
              pool.spawn({
                x: m.tx, y: m.ty,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd - (m.isFinal ? 60 : 30),
                gravity: 260,
                age: 0, life: (m.isFinal ? 0.34 : 0.22) * baseSec,
                size: (m.isFinal ? 3.2 : 2.1) * pm.scale,
                len: (m.isFinal ? 18 : 11) * pm.scale,
                shape: k % 2 === 0 ? 'spark' : 'dot',
                drag: 0.94, shrink: true, hueOff: m.hueOff
              });
            }
          }
        }

        // 各着弾爆発の描画
        let flashA = 0;
        for (const bl of blasts) {
          const span = bl.isFinal ? 0.22 : 0.16;
          const bu = (u - bl.startU) / span;
          if (bu < 0 || bu > 1) continue;
          const ex = easeOutQuart(bu);
          const fade = 1 - easeOutCubic(bu);
          const col = pickColor(pal, 'glow', u + bl.hueOff);
          const maxR = (bl.isFinal ? 132 : 56) * pm.scale;
          const r = maxR * (0.25 + ex * 0.75);

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const grad = ctx.createRadialGradient(bl.x, bl.y, 0, bl.x, bl.y, r);
          grad.addColorStop(0, hexToRgba(pal.core, fade));
          grad.addColorStop(0.55, hexToRgba(pal.glow, fade * 0.72));
          grad.addColorStop(1, hexToRgba(pal.glow, 0));
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(bl.x, bl.y, r, 0, Math.PI * 2);
          ctx.fill();

          // 衝撃リング
          ctx.globalAlpha = clamp(fade * 0.85, 0, 1);
          ctx.strokeStyle = col;
          ctx.lineWidth = Math.max(1.2, (bl.isFinal ? 5 : 2.4) * pm.scale * (1 - bu));
          ctx.beginPath();
          ctx.ellipse(bl.x, bl.y + 8, r * 1.1, r * 0.45, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          if (bl.isFinal) {
            drawStarFlare(ctx, bl.x, bl.y, 92 * pm.scale, pal.core, col, fade * pm.bright, 0.2);
            flashA = Math.max(flashA, fade * 0.72 * pm.bright);
          } else {
            flashA = Math.max(flashA, fade * 0.22 * pm.bright);
          }
        }

        flash.style.opacity = clamp(flashA, 0, 0.85).toFixed(3);
        pool.updateAndDraw(ctx, dt, pal, u);
      }
    };
  }

  /* 8) ult_genesis: 画面の上から下まで届く太い光の柱。周りに羽根と光の粒 */
  function archUltGenesis(ctxObj) {
    const { layerEl, w, h, coords, pal, pm, cfg, totalMs, baseSec, hitTimes } = ctxObj;
    const veil = createVeil(layerEl, pal, coords);
    const svg = createEl(layerEl, 'svg', 'fxd-svg', true);
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);

    // 上空の聖輪（天門）
    const haloOuter = svgChild(svg, 'ellipse', {
      cx: coords.hitX, cy: 18, rx: 92 * pm.scale, ry: 16 * pm.scale,
      fill: 'none', stroke: pal.glow, 'stroke-width': 3 * pm.scale, opacity: 0
    });
    const haloInner = svgChild(svg, 'ellipse', {
      cx: coords.hitX, cy: 18, rx: 56 * pm.scale, ry: 9 * pm.scale,
      fill: 'none', stroke: pal.core, 'stroke-width': 2 * pm.scale, opacity: 0
    });
    // 画面上端から下端まで貫く大光柱（外光＋中光＋白芯）
    const colOuter = svgChild(svg, 'rect', { x: coords.hitX, y: 0, width: 0, height: h, fill: pal.glow, opacity: 0 });
    const colCore  = svgChild(svg, 'rect', { x: coords.hitX, y: 0, width: 0, height: h, fill: pal.core, opacity: 0 });

    const { ctx } = createCanvas(layerEl, w, h);
    const ring = createRing(layerEl, coords.hitX, coords.hitY + 38, pal.core, Math.max(2, Math.round(3.5 * pm.scale)));
    const flash = createFlash(layerEl, pal, coords);
    const pool = new ParticlePool(pm.maxParticles);
    const rng = makeRng(808);

    const hitU = hitTimes[0] / totalMs;
    let featherDone = false;

    return {
      pool,
      frame(u, dt) {
        const glowCol = pickColor(pal, 'glow', u * 1.2);
        const veilA = u < cfg.chargeRatio
          ? smoothstep(0, cfg.chargeRatio, u) * pm.veilAlpha
          : (1 - smoothstep(0.82, 1.0, u)) * pm.veilAlpha;
        veil.style.opacity = veilA.toFixed(3);

        ctx.clearRect(0, 0, w, h);

        // 天門の表示
        const haloA = smoothstep(0.02, cfg.chargeRatio, u) * (1 - smoothstep(0.80, 0.98, u));
        haloOuter.setAttribute('stroke', glowCol);
        haloOuter.setAttribute('opacity', (haloA * 0.9).toFixed(3));
        haloInner.setAttribute('opacity', haloA.toFixed(3));

        // ためフェーズ（0〜hitU）：細い照射ガイド光線
        if (u < hitU) {
          const cu = u / hitU;
          const gw = (3 + cu * 7) * pm.scale;
          colOuter.setAttribute('x', (coords.hitX - gw * 1.5).toFixed(1));
          colOuter.setAttribute('width', (gw * 3).toFixed(1));
          colOuter.setAttribute('fill', glowCol);
          colOuter.setAttribute('opacity', (cu * 0.55).toFixed(3));
          colCore.setAttribute('x', (coords.hitX - gw * 0.45).toFixed(1));
          colCore.setAttribute('width', (gw * 0.9).toFixed(1));
          colCore.setAttribute('opacity', (cu * 0.85).toFixed(3));
        }
        // 大光柱降臨（hitU〜1.0）
        else {
          const bu = clamp((u - hitU) / (1 - hitU), 0, 1);
          if (!featherDone) {
            featherDone = true;
            const featherCnt = Math.max(8, Math.round(pm.maxParticles * 0.34));
            const moteCnt = Math.min(pm.maxParticles - featherCnt, Math.round(pm.maxParticles * 0.66));
            // 周りを舞う光の羽根
            for (let i = 0; i < featherCnt; i++) {
              const side = (i % 2 === 0 ? -1 : 1) * (36 + rng() * 78) * pm.scale;
              pool.spawn({
                x: coords.hitX + side,
                y: h * (0.18 + rng() * 0.72),
                vx: (rng() - 0.5) * 32,
                vy: -(40 + rng() * 70) * pm.scale,
                age: 0, life: (0.48 + rng() * 0.35) * baseSec,
                size: (3.2 + rng() * 2.2) * pm.scale,
                shape: 'feather', rot: (rng() - 0.5) * 1.4, phase: rng() * 6,
                drag: 0.99, fadeIn: true, hueOff: i * 0.05
              });
            }
            // 上昇する光の粒
            for (let i = 0; i < moteCnt; i++) {
              const ox = (rng() - 0.5) * 130 * pm.scale;
              pool.spawn({
                x: coords.hitX + ox,
                y: h * (0.25 + rng() * 0.72),
                vx: (rng() - 0.5) * 24,
                vy: -(90 + rng() * 190) * pm.scale,
                age: 0, life: (0.36 + rng() * 0.36) * baseSec,
                size: (1.8 + rng() * 2.4) * pm.scale,
                shape: i % 3 === 0 ? 'star' : 'dot',
                drag: 0.98, shrink: true, fadeIn: true, hueOff: i * 0.03
              });
            }
          }

          // 太い大光柱（降臨で一気に拡がり、脈動しながら終盤で細く収束）
          const open = easeOutQuart(clamp(bu / 0.14, 0, 1));
          const close = 1 - smoothstep(0.68, 1.0, bu);
          const pulse = 1 + Math.sin(bu * Math.PI * 7) * 0.07;
          const pillarW = (118 * pm.scale) * open * close * pulse;
          const coreW = pillarW * 0.46;

          colOuter.setAttribute('x', (coords.hitX - pillarW / 2).toFixed(1));
          colOuter.setAttribute('width', pillarW.toFixed(1));
          colOuter.setAttribute('fill', glowCol);
          colOuter.setAttribute('opacity', (close * 0.62 * pm.bright).toFixed(3));

          colCore.setAttribute('x', (coords.hitX - coreW / 2).toFixed(1));
          colCore.setAttribute('width', coreW.toFixed(1));
          colCore.setAttribute('opacity', (close * 0.96).toFixed(3));

          // 光柱内部を走る垂直ライトストリーク（Canvas）
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = clamp(close * 0.72 * pm.bright, 0, 1);
          for (let s = -2; s <= 2; s++) {
            const sx = coords.hitX + s * (pillarW * 0.2);
            ctx.strokeStyle = s === 0 ? pal.core : glowCol;
            ctx.lineWidth = (s === 0 ? 4 : 2) * pm.scale;
            ctx.beginPath();
            ctx.moveTo(sx, 0);
            ctx.lineTo(sx, h);
            ctx.stroke();
          }
          // 接地地点の聖光フレア
          drawStarFlare(ctx, coords.hitX, coords.hitY + 14, (98 * pm.scale) * close, pal.core, glowCol, close * pm.bright, 0);
          ctx.restore();

          // 足元の聖なる接地リング
          if (ring) {
            const ex = easeOutQuart(bu);
            ring.style.borderColor = glowCol;
            ring.style.boxShadow = `0 0 22px ${glowCol}, inset 0 0 14px ${pal.core}`;
            ring.style.opacity = ((1 - smoothstep(0.12, 0.9, bu)) * 0.95).toFixed(3);
            ring.style.transform = `translate(-50%, -50%) scaleY(0.38) scale(${(0.3 + ex * 2.8 * pm.scale).toFixed(3)})`;
          }

          flash.style.opacity = ((1 - smoothstep(0, 0.34, bu)) * 0.74 * pm.bright).toFixed(3);
        }

        pool.updateAndDraw(ctx, dt, pal, u);
      }
    };
  }

  /* 9) ult_arrow_storm: 空を覆う大量の光の矢が降り注ぐ */
  function archUltArrowStorm(ctxObj) {
    const { layerEl, w, h, coords, pal, pm, cfg, totalMs, baseSec, hitTimes, heavyIndex } = ctxObj;
    const veil = createVeil(layerEl, pal, coords);
    const { ctx } = createCanvas(layerEl, w, h);
    const flash = createFlash(layerEl, pal, coords);
    const pool = new ParticlePool(pm.maxParticles);
    const rng = makeRng(909);

    const count = hitTimes.length;
    // ヒットに紐づく主矢＋空を覆う雨矢（軽量ストローク描画）
    const mainArrows = hitTimes.map((ms, i) => {
      const isFinal = i === heavyIndex;
      const hitU = ms / totalMs;
      const dur = isFinal ? 0.13 : 0.11;
      const tx = coords.hitX + (isFinal ? 0 : (rng() - 0.5) * 90 * pm.scale);
      const ty = coords.hitY + (isFinal ? 0 : (rng() - 0.5) * 65 * pm.scale);
      return {
        sx: tx - 140 - rng() * 55, sy: ty - 230 - rng() * 40,
        tx, ty, startU: Math.max(cfg.chargeRatio * 0.65, hitU - dur), hitU,
        isFinal, hitDone: false, hueOff: i / Math.max(1, count)
      };
    });

    // 空を覆う装飾雨矢（強さに応じて本数増・粒上限とは独立した純線描画）
    const rainCount = Math.round(14 + pm.power * 7);
    const rainArrows = [];
    for (let i = 0; i < rainCount; i++) {
      const hitU = lerp(cfg.chargeRatio, 0.85, rng());
      const tx = coords.hitX + (rng() - 0.5) * 210 * pm.scale;
      const ty = coords.hitY + (rng() - 0.5) * 115 * pm.scale;
      rainArrows.push({
        sx: tx - 150, sy: ty - 240, tx, ty,
        startU: Math.max(0.08, hitU - 0.11), hitU,
        hueOff: rng()
      });
    }

    const impacts = [];

    return {
      pool,
      frame(u, dt) {
        const glowCol = pickColor(pal, 'glow', u * 1.6);
        const veilA = u < cfg.chargeRatio
          ? smoothstep(0, cfg.chargeRatio, u) * pm.veilAlpha
          : (1 - smoothstep(0.84, 1.0, u)) * pm.veilAlpha;
        veil.style.opacity = veilA.toFixed(3);

        ctx.clearRect(0, 0, w, h);

        // ためフェーズ：空一面の発射光帯
        if (u < 0.84) {
          const skyA = smoothstep(0, cfg.chargeRatio, u) * (1 - smoothstep(0.72, 0.84, u));
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const skyG = ctx.createLinearGradient(0, 0, 0, h * 0.32);
          skyG.addColorStop(0, hexToRgba(pal.glow, skyA * 0.45 * pm.bright));
          skyG.addColorStop(1, hexToRgba(pal.glow, 0));
          ctx.fillStyle = skyG;
          ctx.fillRect(0, 0, w, h * 0.32);
          ctx.restore();
        }

        // 装飾雨矢（着弾したら即消滅し矢先光は残らない）
        for (const a of rainArrows) {
          if (u < a.startU || u >= a.hitU) continue;
          const au = (u - a.startU) / (a.hitU - a.startU);
          const hx = lerp(a.sx, a.tx, au), hy = lerp(a.sy, a.ty, au);
          const tt = Math.max(0, au - 0.32);
          const tx = lerp(a.sx, a.tx, tt), ty = lerp(a.sy, a.ty, tt);
          drawGlowLine(ctx, tx, ty, hx, hy, 1.7 * pm.scale, pal.core, pickColor(pal, 'glow', u + a.hueOff), 0.72 * pm.bright);
        }

        // 主矢の飛来＆着弾
        for (const a of mainArrows) {
          const aGlow = pickColor(pal, 'glow', u + a.hueOff);
          if (u >= a.startU && u < a.hitU) {
            const au = (u - a.startU) / (a.hitU - a.startU);
            const hx = lerp(a.sx, a.tx, au), hy = lerp(a.sy, a.ty, au);
            const tt = Math.max(0, au - 0.42);
            const tx = lerp(a.sx, a.tx, tt), ty = lerp(a.sy, a.ty, tt);
            const lw = (a.isFinal ? 6.5 : 3.0) * pm.scale;
            drawGlowLine(ctx, tx, ty, hx, hy, lw, pal.core, aGlow, pm.bright);
            // 矢尻（飛来中のみ表示）
            const ang = Math.atan2(a.ty - a.sy, a.tx - a.sx);
            drawArrowHead(ctx, hx, hy, ang, (a.isFinal ? 18 : 10) * pm.scale, pal.core, aGlow, pm.bright);
          } else if (u >= a.hitU && !a.hitDone) {
            a.hitDone = true;
            impacts.push({ x: a.tx, y: a.ty, startU: a.hitU, isFinal: a.isFinal, hueOff: a.hueOff });
            const n = a.isFinal ? Math.min(24, Math.round(pm.maxParticles * 0.42)) : Math.max(3, Math.floor(pm.maxParticles / Math.max(4, count + 2)));
            for (let k = 0; k < n; k++) {
              const ang = -Math.PI + rng() * Math.PI * 2;
              const spd = (a.isFinal ? 150 + rng() * 270 : 80 + rng() * 150) * pm.scale;
              pool.spawn({
                x: a.tx, y: a.ty,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
                age: 0, life: (a.isFinal ? 0.30 : 0.18) * baseSec,
                size: (a.isFinal ? 2.8 : 1.9) * pm.scale,
                len: (a.isFinal ? 20 : 12) * pm.scale,
                shape: 'spark', drag: 0.92, shrink: true, hueOff: a.hueOff
              });
            }
          }
        }

        // 着弾しぶき＆最終斉射バースト
        let flashA = 0;
        for (const imp of impacts) {
          const span = imp.isFinal ? 0.20 : 0.12;
          const iu = (u - imp.startU) / span;
          if (iu < 0 || iu > 1) continue;
          const fade = 1 - easeOutCubic(iu);
          const col = pickColor(pal, 'glow', u + imp.hueOff);
          drawStarFlare(ctx, imp.x, imp.y, (imp.isFinal ? 95 : 34) * pm.scale, pal.core, col, fade * pm.bright, 0.4);
          if (imp.isFinal) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = clamp(fade * 0.9, 0, 1);
            ctx.strokeStyle = col;
            ctx.lineWidth = Math.max(1.5, 5 * pm.scale * (1 - iu));
            ctx.beginPath();
            ctx.arc(imp.x, imp.y, (20 + easeOutQuart(iu) * 130) * pm.scale, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
            flashA = Math.max(flashA, fade * 0.65 * pm.bright);
          } else {
            flashA = Math.max(flashA, fade * 0.14 * pm.bright);
          }
        }

        flash.style.opacity = clamp(flashA, 0, 0.85).toFixed(3);
        pool.updateAndDraw(ctx, dt, pal, u);
      }
    };
  }

  /* 光の矢尻描画ヘルパー */
  function drawArrowHead(ctx, x, y, ang, size, coreCol, glowCol, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillStyle = coreCol;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, 0);
    ctx.lineTo(-size * 0.7, size * 0.42);
    ctx.lineTo(-size * 0.35, 0);
    ctx.lineTo(-size * 0.7, -size * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = glowCol;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  /* 10) ult_giant_hammer: 巨大な鎚の光が振り下ろされ、地面が割れて衝撃波が二重に広がる */
  function archUltGiantHammer(ctxObj) {
    const { layerEl, w, h, coords, pal, pm, cfg, totalMs, baseSec, hitTimes, heavyIndex } = ctxObj;
    const veil = createVeil(layerEl, pal, coords);

    // 巨大な光の戦鎚（SVG 1要素）
    const svg = createEl(layerEl, 'svg', 'fxd-svg', true);
    svg.setAttribute('viewBox', '-160 -170 240 220');
    const hSize = Math.round(240 * pm.scale);
    const pivotX = coords.hitX - 112 * pm.scale;
    const pivotY = coords.hitY + 4;
    svg.style.right = 'auto'; svg.style.bottom = 'auto';
    svg.style.left = `${pivotX}px`;
    svg.style.top = `${pivotY}px`;
    svg.style.width = `${hSize}px`;
    svg.style.height = `${hSize}px`;
    svg.style.transformOrigin = '66% 78%';

    // 鎚の柄＋巨大な鎚頭（外光レイヤー＋芯レイヤー）
    const hHandleGlow = svgChild(svg, 'rect', { x: -8, y: -120, width: 16, height: 140, rx: 6, fill: pal.glow, opacity: 0.7 });
    const hHandleCore = svgChild(svg, 'rect', { x: -3.5, y: -116, width: 7, height: 132, rx: 3, fill: pal.core });
    const hHeadGlow   = svgChild(svg, 'polygon', {
      points: '-78,-154 78,-154 88,-132 88,-96 78,-74 -78,-74 -88,-96 -88,-132',
      fill: pal.glow, opacity: 0.65
    });
    const hHeadCore   = svgChild(svg, 'polygon', {
      points: '-68,-144 68,-144 76,-126 76,-102 68,-84 -68,-84 -76,-102 -76,-126',
      fill: pal.core, opacity: 0.92
    });
    const hBand = svgChild(svg, 'rect', { x: -16, y: -152, width: 32, height: 76, rx: 4, fill: pal.glow, stroke: pal.core, 'stroke-width': 2.5 });

    const { ctx } = createCanvas(layerEl, w, h);
    const groundY = coords.hitY + 34;
    const ringOuter = createRing(layerEl, coords.hitX, groundY, pal.glow, Math.max(2, Math.round(4.5 * pm.scale)));
    const flash = createFlash(layerEl, pal, coords);
    const pool = new ParticlePool(pm.maxParticles);
    const rng = makeRng(1010);

    const firstHitU = hitTimes[0] / totalMs;
    const finalHitU = hitTimes[heavyIndex] / totalMs;
    const hitStates = hitTimes.map((ms, idx) => ({ u: ms / totalMs, isFinal: idx === heavyIndex, done: false }));

    // 地面に走る放射状の亀裂データ（7本）
    const cracks = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + (rng() - 0.5) * 0.25;
      const pts = [{ x: 0, y: 0 }];
      let dist = 0;
      for (let s = 1; s <= 4; s++) {
        dist += (24 + rng() * 18) * pm.scale;
        const j = (rng() - 0.5) * 0.34;
        pts.push({
          x: Math.cos(a + j) * dist,
          y: Math.sin(a + j) * dist * 0.42
        });
      }
      cracks.push(pts);
    }

    return {
      pool,
      frame(u, dt) {
        const glowCol = pickColor(pal, 'glow', u * 1.4);
        const veilA = u < cfg.chargeRatio
          ? smoothstep(0, cfg.chargeRatio, u) * pm.veilAlpha
          : (1 - smoothstep(0.84, 1.0, u)) * pm.veilAlpha;
        veil.style.opacity = veilA.toFixed(3);

        // 巨鎚のモーション：振りかぶり（-78deg）→ 初撃振り下ろし（+86deg）→ 連撃バウンド → 最終強打 → 霧散
        let hammerDeg = -78;
        let hammerA = 0;
        if (u < cfg.chargeRatio) {
          const cu = u / cfg.chargeRatio;
          hammerDeg = lerp(-8, -32, easeOutCubic(cu));
          hammerA = smoothstep(0, 0.16, u);
        } else if (u < firstHitU) {
          const su = (u - cfg.chargeRatio) / Math.max(0.01, firstHitU - cfg.chargeRatio);
          hammerDeg = lerp(-32, 90, easeInExpo(su));
          hammerA = 1;
        } else if (u < finalHitU) {
          // 多段ヒット時：反動で小さく振り上げて叩きつけ直す
          const span = (u - firstHitU) / Math.max(0.01, finalHitU - firstHitU);
          const bounces = Math.max(1, hitStates.length - 1);
          const cyc = (span * bounces) % 1;
          hammerDeg = 90 - Math.sin(cyc * Math.PI) * 40;
          hammerA = 1;
        } else {
          const fu = clamp((u - finalHitU) / (1 - finalHitU), 0, 1);
          hammerDeg = 90 + Math.sin(fu * Math.PI * 3) * (1 - fu) * 5;
          hammerA = 1 - smoothstep(0.18, 0.72, fu);
        }

        hHandleGlow.setAttribute('fill', glowCol);
        hHeadGlow.setAttribute('fill', glowCol);
        hBand.setAttribute('fill', glowCol);
        svg.style.opacity = (hammerA * pm.bright).toFixed(3);
        svg.style.transform = `translate(-66%, -78%) rotate(${hammerDeg.toFixed(1)}deg)`;

        ctx.clearRect(0, 0, w, h);

        // 各ヒット時の砕石・光片噴出
        let flashA = 0;
        for (const hs of hitStates) {
          if (u >= hs.u && !hs.done) {
            hs.done = true;
            const cnt = hs.isFinal ? Math.min(28, Math.round(pm.maxParticles * 0.55)) : Math.max(4, Math.floor(pm.maxParticles / (hitStates.length + 2)));
            for (let k = 0; k < cnt; k++) {
              const ang = -Math.PI + rng() * Math.PI; // 上半円へ噴き上げ
              const spd = (hs.isFinal ? 150 + rng() * 290 : 85 + rng() * 165) * pm.scale;
              pool.spawn({
                x: coords.hitX + (rng() - 0.5) * 42 * pm.scale,
                y: groundY,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 45,
                gravity: 420,
                age: 0, life: (hs.isFinal ? 0.36 : 0.22) * baseSec,
                size: (hs.isFinal ? 3.2 : 2.1) * pm.scale,
                len: (hs.isFinal ? 18 : 11) * pm.scale,
                shape: k % 2 === 0 ? 'spark' : 'dot',
                drag: 0.95, shrink: true, hueOff: k * 0.04
              });
            }
          }
          const span = hs.isFinal ? 0.24 : 0.12;
          const lu = (u - hs.u) / span;
          if (lu >= 0 && lu <= 1) {
            const f = 1 - easeOutCubic(lu);
            flashA = Math.max(flashA, f * (hs.isFinal ? 0.72 : 0.24) * pm.bright);
          }
        }

        // 地面の亀裂（初撃で割れ、最終撃で最大に発光）
        if (u >= firstHitU) {
          const crackIn = smoothstep(firstHitU, firstHitU + 0.06, u);
          const crackOut = 1 - smoothstep(0.76, 1.0, u);
          const boost = u >= finalHitU ? 1.35 : 0.85;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          for (const pts of cracks) {
            // 外光
            ctx.globalAlpha = clamp(crackIn * crackOut * 0.65 * boost, 0, 1);
            ctx.strokeStyle = glowCol;
            ctx.lineWidth = 5.2 * pm.scale;
            ctx.beginPath();
            pts.forEach((p, idx) => idx === 0 ? ctx.moveTo(coords.hitX + p.x, groundY + p.y) : ctx.lineTo(coords.hitX + p.x, groundY + p.y));
            ctx.stroke();
            // 芯線
            ctx.globalAlpha = clamp(crackIn * crackOut * 0.95, 0, 1);
            ctx.strokeStyle = pal.core;
            ctx.lineWidth = 2.0 * pm.scale;
            ctx.stroke();
          }
          ctx.restore();
        }

        // 二重の衝撃波リング（最終ヒットで内輪Canvas＋外輪DOMの2重波）
        if (u >= finalHitU) {
          const bu = clamp((u - finalHitU) / (1 - finalHitU), 0, 1);
          const ex1 = easeOutQuart(bu);
          const ex2 = easeOutQuart(clamp((bu - 0.10) / 0.90, 0, 1));
          const fade1 = 1 - smoothstep(0.10, 0.90, bu);
          const fade2 = bu > 0.08 ? 1 - smoothstep(0.20, 0.96, bu) : 0;

          if (ringOuter) {
            ringOuter.style.borderColor = glowCol;
            ringOuter.style.boxShadow = `0 0 24px ${glowCol}, inset 0 0 12px ${glowCol}`;
            ringOuter.style.opacity = (fade1 * 0.95).toFixed(3);
            ringOuter.style.transform = `translate(-50%, -50%) scaleY(0.40) scale(${(0.25 + ex1 * 3.2 * pm.scale).toFixed(3)})`;
          }
          // 内輪の衝撃波（Canvas楕円リング）
          if (fade2 > 0.01) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = clamp(fade2 * 0.95, 0, 1);
            ctx.strokeStyle = pal.core;
            ctx.lineWidth = Math.max(1.5, 4.5 * pm.scale * (1 - bu));
            ctx.beginPath();
            ctx.ellipse(coords.hitX, groundY, (24 + ex2 * 140) * pm.scale, (10 + ex2 * 56) * pm.scale, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
          drawStarFlare(ctx, coords.hitX, groundY - 12, (92 * pm.scale) * fade1, pal.core, glowCol, fade1 * pm.bright, 0);
        }

        flash.style.opacity = clamp(flashA, 0, 0.85).toFixed(3);
        pool.updateAndDraw(ctx, dt, pal, u);
      }
    };
  }

  /* =========================================================================
   * 5. 公開API：stopFx2(layerEl) / playFx2(layerEl, enemyEl, playerEl, opts)
   * ========================================================================= */

  /* 進行中の演出を即座に停止し追加要素をすべて消す */
  function stopFx2(layerEl) {
    if (!layerEl) return;
    const prev = activeRuns.get(layerEl);
    if (prev) {
      prev.stopped = true;
      if (prev.rafId) cancelAnimationFrame(prev.rafId);
      activeRuns.delete(layerEl);
    }
    layerEl.textContent = '';
  }

  /* 大技エフェクト再生（敵へのクラス付与はここでは行わない） */
  function playFx2(layerEl, enemyEl, playerEl, opts = {}) {
    stopFx2(layerEl);

    const archKey = FX2_ARCH[opts.arch] ? opts.arch : 'ult_cleave';
    const cfg = FX2_ARCH[archKey];
    const elemKey = FX2_PALETTE[opts.elem] ? opts.elem : 'gold';
    const pal = FX2_PALETTE[elemKey];
    const pm = getPowerMetrics(opts.power, cfg);

    // 速度補正（2x/4xは1/2・1/4、最短150ms、スロー0.25xは4倍延長）
    const speed = Math.max(0.1, Number(opts.speed) || 1);
    const reduced = Boolean(opts.reducedMotion) ||
      (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    const rawMs = reduced ? 260 : pm.baseMs;
    const totalMs = speed >= 1
      ? Math.max(150, Math.min(FX2_MAX_MS, Math.round(rawMs / speed)))
      : Math.round(rawMs / speed);

    // 座標計算（指定が無いときは味方25%/44%、敵75%/44%）
    const rect = layerEl.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    const coords = {
      fromX: opts.coords?.fromX ?? w * 0.25,
      fromY: opts.coords?.fromY ?? h * 0.44,
      hitX:  opts.coords?.hitX  ?? w * 0.75,
      hitY:  opts.coords?.hitY  ?? h * 0.44
    };

    const { hitTimes, heavyIndex } = buildHitTimes(cfg, totalMs, opts.hits);

    // prefers-reduced-motion: 閃光・揺れ・粒を出さず、短いフェードのみ
    if (reduced) {
      const veil = createVeil(layerEl, pal, coords);
      const halo = createEl(layerEl, 'div', 'fxd-ring');
      if (halo) {
        const d = Math.round(110 * pm.scale);
        halo.style.left = `${coords.hitX}px`;
        halo.style.top = `${coords.hitY}px`;
        halo.style.width = `${d}px`;
        halo.style.height = `${d}px`;
        halo.style.border = 'none';
        halo.style.background = `radial-gradient(circle, ${hexToRgba(pal.core, 0.75)} 0%, ${hexToRgba(pal.glow, 0.45)} 50%, transparent 72%)`;
        halo.style.transform = 'translate(-50%, -50%)';
        halo.style.opacity = '0';
      }
      const state = { stopped: false, rafId: 0, domCount: layerEl.childElementCount, peakParticles: 0 };
      activeRuns.set(layerEl, state);
      const start = performance.now();
      const step = (now) => {
        if (state.stopped) return;
        const u = clamp((now - start) / totalMs, 0, 1);
        const a = Math.sin(u * Math.PI);
        if (veil) veil.style.opacity = (a * 0.35).toFixed(3);
        if (halo) halo.style.opacity = (a * 0.85).toFixed(3);
        if (typeof opts.onMetrics === 'function') opts.onMetrics(state.domCount, 0);
        if (u < 1) state.rafId = requestAnimationFrame(step);
        else stopFx2(layerEl);
      };
      state.rafId = requestAnimationFrame(step);
      return { totalMs, hitTimes, heavy: false, heavyIndex: -1 };
    }

    // 通常・大技の型関数を初期化
    const baseSec = pm.baseMs / 1000;
    const timeScale = pm.baseMs / totalMs;
    const runner = cfg.fn({
      layerEl, w, h, coords, pal, pm, cfg, totalMs, baseSec, hitTimes, heavyIndex
    });
    const state = {
      stopped: false,
      rafId: 0,
      domCount: layerEl.childElementCount
    };
    activeRuns.set(layerEl, state);

    const start = performance.now();
    let prevTime = start;

    const tick = (now) => {
      if (state.stopped) return;
      const elapsed = now - start;
      const u = clamp(elapsed / totalMs, 0, 1);
      const dt = Math.min(0.05, (now - prevTime) / 1000) * timeScale;
      prevTime = now;

      runner.frame(u, dt);
      if (typeof opts.onMetrics === 'function') {
        opts.onMetrics(state.domCount, runner.pool ? runner.pool.peak : 0);
      }
      if (u < 1) {
        state.rafId = requestAnimationFrame(tick);
      } else {
        stopFx2(layerEl);
      }
    };
    state.rafId = requestAnimationFrame(tick);

    return {
      totalMs,
      hitTimes,
      heavy: Boolean(cfg.heavy),
      heavyIndex
    };
  }

  
return { play: playFx2, stop: stopFx2, ARCH: FX2_ARCH };
})();

const FX_ALL_MAP = {
  multi: ['slash_multi', 'gold', 0, 0],
  ult: ['slash', 'gold', 0, 0],
  flameSlash: ['slash_cross', 'fire', 0, 0],
  skySlash: ['slash', 'wind', 4, 0],
  heroic: ['slash_multi', 'holy', 0, 0],
  hagun: ['ult_cleave', 'fire', 3, 0],
  starSword: ['ult_blades', 'holy', 4, 0],
  tenma: ['ult_sigil', 'dark', 5, 0],
  skyStar: ['ult_blades', 'ice', 5, 0],
  swordGod: ['ult_cleave', 'holy', 5, 0],
  shuraSlash: ['slash_multi', 'fire', 0, 0],
  counterBlade: ['slash_cross', 'gold', 0, 0],
  fightSlash: ['slash', 'fire', 0, 0],
  midnightSlash: ['slash_multi', 'dark', 0, 0],
  thousandBlades: ['flurry', 'gold', 0, 0],
  swordSaint: ['slash', 'holy', 0, 0],
  auraSlash: ['slash', 'arcane', 0, 0],
  swordAuraBurst: ['slash_cross', 'arcane', 0, 0],
  shuraFlurry: ['slash_multi', 'fire', 0, 0],
  manySwords: ['ult_storm', 'fire', 4, 0],
  warGodPeak: ['ult_cleave', 'fire', 5, 0],
  swordGodSlash: ['slash', 'gold', 0, 0],
  heavenSwordBurst: ['ult_cleave', 'holy', 5, 0],
  conquerorSlash: ['ult_cleave', 'gold', 4, 0],
  fireball: ['bolt', 'fire', 0, 0],
  thunder: ['lightning', 'thunder', 0, 0],
  meteor: ['meteor', 'fire', 0, 0],
  blizzard: ['freeze', 'ice', 0, 0],
  iceAge: ['freeze', 'ice', 4, 0],
  zeroAbs: ['freeze', 'ice', 5, 0],
  blaze: ['pillar', 'fire', 0, 0],
  lightningStorm: ['lightning', 'thunder', 0, 0],
  ultima: ['ult_void', 'dark', 3, 0],
  cosmicNova: ['ult_nova', 'arcane', 4, 0],
  meteorNova: ['ult_meteor_swarm', 'fire', 5, 0],
  arcaneMiracle: ['bolt', 'arcane', 0, 0],
  starDust: ['ult_nova', 'arcane', 4, 0],
  skyMeteorite: ['ult_meteor_swarm', 'fire', 5, 0],
  endMagic: ['ult_sigil', 'dark', 5, 0],
  thunderGod: ['lightning', 'thunder', 5, 0],
  manaCannon: ['beam', 'arcane', 0, 0],
  manaRelease: ['beam', 'arcane', 0, 0],
  starSea: ['beam', 'rainbow', 5, 0],
  drainArrow: ['drain', 'arcane', 0, 0],
  manaBackflow: ['beam', 'arcane', 0, 0],
  mageFullBurst: ['beam', 'arcane', 5, 0],
  endMagicCannon: ['beam', 'dark', 5, 0],
  drainBarrage: ['drain', 'arcane', 0, 0],
  manaTide: ['burst', 'arcane', 0, 0],
  overflowMana: ['burst', 'arcane', 0, 0],
  mageSummit: ['ult_sigil', 'arcane', 4, 0],
  holyBolt: ['bolt', 'holy', 0, 0],
  judgment: ['pillar', 'holy', 0, 0],
  holyNova: ['burst', 'holy', 0, 0],
  divineWrath: ['ult_genesis', 'holy', 5, 0],
  angelMiracle: ['pillar', 'holy', 0, 0],
  celestialLance: ['ult_blades', 'holy', 4, 0],
  heavenStars: ['ult_blades', 'holy', 5, 0],
  genesisRay: ['ult_genesis', 'holy', 5, 0],
  holyBarrage: ['bolt', 'holy', 0, 0],
  heavenLight: ['ult_genesis', 'holy', 4, 0],
  smite: ['lightning', 'holy', 0, 0],
  mirrorStrike: ['shield_bash', 'holy', 0, 0],
  holyMirrorJudgment: ['burst', 'holy', 0, 0],
  shieldBurst: ['shield_bash', 'holy', 0, 0],
  judgmentShield: ['shield_bash', 'holy', 0, 0],
  sanctuaryHammer: ['smash', 'holy', 0, 0],
  shieldBreakLight: ['shield_bash', 'holy', 0, 0],
  heavenPenaltyShield: ['shield_bash', 'holy', 5, 0],
  holyVerdictHammer: ['ult_giant_hammer', 'holy', 5, 0],
  graceJudgment: ['pillar', 'holy', 0, 0],
  heavenFavor: ['ult_sigil', 'holy', 4, 0],
  doubleStab: ['slash_multi', 'wind', 0, 0],
  rush: ['slash_multi', 'wind', 0, 0],
  bladeDance: ['flurry', 'wind', 0, 0],
  phantomSlash: ['afterimage', 'dark', 0, 0],
  shadowPierce: ['thrust', 'dark', 0, 0],
  grandHeist: ['flurry', 'gold', 0, 0],
  thousandCuts: ['ult_storm', 'wind', 3, 0],
  nightParade: ['ult_storm', 'dark', 5, 0],
  trumpCard: ['ult_storm', 'rainbow', 4, 0],
  thousandMask: ['ult_storm', 'arcane', 5, 0],
  nightSky: ['ult_storm', 'dark', 5, 0],
  assassinate: ['thrust', 'dark', 0, 0],
  nightFall: ['slash', 'dark', 4, 0],
  mirageBlade: ['afterimage', 'arcane', 0, 0],
  chainBlade: ['slash_multi', 'wind', 0, 0],
  critStorm: ['flurry', 'gold', 0, 0],
  afterimageSlash: ['afterimage', 'wind', 0, 0],
  phantomDance: ['afterimage', 'dark', 0, 0],
  venomSlash: ['poison_cut', 'poison', 0, 0],
  deathVenom: ['poison_cut', 'poison', 5, 0],
  assassinFlurry: ['flurry', 'dark', 0, 0],
  shadowThousand: ['ult_storm', 'dark', 5, 0],
  shadowClone: ['afterimage', 'dark', 0, 0],
  voidBlade: ['ult_cleave', 'dark', 5, 0],
  paralysisSlash: ['poison_cut', 'thunder', 0, 0],
  shadowBind: ['thrust', 'dark', 5, 0],
  sneakAttack: ['thrust', 'dark', 0, 0],
  assassinFlash: ['ult_cleave', 'dark', 3, 0],
  absoluteShade: ['thrust', 'dark', 5, 0],
  shieldBash: ['shield_bash', 'gold', 0, 0],
  ironSmash: ['smash', 'earth', 0, 0],
  counterSmash: ['smash', 'earth', 0, 0],
  crushBlow: ['smash', 'earth', 0, 0],
  earthBreaker: ['smash', 'earth', 4, 0],
  giantCrush: ['ult_giant_hammer', 'earth', 3, 0],
  guardianMiracle: ['shield_bash', 'holy', 0, 0],
  shieldStorm: ['ult_storm', 'gold', 4, 0],
  titanFall: ['ult_giant_hammer', 'earth', 5, 0],
  guardianGod: ['ult_giant_hammer', 'holy', 5, 0],
  sacrificeStrike: ['smash', 'fire', 0, 0],
  lastStandHammer: ['smash', 'fire', 0, 0],
  unyieldingHammer: ['smash', 'gold', 0, 0],
  crushArmor: ['smash', 'earth', 0, 0],
  castleSmasher: ['smash', 'earth', 4, 0],
  shieldRipple: ['shield_bash', 'gold', 0, 0],
  bastionBreaker: ['smash', 'gold', 0, 0],
  riposteFlurry: ['shield_bash', 'gold', 0, 0],
  retaliationHammer: ['smash', 'gold', 0, 0],
  eternalGuardian: ['ult_giant_hammer', 'holy', 5, 0],
  siegeHammer: ['smash', 'earth', 0, 0],
  skyCollapse: ['ult_giant_hammer', 'thunder', 5, 0],
  reverseHammer: ['smash', 'earth', 0, 0],
  martyrBlow: ['ult_cleave', 'fire', 4, 0],
  aimShot: ['arrow', 'wind', 0, 0],
  tripleShot: ['arrow_multi', 'wind', 0, 0],
  rapidFire: ['arrow_multi', 'wind', 0, 0],
  rainArrows: ['arrow_rain', 'wind', 0, 0],
  piercingShot: ['arrow_pierce', 'wind', 0, 0],
  sniperShot: ['arrow_pierce', 'gold', 0, 0],
  windArrow: ['arrow_pierce', 'wind', 5, 0],
  barrage: ['ult_arrow_storm', 'wind', 3, 0],
  stormOfArrows: ['ult_arrow_storm', 'wind', 4, 0],
  phantomVolley: ['arrow_multi', 'dark', 0, 0],
  arrowMiracle: ['arrow_rain', 'holy', 0, 0],
  meteorArrow: ['ult_arrow_storm', 'fire', 4, 0],
  starShower: ['ult_arrow_storm', 'arcane', 4, 0],
  skyArrow: ['ult_arrow_storm', 'ice', 5, 0],
  vitalArrow: ['arrow', 'fire', 0, 0],
  piercingTruth: ['arrow_pierce', 'gold', 0, 0],
  preemptArrow: ['arrow', 'wind', 0, 0],
  sureFirst: ['arrow_pierce', 'wind', 0, 0],
  tricolorVolley: ['arrow_multi', 'rainbow', 0, 0],
  rainbowBow: ['arrow_pierce', 'rainbow', 0, 0],
  executionArrow: ['arrow_pierce', 'dark', 0, 0],
  judgmentShot: ['arrow_pierce', 'holy', 5, 0],
  surpriseShot: ['arrow_pierce', 'wind', 0, 0],
  oneShotKill: ['arrow_pierce', 'gold', 5, 0],
  tricolorStorm: ['arrow_rain', 'rainbow', 0, 0],
  rainbowFinale: ['arrow_pierce', 'rainbow', 5, 0],
  finishingArrow: ['arrow_pierce', 'fire', 0, 0],
  curtainArrow: ['arrow_pierce', 'gold', 5, 0],
  firstAid: ['heal_motes', 'nature', 0, 0],
  regen: ['heal_motes', 'nature', 0, 0],
  heal: ['heal_ring', 'nature', 0, 0],
  highRegen: ['heal_ring', 'nature', 0, 0],
  fullheal: ['heal_ring', 'nature', 0, 0],
  holyLight: ['heal_column', 'holy', 0, 0],
  saintPrayer: ['heal_column', 'holy', 0, 0],
  resurrection: ['heal_revive', 'holy', 0, 0],
  requiem: ['heal_column', 'arcane', 0, 0],
  goddess: ['heal_halo', 'gold', 0, 0],
  eternal: ['heal_halo', 'gold', 5, 0],
  unbreakable: ['heal_revive', 'gold', 0, 0],
  godShieldMiracle: ['buff_barrier', 'holy', 4, 0],
  guard: ['buff_guard', 'gold', 0, 0],
  magicshield: ['buff_barrier', 'arcane', 0, 0],
  barrier: ['buff_barrier', 'ice', 0, 0],
  holyBarrier: ['buff_barrier', 'holy', 0, 0],
  berserk: ['buff_power', 'fire', 0, 0],
  warGod: ['buff_power', 'fire', 0, 0],
  shura: ['buff_power', 'dark', 0, 0],
  kishin: ['buff_awaken', 'fire', 0, 0],
  heroAwaken: ['buff_awaken', 'gold', 0, 0],
  heroAdvent: ['buff_awaken', 'holy', 5, 0],
  shadowStep: ['buff_speed', 'dark', 0, 0],
  swiftStance: ['buff_speed', 'wind', 0, 0],
  frenzyEdge: ['buff_power', 'dark', 0, 0],
  mirageStance: ['buff_speed', 'arcane', 0, 0],
  phantomAdvent: ['buff_awaken', 'dark', 0, 0],
  ironWall: ['buff_guard', 'earth', 0, 0],
  bulwark: ['buff_barrier', 'gold', 0, 0],
  fortress: ['buff_guard', 'gold', 0, 0],
  titanGuard: ['buff_guard', 'earth', 4, 0],
  bastion: ['buff_barrier', 'gold', 4, 0],
  guardianAdvent: ['buff_awaken', 'holy', 0, 0],
  windVeil: ['buff_speed', 'wind', 0, 0],
  hawkEye: ['buff_focus', 'wind', 0, 0],
  huntersMark: ['debuff_mark', 'fire', 0, 0],
  predatorStance: ['buff_power', 'nature', 0, 0],
  archerAdvent: ['buff_awaken', 'wind', 0, 0],
  bloodOath: ['buff_power', 'fire', 0, 0],
  counterStance: ['buff_reflect', 'gold', 0, 0],
  steelSpirit: ['buff_power', 'earth', 0, 0],
  armorBreakStance: ['debuff_break', 'earth', 0, 0],
  ironPledge: ['buff_guard', 'gold', 0, 0],
  counterShield: ['buff_reflect', 'gold', 0, 0],
  indestructibleVow: ['buff_guard', 'holy', 5, 0],
  fortressRetort: ['buff_reflect', 'earth', 0, 0],
  swordAuraCycle: ['buff_speed', 'gold', 0, 0],
  stackStance: ['buff_power', 'gold', 0, 0],
  swordChain: ['buff_guard', 'arcane', 0, 0],
  auraAwaken: ['buff_power', 'arcane', 0, 0],
  assaultStance: ['buff_speed', 'fire', 0, 0],
  mightStance: ['buff_power', 'earth', 0, 0],
  mightRoar: ['buff_power', 'fire', 4, 0],
  swordGodAura: ['buff_awaken', 'gold', 0, 0],
  sharpenFocus: ['buff_focus', 'gold', 0, 0],
  shadowDodge: ['buff_speed', 'dark', 0, 0],
  poisonCoat: ['buff_power', 'poison', 0, 0],
  swiftChainStance: ['buff_focus', 'wind', 0, 0],
  voidStance: ['buff_speed', 'dark', 4, 0],
  numbingVenom: ['buff_power', 'thunder', 0, 0],
  aimWeak: ['buff_focus', 'fire', 0, 0],
  hideStance: ['buff_speed', 'nature', 0, 0],
  elementalArrows: ['buff_mana', 'rainbow', 0, 0],
  hunterEye: ['debuff_mark', 'fire', 0, 0],
  huntAmbushStance: ['buff_speed', 'nature', 0, 0],
  triElementStance: ['buff_mana', 'rainbow', 4, 0],
  manaBarrier: ['buff_barrier', 'arcane', 0, 0],
  azureBarrier: ['buff_barrier', 'ice', 4, 0],
  manaFocus: ['buff_mana', 'arcane', 0, 0],
  manaAbsorb: ['buff_mana', 'arcane', 0, 0],
  abyssBarrier: ['buff_barrier', 'dark', 0, 0],
  magicDefense: ['buff_barrier', 'arcane', 4, 0],
  absoluteWard: ['buff_barrier', 'arcane', 5, 0],
  mageSurge: ['buff_mana', 'fire', 0, 0],
  manaReflux: ['buff_mana', 'arcane', 0, 0],
  reflectBless: ['buff_reflect', 'holy', 0, 0],
  guardPrayer: ['buff_barrier', 'holy', 0, 0],
  blessChain: ['buff_barrier', 'holy', 0, 0],
  holyShieldGuard: ['buff_guard', 'holy', 0, 0],
  holyReflection: ['buff_reflect', 'holy', 0, 0],
  mirrorSanctuary: ['buff_reflect', 'holy', 4, 0],
  divineMirrorRetribution: ['buff_reflect', 'holy', 5, 0],
  holyShieldPrayer: ['buff_guard', 'holy', 0, 0],
  heavenShieldRing: ['buff_barrier', 'holy', 4, 0],
  siegeStance: ['debuff_break', 'earth', 0, 0],
  steelResolve: ['buff_guard', 'earth', 0, 0],
  absoluteRampart: ['buff_guard', 'gold', 5, 0],
  bloodArmor: ['buff_power', 'fire', 0, 0],
  martyrGod: ['buff_awaken', 'fire', 0, 0],
  unyieldingWill: ['buff_power', 'gold', 0, 0],
  steelGiant: ['buff_guard', 'earth', 4, 0],
  unyieldingGiant: ['buff_awaken', 'earth', 0, 0],
  tailwindMark: ['buff_speed', 'wind', 0, 0],
  huntSignal: ['debuff_mark', 'wind', 0, 0],
  preyTracking: ['debuff_mark', 'nature', 0, 0],
  huntKingOath: ['buff_awaken', 'nature', 0, 0],
  spiritStance: ['buff_power', 'gold', 0, 0],
  auraRelease: ['buff_power', 'fire', 0, 0],
  relentless: ['buff_power', 'fire', 0, 0],
  conquerorStance: ['buff_awaken', 'gold', 0, 0],
  manaSpring: ['buff_mana', 'ice', 0, 0],
  manaResonance: ['buff_mana', 'arcane', 0, 0],
  manaCritical: ['buff_mana', 'arcane', 4, 0],
  manaRunaway: ['buff_mana', 'dark', 5, 0],
  prayerGrace: ['buff_power', 'holy', 0, 0],
  graceRing: ['heal_ring', 'holy', 0, 0],
  loveOath: ['buff_power', 'holy', 0, 0],
  sanctuaryPrayer: ['buff_awaken', 'holy', 0, 0],
  creepingShadow: ['buff_focus', 'dark', 0, 0],
  shadowWalk: ['buff_speed', 'dark', 0, 0],
  ambushStance: ['buff_focus', 'dark', 4, 0],
};
// ---- 振り分け：型名 → どのモジュールで描くか ----
const FX_ALL_MELEE = ['slash', 'slash_multi', 'slash_cross', 'thrust', 'afterimage', 'flurry', 'smash', 'shield_bash', 'poison_cut'];
const FX_ALL_RANGED = ['bolt', 'lightning', 'pillar', 'burst', 'freeze', 'meteor', 'beam', 'arrow', 'arrow_multi', 'arrow_rain', 'arrow_pierce', 'drain'];
function fxAllModFor(arch) {
  if (FX_ALL_MELEE.includes(arch)) return FXA;
  if (FX_ALL_RANGED.includes(arch)) return FXB;
  if (FXD.ARCH[arch]) return FXD;
  return FXC.ARCH[arch] ? FXC : null;
}
const _fxAllTimers = new WeakMap();
// 全モジュールの演出と、敵の反応タイマーを止める
function fxAllStop(layer) {
  if (!layer) return;
  for (const m of [FXA, FXB, FXC, FXD]) { try { m.stop(layer); } catch (e) {} }
  const ts = _fxAllTimers.get(layer);
  if (ts) { ts.forEach(clearTimeout); _fxAllTimers.delete(layer); }
}
// 強さ（1〜5）を消費MPから決める（対応表で指定があればそちら）
function fxAllPower(id, s, fixed) {
  if (fixed) return fixed;
  const mp = (s && s.mp) || 0, ty = s && s.type;
  const th = ty === 'buff' ? [16, 22, 28, 38] : ty === 'heal' ? [12, 30, 45, 60] : [20, 36, 50, 68];
  let p = 1; for (const v of th) if (mp >= v) p++;
  return p;
}
function _fxAllCenter(lr, el) {
  const s = el && (el.querySelector('.spr') || el); if (!s) return null;
  const r = s.getBoundingClientRect(); if (!(r.width > 0)) return null;
  return { x: r.left - lr.left + r.width / 2, y: r.top - lr.top + r.height / 2 };
}
// スキルの演出を再生する。対応表にないスキルは false（従来の演出に任せる）
function fxAllPlay(t, id, hitCount) {
  const m = FX_ALL_MAP[id]; if (!m || !t || !t.layer) return false;
  const [arch, elem, fixedPow, fixedHits] = m;
  const mod = fxAllModFor(arch); if (!mod) return false;
  const s = (typeof SK !== 'undefined' && SK[id]) || null;
  const layer = t.layer;
  fxAllStop(layer);
  const lr = layer.getBoundingClientRect();
  const w = lr.width || 370, h = lr.height || 220;
  const pc = _fxAllCenter(lr, t.fp), ec = _fxAllCenter(lr, t.fe);
  const coords = { fromX: pc ? pc.x : w * 0.25, fromY: pc ? pc.y : h * 0.44, hitX: ec ? ec.x : w * 0.75, hitY: ec ? ec.y : h * 0.44 };
  const power = fxAllPower(id, s, fixedPow);
  const hits = Math.max(1, Math.min(12, fixedHits || hitCount || (s && s.hits) || 1));
  const res = mod.play(layer, t.fe, t.fp, { arch, elem, power, hits, speed: Math.max(1, t.speed || 1), coords });
  layer.style.setProperty('--fx-dur', res.totalMs + 'ms');
  // 型に合わせた効果音（当たる瞬間）と、重さの計測
  if (typeof fxSeSchedule === 'function') fxSeSchedule(fxSePlanFor(arch, elem, power), res.hitTimes, res.totalMs, typeof res.heavyIndex === 'number' ? res.heavyIndex : -1);
  if (typeof fxPerfWatch === 'function') fxPerfWatch(res.totalMs);
  layer.dataset.sig = 'v3:' + arch;
  // 攻撃は当たる瞬間ごとに敵を光らせて揺らす（回復・強化・弱体では敵を光らせない）
  const isAtk = mod !== FXC;
  const hvIdx = typeof res.heavyIndex === 'number' ? res.heavyIndex : -1;
  if (isAtk && t.fe) {
    const fe = t.fe, last = res.hitTimes.length - 1;
    const ts = res.hitTimes.map((ms, i) => setTimeout(() => {
      fe.classList.remove('fx-hit-white', 'fx-shake-sm', 'fx-shake-big'); void fe.offsetWidth;
      fe.classList.add('fx-hit-white', (res.heavy && (hvIdx >= 0 ? i === hvIdx : (i === last || res.hitTimes.length <= 3))) ? 'fx-shake-big' : 'fx-shake-sm');
    }, ms));
    _fxAllTimers.set(layer, ts);
  }
  return true;
}
