/* ================= 通常攻撃エフェクト v3（杖・祈り・双短剣・鎚・弓）=================
 * 元: Gemini のモック（fx_mock2.html）の描画関数を移植。剣（ステラ）は v2（61_fx_slash2.js）の承認済み版を使う。
 * 呼び出し: fx3PlayAttack(t, kind)  t = resolveFxTarget()、kind = 'attack_wand' | 'attack_pray' | 'attack_dagger' | 'attack_hammer' | 'attack_bow'
 * 敵の白い光り・揺れは既存のクラス（fx-hit-white / fx-shake-sm / fx-shake-big）を当たった瞬間に付ける。
 */
const FX3 = (() => {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const FX_CONFIG = {
    common: { minFastDurationMs: 150, maxParticles: 60 },
    // 2. 杖（ルビー）
    attack_wand: {
      label: '杖（ルビー）',
      icon: '✦',
      allyColor: '#f472b6',
      durationMs: 320,           // 基本演出時間
      hitAt: 0.46,               // 魔法弾が敵中心へ着弾する割合
      hitstopMs: 0,              // ヒットストップなし
      launchOffsetX: 28,         // 味方中心から杖先への横オフセット(px)
      launchOffsetY: -6,         // 味方中心から杖先への縦オフセット(px)
      arcHeight: 10,             // 飛行軌道のわずかな弧の高さ(px)
      flashMs: 95,               // 敵白発光時間
      shakeAmp: 3.5,             // 敵の揺れ幅(px)
      shakeMs: 110,              // 敵の揺れ時間
      boltCoreColor: '#fff5fc',
      boltGlowColor: '#f472b6',
      boltSubColor: '#c084fc',
      trailParticleCount: 8,     // 飛行中のきらめき粒数
      burstParticleCount: 20,    // 着弾時の星はじけ・きらめき粒数
      sparkColors: ['#ffffff', '#f9a8d4', '#f472b6', '#c084fc'],
      reducedColor: 'rgba(244, 114, 182, 0.38)'
    },

    // 3. 祈り（シリア）
    attack_pray: {
      label: '祈り（シリア）',
      icon: '✧',
      allyColor: '#fde68a',
      durationMs: 340,           // 基本演出時間
      hitAt: 0.28,               // 光の柱が敵に届く割合
      hitstopMs: 0,              // ヒットストップなし
      pillarFallEnd: 0.32,       // 柱が降り切る割合
      pillarFadeEnd: 0.72,       // 柱が消え切る割合
      pillarWidth: 26,           // 光の柱の細めの幅(px)
      flashMs: 105,              // 敵白発光時間（優しい印象）
      shakeAmp: 2.5,             // 敵の揺れ幅(px・控えめ)
      shakeMs: 100,              // 敵の揺れ時間
      coreColor: '#ffffff',
      goldColor: '#fde68a',
      particleCount: 24,         // 上へ舞い上がる光の粒数
      sparkColors: ['#ffffff', '#fef9c3', '#fde68a'],
      reducedColor: 'rgba(254, 243, 199, 0.4)'
    },

    // 4. 双短剣（クロエ）
    attack_dagger: {
      label: '双短剣（クロエ）',
      icon: '⚔',
      allyColor: '#c4b5fd',
      durationMs: 280,           // 基本演出時間
      hitAt: 0.16,               // 1撃目のヒット割合
      secondDelayMs: 60,         // 2撃目の時間差(ms・1x基準)
      slashSpanRatio: 0.42,      // 各斬撃の描画区間割合
      hitstopMs: 0,              // 軽快さ重視でヒットストップなし
      flashMs: 75,               // 各ヒットの白発光時間
      shakeAmp: 3.8,             // 敵の揺れ幅(px)
      shakeMs: 95,               // 敵の揺れ時間
      slashLength: 62,           // 短く鋭い斬撃長(px)
      coreColor: '#ffffff',
      glowColor: '#d8b4fe',
      sparkColors: ['#ffffff', '#ede9fe', '#c084fc'],
      particlePerSlash: 8,       // 1斬撃あたり少なめ・鋭い火花（計16）
      reducedColor: 'rgba(216, 180, 254, 0.38)'
    },

    // 5. 鎚と盾（ダイン）
    attack_hammer: {
      label: '鎚と盾（ダイン）',
      icon: '🔨',
      allyColor: '#cbd5e1',
      durationMs: 330,           // 基本演出時間
      hitAt: 0.20,               // 叩きつけの着弾割合
      hitstopMs: 26,             // 重みのある短いヒットストップ(30ms以下)
      flashMs: 115,              // 敵白発光時間
      shakeAmp: 7.5,             // 剣(4.5px)より強めの揺れ幅(px)
      shakeMs: 165,              // 揺れ時間
      shockwaveOffsetY: 16,      // 地面方向へ少し下げた衝撃波中心(px)
      shockwaveRx: 54,           // 横長の楕円半径X(px)
      shockwaveRy: 18,           // 潰れた楕円半径Y(px)
      radialLineCount: 8,        // 短い放射状ライン本数（1つのpathに統合）
      coreColor: '#ffffff',
      ringColor: '#e2e8f0',
      dustColors: ['#94a3b8', '#cbd5e1', '#64748b', '#e2e8f0'],
      dustParticleCount: 18,     // 土ぼこり風の灰色の粒数
      gritParticleCount: 12,     // 衝撃で跳ねる細かい粒数（計30）
      reducedColor: 'rgba(203, 213, 225, 0.42)'
    },

    // 6. 弓（リオ）
    attack_bow: {
      label: '弓（リオ）',
      icon: '🏹',
      allyColor: '#86efac',
      durationMs: 270,           // 基本演出時間（素早い矢）
      hitAt: 0.34,               // 敵中心へ命中する割合
      hitstopMs: 0,              // ヒットストップなし
      launchOffsetX: 26,         // 味方中心から弓先への横オフセット(px)
      launchOffsetY: -4,         // 味方中心から弓先への縦オフセット(px)
      flashMs: 85,               // 敵白発光時間
      shakeAmp: 3.5,             // 敵の揺れ幅(px)
      shakeMs: 100,              // 敵の揺れ時間
      coreColor: '#ffffff',
      glowColor: '#86efac',
      sparkColors: ['#ffffff', '#dcfce7', '#86efac'],
      particleCount: 20,         // 矢の進行方向へ散る粒数
      reducedColor: 'rgba(134, 239, 172, 0.38)'
    }
  };
  // 全面SVG（専用クラスで、既存の演出のSVGに影響しない）
  function createSvgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    if (tag === 'svg') el.setAttribute('class', 'fx3-full');
    return el;
  }
  // 0〜1へクランプ
  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  // イージング（滑らかな減速）
  function easeOutCubic(t) {
    const u = 1 - clamp01(t);
    return 1 - u * u * u;
  }

  // イージング（鋭い減速）
  function easeOutQuad(t) {
    const u = 1 - clamp01(t);
    return 1 - u * u;
  }

  // 4頂点の星形ポリゴン座標を生成
  function buildStarPoints(cx, cy, outerR, innerR) {
    const pts = [];
    for (let i = 0; i < 8; i++) {
      const ang = (Math.PI / 4) * i - Math.PI / 2;
      const r = i % 2 === 0 ? outerR : innerR;
      pts.push(`${(cx + Math.cos(ang) * r).toFixed(1)},${(cy + Math.sin(ang) * r).toFixed(1)}`);
    }
    return pts.join(' ');
  }

  // Canvasを作成し、古いスマホでも軽いDPR上限(最大2)で解像度設定
  function createFxCanvas(layerEl, width, height) {
    const canvas = document.createElement('canvas');
    canvas.className = 'fx2-canvas';
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    layerEl.appendChild(canvas);
    return { canvas, ctx };
  }

  // 座標解決（第5引数 coords が無ければアリーナ比率から算出）
  function resolveCoords(layerEl, coords) {
    const w = layerEl.clientWidth || 400;
    const h = layerEl.clientHeight || 168;
    const c = coords || {};
    const fromX = typeof c.fromX === 'number' ? c.fromX : w * FX_CONFIG.common.defaultAllyXRatio;
    const fromY = typeof c.fromY === 'number' ? c.fromY : h * FX_CONFIG.common.defaultAllyYRatio;
    const hitX = typeof c.hitX === 'number' ? c.hitX : w * FX_CONFIG.common.defaultEnemyXRatio;
    const hitY = typeof c.hitY === 'number' ? c.hitY : h * FX_CONFIG.common.defaultEnemyYRatio;
    return { w, h, fromX, fromY, hitX, hitY };
  }

  // 飛び道具の発射点（味方中心から敵方向へ少し寄せた武器位置）を算出
  function getWeaponStart(pos, cfg) {
    const dir = pos.hitX >= pos.fromX ? 1 : -1;
    const sx = pos.fromX + (cfg.launchOffsetX || 0) * dir;
    const sy = pos.fromY + (cfg.launchOffsetY || 0);
    return { sx, sy };
  }
  /* =====================================================================
   * 2. 杖（ルビー）：drawWandBolt
   * ===================================================================== */
  function drawWandBolt(layerEl, pos, cfg) {
    const { ctx } = createFxCanvas(layerEl, pos.w, pos.h);
    const svg = createSvgEl('svg', { viewBox: `0 0 ${pos.w} ${pos.h}` });
    const { sx, sy } = getWeaponStart(pos, cfg);
    const { hitX, hitY } = pos;

    // 飛行中の尾（ピンク〜紫の光線）
    const boltTail = createSvgEl('line', {
      x1: sx, y1: sy, x2: sx, y2: sy,
      stroke: cfg.boltGlowColor, 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0
    });
    // 魔法弾の星形の芯（着弾と同時に完全消去し残さない）
    const boltStar = createSvgEl('polygon', {
      points: buildStarPoints(sx, sy, 11, 4),
      fill: cfg.boltCoreColor, stroke: cfg.boltGlowColor, 'stroke-width': 1.5, opacity: 0
    });
    // 着弾時の小さな星のはじけ
    const burstStar = createSvgEl('polygon', {
      points: buildStarPoints(hitX, hitY, 10, 3.5),
      fill: '#ffffff', stroke: cfg.boltSubColor, 'stroke-width': 1.8, opacity: 0
    });
    // 着弾時の柔らかな魔力輪
    const burstRing = createSvgEl('circle', {
      cx: hitX, cy: hitY, r: 6, fill: 'none',
      stroke: cfg.boltGlowColor, 'stroke-width': 2.5, opacity: 0
    });

    svg.append(boltTail, boltStar, burstStar, burstRing);
    layerEl.appendChild(svg);

    // 飛行中のきらめき軌跡粒
    const trailParticles = [];
    for (let i = 0; i < cfg.trailParticleCount; i++) {
      trailParticles.push({
        spawnT: (i + 0.5) / (cfg.trailParticleCount + 1),
        ox: (Math.random() - 0.5) * 10,
        oy: (Math.random() - 0.5) * 12,
        vy: -8 - Math.random() * 14,
        size: 2.2 + Math.random() * 2.2,
        color: cfg.sparkColors[i % cfg.sparkColors.length]
      });
    }

    // 着弾時の星はじけ＋きらめき粒
    const burstParticles = [];
    const maxBurst = Math.min(cfg.burstParticleCount, FX_CONFIG.common.maxParticles - trailParticles.length);
    for (let i = 0; i < maxBurst; i++) {
      const ang = (Math.PI * 2 * i) / maxBurst + (Math.random() - 0.5) * 0.35;
      const spd = 28 + Math.random() * 52;
      burstParticles.push({
        ang, spd,
        size: 2.5 + Math.random() * 3.5,
        twinklePhase: Math.random() * Math.PI * 2,
        isStar: i % 2 === 0,
        color: cfg.sparkColors[i % cfg.sparkColors.length]
      });
    }

    // 飛行途中の位置（わずかに山なりの軌道）
    function boltPosAt(u) {
      const x = sx + (hitX - sx) * u;
      const y = sy + (hitY - sy) * u - Math.sin(u * Math.PI) * cfg.arcHeight;
      return { x, y };
    }

    // canvas上に小さな4芒星を描画
    function drawMiniStar(x, y, r, color, alpha) {
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r * 0.32, y - r * 0.32);
      ctx.lineTo(x + r, y);
      ctx.lineTo(x + r * 0.32, y + r * 0.32);
      ctx.lineTo(x, y + r);
      ctx.lineTo(x - r * 0.32, y + r * 0.32);
      ctx.lineTo(x - r, y);
      ctx.lineTo(x - r * 0.32, y - r * 0.32);
      ctx.closePath();
      ctx.fill();
    }

    return {
      domCount: layerEl.querySelectorAll('*').length,
      maxParticles: trailParticles.length + burstParticles.length,
      hitTriggers: (totalMs) => [totalMs * cfg.hitAt],
      update(p) {
        ctx.clearRect(0, 0, pos.w, pos.h);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // フェーズ1：味方の杖から敵へ星形の魔法弾が飛ぶ
        if (p < cfg.hitAt) {
          const fp = p / cfg.hitAt;
          const head = boltPosAt(fp);
          const tailU = Math.max(0, fp - 0.28);
          const tail = boltPosAt(tailU);

          boltTail.setAttribute('x1', tail.x);
          boltTail.setAttribute('y1', tail.y);
          boltTail.setAttribute('x2', head.x);
          boltTail.setAttribute('y2', head.y);
          boltTail.setAttribute('opacity', 0.78);

          // 回転する星形の芯
          const rOuter = 11.5;
          const rInner = 4.2;
          boltStar.setAttribute('points', buildStarPoints(head.x, head.y, rOuter, rInner));
          boltStar.setAttribute('transform', `rotate(${(fp * 140).toFixed(1)} ${head.x.toFixed(1)} ${head.y.toFixed(1)})`);
          boltStar.setAttribute('opacity', 1);

          // 魔法弾のピンク〜紫の淡い光球（着弾後は描かないため残留ゼロ）
          const grad = ctx.createRadialGradient(head.x, head.y, 1, head.x, head.y, 18);
          grad.addColorStop(0, 'rgba(255, 245, 252, 0.9)');
          grad.addColorStop(0.45, 'rgba(244, 114, 182, 0.55)');
          grad.addColorStop(1, 'rgba(192, 132, 252, 0)');
          ctx.fillStyle = grad;
          ctx.globalAlpha = 1;
          ctx.beginPath();
          ctx.arc(head.x, head.y, 18, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // 着弾した瞬間に飛行弾・尾を即座に消す（先端の玉を残さない）
          boltTail.setAttribute('opacity', 0);
          boltStar.setAttribute('opacity', 0);
        }

        // 飛行中のきらめき軌跡粒（着弾後も自然に消える）
        for (let i = 0; i < trailParticles.length; i++) {
          const tp = trailParticles[i];
          const startP = tp.spawnT * cfg.hitAt;
          if (p < startP) continue;
          const life = (p - startP) / 0.42;
          if (life >= 1) continue;
          const base = boltPosAt(tp.spawnT);
          const x = base.x + tp.ox;
          const y = base.y + tp.oy + tp.vy * life;
          drawMiniStar(x, y, tp.size * (1 - life * 0.5), tp.color, (1 - life) * 0.85);
        }

        // フェーズ2：着弾時の小さな星のはじけ＋きらめき粒
        if (p >= cfg.hitAt) {
          const hp = clamp01((p - cfg.hitAt) / (1 - cfg.hitAt));
          const starScale = 0.7 + easeOutCubic(hp) * 2.1;
          const starAlpha = Math.max(0, 1 - hp * 2.2);
          burstStar.setAttribute('points', buildStarPoints(hitX, hitY, 12 * starScale, 3.8 * starScale));
          burstStar.setAttribute('transform', `rotate(${(hp * 45).toFixed(1)} ${hitX.toFixed(1)} ${hitY.toFixed(1)})`);
          burstStar.setAttribute('opacity', starAlpha);

          burstRing.setAttribute('r', 8 + easeOutCubic(hp) * 32);
          burstRing.setAttribute('opacity', Math.max(0, (1 - hp * 1.55) * 0.78));

          for (let i = 0; i < burstParticles.length; i++) {
            const bp = burstParticles[i];
            const dist = bp.spd * easeOutCubic(hp);
            const x = hitX + Math.cos(bp.ang) * dist;
            const y = hitY + Math.sin(bp.ang) * dist;
            const twinkle = 0.65 + 0.35 * Math.sin(hp * 16 + bp.twinklePhase);
            const a = Math.max(0, (1 - hp * 1.08) * twinkle);
            if (a <= 0) continue;
            if (bp.isStar) {
              drawMiniStar(x, y, bp.size * (1 - hp * 0.35), bp.color, a);
            } else {
              ctx.fillStyle = bp.color;
              ctx.globalAlpha = a;
              ctx.beginPath();
              ctx.arc(x, y, bp.size * 0.45, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        ctx.restore();
      }
    };
  }

  /* =====================================================================
   * 3. 祈り（シリア）：drawPrayPillar
   * ===================================================================== */
  function drawPrayPillar(layerEl, pos, cfg) {
    const { ctx } = createFxCanvas(layerEl, pos.w, pos.h);
    const { hitX, hitY } = pos;
    const pillarHeight = Math.min(pos.h, hitY + 42);

    // 真上から落ちる光の柱（淡い金の外光）
    const pillarOuter = document.createElement('div');
    pillarOuter.className = 'fx-pray-pillar';
    pillarOuter.style.left = `${hitX - cfg.pillarWidth * 0.5}px`;
    pillarOuter.style.width = `${cfg.pillarWidth}px`;
    pillarOuter.style.height = `${pillarHeight}px`;
    pillarOuter.style.background = 'linear-gradient(90deg, rgba(253,230,138,0) 0%, rgba(253,230,138,0.68) 35%, rgba(255,255,255,0.92) 50%, rgba(253,230,138,0.68) 65%, rgba(253,230,138,0) 100%)';
    pillarOuter.style.opacity = '0';

    // 光の柱の細い白の芯
    const pillarCore = document.createElement('div');
    pillarCore.className = 'fx-pray-pillar';
    pillarCore.style.left = `${hitX - 4}px`;
    pillarCore.style.width = '8px';
    pillarCore.style.height = `${pillarHeight}px`;
    pillarCore.style.background = 'linear-gradient(180deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.98) 65%, rgba(254,243,199,0.2) 100%)';
    pillarCore.style.opacity = '0';

    // 敵を包む優しい光の輪と中心の淡い輝き
    const svg = createSvgEl('svg', { viewBox: `0 0 ${pos.w} ${pos.h}` });
    const haloRing = createSvgEl('ellipse', {
      cx: hitX, cy: hitY + 26, rx: 12, ry: 4,
      fill: 'none', stroke: cfg.goldColor, 'stroke-width': 2.2, opacity: 0
    });
    const softBloom = createSvgEl('circle', {
      cx: hitX, cy: hitY, r: 16,
      fill: cfg.goldColor, opacity: 0
    });
    svg.append(haloRing, softBloom);
    layerEl.append(pillarOuter, pillarCore, svg);

    // 上へ舞い上がる優しい光の粒
    const motes = [];
    const count = Math.min(cfg.particleCount, FX_CONFIG.common.maxParticles);
    for (let i = 0; i < count; i++) {
      motes.push({
        ox: (Math.random() - 0.5) * 48,
        oy: (Math.random() - 0.5) * 34 + 12,
        rise: 38 + Math.random() * 54,
        swayAmp: 3 + Math.random() * 6,
        swayFreq: 3 + Math.random() * 4,
        phase: Math.random() * Math.PI * 2,
        delay: Math.random() * 0.16,
        size: 1.8 + Math.random() * 2.5,
        color: cfg.sparkColors[i % cfg.sparkColors.length]
      });
    }

    return {
      domCount: layerEl.querySelectorAll('*').length,
      maxParticles: motes.length,
      hitTriggers: (totalMs) => [totalMs * cfg.hitAt],
      update(p) {
        ctx.clearRect(0, 0, pos.w, pos.h);

        // フェーズ1：細い光の柱が敵の真上から一瞬落ち、細くなりながら消える
        if (p < cfg.pillarFadeEnd) {
          const fallP = clamp01(p / cfg.pillarFallEnd);
          const scaleY = easeOutCubic(fallP);
          let alpha = 0.95;
          let scaleX = 1;
          if (p > cfg.pillarFallEnd) {
            const fadeP = (p - cfg.pillarFallEnd) / (cfg.pillarFadeEnd - cfg.pillarFallEnd);
            alpha = Math.max(0, 1 - easeOutQuad(fadeP));
            scaleX = 1 - fadeP * 0.55;
          }
          pillarOuter.style.opacity = alpha.toFixed(3);
          pillarOuter.style.transform = `scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`;
          pillarCore.style.opacity = (alpha * 0.95).toFixed(3);
          pillarCore.style.transform = `scale(${(scaleX * 0.85).toFixed(3)}, ${scaleY.toFixed(3)})`;
        } else {
          pillarOuter.style.opacity = '0';
          pillarCore.style.opacity = '0';
        }

        // フェーズ2：着弾時の淡い輪と上へ舞い上がる光の粒
        if (p >= cfg.hitAt) {
          const hp = clamp01((p - cfg.hitAt) / (1 - cfg.hitAt));
          const ringP = easeOutCubic(hp);
          haloRing.setAttribute('rx', 12 + ringP * 32);
          haloRing.setAttribute('ry', 4 + ringP * 9);
          haloRing.setAttribute('opacity', Math.max(0, (1 - hp * 1.45) * 0.72));

          const bloomAlpha = Math.max(0, Math.sin(Math.min(1, hp * 2.4) * Math.PI) * 0.42);
          softBloom.setAttribute('r', 14 + hp * 22);
          softBloom.setAttribute('opacity', bloomAlpha);

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < motes.length; i++) {
            const m = motes[i];
            const mp = (hp - m.delay) / (1 - m.delay);
            if (mp <= 0 || mp >= 1) continue;
            const x = hitX + m.ox + Math.sin(mp * m.swayFreq + m.phase) * m.swayAmp;
            const y = hitY + m.oy - easeOutQuad(mp) * m.rise;
            const a = Math.sin(mp * Math.PI) * 0.92;
            ctx.fillStyle = m.color;
            ctx.globalAlpha = a;
            ctx.beginPath();
            ctx.arc(x, y, m.size * (1 - mp * 0.3), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }
    };
  }

  /* =====================================================================
   * 4. 双短剣（クロエ）：drawDaggerCross
   * ===================================================================== */
  function drawDaggerCross(layerEl, pos, cfg, totalMs, speed) {
    const { ctx } = createFxCanvas(layerEl, pos.w, pos.h);
    const svg = createSvgEl('svg', { viewBox: `0 0 ${pos.w} ${pos.h}` });
    const { hitX, hitY } = pos;
    const half = cfg.slashLength * 0.5;

    // 1本目（左上→右下）と2本目（右上→左下）の×字の短く細い斬撃
    const d1 = `M ${hitX - half} ${hitY - half * 0.78} Q ${hitX + 2} ${hitY - 4} ${hitX + half} ${hitY + half * 0.78}`;
    const d2 = `M ${hitX + half} ${hitY - half * 0.78} Q ${hitX - 2} ${hitY - 4} ${hitX - half} ${hitY + half * 0.78}`;

    const glow1 = createSvgEl('path', { d: d1, fill: 'none', stroke: cfg.glowColor, 'stroke-width': 6.5, 'stroke-linecap': 'round', opacity: 0 });
    const core1 = createSvgEl('path', { d: d1, fill: 'none', stroke: cfg.coreColor, 'stroke-width': 2.4, 'stroke-linecap': 'round', opacity: 0 });
    const glow2 = createSvgEl('path', { d: d2, fill: 'none', stroke: cfg.glowColor, 'stroke-width': 6.5, 'stroke-linecap': 'round', opacity: 0 });
    const core2 = createSvgEl('path', { d: d2, fill: 'none', stroke: cfg.coreColor, 'stroke-width': 2.4, 'stroke-linecap': 'round', opacity: 0 });
    const crossGlint = createSvgEl('path', {
      d: `M ${hitX - 15} ${hitY} L ${hitX + 15} ${hitY} M ${hitX} ${hitY - 15} L ${hitX} ${hitY + 15}`,
      stroke: '#ffffff', 'stroke-width': 2, 'stroke-linecap': 'round', opacity: 0
    });

    svg.append(glow1, core1, glow2, core2, crossGlint);
    layerEl.appendChild(svg);

    const len1 = glow1.getTotalLength();
    const len2 = glow2.getTotalLength();

    // 2撃目の時間差（約60msを速度に応じて比率化）
    const delayMs = speed >= 1
      ? Math.max(30, cfg.secondDelayMs / speed)
      : cfg.secondDelayMs / speed;
    const secondStartP = Math.min(0.45, delayMs / totalMs);
    const hit2P = Math.min(0.75, secondStartP + 0.14);

    // 少なめで鋭い火花（1撃目・2撃目それぞれ8個＝計16個）
    const sparks = [];
    const per = cfg.particlePerSlash;
    for (let s = 0; s < 2; s++) {
      const baseAng = s === 0 ? 0.66 : Math.PI - 0.66;
      const startP = s === 0 ? cfg.hitAt : hit2P;
      for (let i = 0; i < per; i++) {
        const ang = baseAng + (Math.random() - 0.5) * 0.9;
        sparks.push({
          startP,
          ang,
          spd: 52 + Math.random() * 68,
          len: 6 + Math.random() * 7,
          color: cfg.sparkColors[i % cfg.sparkColors.length]
        });
      }
    }

    // 1本分の短剣斬撃を描画するヘルパー（動き終わったら先端の玉を残さない）
    function renderSingleSlash(p, startP, glowEl, coreEl, pathLen) {
      const local = (p - startP) / cfg.slashSpanRatio;
      if (local <= 0 || local >= 1) {
        glowEl.setAttribute('opacity', 0);
        coreEl.setAttribute('opacity', 0);
        return;
      }
      const head = easeOutCubic(Math.min(1, local * 1.45));
      const tail = Math.max(0, (local - 0.28) / 0.72);
      const vis = Math.max(0, (head - tail) * pathLen);
      const offset = -tail * pathLen;

      glowEl.setAttribute('stroke-dasharray', `${vis} ${pathLen}`);
      glowEl.setAttribute('stroke-dashoffset', offset);
      glowEl.setAttribute('opacity', (1 - tail) * 0.88);

      coreEl.setAttribute('stroke-dasharray', `${vis} ${pathLen}`);
      coreEl.setAttribute('stroke-dashoffset', offset);
      coreEl.setAttribute('opacity', 1 - tail);

      // 鋭い刃先の点（描き終える前に即座に消す）
      if (local < 0.62) {
        const pt = glowEl.getPointAtLength(head * pathLen);
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 1 - local / 0.62;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    return {
      domCount: layerEl.querySelectorAll('*').length,
      maxParticles: sparks.length,
      hitTriggers: (ms) => [ms * cfg.hitAt, ms * hit2P],
      update(p) {
        ctx.clearRect(0, 0, pos.w, pos.h);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // 1本目・2本目の斬撃を時間差で走らせる
        renderSingleSlash(p, 0, glow1, core1, len1);
        renderSingleSlash(p, secondStartP, glow2, core2, len2);

        // 2撃目が交差する瞬間の鋭い小さな閃光
        if (p >= hit2P && p < hit2P + 0.24) {
          const gp = (p - hit2P) / 0.24;
          crossGlint.setAttribute('opacity', (1 - gp) * 0.9);
        } else {
          crossGlint.setAttribute('opacity', 0);
        }

        // 鋭い針状の火花
        for (let i = 0; i < sparks.length; i++) {
          const sp = sparks[i];
          const lp = (p - sp.startP) / 0.45;
          if (lp <= 0 || lp >= 1) continue;
          const dist = sp.spd * easeOutCubic(lp);
          const x = hitX + Math.cos(sp.ang) * dist;
          const y = hitY + Math.sin(sp.ang) * dist;
          const a = 1 - lp;
          ctx.strokeStyle = sp.color;
          ctx.lineWidth = 1.4;
          ctx.globalAlpha = a;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - Math.cos(sp.ang) * sp.len * a, y - Math.sin(sp.ang) * sp.len * a);
          ctx.stroke();
        }
        ctx.restore();
      }
    };
  }

  /* =====================================================================
   * 5. 鎚と盾（ダイン）：drawHammerSmash
   * ===================================================================== */
  function drawHammerSmash(layerEl, pos, cfg) {
    const { ctx } = createFxCanvas(layerEl, pos.w, pos.h);
    const svg = createSvgEl('svg', { viewBox: `0 0 ${pos.w} ${pos.h}` });
    const { hitX, hitY } = pos;
    const waveY = hitY + cfg.shockwaveOffsetY;

    // 上から叩きつける打撃の縦軌道（着弾と同時に消去）
    const slamLine = createSvgEl('line', {
      x1: hitX, y1: hitY - 58, x2: hitX, y2: hitY - 58,
      stroke: '#e2e8f0', 'stroke-width': 9, 'stroke-linecap': 'round', opacity: 0
    });
    // 地面方向へ潰れる横長の楕円衝撃波（外輪・内輪）
    const shockOuter = createSvgEl('ellipse', {
      cx: hitX, cy: waveY, rx: 10, ry: 4,
      fill: 'none', stroke: cfg.ringColor, 'stroke-width': 4, opacity: 0
    });
    const shockInner = createSvgEl('ellipse', {
      cx: hitX, cy: waveY, rx: 6, ry: 2.5,
      fill: 'none', stroke: cfg.coreColor, 'stroke-width': 2, opacity: 0
    });
    // 打撃中心の鈍い閃光
    const impactCore = createSvgEl('circle', {
      cx: hitX, cy: hitY + 4, r: 10,
      fill: cfg.coreColor, opacity: 0
    });
    // 短い放射状の衝撃線（8本を1つのpathにまとめてDOM軽量化）
    const radialLines = createSvgEl('path', {
      d: '', stroke: '#f8fafc', 'stroke-width': 2.2, 'stroke-linecap': 'round', opacity: 0
    });

    svg.append(slamLine, shockOuter, shockInner, impactCore, radialLines);
    layerEl.appendChild(svg);

    // 放射状ラインの角度を事前生成
    const radialAngles = [];
    for (let i = 0; i < cfg.radialLineCount; i++) {
      radialAngles.push((Math.PI * 2 * i) / cfg.radialLineCount + 0.22);
    }

    // 土ぼこり風の灰色の粒（左右・やや下方向へ広がる）
    const dustParticles = [];
    for (let i = 0; i < cfg.dustParticleCount; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const spread = (Math.random() * 0.9 + 0.15) * side;
      dustParticles.push({
        vx: spread * (34 + Math.random() * 44),
        vy: -14 - Math.random() * 20,
        gravity: 34 + Math.random() * 18,
        r0: 3.5 + Math.random() * 4.5,
        ox: (Math.random() - 0.5) * 20,
        color: cfg.dustColors[i % cfg.dustColors.length]
      });
    }

    // 衝撃で跳ねる細かい破片・火花粒
    const gritParticles = [];
    const maxGrit = Math.min(cfg.gritParticleCount, FX_CONFIG.common.maxParticles - dustParticles.length);
    for (let i = 0; i < maxGrit; i++) {
      const ang = -Math.PI * (0.12 + Math.random() * 0.76);
      gritParticles.push({
        ang,
        spd: 42 + Math.random() * 58,
        size: 1.6 + Math.random() * 1.8,
        color: i % 3 === 0 ? '#ffffff' : '#cbd5e1'
      });
    }

    return {
      domCount: layerEl.querySelectorAll('*').length,
      maxParticles: dustParticles.length + gritParticles.length,
      hitTriggers: (totalMs) => [totalMs * cfg.hitAt],
      heavyMode: true,
      update(p) {
        ctx.clearRect(0, 0, pos.w, pos.h);

        // フェーズ1：上からの叩きつけ軌跡（着弾時に完全消滅）
        if (p < cfg.hitAt) {
          const sp = p / cfg.hitAt;
          const yHead = hitY - 58 + easeOutQuad(sp) * 62;
          const yTail = Math.max(hitY - 58, yHead - 30);
          slamLine.setAttribute('y1', yTail);
          slamLine.setAttribute('y2', yHead);
          slamLine.setAttribute('opacity', 0.78);
        } else {
          slamLine.setAttribute('opacity', 0);
        }

        // フェーズ2：潰れる横長衝撃波＋短い放射状線＋土ぼこり粒
        if (p >= cfg.hitAt) {
          const hp = clamp01((p - cfg.hitAt) / (1 - cfg.hitAt));
          const ep = easeOutCubic(hp);

          // 地面方向へ潰れながら広がる横長楕円の輪
          const rx = 12 + ep * cfg.shockwaveRx;
          const ry = (5 + ep * cfg.shockwaveRy) * (1 - hp * 0.22);
          shockOuter.setAttribute('rx', rx.toFixed(1));
          shockOuter.setAttribute('ry', Math.max(3, ry).toFixed(1));
          shockOuter.setAttribute('stroke-width', (4.5 * (1 - hp * 0.7)).toFixed(2));
          shockOuter.setAttribute('opacity', Math.max(0, (1 - hp * 1.25) * 0.9));

          shockInner.setAttribute('rx', (rx * 0.68).toFixed(1));
          shockInner.setAttribute('ry', Math.max(2, ry * 0.65).toFixed(1));
          shockInner.setAttribute('opacity', Math.max(0, (1 - hp * 1.7) * 0.8));

          // 打撃中心の短い閃光
          impactCore.setAttribute('r', 12 + ep * 14);
          impactCore.setAttribute('opacity', Math.max(0, (1 - hp * 3.4) * 0.85));

          // 短い放射状の線
          const rStart = 12 + ep * 18;
          const rEnd = rStart + (12 * (1 - hp * 0.65));
          let dRad = '';
          for (let i = 0; i < radialAngles.length; i++) {
            const a = radialAngles[i];
            const x1 = hitX + Math.cos(a) * rStart;
            const y1 = (hitY + 4) + Math.sin(a) * rStart * 0.82;
            const x2 = hitX + Math.cos(a) * rEnd;
            const y2 = (hitY + 4) + Math.sin(a) * rEnd * 0.82;
            dRad += `M${x1.toFixed(1)},${y1.toFixed(1)}L${x2.toFixed(1)},${y2.toFixed(1)} `;
          }
          radialLines.setAttribute('d', dRad);
          radialLines.setAttribute('opacity', Math.max(0, (1 - hp * 1.9) * 0.92));

          // 土ぼこり風の灰色の粒（通常合成で埃らしさを表現）
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          for (let i = 0; i < dustParticles.length; i++) {
            const d = dustParticles[i];
            const x = hitX + d.ox + d.vx * ep;
            const y = waveY + d.vy * ep + 0.5 * d.gravity * hp * hp;
            const a = Math.max(0, (1 - hp * 1.05) * 0.62);
            if (a <= 0) continue;
            ctx.fillStyle = d.color;
            ctx.globalAlpha = a;
            ctx.beginPath();
            ctx.arc(x, y, d.r0 * (0.75 + ep * 0.65), 0, Math.PI * 2);
            ctx.fill();
          }

          // 跳ねる衝撃粒（加算合成）
          ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < gritParticles.length; i++) {
            const g = gritParticles[i];
            const dist = g.spd * easeOutQuad(hp);
            const x = hitX + Math.cos(g.ang) * dist;
            const y = (hitY + 6) + Math.sin(g.ang) * dist + 14 * hp * hp;
            const a = Math.max(0, 1 - hp * 1.3);
            if (a <= 0) continue;
            ctx.fillStyle = g.color;
            ctx.globalAlpha = a;
            ctx.fillRect(x - g.size * 0.5, y - g.size * 0.5, g.size, g.size);
          }
          ctx.restore();
        }
      }
    };
  }

  /* =====================================================================
   * 6. 弓（リオ）：drawBowShot
   * ===================================================================== */
  function drawBowShot(layerEl, pos, cfg) {
    const { ctx } = createFxCanvas(layerEl, pos.w, pos.h);
    const svg = createSvgEl('svg', { viewBox: `0 0 ${pos.w} ${pos.h}` });
    const { sx, sy } = getWeaponStart(pos, cfg);
    const { hitX, hitY } = pos;

    // 矢の進行角度（着弾後の粒の散乱方向にも使用）
    const flightAng = Math.atan2(hitY - sy, hitX - sx);

    // 一直線に走る細い光の線（淡い緑の外光＋白の芯）
    const arrowGlow = createSvgEl('line', {
      x1: sx, y1: sy, x2: sx, y2: sy,
      stroke: cfg.glowColor, 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0
    });
    const arrowCore = createSvgEl('line', {
      x1: sx, y1: sy, x2: sx, y2: sy,
      stroke: cfg.coreColor, 'stroke-width': 2, 'stroke-linecap': 'round', opacity: 0
    });
    // 着弾時の小さな閃光と細い輪
    const hitFlash = createSvgEl('polygon', {
      points: buildStarPoints(hitX, hitY, 13, 3.2),
      fill: '#ffffff', opacity: 0
    });
    const hitRing = createSvgEl('circle', {
      cx: hitX, cy: hitY, r: 5, fill: 'none',
      stroke: cfg.glowColor, 'stroke-width': 2, opacity: 0
    });

    svg.append(arrowGlow, arrowCore, hitFlash, hitRing);
    layerEl.appendChild(svg);

    // 矢の進む向きに前方散乱する粒
    const particles = [];
    const count = Math.min(cfg.particleCount, FX_CONFIG.common.maxParticles);
    for (let i = 0; i < count; i++) {
      // 進行方向を中心に狭い扇状へ飛散
      const spread = (Math.random() - 0.5) * 0.85;
      particles.push({
        ang: flightAng + spread,
        spd: 45 + Math.random() * 80,
        len: 5 + Math.random() * 9,
        width: 1.3 + Math.random() * 1.4,
        color: cfg.sparkColors[i % cfg.sparkColors.length]
      });
    }

    return {
      domCount: layerEl.querySelectorAll('*').length,
      maxParticles: particles.length,
      hitTriggers: (totalMs) => [totalMs * cfg.hitAt],
      update(p) {
        ctx.clearRect(0, 0, pos.w, pos.h);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // 矢の軌跡（飛行中〜着弾直後に尾が追いついて綺麗に消える）
        const trailFadeEnd = cfg.hitAt + 0.24;
        if (p < trailFadeEnd) {
          const headU = clamp01(p / cfg.hitAt);
          const tailU = p < cfg.hitAt
            ? Math.max(0, headU - 0.42)
            : 0.58 + 0.42 * clamp01((p - cfg.hitAt) / 0.24);

          const x1 = sx + (hitX - sx) * tailU;
          const y1 = sy + (hitY - sy) * tailU;
          const x2 = sx + (hitX - sx) * headU;
          const y2 = sy + (hitY - sy) * headU;
          const lineAlpha = p < cfg.hitAt ? 0.95 : Math.max(0, 1 - (p - cfg.hitAt) / 0.24);

          arrowGlow.setAttribute('x1', x1);
          arrowGlow.setAttribute('y1', y1);
          arrowGlow.setAttribute('x2', x2);
          arrowGlow.setAttribute('y2', y2);
          arrowGlow.setAttribute('opacity', lineAlpha * 0.8);

          arrowCore.setAttribute('x1', x1);
          arrowCore.setAttribute('y1', y1);
          arrowCore.setAttribute('x2', x2);
          arrowCore.setAttribute('y2', y2);
          arrowCore.setAttribute('opacity', lineAlpha);

          // 矢の先端の光点（着弾した瞬間に消え、残らない）
          if (p < cfg.hitAt) {
            ctx.fillStyle = '#ffffff';
            ctx.globalAlpha = 0.95;
            ctx.beginPath();
            ctx.arc(x2, y2, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          arrowGlow.setAttribute('opacity', 0);
          arrowCore.setAttribute('opacity', 0);
        }

        // 着弾時の小さな閃光＋矢の進行方向へ散る粒
        if (p >= cfg.hitAt) {
          const hp = clamp01((p - cfg.hitAt) / (1 - cfg.hitAt));
          const fAlpha = Math.max(0, 1 - hp * 3.0);
          const fScale = 0.8 + easeOutCubic(hp) * 1.1;
          hitFlash.setAttribute('points', buildStarPoints(hitX, hitY, 13 * fScale, 2.8 * fScale));
          hitFlash.setAttribute('opacity', fAlpha);

          hitRing.setAttribute('r', 6 + easeOutCubic(hp) * 24);
          hitRing.setAttribute('opacity', Math.max(0, (1 - hp * 1.7) * 0.72));

          for (let i = 0; i < particles.length; i++) {
            const pt = particles[i];
            const dist = pt.spd * easeOutCubic(hp);
            const x = hitX + Math.cos(pt.ang) * dist;
            const y = hitY + Math.sin(pt.ang) * dist;
            const a = Math.max(0, 1 - hp * 1.12);
            if (a <= 0) continue;
            ctx.strokeStyle = pt.color;
            ctx.lineWidth = pt.width;
            ctx.globalAlpha = a;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x - Math.cos(pt.ang) * pt.len * a, y - Math.sin(pt.ang) * pt.len * a);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    };
  }
  const BUILDERS = { attack_wand: drawWandBolt, attack_pray: drawPrayPillar, attack_dagger: drawDaggerCross, attack_hammer: drawHammerSmash, attack_bow: drawBowShot };
  return { FX_CONFIG, BUILDERS };
})();

const _fx3State = new WeakMap();
function fx3Stop(layer) {
  try {
    const st = layer && _fx3State.get(layer); if (!st) return;
    if (st.raf) cancelAnimationFrame(st.raf);
    st.timers.forEach(clearTimeout);
    st.nodes.forEach(n => { if (n.parentNode) n.parentNode.removeChild(n); });
    _fx3State.delete(layer);
  } catch (e) {}
}
// 中心座標（レイヤー基準）。取れなければ null
function _fx3Center(layerRect, el) {
  const s = el && (el.querySelector('.spr') || el); if (!s) return null;
  const r = s.getBoundingClientRect(); if (!(r.width > 0)) return null;
  return { x: r.left - layerRect.left + r.width / 2, y: r.top - layerRect.top + r.height / 2 };
}
function fx3PlayAttack(t, kind) {
  const layer = t && t.layer; if (!layer) return null;
  const cfg = FX3.FX_CONFIG[kind], builder = FX3.BUILDERS[kind];
  if (!cfg || !builder) return null;
  fx3Stop(layer);
  const lr = layer.getBoundingClientRect();
  const w = lr.width || 370, h = lr.height || 220;
  const pc = _fx3Center(lr, t.fp), ec = _fx3Center(lr, t.fe);
  const pos = { w, h, fromX: pc ? pc.x : w * 0.25, fromY: pc ? pc.y : h * 0.44, hitX: ec ? ec.x : w * 0.75, hitY: ec ? ec.y : h * 0.44 };
  const speed = Math.max(1, t.speed || 1);
  const totalMs = Math.max(150, Math.round(cfg.durationMs / speed));
  const before = new Set(layer.children);
  const fx = builder(layer, pos, cfg, totalMs, speed);
  const nodes = Array.from(layer.children).filter(n => !before.has(n));
  const triggers = fx.hitTriggers(totalMs);
  const hitstopMs = Math.round((cfg.hitstopMs || 0) / speed);
  const st = { raf: 0, timers: [], nodes };
  _fx3State.set(layer, st);
  // 当たった瞬間に敵を光らせて揺らす（鎚は大きく）
  triggers.forEach(ms => st.timers.push(setTimeout(() => {
    const fe = t.fe; if (!fe) return;
    fe.classList.remove('fx-hit-white', 'fx-shake-sm', 'fx-shake-big'); void fe.offsetWidth;
    fe.classList.add('fx-hit-white', fx.heavyMode ? 'fx-shake-big' : 'fx-shake-sm');
  }, ms)));
  const t0 = performance.now();
  function tick(now) {
    try {
      if (_fx3State.get(layer) !== st) return;
      const raw = now - t0;
      let el = raw;
      if (hitstopMs > 0 && triggers.length && raw >= triggers[0]) el = raw < triggers[0] + hitstopMs ? triggers[0] : raw - hitstopMs;
      const p = Math.min(1, Math.max(0, el / totalMs));
      fx.update(p);
      if (p < 1 && layer.isConnected) st.raf = requestAnimationFrame(tick); else fx3Stop(layer);
    } catch (e) { fx3Stop(layer); }
  }
  st.raf = requestAnimationFrame(tick);
  if (typeof fxSeSchedule === 'function' && !t.isDebug) fxSeSchedule(FX_SE_ATTACK[kind], triggers, totalMs, -1);
  if (typeof fxPerfWatch === 'function' && !t.isDebug) fxPerfWatch(totalMs);
  return { totalMs: totalMs + hitstopMs, nodes: nodes.length, dom: layer.querySelectorAll('*').length, particles: fx.maxParticles };
}
