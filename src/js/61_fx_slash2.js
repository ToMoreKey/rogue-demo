/* ================= 斬撃エフェクト v2（三日月の軌跡・先端の残光・閃光・衝撃の輪・火花・ヒットストップ） =================
 * 元: Gemini のモック（fx_mock.html）の playFx を、ゲームの演出レイヤーに合わせて移植したもの。
 * - 呼び出し: fx2Play(t, kind)  t = resolveFxTarget() の戻り値（layer / fe / speed）、kind = 'strike' | 'attack_sword'
 * - 敵の白い光り・揺れは、既存のクラス（fx-hit-white / fx-shake-sm / fx-shake-big）を当たった瞬間に付ける。
 * - 演出OFF・reduced-motion・BOT（headless）のときは呼び出し側で止める（ここでは描かない）。
 */
const FX2_CONFIG = {
  common: { minDurationMs: 150, maxDurationMs: 1200, maxParticles: 60, gravity: 440, drag: 0.93 },
  strike: {
    durationMs: 460, impactAt: 0.35, hitStopMs: 60,
    slashSize: 152, slashThickness: 1.0, drawEnd: 0.37, fadeStart: 0.42,
    colorCore: '#ffffff', colorMid: '#ffdf73', colorGlow: '#ff8a1f',
    trailLength: 10, trailWidth: 5.5, trailColor: '#fff4c2',
    flashSize: 110, flashDurationRatio: 0.22, flashColor: '#ffffff',
    ringSize: 118, ringBorderPx: 3, ringColor: '#ffd978', ringDurationRatio: 0.48,
    sparkCount: 16, sparkLineRatio: 0.65, sparkSpeedMin: 120, sparkSpeedMax: 320, sparkAngleDeg: 40, sparkSpreadDeg: 66, sparkLifeMin: 0.38, sparkLifeMax: 0.65,
    shake: 'big'
  },
  attack_sword: {
    durationMs: 290, impactAt: 0.35, hitStopMs: 0,
    slashSize: 118, slashThickness: 0.72, drawEnd: 0.42, fadeStart: 0.46,
    colorCore: '#ffffff', colorMid: '#dbf4ff', colorGlow: '#6ac4ff',
    trailLength: 6, trailWidth: 3.0, trailColor: '#e8f8ff',
    flashSize: 60, flashDurationRatio: 0.20, flashColor: '#ffffff',
    ringSize: 0, ringBorderPx: 0, ringColor: '#bfeaff', ringDurationRatio: 0,
    sparkCount: 8, sparkLineRatio: 0.55, sparkSpeedMin: 85, sparkSpeedMax: 210, sparkAngleDeg: 138, sparkSpreadDeg: 54, sparkLifeMin: 0.34, sparkLifeMax: 0.56,
    shake: 'sm'
  }
};
// 三日月の形（SVG viewBox 0 0 160 160）
const FX2_GEOM = {
  strike: { p0: [18, 30], p1: [92, 66], p2: [140, 132], axisDeg: 40, maskPath: 'M 18 30 Q 92 66 140 132', maskStrokeWidth: 50,
    glowPath: 'M 18 30 Q 112 46 140 132 Q 74 84 18 30 Z', midPath: 'M 18 30 Q 104 54 140 132 Q 80 78 18 30 Z', corePath: 'M 22 33 Q 97 60 136 128 Q 86 73 22 33 Z' },
  attack_sword: { p0: [134, 28], p1: [68, 66], p2: [26, 132], axisDeg: 136, maskPath: 'M 134 28 Q 68 66 26 132', maskStrokeWidth: 36,
    glowPath: 'M 134 28 Q 57 55 26 132 Q 81 79 134 28 Z', midPath: 'M 134 28 Q 62 60 26 132 Q 76 74 134 28 Z', corePath: 'M 130 32 Q 66 64 30 128 Q 73 71 130 32 Z' }
};
const _fx2State = new WeakMap();   // レイヤーごとの再生状態（連打で前の演出を消すため）
let _fx2Uid = 0;

function _fx2Clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function _fx2EaseOut3(t) { return 1 - Math.pow(1 - _fx2Clamp(t, 0, 1), 3); }
function _fx2EaseOut4(t) { return 1 - Math.pow(1 - _fx2Clamp(t, 0, 1), 4); }
function _fx2Bez(p0, p1, p2, t) { const u = 1 - t; return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]; }
function _fx2Svg(tag, attrs) { const el = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in (attrs || {})) el.setAttribute(k, String(attrs[k])); return el; }

// 進行中の演出を止めて片付ける
function fx2Stop(layer) {
  try {
    const st = layer && _fx2State.get(layer);
    if (!st) return;
    if (st.raf) cancelAnimationFrame(st.raf);
    st.timers.forEach(clearTimeout);
    st.nodes.forEach(n => { if (n.parentNode) n.parentNode.removeChild(n); });
    _fx2State.delete(layer);
  } catch (e) {}
}

// t: resolveFxTarget の戻り値、kind: 'strike' | 'attack_sword'
function fx2Play(t, kind) {
  const layer = t && t.layer; if (!layer) return null;
  const k = FX2_CONFIG[kind] ? kind : 'strike';
  const cfg = FX2_CONFIG[k], geom = FX2_GEOM[k], cm = FX2_CONFIG.common;
  fx2Stop(layer);
  const lr = layer.getBoundingClientRect();
  const W = lr.width || 370, H = lr.height || 220;
  // 当たり位置 = 敵の絵の中心（取れなければレイヤーの右75%・上44%）
  let hitX = W * 0.75, hitY = H * 0.44;
  const spr = t.fe && (t.fe.querySelector('.spr') || t.fe);
  if (spr) { const r = spr.getBoundingClientRect(); if (r.width > 0) { hitX = r.left - lr.left + r.width / 2; hitY = r.top - lr.top + r.height / 2; } }

  const speed = Math.max(1, t.speed || 1);
  const totalMs = Math.round(_fx2Clamp(cfg.durationMs / speed, cm.minDurationMs, cm.maxDurationMs));
  const ratio = totalMs / cfg.durationMs;
  const hitStopMs = cfg.hitStopMs > 0 ? Math.round(cfg.hitStopMs * ratio) : 0;
  const motionMs = Math.max(80, totalMs - hitStopMs);
  const impactMs = motionMs * cfg.impactAt;

  // キャンバス（火花・残光）
  const cv = document.createElement('canvas'); cv.className = 'fx2-canvas';
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
  const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  layer.appendChild(cv);

  // 斬撃（三日月、マスクで一筆描き）
  const maskId = 'fx2m' + (++_fx2Uid);
  const svg = _fx2Svg('svg', { viewBox: '0 0 160 160', width: cfg.slashSize, height: cfg.slashSize, class: 'fx2-node' });
  svg.style.cssText = `left:${hitX}px;top:${hitY}px;transform:translate(-50%,-50%);filter:drop-shadow(0 0 6px ${cfg.colorGlow});opacity:0`;
  const defs = _fx2Svg('defs'), mask = _fx2Svg('mask', { id: maskId });
  const mp = _fx2Svg('path', { d: geom.maskPath, fill: 'none', stroke: '#fff', 'stroke-width': geom.maskStrokeWidth, 'stroke-linecap': 'round' });
  mask.appendChild(mp); defs.appendChild(mask); svg.appendChild(defs);
  const g = _fx2Svg('g', { mask: `url(#${maskId})` });
  const gtf = (sx, sy) => `translate(80 80) rotate(${geom.axisDeg}) scale(${sx} ${sy}) rotate(${-geom.axisDeg}) translate(-80 -80)`;
  g.setAttribute('transform', gtf(1, cfg.slashThickness));
  g.appendChild(_fx2Svg('path', { d: geom.glowPath, fill: cfg.colorGlow, opacity: 0.52 }));
  g.appendChild(_fx2Svg('path', { d: geom.midPath, fill: cfg.colorMid, opacity: 0.88 }));
  g.appendChild(_fx2Svg('path', { d: geom.corePath, fill: cfg.colorCore }));
  svg.appendChild(g); layer.appendChild(svg);
  const len = mp.getTotalLength ? (mp.getTotalLength() || 200) : 200;
  mp.style.strokeDasharray = len + ' ' + (len * 2); mp.style.strokeDashoffset = String(len);

  // 当たった瞬間の閃光
  const fl = _fx2Svg('svg', { viewBox: '0 0 100 100', width: cfg.flashSize, height: cfg.flashSize, class: 'fx2-node' });
  fl.style.cssText = `left:${hitX}px;top:${hitY}px;opacity:0;transform:translate(-50%,-50%) scale(.2)`;
  fl.appendChild(_fx2Svg('path', { d: 'M 50 4 L 56 44 L 96 50 L 56 56 L 50 96 L 44 56 L 4 50 L 44 44 Z', fill: cfg.flashColor, opacity: 0.92 }));
  fl.appendChild(_fx2Svg('circle', { cx: 50, cy: 50, r: 18, fill: cfg.flashColor, opacity: 0.96 }));
  layer.appendChild(fl);

  // 衝撃の輪（強撃のみ）
  let ring = null;
  if (cfg.ringSize > 0) {
    ring = document.createElement('div'); ring.className = 'fx2-node fx2-ring';
    ring.style.cssText = `left:${hitX}px;top:${hitY}px;width:${cfg.ringSize}px;height:${cfg.ringSize}px;border-width:${cfg.ringBorderPx}px;border-color:${cfg.ringColor};opacity:0;transform:translate(-50%,-50%) scale(.18)`;
    layer.appendChild(ring);
  }

  const st = { raf: 0, timers: [], nodes: [cv, svg, fl].concat(ring ? [ring] : []) };
  _fx2State.set(layer, st);

  // 敵の白い光り＋揺れ（既存のクラスを当たった瞬間に付ける）
  st.timers.push(setTimeout(() => {
    const fe = t.fe; if (!fe) return;
    fe.classList.remove('fx-hit-white', 'fx-shake-sm', 'fx-shake-big'); void fe.offsetWidth;
    fe.classList.add('fx-hit-white', cfg.shake === 'big' ? 'fx-shake-big' : 'fx-shake-sm');
  }, impactMs));

  const trail = []; let sparks = [], impacted = false, prevSim = 0;
  const half = cfg.slashSize / 2, sc = cfg.slashSize / 160;
  const toXY = (pt) => [hitX - half + pt[0] * sc, hitY - half + pt[1] * sc];
  const t0 = performance.now();

  function spawn() {
    const n = Math.min(cfg.sparkCount, cm.maxParticles), base = cfg.sparkAngleDeg * Math.PI / 180, spr = cfg.sparkSpreadDeg * Math.PI / 180, life = motionMs / 1000;
    for (let i = 0; i < n; i++) {
      const back = i % 5 === 0;
      const a = (back ? base + Math.PI : base) + ((i / Math.max(1, n - 1)) - 0.5) * 2 * spr + (Math.random() - 0.5) * 0.35;
      const v = (cfg.sparkSpeedMin + Math.random() * (cfg.sparkSpeedMax - cfg.sparkSpeedMin)) * (back ? 0.55 : 1);
      const line = Math.random() < cfg.sparkLineRatio;
      sparks.push({ x: hitX + (Math.random() - 0.5) * 10, y: hitY + (Math.random() - 0.5) * 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 24, age: 0,
        life: Math.max(0.06, life * (cfg.sparkLifeMin + Math.random() * (cfg.sparkLifeMax - cfg.sparkLifeMin))), line, size: line ? 1.4 + Math.random() * 1.4 : 1.8 + Math.random() * 2, tail: 0.032 + Math.random() * 0.025 });
    }
  }

  function frame(now) {
    try {
      const real = now - t0;
      let stop = false, sim = real;
      if (hitStopMs > 0 && real >= impactMs) { if (real < impactMs + hitStopMs) { stop = true; sim = impactMs; } else sim = real - hitStopMs; }
      const p = _fx2Clamp(sim / motionMs, 0, 1);
      const dt = Math.max(0, (sim - prevSim) / 1000); prevSim = sim;

      // (1) 軌跡: 一筆で描く → 細くなりながら消える
      const dp = _fx2Clamp(p / cfg.drawEnd, 0, 1), ed = _fx2EaseOut3(dp);
      if (p < cfg.fadeStart) { mp.style.strokeDashoffset = String(len * (1 - ed)); svg.style.opacity = String(_fx2Clamp(dp * 3.5, 0, 1)); }
      else {
        const fp = _fx2Clamp((p - cfg.fadeStart) / (1 - cfg.fadeStart), 0, 1), ef = _fx2EaseOut3(fp);
        mp.style.strokeDashoffset = String(-len * ef * 0.92);
        svg.style.opacity = String(_fx2Clamp(1 - fp * 1.05, 0, 1));
        g.setAttribute('transform', gtf((1 + ef * 0.05).toFixed(3), (cfg.slashThickness * (1 - ef * 0.86)).toFixed(3)));
      }
      // (2) 当たった瞬間
      if (!impacted && p >= cfg.impactAt) { impacted = true; spawn(); }
      // (3) 閃光
      if (impacted) {
        const q = (p - cfg.impactAt) / cfg.flashDurationRatio;
        if (q >= 0 && q <= 1) {
          const s = stop ? 1.12 : (q < 0.25 ? 0.45 + q / 0.25 * 0.72 : 1.17 - (q - 0.25) / 0.75 * 0.52);
          const o = stop ? 1 : (q < 0.2 ? 1 : _fx2Clamp(1 - (q - 0.2) / 0.8, 0, 1));
          fl.style.opacity = o.toFixed(3); fl.style.transform = `translate(-50%,-50%) rotate(${k === 'strike' ? -16 : 22}deg) scale(${s.toFixed(3)})`;
        } else fl.style.opacity = '0';
      }
      // (4) 衝撃の輪
      if (ring && impacted) {
        const q = (p - cfg.impactAt) / cfg.ringDurationRatio;
        if (q >= 0 && q <= 1) { ring.style.opacity = ((1 - q) * 0.88).toFixed(3); ring.style.transform = `translate(-50%,-50%) scale(${(0.22 + _fx2EaseOut4(q) * 1.12).toFixed(3)})`; }
        else ring.style.opacity = '0';
      }
      // (5) キャンバス: 先端の残光と火花（加算合成）
      ctx.clearRect(0, 0, W, H); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      if (dp > 0 && p < cfg.fadeStart + 0.16) {
        if (!stop && dp < 1) { const xy = toXY(_fx2Bez(geom.p0, geom.p1, geom.p2, ed)); trail.push({ x: xy[0], y: xy[1] }); if (trail.length > cfg.trailLength) trail.shift(); }
        else if (!stop && dp >= 1 && trail.length) { trail.shift(); if (trail.length) trail.shift(); }   // 描き終わったら尾を早めに縮める
        if (trail.length >= 2) {
          const ta = p < cfg.drawEnd ? 0.95 : _fx2Clamp(1 - (p - cfg.drawEnd) / 0.1, 0, 1);
          for (let i = 1; i < trail.length; i++) {
            const r = i / (trail.length - 1), a = trail[i - 1], b = trail[i];
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.strokeStyle = cfg.colorGlow; ctx.globalAlpha = r * 0.45 * ta; ctx.lineWidth = cfg.trailWidth * r * 1.9; ctx.stroke();
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.strokeStyle = cfg.trailColor; ctx.globalAlpha = r * 0.92 * ta; ctx.lineWidth = Math.max(1, cfg.trailWidth * r * 0.78); ctx.stroke();
          }
          // 先端の光点は、振っている間だけ（描き終わったら残さない）
          if (dp < 1) {
            const h = trail[trail.length - 1], hr = cfg.trailWidth * (k === 'strike' ? 1.05 : 0.85);
            ctx.beginPath(); ctx.arc(h.x, h.y, hr * 1.7, 0, Math.PI * 2); ctx.fillStyle = cfg.colorMid; ctx.globalAlpha = 0.42 * ta; ctx.fill();
            ctx.beginPath(); ctx.arc(h.x, h.y, hr * 0.85, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.96 * ta; ctx.fill();
          }
        }
      }
      if (sparks.length) {
        const drag = dt > 0 ? Math.pow(cm.drag, dt * 60) : 1;
        for (const s of sparks) {
          if (!stop && dt > 0) { s.age += dt; s.vx *= drag; s.vy = s.vy * drag + cm.gravity * dt; s.x += s.vx * dt; s.y += s.vy * dt; }
          const lp = s.age / s.life; if (lp >= 1) continue;
          const col = lp < 0.25 ? cfg.colorCore : (lp < 0.62 ? cfg.colorMid : cfg.colorGlow), al = _fx2Clamp(1 - lp * lp, 0, 1);
          if (s.line) { ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * s.tail, s.y - s.vy * s.tail); ctx.strokeStyle = col; ctx.globalAlpha = al * 0.95; ctx.lineWidth = s.size * (1 - lp * 0.45); ctx.stroke(); }
          else { ctx.beginPath(); ctx.arc(s.x, s.y, Math.max(0.7, s.size * (1 - lp * 0.55)), 0, Math.PI * 2); ctx.fillStyle = col; ctx.globalAlpha = al * 0.9; ctx.fill(); }
        }
      }
      ctx.restore();
      if (real < totalMs && layer.isConnected) st.raf = requestAnimationFrame(frame);
      else fx2Stop(layer);
    } catch (e) { fx2Stop(layer); }
  }
  st.raf = requestAnimationFrame(frame);
  if (typeof fxSeSchedule === 'function' && !t.isDebug) fxSeSchedule(FX_SE_ATTACK[k], [impactMs], totalMs, -1);
  if (typeof fxPerfWatch === 'function' && !t.isDebug) fxPerfWatch(totalMs);
  return { totalMs, nodes: st.nodes.length };
}

// 通常攻撃のエフェクト（キャラごとの武器に合わせる）
const FX_ATTACK_KIND = { stella: 'attack_sword', ruby: 'attack_wand', silia: 'attack_pray', chloe: 'attack_dagger', dain: 'attack_hammer', rio: 'attack_bow' };
function playAttackFx(target) {
  try {
    const t = resolveFxTarget(target);
    if (G.headless || (!t.forceFx && !isFxEnabled()) || isReducedMotion() || isFxLite()) return;
    const skin = t.isDebug ? (_fxDbgState.pchar || (G.p && G.p.skin)) : (G.p && G.p.skin);
    const kind = FX_ATTACK_KIND[skin]; if (!kind) return;
    clearSkillFxLayer(t);
    if (kind === 'attack_sword') fx2Play(t, 'attack_sword');
    else if (typeof fx3PlayAttack === 'function') fx3PlayAttack(t, kind);
  } catch (e) {}
}
