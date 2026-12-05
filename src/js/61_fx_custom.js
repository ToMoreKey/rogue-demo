// ===== R1b-2: キャラ専用スキル22個の個別エフェクト（Q3方式：スキルごとに固有モチーフ） =====
// 各関数は spec.nodes ちょうどのノードを追加する（ティア単調性テストが要素数を使う）。バフ系は既存の強化リングのまま。
const FX_CUSTOM = (() => {
  const SW = (x1, y1, x2, y2, cls) => `<svg viewBox="0 0 100 100" class="fx-svg"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="fx-slash-line ${cls}"/></svg>`;
  const SP = (path, cls) => `<svg viewBox="0 0 100 100" class="fx-svg"><path d="${path}" fill="none" class="fx-slash-line ${cls}"/></svg>`;
  // c = { id, add, box, dur, spec, hit }
  const slash = (c, svg, sz, rot, off, dl) => c.add(`fx-slash fx-side-enemy sig-${c.id}`, svg, c.box(sz, `--fx-rot:${rot}deg;--fx-off:${off}px;animation-delay:${Math.round(c.dur * dl)}ms`));
  const orb = (c, el, dx, dy) => c.add(`fx-magic-orb fx-side-enemy fx-elem-${el}`, '', `--dx:${dx}px;--dy:${dy}px`);
  const spark = (c, dx, dy, col) => c.add('fx-ult-spark fx-side-enemy', '', `--dx:${dx}px;--dy:${dy}px` + (col ? `;background:${col[0]};box-shadow:0 0 12px 3px ${col[1]}` : ''));
  const ring = (c, sz, col, dl, bw) => c.add(`fx-a-ring fx-side-enemy`, '', c.box(sz, `border-radius:50%;border:${bw || 3}px solid ${col};box-shadow:0 0 14px ${col};animation-delay:${Math.round(c.dur * (dl || 0))}ms`));
  const bg = (c, st) => c.add(`fx-ult-bg fx-ult-${st} sig-${c.id}`, '');
  const pillar = (c, w, h, grad, glow, ox, dl) => c.add('fx-a-pillar fx-side-enemy', '', `width:${w}px;height:${h}px;--ox:${ox || 0}px;background:${grad};border-radius:${Math.round(w / 2)}px;filter:drop-shadow(0 0 12px ${glow});animation-delay:${Math.round(c.dur * (dl || 0))}ms`);
  const drop = (c, svg, w, h, sx, sy, ex, ey, rot, dl) => c.add('fx-a-drop fx-side-enemy', svg, `width:${w}px;height:${h}px;--sx:${sx}px;--sy:${sy}px;--ex:${ex}px;--ey:${ey}px;--rot:${rot || 0}deg;animation-delay:${Math.round(c.dur * (dl || 0))}ms`);
  const pop = (c, svg, w, h, ox, oy, rot, dl, side) => c.add(`fx-a-pop fx-side-${side || 'enemy'}`, svg, `width:${w}px;height:${h}px;--ox:${ox || 0}px;--oy:${oy || 0}px;--rot:${rot || 0}deg;animation-delay:${Math.round(c.dur * (dl || 0))}ms`);
  const star = (col, glow) => `<svg viewBox="0 0 40 40" class="fx-svg"><polygon points="20,2 25,15 38,15 28,24 32,38 20,29 8,38 12,24 2,15 15,15" fill="${col}" filter="drop-shadow(0 0 6px ${glow})"/></svg>`;
  const sword = (a, b) => `<svg viewBox="0 0 40 100" class="fx-svg"><polygon points="20,96 12,32 20,10 28,32" fill="${a}" stroke="${b}" stroke-width="2"/><rect x="6" y="28" width="28" height="5" rx="2" fill="${b}"/><rect x="17" y="6" width="6" height="22" fill="${b}"/></svg>`;
  const lance = `<svg viewBox="0 0 30 120" class="fx-svg"><polygon points="15,118 8,30 15,2 22,30" fill="#fffef0" stroke="#ffe27a" stroke-width="2" filter="drop-shadow(0 0 8px #ffe27a)"/><rect x="11" y="26" width="8" height="6" fill="#ffd45a"/></svg>`;
  const wing = (flip) => `<svg viewBox="0 0 80 100" class="fx-svg" style="${flip ? 'transform:scaleX(-1)' : ''}"><path d="M76,50 Q40,0 4,18 Q30,30 14,44 Q38,46 24,62 Q50,60 40,80 Q70,76 76,50 Z" fill="#fffef2" stroke="#ffe27a" stroke-width="2" filter="drop-shadow(0 0 10px #fff3b8)"/></svg>`;
  const mask = `<svg viewBox="0 0 40 50" class="fx-svg"><path d="M4,8 Q20,0 36,8 Q38,34 20,48 Q2,34 4,8 Z" fill="#f4f0ff" stroke="#b56bff" stroke-width="2" filter="drop-shadow(0 0 6px #b56bff)"/><ellipse cx="13" cy="20" rx="4" ry="2.5" fill="#2a1a44"/><ellipse cx="27" cy="20" rx="4" ry="2.5" fill="#2a1a44"/><path d="M12,34 Q20,40 28,34" stroke="#2a1a44" stroke-width="2" fill="none"/></svg>`;
  const card = `<svg viewBox="0 0 40 56" class="fx-svg"><rect x="3" y="3" width="34" height="50" rx="5" fill="#fffdf4" stroke="#e8c23a" stroke-width="2" filter="drop-shadow(0 0 6px #ffd45a)"/><path d="M20,36 L12,24 Q12,16 20,22 Q28,16 28,24 Z" fill="#e0334a"/></svg>`;
  const coin = `<svg viewBox="0 0 30 30" class="fx-svg"><circle cx="15" cy="15" r="12" fill="#ffd45a" stroke="#c98a00" stroke-width="2" filter="drop-shadow(0 0 6px #ffbf3d)"/><circle cx="15" cy="15" r="7" fill="none" stroke="#fff2b0" stroke-width="2"/></svg>`;
  const ember = (c, dx, dy) => orb(c, 'fire', dx, dy);
  const FIRE = 'radial-gradient(circle at 35% 35%,#fff6c0,#ff7b2e 55%,#c82800)';

  return {
    // ---- クロエ（怪盗）----
    rush: (c) => { // 疾走：横一直線の風の疾走線3本（残像）
      for (let i = 0; i < 3; i++) slash(c, SW(0, 50, 100, 50, i ? 'thin' : 'wind'), 100, 0, (i - 1) * 16, 0.16 * i);
    },
    phantomSlash: (c) => { // 幻影斬：闇色の斬撃と、ずれて遅れる幻影
      slash(c, SW(14, 84, 86, 16, 'dark'), c.spec.span, -26, -6, 0);
      slash(c, SW(14, 84, 86, 16, 'thin'), c.spec.span, -26, 14, 0.18);
      slash(c, SW(14, 16, 86, 84, 'dark'), c.spec.span, 26, 6, 0.3);
      slash(c, SW(14, 16, 86, 84, 'thin'), c.spec.span, 26, -14, 0.46);
      orb(c, 'dark', 0, -30);
    },
    shadowPierce: (c) => { // 影穿ち：一直線の黒い刺突と収束する影
      c.add('fx-a-pop fx-side-enemy sig-shadowPierce', SW(0, 50, 100, 50, 'dark'), c.box(c.spec.span + 28, '--ox:-10px;--oy:0px'));
      slash(c, SW(6, 20, 94, 50, 'thin'), c.spec.span, 0, 0, 0.1);
      slash(c, SW(6, 80, 94, 50, 'thin'), c.spec.span, 0, 0, 0.18);
      ring(c, 96, '#b56bff', 0.2, 2.5);
      orb(c, 'dark', -44, -10); orb(c, 'dark', -44, 12);
    },
    bladeDance: (c) => { // 剣舞：回転する風の円弧4つ＋旋風リング
      for (let i = 0; i < 4; i++) c.add('fx-a-spin fx-side-enemy sig-bladeDance', SP('M50,8 A42,42 0 0 1 92,50', 'wind'), c.box(c.spec.span, `--rot:${(i % 2 ? -1 : 1) * 200}deg;animation-delay:${Math.round(c.dur * 0.12 * i)}ms;transform-origin:50% 50%`));
      ring(c, 120, '#8fe8c8', 0.1);
      orb(c, 'ice', 0, -50);
    },
    grandHeist: (c) => { // 大強奪：金の斬撃と降り注ぐ金貨
      slash(c, SW(10, 90, 90, 10, 'heavy'), c.spec.span, 0, 0, 0);
      const xs = [-34, -12, 14, 36];
      for (let i = 0; i < 4; i++) drop(c, coin, 30, 30, xs[i], -62, xs[i] * 0.6, 24, 0, 0.1 * i + 0.1);
      ring(c, 120, '#ffd45a', 0.2);
      spark(c, -50, -30); spark(c, 50, 24);
    },
    thousandCuts: (c) => { // 千の斬撃：赤い背景＋無数の細い斬撃が連打
      bg(c, 'crimson');
      for (let i = 0; i < 5; i++) slash(c, SW(8, 92, 92, 8, 'thin'), 150, ((i * 41) % 120) - 60, ((i * 23) % 40) - 20, 0.07 * i);
      spark(c, 0, -40, ['#fff', '#ff3a55']);
    },
    trumpCard: (c) => { // 切り札：4枚のカードが扇状に降り注ぐ
      bg(c, 'heal');
      const xs = [-54, -18, 18, 54], rs = [-24, -8, 8, 24];
      for (let i = 0; i < 4; i++) drop(c, card, 40, 56, xs[i], -80, xs[i] * 0.45, 4, rs[i], 0.12 * i);
      ring(c, 130, '#e0334a', 0.5, 4);
      spark(c, -56, -30); spark(c, 56, -30); spark(c, 0, 50);
    },
    nightParade: (c) => { // 夜行：影の行列が駆け抜け、月と斬撃
      bg(c, 'dark');
      const sil = `<svg viewBox="0 0 30 70" class="fx-svg"><ellipse cx="15" cy="12" rx="9" ry="10" fill="#1a0c2c"/><path d="M4,68 Q6,28 15,24 Q24,28 26,68 Z" fill="#1a0c2c" stroke="#b56bff" stroke-width="1.5"/></svg>`;
      for (let i = 0; i < 5; i++) pop(c, sil, 34, 76, -78 + i * 38, (i % 2) * 8, 0, 0.1 * i);
      slash(c, SW(6, 94, 94, 6, 'dark'), 170, -20, 0, 0.5);
      slash(c, SW(6, 6, 94, 94, 'dark'), 170, 20, 0, 0.6);
      slash(c, SW(0, 50, 100, 50, 'thin'), 190, 0, 0, 0.7);
      ring(c, 110, '#e8dcff', 0.3, 4);
    },
    thousandMask: (c) => { // 千の仮面：仮面が円状に現れ、赤い斬撃で砕ける
      bg(c, 'dark');
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; pop(c, mask, 40, 50, Math.round(Math.cos(a) * 64), Math.round(Math.sin(a) * 52), 0, 0.06 * i); }
      slash(c, SW(8, 92, 92, 8, 'crimson'), 200, -30, 0, 0.45);
      slash(c, SW(8, 8, 92, 92, 'crimson'), 200, 30, 0, 0.55);
      ring(c, 190, '#b56bff', 0.4, 4);
      spark(c, 0, 0, ['#fff', '#b56bff']);
    },
    nightSky: (c) => { // 夜空：月と流星群と交差する流れ星の斬撃
      bg(c, 'dark');
      c.add('fx-a-pop fx-side-enemy', `<svg viewBox="0 0 60 60" class="fx-svg"><circle cx="30" cy="30" r="22" fill="#fff6d0" filter="drop-shadow(0 0 14px #fff6d0)"/><circle cx="38" cy="26" r="20" fill="#120a24"/></svg>`, 'width:70px;height:70px;--ox:36px;--oy:-60px');
      for (let i = 0; i < 6; i++) drop(c, star('#fff3b8', '#ffd45a'), 22, 22, -80 + i * 32, -90, -60 + i * 28, 30, 30, 0.08 * i);
      slash(c, SW(6, 20, 94, 80, 'wind'), 230, 0, 0, 0.5);
      slash(c, SW(94, 20, 6, 80, 'wind'), 230, 0, 0, 0.58);
      ring(c, 200, '#b56bff', 0.45, 4);
      spark(c, 0, -60); spark(c, 0, 60);
    },
    // ---- ステラ（剣）----
    swordGod: (c) => { // 剣神の一閃：巨大な聖剣が天から落ち、無数の剣が降る
      bg(c, 'crimson');
      drop(c, sword('#fffbe0', '#ffd45a'), 84, 210, 0, -150, 0, 0, 0, 0.05);
      const xs = [-80, -48, 48, 80, 0];
      for (let i = 0; i < 5; i++) drop(c, sword('#fffbe0', '#ffd45a'), 30, 76, xs[i], -90, xs[i] * 0.7, 8, (i - 2) * 6, 0.25 + 0.06 * i);
      ring(c, 150, '#fff3b8', 0.55, 4); ring(c, 210, '#ffd45a', 0.65, 3);
      spark(c, -70, -34); spark(c, 70, -34); spark(c, 0, 66);
    },
    // ---- ルビィ（魔法）----
    arcaneMiracle: (c) => { // 大魔導の奇跡：魔法陣が回転し、光柱が立ち上る
      const circle = `<svg viewBox="0 0 140 140" class="fx-svg"><circle cx="70" cy="70" r="62" fill="none" stroke="#c9b8ff" stroke-width="3"/><polygon points="70,10 122,100 18,100" fill="none" stroke="#9b7aff" stroke-width="2.5"/><polygon points="70,130 18,40 122,40" fill="none" stroke="#9b7aff" stroke-width="2.5"/></svg>`;
      c.add('fx-a-spin fx-side-enemy sig-arcaneMiracle', circle, c.box(c.spec.span, '--rot:240deg'));
      pillar(c, 54, 150, 'linear-gradient(180deg,rgba(220,200,255,.1),rgba(170,130,255,.85),rgba(240,230,255,.2))', '#9b7aff', 0, 0.12);
      ring(c, 150, '#c9b8ff', 0.2); ring(c, 100, '#fff', 0.3, 2);
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; orb(c, 'default', Math.round(Math.cos(a) * 52), Math.round(Math.sin(a) * 52)); }
    },
    starDust: (c) => { // 星屑：降り注ぐ星の粒
      bg(c, 'dark');
      for (let i = 0; i < 6; i++) drop(c, star('#e9dcff', '#b56bff'), 20, 20, -70 + i * 28, -96, -50 + i * 20, 20 + (i % 2) * 8, 0, 0.07 * i);
      pop(c, star('#fff6d0', '#ffd45a'), 70, 70, 0, 0, 0, 0.45);
      ring(c, 150, '#b56bff', 0.4);
    },
    skyMeteorite: (c) => { // 蒼穹の流星群：斜めに落ちる燃える隕石3つと衝突の輪
      bg(c, 'fire');
      const sx = [-110, -90, -70], sy = [-100, -110, -90], ex = [-18, 22, 0];
      for (let i = 0; i < 3; i++) c.add('fx-a-drop fx-side-enemy', '', `width:${40 - i * 4}px;height:${40 - i * 4}px;border-radius:50%;background:${FIRE};box-shadow:0 0 18px 4px #ff6a1a;--sx:${sx[i]}px;--sy:${sy[i]}px;--ex:${ex[i]}px;--ey:${i * 10 - 10}px;animation-delay:${Math.round(c.dur * 0.14 * i)}ms`);
      pillar(c, 60, 120, 'linear-gradient(180deg,rgba(255,200,80,.1),rgba(255,110,30,.85),rgba(255,230,160,.2))', '#ff4500', 0, 0.45);
      ring(c, 140, '#ff9a2e', 0.4, 4); ring(c, 200, '#ff5a1a', 0.55, 3);
      ember(c, -56, -34); ember(c, 58, -30); ember(c, -50, 40); ember(c, 52, 42);
    },
    endMagic: (c) => { // 終焉の大魔法：黒い球体が全てを吸い込み、収束後に爆ぜる
      bg(c, 'dark');
      c.add('fx-a-conv fx-side-enemy sig-endMagic', '', 'width:90px;height:90px;border-radius:50%;background:radial-gradient(circle,#000 35%,#6a2bd8 70%,transparent);--sx:0px;--sy:0px');
      ring(c, 220, '#b56bff', 0.05, 3); ring(c, 160, '#7a3bd8', 0.2, 3);
      const pts = [[-90, -40], [90, -40], [-70, 50], [70, 50]];
      for (let i = 0; i < 4; i++) c.add('fx-a-conv fx-side-enemy', '', `width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 0 12px 3px #b56bff;--sx:${pts[i][0]}px;--sy:${pts[i][1]}px`);
      ring(c, 250, '#fff', 0.6, 4);
      spark(c, -80, 0); spark(c, 80, 0); spark(c, 0, -60);
    },
    // ---- シリア（聖）----
    holyBolt: (c) => { // 聖光弾：細い光の筋が真上から敵を撃つ
      pillar(c, 22, 100, 'linear-gradient(180deg,rgba(255,255,230,.1),rgba(255,248,180,.95),rgba(255,255,255,.2))', '#fff3b8', 0, 0);
      ring(c, 70, '#fff3b8', 0.15, 2.5);
      orb(c, 'holy', -26, -20); orb(c, 'holy', 26, 20);
    },
    judgment: (c) => { // 聖裁：光柱と、浮かぶ十字
      pillar(c, 50, 120, 'linear-gradient(180deg,rgba(255,255,230,.1),rgba(255,240,150,.9),rgba(255,255,255,.2))', '#ffd45a', 0, 0);
      pop(c, `<svg viewBox="0 0 60 80" class="fx-svg"><rect x="24" y="4" width="12" height="72" rx="3" fill="#fffef0" stroke="#ffe27a" stroke-width="2"/><rect x="6" y="22" width="48" height="12" rx="3" fill="#fffef0" stroke="#ffe27a" stroke-width="2"/></svg>`, 60, 80, 0, -6, 0, 0.1);
      ring(c, 100, '#fff3b8', 0.25);
      orb(c, 'holy', -34, -20); orb(c, 'holy', 34, -20); orb(c, 'holy', 0, 38);
    },
    holyNova: (c) => { // 聖なる爆光：三重の光輪が広がる
      c.add('fx-a-pop fx-side-enemy sig-holyNova', '', c.box(64, 'border-radius:50%;background:radial-gradient(circle,#fff,rgba(255,240,170,.6) 55%,transparent 72%);--ox:0px;--oy:0px'));
      ring(c, 70, '#fffef0', 0, 3); ring(c, 100, '#fff3b8', 0.1, 3); ring(c, 130, '#ffe27a', 0.2, 2.5);
      orb(c, 'holy', -50, -30); orb(c, 'holy', 50, -30); orb(c, 'holy', 0, 56);
    },
    angelMiracle: (c) => { // 天使の奇跡：光輪と大きな翼、舞い落ちる羽根
      pop(c, wing(true), 84, 104, -50, -4, 0, 0.05); pop(c, wing(false), 84, 104, 50, -4, 0, 0.05);
      ring(c, 70, '#fff3b8', 0.1, 4);
      pillar(c, 46, 140, 'linear-gradient(180deg,rgba(255,255,240,.1),rgba(255,248,190,.85),rgba(255,255,255,.2))', '#fff3b8', 0, 0.15);
      for (let i = 0; i < 3; i++) drop(c, `<svg viewBox="0 0 20 40" class="fx-svg"><path d="M10,2 Q18,20 10,38 Q2,20 10,2 Z" fill="#fff" stroke="#ffe27a"/></svg>`, 12, 26, -40 + i * 40, -70, -50 + i * 50, 30, 20 - i * 20, 0.1 * i + 0.2);
      orb(c, 'holy', -60, -34); orb(c, 'holy', 60, -34);
    },
    divineWrath: (c) => { // 神罰：三本の裁きの雷と神々しい閃光
      bg(c, 'holy');
      const bolt = `<svg viewBox="0 0 60 120" class="fx-svg"><polyline points="34,2 14,52 38,56 12,116" fill="none" stroke="#fffef0" stroke-width="6" stroke-linejoin="round" filter="drop-shadow(0 0 10px #ffd45a)"/></svg>`;
      const xs = [-34, 0, 34];
      for (let i = 0; i < 3; i++) pop(c, bolt, 60, 130, xs[i], -6, 0, 0.1 * i);
      pop(c, `<svg viewBox="0 0 80 80" class="fx-svg"><polygon points="40,2 48,32 78,40 48,48 40,78 32,48 2,40 32,32" fill="#fffef0" filter="drop-shadow(0 0 12px #ffd45a)"/></svg>`, 110, 110, 0, 0, 45, 0.3);
      ring(c, 150, '#ffd45a', 0.3, 4); ring(c, 190, '#fff3b8', 0.45, 3);
      orb(c, 'holy', -60, -40); orb(c, 'holy', 60, -40); orb(c, 'holy', -60, 40); orb(c, 'holy', 60, 40);
    },
    celestialLance: (c) => { // 蒼穹の聖槍：巨大な聖槍が天から貫く
      bg(c, 'holy');
      drop(c, lance, 44, 220, 0, -170, 0, 0, 0, 0.05);
      drop(c, lance, 26, 130, -52, -120, -42, 4, -8, 0.22); drop(c, lance, 26, 130, 52, -120, 42, 4, 8, 0.3);
      ring(c, 160, '#ffe27a', 0.5, 4);
      spark(c, -60, -30); spark(c, 60, -30); spark(c, -40, 50); spark(c, 40, 50);
    },
    heavenStars: (c) => { // 天の星々：聖なる星が一面に降る
      bg(c, 'holy');
      for (let i = 0; i < 7; i++) drop(c, star('#fffef0', '#ffd45a'), 26, 26, -90 + i * 30, -100, -80 + i * 26, 24 - (i % 3) * 14, 0, 0.07 * i);
      ring(c, 200, '#ffe27a', 0.5, 4);
      spark(c, -70, 0); spark(c, 70, 0);
    },

    // ---- M1 ダイン（重戦士）----
    shieldBash: (c) => { // 盾打ち：重い一撃と衝撃の輪
      slash(c, SW(10, 50, 90, 50, 'heavy'), c.spec.span, 0, 0, 0);
      ring(c, 72, '#cfe6ff', 0.12, 3);
      spark(c, -32, -20);
    },
    ironSmash: (c) => { // 鉄槌：真上からの振り下ろしと火花
      slash(c, SW(24, 8, 76, 92, 'heavy'), c.spec.span, -8, 0, 0);
      ring(c, 92, '#ffd45a', 0.28, 3);
      spark(c, -40, 30); spark(c, 40, 30); spark(c, 0, 52);
    },
    counterSmash: (c) => { // 反撃の鉄槌：交差する二連の鉄槌
      slash(c, SW(14, 16, 86, 84, 'heavy'), c.spec.span, 0, 0, 0);
      slash(c, SW(86, 16, 14, 84, 'heavy'), c.spec.span, 0, 0, 0.22);
      ring(c, 100, '#ffe9a0', 0.4, 3);
      spark(c, -44, 20); spark(c, 44, 20);
    },
    crushBlow: (c) => { // 粉砕：大きな一撃と二重の衝撃波
      slash(c, SW(8, 10, 92, 90, 'heavy'), c.spec.span, -4, 0, 0);
      ring(c, 96, '#ffd45a', 0.3, 4); ring(c, 138, '#e0a84a', 0.42, 3);
      spark(c, -50, 36); spark(c, 50, 36); spark(c, 0, -46);
    },
    earthBreaker: (c) => { // 大地砕き：垂直の一撃と、地面に広がる衝撃
      slash(c, SW(50, 0, 50, 100, 'heavy'), c.spec.span, 0, 0, 0);
      ring(c, 130, '#c8a060', 0.32, 4); ring(c, 184, '#a07a40', 0.46, 3);
      spark(c, -56, 40); spark(c, 56, 40); spark(c, 0, 58);
    },
    giantCrush: (c) => { // 巨人の鉄槌：赤い背景に二連の巨大な鉄槌
      bg(c, 'crimson');
      slash(c, SW(10, 8, 90, 92, 'heavy'), c.spec.span, -10, 0, 0.1);
      slash(c, SW(90, 8, 10, 92, 'heavy'), c.spec.span, 10, 0, 0.3);
      ring(c, 150, '#ff6a3a', 0.45, 4);
      spark(c, -56, 30); spark(c, 56, 30); spark(c, 0, 60);
    },
    sacrificeStrike: (c) => { // 捨て身の一撃：赤い軌跡と散る血飛沫
      slash(c, SW(12, 14, 88, 86, 'heavy'), c.spec.span, 0, 0, 0);
      ring(c, 88, '#ff6a5a', 0.26, 3);
      spark(c, -36, 24); spark(c, 36, 24); spark(c, 0, -40);
    },
    lastStandHammer: (c) => { // 背水の槌：低い位置からの振り上げと二重の衝撃
      slash(c, SW(20, 92, 80, 8, 'heavy'), c.spec.span, 6, 0, 0);
      ring(c, 104, '#ff8a4a', 0.3, 4); ring(c, 148, '#c0402a', 0.44, 3);
      spark(c, -48, 40); spark(c, 48, 40); spark(c, 0, -50);
    },
    unyieldingHammer: (c) => { // 不屈の槌：打ち下ろしと地を這う黄金の輪
      slash(c, SW(50, 2, 50, 98, 'heavy'), c.spec.span, 0, 0, 0);
      slash(c, SW(30, 10, 70, 90, 'heavy'), c.spec.span, -6, 0, 0.18);
      ring(c, 112, '#ffd45a', 0.3, 4); ring(c, 160, '#e8b04a', 0.44, 3);
      spark(c, -52, 44); spark(c, 52, 44);
    },
    martyrBlow: (c) => { // 殉教の一閃：暗赤の背景に血の十字
      bg(c, 'crimson');
      slash(c, SW(8, 8, 92, 92, 'heavy'), c.spec.span, 0, 0, 0.08);
      slash(c, SW(92, 8, 8, 92, 'heavy'), c.spec.span, 0, 0, 0.26);
      ring(c, 140, '#ff4a4a', 0.42, 4);
      spark(c, -54, 28); spark(c, 54, 28); spark(c, 0, -56);
    },
    guardianMiracle: (c) => { // 守護の奇跡：金の連撃と光の輪
      slash(c, SW(12, 88, 88, 12, 'heavy'), c.spec.span, 0, 0, 0);
      slash(c, SW(12, 12, 88, 88, 'heavy'), c.spec.span, 0, 0, 0.14);
      slash(c, SW(0, 50, 100, 50, 'thin'), c.spec.span, 0, 0, 0.28);
      ring(c, 110, '#ffe9a0', 0.3, 4); ring(c, 150, '#ffd45a', 0.42, 3);
      spark(c, -56, -30); spark(c, 56, -30); spark(c, 0, 56);
    },
    shieldStorm: (c) => { // 盾星乱舞：盾が星のように飛び交う
      bg(c, 'crimson');
      for (let i = 0; i < 4; i++) slash(c, SW(8, 92, 92, 8, 'heavy'), c.spec.span * 0.85, -60 + i * 40, ((i * 17) % 30) - 15, 0.09 * i);
      ring(c, 140, '#ffd45a', 0.5, 4); ring(c, 190, '#ff8a4a', 0.6, 3);
      spark(c, -64, 0); spark(c, 64, 0);
    },
    titanFall: (c) => { // 巨神の鉄槌：天から落ちる六連の鉄槌
      bg(c, 'crimson');
      for (let i = 0; i < 4; i++) slash(c, SW(50, 0, 50, 100, 'heavy'), c.spec.span * 0.8, -20 + i * 14, -54 + i * 36, 0.1 * i);
      ring(c, 120, '#ff6a3a', 0.45, 4); ring(c, 170, '#ffd45a', 0.55, 3); ring(c, 220, '#fff3b8', 0.65, 3);
      spark(c, -70, 36); spark(c, 70, 36);
    },
    guardianGod: (c) => { // 守護神の一撃：光柱と巨大な十字の斬撃
      bg(c, 'holy');
      pillar(c, 70, 150, 'linear-gradient(180deg,rgba(255,250,210,.1),rgba(255,230,140,.9),rgba(255,255,255,.2))', '#ffd45a', 0, 0.1);
      slash(c, SW(6, 94, 94, 6, 'heavy'), c.spec.span, 0, 0, 0.4);
      slash(c, SW(6, 6, 94, 94, 'heavy'), c.spec.span, 0, 0, 0.5);
      ring(c, 150, '#fff3b8', 0.5, 4); ring(c, 200, '#ffd45a', 0.62, 3); ring(c, 240, '#fff', 0.72, 3);
      spark(c, -70, -30); spark(c, 70, -30); spark(c, 0, 66);
    },
    // ---- M1 リオ（弓使い）----
    aimShot: (c) => { // 狙い撃ち：一直線の矢
      slash(c, SW(0, 50, 100, 50, 'wind'), c.spec.span + 30, 0, 0, 0);
      spark(c, -40, 0, ['#fff', '#8fe8c8']);
      ring(c, 56, '#8fe8c8', 0.2, 2);
    },
    tripleShot: (c) => { // 三連射：三本の矢が少しずつずれて飛ぶ
      slash(c, SW(0, 50, 100, 50, 'wind'), c.spec.span, 0, -14, 0);
      slash(c, SW(0, 50, 100, 50, 'wind'), c.spec.span, 0, 0, 0.1);
      slash(c, SW(0, 50, 100, 50, 'wind'), c.spec.span, 0, 14, 0.2);
    },
    rapidFire: (c) => { // 速射：細い矢の連続
      for (let i = 0; i < 5; i++) slash(c, SW(0, 50, 100, 50, i % 2 ? 'thin' : 'wind'), c.spec.span, (i % 2) ? 4 : -4, (i - 2) * 12, 0.08 * i);
    },
    rainArrows: (c) => { // 矢の雨：上から降り注ぐ矢
      bg(c, 'heal');
      const arrow = `<svg viewBox="0 0 16 70" class="fx-svg"><line x1="8" y1="2" x2="8" y2="62" stroke="#e8fff0" stroke-width="3"/><polygon points="8,68 2,54 14,54" fill="#8fe8c8"/></svg>`;
      const xs = [-44, -14, 16, 44];
      for (let i = 0; i < 3; i++) drop(c, arrow, 14, 60, xs[i], -96, xs[i] * 0.5, 14, 8, 0.1 * i);
      ring(c, 110, '#8fe8c8', 0.45, 3);
    },
    piercingShot: (c) => { // 貫通の矢：太い矢と、それに沿う二筋の細い線
      slash(c, SW(0, 50, 100, 50, 'wind'), c.spec.span + 28, 0, 0, 0);
      slash(c, SW(0, 42, 100, 58, 'thin'), c.spec.span, 0, 0, 0.1);
      slash(c, SW(0, 58, 100, 42, 'thin'), c.spec.span, 0, 0, 0.16);
      ring(c, 96, '#8fe8c8', 0.28, 2.5);
      spark(c, -44, -8); spark(c, 44, 8);
    },
    sniperShot: (c) => { // 狙撃：照準の十字と、一矢
      slash(c, SW(0, 50, 100, 50, 'wind'), c.spec.span + 40, 0, 0, 0.3);
      ring(c, 84, '#fff', 0, 2.5); ring(c, 46, '#ff5a5a', 0.1, 2.5);
      slash(c, SW(50, 0, 50, 100, 'thin'), 90, 0, 0, 0);
      slash(c, SW(0, 50, 100, 50, 'thin'), 90, 0, 0, 0.05);
      spark(c, 0, 0, ['#fff', '#ff5a5a']);
    },
    windArrow: (c) => { // 天穹の一矢：風をまとう長い矢
      bg(c, 'heal');
      slash(c, SW(0, 50, 100, 50, 'wind'), c.spec.span + 60, -6, 0, 0.2);
      ring(c, 110, '#8fe8c8', 0.45, 3); ring(c, 160, '#c8fff0', 0.55, 3);
      spark(c, -60, 0); spark(c, 60, 0); spark(c, 0, -50);
    },
    barrage: (c) => { // 一斉掃射：矢の弾幕
      bg(c, 'heal');
      for (let i = 0; i < 4; i++) slash(c, SW(0, 50, 100, 50, 'thin'), c.spec.span, ((i * 29) % 40) - 20, ((i * 19) % 50) - 25, 0.07 * i);
      ring(c, 130, '#8fe8c8', 0.5, 3);
      spark(c, -56, 20);
    },
    phantomVolley: (c) => { // 幻影の連射：ずれて重なる幻の矢
      for (let i = 0; i < 4; i++) slash(c, SW(0, 50, 100, 50, i % 2 ? 'thin' : 'dark'), c.spec.span, (i - 1.5) * 10, (i - 1.5) * 16, 0.1 * i);
      ring(c, 120, '#b8a0ff', 0.4, 3); ring(c, 160, '#8fe8c8', 0.5, 2.5);
      orb(c, 'dark', -50, -20); orb(c, 'ice', 50, 20);
    },
    arrowMiracle: (c) => { // 矢の奇跡：扇状に放たれる光の矢
      for (let i = 0; i < 4; i++) slash(c, SW(0, 50, 100, 50, i % 2 ? 'wind' : 'heavy'), c.spec.span + 10, -30 + i * 20, 0, 0.09 * i);
      ring(c, 120, '#fff3b8', 0.4, 3); ring(c, 170, '#8fe8c8', 0.52, 3);
      spark(c, -60, -20); spark(c, 60, -20);
    },
    meteorArrow: (c) => { // 流星の矢：斜めに降る燃える矢
      bg(c, 'fire');
      const sx = [-100, -80, -60], ex = [-20, 10, 30];
      for (let i = 0; i < 3; i++) drop(c, `<svg viewBox="0 0 16 70" class="fx-svg"><line x1="8" y1="2" x2="8" y2="62" stroke="#ffd080" stroke-width="3"/><polygon points="8,68 2,54 14,54" fill="#ff7b2e"/></svg>`, 16, 64, sx[i], -100, ex[i], i * 8 - 8, -22, 0.1 * i);
      ring(c, 130, '#ff9a2e', 0.5, 4);
      spark(c, -50, 30); spark(c, 50, 30);
    },
    finishingArrow: (c) => { // 仕留めの矢：印に吸い込まれる一矢
      ring(c, 90, '#7fe0a0', 0, 2.5); ring(c, 50, '#ff5a5a', 0.1, 2.5);
      slash(c, SW(0, 50, 100, 50, 'wind'), c.spec.span + 30, 0, 0, 0.3);
      slash(c, SW(50, 0, 50, 100, 'thin'), 90, 0, 0, 0.05);
      spark(c, 0, 0, ['#fff', '#7fe0a0']); spark(c, 30, -20);
    },
    curtainArrow: (c) => { // 終幕の矢：緑の背景に降り注ぐ矢
      bg(c, 'heal');
      for (let i = 0; i < 4; i++) slash(c, SW(20 + i * 20, 0, 50, 100, 'wind'), c.spec.span * 0.8, -60 + i * 40, 0, 0.08 * i);
      ring(c, 140, '#7fe0a0', 0.5, 4);
      spark(c, -60, 20); spark(c, 60, 20); spark(c, 0, -50);
    },
    fightSlash: (c) => { // 闘気斬：燃える闘気をまとった斜め斬り
      slash(c, SW(14, 12, 86, 88, 'heavy'), c.spec.span, 0, 0, 0);
      ring(c, 90, '#ffb060', 0.2, 3); ring(c, 130, '#ff8a3a', 0.34, 3);
      spark(c, -46, 34); spark(c, 46, 34); spark(c, 0, -44);
    },
    overflowMana: (c) => { // 溢れる魔力：満ちた魔力の奔流
      slash(c, SW(0, 50, 100, 50, 'wind'), c.spec.span, 0, 0, 0);
      ring(c, 90, '#8fc4ff', 0.2, 3); ring(c, 130, '#c0e0ff', 0.34, 3);
      spark(c, -52, 30); spark(c, 52, 30); spark(c, 0, -48);
    },
    graceJudgment: (c) => { // 加護の裁き：光の柱の斬撃
      slash(c, SW(50, 0, 50, 100, 'heavy'), c.spec.span, 0, 0, 0);
      ring(c, 90, '#fff3b8', 0.2, 3); ring(c, 130, '#ffe27a', 0.34, 3);
      spark(c, -40, 40); spark(c, 40, 40); spark(c, 0, -52);
    },
    sneakAttack: (c) => { // 不意打ち：背後からの二筋の影
      slash(c, SW(86, 14, 14, 86, 'dark'), c.spec.span, 0, 0, 0);
      ring(c, 90, '#b56bff', 0.2, 3); ring(c, 130, '#6a3aa8', 0.34, 3);
      spark(c, -44, 30); spark(c, 44, 30); spark(c, 0, -40);
    },
    assassinFlash: (c) => { // 暗殺の一閃：赤い背景に閃く十字
      bg(c, 'crimson');
      slash(c, SW(10, 10, 90, 90, 'heavy'), c.spec.span, 0, 0, 0.1);
      slash(c, SW(90, 10, 10, 90, 'heavy'), c.spec.span, 0, 0, 0.28);
      ring(c, 140, '#ff4a6a', 0.42, 4);
      spark(c, -50, 26); spark(c, 50, 26); spark(c, 0, -52);
    },
    conquerorSlash: (c) => { // 覇王断：金色の斬撃が連なる
      bg(c, 'crimson');
      for (let i = 0; i < 5; i++) slash(c, SW(20, 0, 80, 100, 'heavy'), c.spec.span * 0.85, -40 + i * 20, ((i * 17) % 40) - 20, 0.07 * i);
      ring(c, 150, '#ffb060', 0.55, 4);
      spark(c, -62, 14); spark(c, 62, -12);
    },
    mageSummit: (c) => { // 魔導の頂：魔力の火柱が降り注ぐ
      bg(c, 'dark');
      for (let i = 0; i < 5; i++) slash(c, SW(24, 0, 76, 100, 'wind'), c.spec.span * 0.85, -48 + i * 24, ((i * 17) % 40) - 20, 0.07 * i);
      ring(c, 150, '#8a7af0', 0.55, 4);
      spark(c, -62, 14); spark(c, 62, -12);
    },
    heavenFavor: (c) => { // 天恵の裁き：天から降る光の刃
      bg(c, 'heal');
      for (let i = 0; i < 5; i++) slash(c, SW(16, 0, 84, 100, 'heavy'), c.spec.span * 0.85, -32 + i * 16, ((i * 17) % 40) - 20, 0.07 * i);
      ring(c, 150, '#fff3b8', 0.55, 4);
      spark(c, -62, 14); spark(c, 62, -12);
    },
    absoluteShade: (c) => { // 絶影：影の刃が幾重にも走る
      bg(c, 'dark');
      for (let i = 0; i < 5; i++) slash(c, SW(28, 0, 72, 100, 'thin'), c.spec.span * 0.85, -56 + i * 28, ((i * 17) % 40) - 20, 0.07 * i);
      ring(c, 150, '#b56bff', 0.55, 4);
      spark(c, -62, 14); spark(c, 62, -12);
    },
    stormOfArrows: (c) => { // 矢の嵐：渦を巻く矢
      bg(c, 'heal');
      for (let i = 0; i < 5; i++) slash(c, SW(0, 50, 100, 50, 'wind'), c.spec.span * 0.8, -72 + i * 36, ((i * 23) % 44) - 22, 0.07 * i);
      ring(c, 150, '#8fe8c8', 0.55, 4);
      spark(c, -64, 10); spark(c, 64, -10);
    },
    starShower: (c) => { // 星降る矢：星の矢が降り注ぐ
      bg(c, 'dark');
      for (let i = 0; i < 5; i++) drop(c, star('#e9fff0', '#8fe8c8'), 22, 22, -80 + i * 40, -100, -60 + i * 30, 20 + (i % 2) * 10, 0, 0.07 * i);
      ring(c, 160, '#8fe8c8', 0.5, 4);
      spark(c, -60, 0); spark(c, 60, 0);
    },
    skyArrow: (c) => { // 天穹の千矢：空を埋める無数の矢
      bg(c, 'dark');
      for (let i = 0; i < 5; i++) slash(c, SW(0, 50, 100, 50, 'wind'), c.spec.span * 0.85, -80 + i * 40, ((i * 31) % 60) - 30, 0.06 * i);
      ring(c, 170, '#8fe8c8', 0.55, 4); ring(c, 220, '#c8fff0', 0.66, 3);
      spark(c, -70, 0); spark(c, 70, 0);
    },
  };
})();

// ===== 強化（バフ）系15スキルの個別演出：既存の2重リングに、スキル固有モチーフ(1〜10ノード)を重ねる（自分側） =====
const FX_BUFF = (() => {
  const P = 'fx-side-player';
  const pop = (c, svg, w, h, ox, oy, rot, dl, extra) => c.add(`fx-a-pop ${P} sig-${c.id}`, svg, `width:${w}px;height:${h}px;--ox:${ox || 0}px;--oy:${oy || 0}px;--rot:${rot || 0}deg;animation-delay:${Math.round(c.dur * (dl || 0))}ms;${extra || ''}`);
  const rise = (c, svg, w, h, sx, sy, ex, ey, dl, extra) => c.add(`fx-a-rise ${P}`, svg, `width:${w}px;height:${h}px;--sx:${sx}px;--sy:${sy}px;--ex:${ex}px;--ey:${ey}px;animation-delay:${Math.round(c.dur * (dl || 0))}ms;${extra || ''}`);
  const ring = (c, sz, col, dl, bw) => c.add(`fx-a-ring ${P}`, '', c.box(sz, `border-radius:50%;border:${bw || 2.5}px solid ${col};box-shadow:0 0 12px ${col};animation-delay:${Math.round(c.dur * (dl || 0))}ms`));
  const orb = (c, col, dx, dy) => c.add(`fx-ult-spark ${P}`, '', `--dx:${dx}px;--dy:${dy}px;background:#fff;box-shadow:0 0 12px 3px ${col}`);
  const line = (c, cls, rot, off, dl, sz) => c.add(`fx-slash ${P}`, `<svg viewBox="0 0 100 100" class="fx-svg"><line x1="6" y1="50" x2="94" y2="50" class="fx-slash-line ${cls}"/></svg>`, c.box(sz || 84, `--fx-rot:${rot}deg;--fx-off:${off}px;animation-delay:${Math.round(c.dur * (dl || 0))}ms`));
  const pillar = (c, w, h, grad, glow, dl) => c.add(`fx-a-pillar ${P}`, '', `width:${w}px;height:${h}px;background:${grad};border-radius:${Math.round(w / 2)}px;filter:drop-shadow(0 0 12px ${glow});animation-delay:${Math.round(c.dur * (dl || 0))}ms`);
  const grad = (a, b) => `linear-gradient(180deg,${a}0),${b},${a}.15)`;
  const shield = (f, s) => `<svg viewBox="0 0 60 70" class="fx-svg"><path d="M30,3 L56,13 Q56,48 30,67 Q4,48 4,13 Z" fill="${f}" stroke="${s}" stroke-width="3" filter="drop-shadow(0 0 8px ${s})"/></svg>`;
  const star = (col) => `<svg viewBox="0 0 40 40" class="fx-svg"><polygon points="20,2 25,15 38,15 28,24 32,38 20,29 8,38 12,24 2,15 15,15" fill="${col}" filter="drop-shadow(0 0 6px ${col})"/></svg>`;
  const flame = (a, b) => `<svg viewBox="0 0 40 60" class="fx-svg"><path d="M20,2 Q36,26 30,46 Q20,58 10,46 Q4,26 20,2 Z" fill="${a}" filter="drop-shadow(0 0 8px ${a})"/><path d="M20,24 Q27,36 24,46 Q20,52 16,46 Q13,36 20,24 Z" fill="${b}"/></svg>`;
  const sil = (col) => `<svg viewBox="0 0 30 70" class="fx-svg"><ellipse cx="15" cy="12" rx="9" ry="10" fill="${col}"/><path d="M4,68 Q6,28 15,24 Q24,28 26,68 Z" fill="${col}"/></svg>`;
  const horn = `<svg viewBox="0 0 80 40" class="fx-svg"><path d="M6,36 Q4,12 16,2 Q14,20 24,30 Z" fill="#ff3a3a" stroke="#ffd0d0" stroke-width="1.5"/><path d="M74,36 Q76,12 64,2 Q66,20 56,30 Z" fill="#ff3a3a" stroke="#ffd0d0" stroke-width="1.5"/></svg>`;
  const sword = `<svg viewBox="0 0 40 100" class="fx-svg"><polygon points="20,96 12,32 20,10 28,32" fill="#fffbe0" stroke="#ffd45a" stroke-width="2"/><rect x="6" y="28" width="28" height="5" rx="2" fill="#ffd45a"/></svg>`;
  const rune = `<svg viewBox="0 0 100 100" class="fx-svg"><circle cx="50" cy="50" r="44" fill="none" stroke="#8fd0ff" stroke-width="3" stroke-dasharray="10 6"/><polygon points="50,12 84,70 16,70" fill="none" stroke="#bfe6ff" stroke-width="2.5"/></svg>`;
  return {
    guard: (c) => { pop(c, shield('rgba(120,180,255,.55)', '#8fc4ff'), 52, 62, 0, 0, 0, 0.05); },
    magicshield: (c) => { c.add(`fx-a-spin ${P} sig-magicshield`, rune, c.box(92, '--rot:160deg')); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; orb(c, '#8fd0ff', Math.round(Math.cos(a) * 40), Math.round(Math.sin(a) * 40)); } },
    barrier: (c) => { pop(c, `<svg viewBox="0 0 100 100" class="fx-svg"><circle cx="50" cy="50" r="46" fill="rgba(140,200,255,.25)" stroke="#bfe6ff" stroke-width="3"/><path d="M50,4 L88,26 L88,74 L50,96 L12,74 L12,26 Z" fill="none" stroke="#e8f6ff" stroke-width="2"/></svg>`, 100, 100, 0, 0, 0, 0); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.78; orb(c, '#bfe6ff', Math.round(Math.cos(a) * 52), Math.round(Math.sin(a) * 52)); } },
    holyBarrier: (c) => { pop(c, `<svg viewBox="0 0 100 100" class="fx-svg"><circle cx="50" cy="50" r="46" fill="rgba(255,244,190,.28)" stroke="#fff3b8" stroke-width="3.5"/></svg>`, 104, 104, 0, 0, 0, 0); pop(c, `<svg viewBox="0 0 40 56" class="fx-svg"><rect x="16" y="2" width="8" height="52" rx="2" fill="#fffef0" stroke="#ffe27a"/><rect x="4" y="16" width="32" height="8" rx="2" fill="#fffef0" stroke="#ffe27a"/></svg>`, 38, 54, 0, 0, 0, 0.1); ring(c, 118, '#fff3b8', 0.15, 3); orb(c, '#ffe27a', -48, -30); orb(c, '#ffe27a', 48, -30); orb(c, '#ffe27a', 0, 54); },
    shadowStep: (c) => { for (let i = 0; i < 3; i++) pop(c, sil('rgba(80,40,140,.55)'), 30, 70, -34 + i * 17, 0, 0, 0.08 * i); orb(c, '#b56bff', -40, 20); },
    swiftStance: (c) => { line(c, 'wind', 0, -10, 0, 96); line(c, 'wind', 0, 6, 0.1, 96); line(c, 'thin', 0, 20, 0.2, 96); orb(c, '#8fe8c8', -46, 0); orb(c, '#8fe8c8', 46, 0); },
    berserk: (c) => { for (let i = 0; i < 3; i++) rise(c, flame('#ff4a2a', '#ffd060'), 28, 42, -22 + i * 22, 22, -22 + i * 22, -34, 0.07 * i); orb(c, '#ff4a2a', -34, -26); orb(c, '#ff4a2a', 34, -26); },
    warGod: (c) => { rise(c, sword, 24, 70, 0, 30, 0, -14, 0.05); ring(c, 96, '#ff6a3a', 0.1, 3); orb(c, '#ffd45a', -36, -30); orb(c, '#ffd45a', 36, -30); },
    frenzyEdge: (c) => { for (let i = 0; i < 3; i++) c.add(`fx-slash ${P} sig-frenzyEdge`, `<svg viewBox="0 0 100 100" class="fx-svg"><line x1="12" y1="88" x2="88" y2="12" class="fx-slash-line crimson"/></svg>`, c.box(80, `--fx-rot:${-50 + i * 50}deg;--fx-off:${-12 + i * 12}px;animation-delay:${Math.round(c.dur * 0.1 * i)}ms`)); orb(c, '#ff3a55', -40, -20); orb(c, '#ff3a55', 40, 20); },
    mirageStance: (c) => { for (let i = 0; i < 3; i++) pop(c, sil('rgba(190,120,255,.5)'), 28, 66, -30 + i * 30, (i % 2) * 6 - 3, 0, 0.06 * i); ring(c, 100, '#c9a0ff', 0.2); },
    shura: (c) => { for (let i = 0; i < 4; i++) c.add(`fx-slash ${P} sig-shura`, `<svg viewBox="0 0 100 100" class="fx-svg"><line x1="10" y1="50" x2="90" y2="50" class="fx-slash-line crimson"/></svg>`, c.box(92, `--fx-rot:${i * 45}deg;--fx-off:0px;animation-delay:${Math.round(c.dur * 0.05 * i)}ms`)); ring(c, 104, '#ff3a3a', 0.1, 3); rise(c, flame('#ff3a3a', '#ffd060'), 26, 40, -24, 20, -24, -34, 0.1); rise(c, flame('#ff3a3a', '#ffd060'), 26, 40, 24, 20, 24, -34, 0.15); },
    kishin: (c) => { pop(c, horn, 70, 36, 0, -34, 0, 0.05); pillar(c, 54, 110, grad('rgba(255,60,60,', 'rgba(255,90,60,.8)'), '#ff3a3a', 0.05); ring(c, 110, '#ff3a3a', 0.15, 3); orb(c, '#ff6a3a', -40, -30); orb(c, '#ff6a3a', 40, -30); orb(c, '#ffd060', 0, 50); },
    heroAwaken: (c) => { pillar(c, 52, 120, grad('rgba(255,225,120,', 'rgba(255,215,90,.85)'), '#ffd45a', 0); for (let i = 0; i < 3; i++) rise(c, star('#fff3b8'), 20, 20, -26 + i * 26, 30, -26 + i * 26, -40, 0.1 * i); ring(c, 112, '#ffd45a', 0.15, 3); orb(c, '#fff3b8', -40, 24); orb(c, '#fff3b8', 40, 24); },
    phantomAdvent: (c) => { pillar(c, 58, 120, grad('rgba(150,80,230,', 'rgba(170,100,255,.8)'), '#b56bff', 0); for (let i = 0; i < 4; i++) pop(c, sil('rgba(60,20,110,.6)'), 26, 62, -45 + i * 30, (i % 2) * 8, 0, 0.07 * i); ring(c, 120, '#b56bff', 0.2, 3); orb(c, '#e8dcff', -46, -30); orb(c, '#e8dcff', 46, -30); },
    // ---- M1 男キャラ ----
    ironWall: (c) => { pop(c, shield('rgba(170,195,235,.6)', '#a8c8ff'), 56, 66, -20, 0, 0, 0.03); pop(c, shield('rgba(170,195,235,.6)', '#a8c8ff'), 56, 66, 20, 0, 0, 0.1); ring(c, 100, '#a8c8ff', 0.2, 3); },
    bulwark: (c) => { pop(c, shield('rgba(255,244,190,.6)', '#fff3b8'), 64, 74, 0, 0, 0, 0.03); ring(c, 96, '#fff3b8', 0.1, 3); ring(c, 130, '#ffe27a', 0.22, 2.5); orb(c, '#fff3b8', -40, -26); orb(c, '#fff3b8', 40, -26); },
    fortress: (c) => { pop(c, shield('rgba(255,170,120,.6)', '#ffb080'), 54, 64, -24, 4, 0, 0.04); rise(c, sword, 22, 66, 20, 26, 20, -12, 0.08); ring(c, 100, '#ffb080', 0.2, 3); },
    titanGuard: (c) => { for (let i = 0; i < 3; i++) pop(c, shield('rgba(140,180,230,.55)', '#8fb8ff'), 44 + i * 8, 54 + i * 8, (i - 1) * 26, 0, 0, 0.06 * i); pillar(c, 46, 100, grad('rgba(140,180,255,', 'rgba(150,190,255,.75)'), '#8fb8ff', 0.05); orb(c, '#8fb8ff', -44, 20); },
    bastion: (c) => { pop(c, `<svg viewBox="0 0 100 80" class="fx-svg"><path d="M6,76 L6,28 L22,28 L22,16 L34,16 L34,28 L66,28 L66,16 L78,16 L78,28 L94,28 L94,76 Z" fill="rgba(210,225,250,.6)" stroke="#e8f2ff" stroke-width="3"/></svg>`, 110, 88, 0, 4, 0, 0.03); ring(c, 120, '#e8f2ff', 0.18, 3); ring(c, 160, '#bfd8ff', 0.3, 2.5); orb(c, '#e8f2ff', -48, -30); orb(c, '#e8f2ff', 48, -30); },
    guardianAdvent: (c) => { pillar(c, 70, 140, grad('rgba(255,235,150,', 'rgba(255,225,110,.9)'), '#ffd45a', 0); pop(c, shield('rgba(255,240,180,.65)', '#ffd45a'), 70, 82, 0, 4, 0, 0.1); ring(c, 110, '#fff3b8', 0.06, 3); ring(c, 150, '#ffd45a', 0.18, 3); orb(c, '#ffd45a', -50, -34); orb(c, '#ffd45a', 50, -34); orb(c, '#fff', 0, 56); },
    bloodOath: (c) => { rise(c, flame('#ff5a5a', '#ffd0d0'), 28, 44, -16, 26, -16, -34, 0.05); rise(c, flame('#ff5a5a', '#ffd0d0'), 28, 44, 16, 26, 16, -34, 0.12); ring(c, 96, '#ff5a5a', 0.2, 3); },
    bloodArmor: (c) => { pop(c, shield('rgba(220,60,60,.6)', '#ff7a7a'), 58, 68, 0, 0, 0, 0.04); rise(c, flame('#ff5a5a', '#ffd0d0'), 24, 38, 0, 30, 0, -30, 0.1); ring(c, 104, '#ff7a7a', 0.18, 3); orb(c, '#ff7a7a', -40, -22); },
    martyrGod: (c) => { pillar(c, 60, 130, grad('rgba(255,90,90,', 'rgba(255,70,70,.85)'), '#ff4a4a', 0); pop(c, star('#ffe0e0'), 54, 54, 0, -6, 0, 0.1); ring(c, 110, '#ff6a6a', 0.08, 3); ring(c, 150, '#ff4a4a', 0.2, 3); orb(c, '#ffd0d0', -48, -30); orb(c, '#ffd0d0', 48, -30); },
    // D1 ダイン追加ルート
    armorBreakStance: (c) => { pop(c, sword, 40, 56, 0, 4, 0, 0.04); rise(c, flame('#e0a060', '#fff0d0'), 20, 32, -24, 26, -24, -26, 0.1); ring(c, 92, '#e0a060', 0.2, 3); },
    ironPledge: (c) => { pop(c, shield('rgba(150,190,235,.6)', '#a8c8ff'), 50, 60, 0, 0, 0, 0.03); ring(c, 96, '#cfe0ff', 0.16, 2); orb(c, '#a8c8ff', 36, -22); orb(c, '#a8c8ff', 36, 22); },
    siegeStance: (c) => { pop(c, sword, 44, 60, -16, 2, 0, 0.04); pop(c, sword, 44, 60, 16, 2, 0, 0.1); ring(c, 100, '#e08a50', 0.18, 3); rise(c, flame('#e08a50', '#ffe0c0'), 20, 32, 0, 30, 0, -30, 0.2); },
    steelResolve: (c) => { pop(c, shield('rgba(170,200,235,.65)', '#c0d8ff'), 56, 66, 0, 0, 0, 0.03); pillar(c, 40, 100, grad('rgba(160,190,235,', 'rgba(190,210,250,.8)'), '#c0d8ff', 0.1); ring(c, 104, '#c0d8ff', 0.2, 3); },
    absoluteRampart: (c) => { pop(c, shield('rgba(200,220,255,.7)', '#e0ecff'), 60, 70, 0, 0, 0, 0.03); ring(c, 110, '#e0ecff', 0.14, 3); ring(c, 80, '#a8c8ff', 0.26, 2); for (let i = 0; i < 3; i++) orb(c, '#e0ecff', 34, -30 + i * 30); },
    counterShield: (c) => { pop(c, shield('rgba(255,190,110,.6)', '#ffc880'), 50, 60, -10, 0, 0, 0.03); pop(c, sword, 36, 52, 18, 4, 0, 0.1); ring(c, 96, '#ffc880', 0.2, 3); },
    indestructibleVow: (c) => { pop(c, shield('rgba(190,205,235,.7)', '#dbe6ff'), 58, 68, 0, 0, 0, 0.03); ring(c, 108, '#dbe6ff', 0.14, 3); ring(c, 78, '#a8c0ff', 0.26, 2); pillar(c, 36, 96, grad('rgba(180,200,240,', 'rgba(210,225,255,.7)'), '#dbe6ff', 0.08); },
    fortressRetort: (c) => { pop(c, shield('rgba(170,200,235,.65)', '#bcd6ff'), 54, 64, 0, 0, 0, 0.03); rise(c, sword, 20, 56, -26, 26, -26, -10, 0.1); rise(c, sword, 20, 56, 26, 26, 26, -10, 0.16); ring(c, 100, '#ffc880', 0.2, 3); },
    // D2 ステラ追加ルート
    swordAuraCycle: (c) => { pop(c, sword, 40, 56, 0, 4, 0, 0.04); rise(c, sword, 18, 50, -26, 26, -26, -14, 0.1); rise(c, sword, 18, 50, 26, 26, 26, -14, 0.16); ring(c, 92, '#ffcf80', 0.2, 3); },
    stackStance: (c) => { pop(c, sword, 40, 56, 0, 4, 0, 0.04); ring(c, 84, '#ffd890', 0.12, 3); ring(c, 108, '#ffb860', 0.24, 2); orb(c, '#ffd890', 36, -26); },
    swordChain: (c) => { pop(c, sword, 40, 56, -14, 4, 0, 0.04); pop(c, sword, 40, 56, 14, 4, 0, 0.1); ring(c, 100, '#ffe0a0', 0.2, 3); for (let i = 0; i < 3; i++) orb(c, '#ffe0a0', 30, -30 + i * 30); },
    auraAwaken: (c) => { pop(c, star('#ffc070'), 38, 38, 0, -6, 0, 0.04); rise(c, flame('#ff9a50', '#ffe8c0'), 22, 36, -22, 28, -22, -30, 0.1); rise(c, flame('#ff9a50', '#ffe8c0'), 22, 36, 22, 28, 22, -30, 0.16); ring(c, 88, '#ffc070', 0.22, 3); },
    assaultStance: (c) => { pop(c, sword, 44, 60, -18, 2, 0, 0.04); pop(c, sword, 44, 60, 0, 2, 0, 0.1); pop(c, sword, 44, 60, 18, 2, 0, 0.16); ring(c, 104, '#ff8a50', 0.22, 3); },
    mightStance: (c) => { pillar(c, 44, 100, grad('rgba(255,150,80,', 'rgba(255,190,120,.8)'), '#ff9a58', 0.03); pop(c, sword, 40, 56, 0, 4, 0, 0.1); ring(c, 96, '#ff9a58', 0.2, 3); },
    mightRoar: (c) => { pillar(c, 52, 112, grad('rgba(255,120,70,', 'rgba(255,170,110,.85)'), '#ff7a48', 0.03); ring(c, 112, '#ff7a48', 0.14, 3); ring(c, 80, '#ffd0a0', 0.26, 2); for (let i = 0; i < 3; i++) rise(c, star('#ffe0b0'), 16, 16, -24 + i * 24, 30, -24 + i * 24, -36, 0.08 * i); },
    swordGodAura: (c) => { pop(c, sword, 48, 66, 0, 2, 0, 0.04); pillar(c, 40, 104, grad('rgba(255,220,120,', 'rgba(255,240,170,.8)'), '#ffe070', 0.08); ring(c, 108, '#ffe070', 0.2, 3); for (let i = 0; i < 4; i++) rise(c, star('#fff0c0'), 14, 14, -30 + i * 20, 30, -30 + i * 20, -40, 0.07 * i); },
    // D2 クロエ追加ルート
    sharpenFocus: (c) => { pop(c, star('#d8c0ff'), 38, 38, 0, -6, 0, 0.04); rise(c, sword, 16, 46, -22, 26, -22, -16, 0.1); rise(c, sword, 16, 46, 22, 26, 22, -16, 0.16); ring(c, 88, '#c8a8ff', 0.22, 3); },
    shadowDodge: (c) => { pop(c, star('#8a78c8'), 44, 44, -18, 4, 0, 0.04); pop(c, star('#8a78c8'), 44, 44, 18, 4, 0, 0.12); ring(c, 96, '#a890e0', 0.2, 3); rise(c, flame('#7a68b8', '#d0c0ff'), 20, 30, 0, 30, 0, -26, 0.16); },
    poisonCoat: (c) => { pop(c, sword, 40, 56, 0, 4, 0, 0.04); rise(c, flame('#7ad070', '#d8ffd0'), 20, 32, -22, 28, -22, -26, 0.1); rise(c, flame('#7ad070', '#d8ffd0'), 20, 32, 22, 28, 22, -26, 0.16); ring(c, 90, '#7ad070', 0.22, 3); },
    swiftChainStance: (c) => { pop(c, sword, 40, 56, -16, 4, 0, 0.04); pop(c, sword, 40, 56, 16, 4, 0, 0.1); ring(c, 100, '#c8a8ff', 0.18, 3); ring(c, 76, '#e8d8ff', 0.3, 2); for (let i = 0; i < 3; i++) orb(c, '#c8a8ff', 30, -30 + i * 30); },
    voidStance: (c) => { pillar(c, 46, 104, grad('rgba(110,90,170,', 'rgba(150,130,210,.8)'), '#9a88d8', 0.03); pop(c, star('#b8a0f0'), 40, 40, 0, -4, 0, 0.1); ring(c, 100, '#9a88d8', 0.2, 3); },
    numbingVenom: (c) => { pop(c, star('#e0d060'), 38, 38, 0, -6, 0, 0.04); rise(c, flame('#d8c040', '#fff8c0'), 22, 34, -22, 28, -22, -28, 0.1); rise(c, flame('#7ad070', '#e0ffd0'), 22, 34, 22, 28, 22, -28, 0.16); ring(c, 92, '#d8c040', 0.22, 3); },
    // D2 リオ追加ルート
    aimWeak: (c) => { pop(c, star('#9fe0a8'), 38, 38, 0, -6, 0, 0.04); ring(c, 60, '#9fe0a8', 0.1, 2); ring(c, 92, '#6fc080', 0.22, 3); rise(c, sword, 14, 44, 0, 28, 0, -20, 0.16); },
    hideStance: (c) => { pop(c, star('#5aa070'), 44, 44, 0, 0, 0, 0.04); ring(c, 96, '#7ac090', 0.18, 3); rise(c, flame('#5aa070', '#c8f0d0'), 22, 34, -20, 28, -20, -26, 0.1); rise(c, flame('#5aa070', '#c8f0d0'), 22, 34, 20, 28, 20, -26, 0.16); },
    elementalArrows: (c) => { pop(c, star('#ff8a50'), 30, 30, -24, 0, 0, 0.04); pop(c, star('#8ad0ff'), 30, 30, 0, -8, 0, 0.1); pop(c, star('#ffe060'), 30, 30, 24, 0, 0, 0.16); ring(c, 100, '#c8e8c0', 0.24, 3); },
    hunterEye: (c) => { pop(c, star('#8fe0a0'), 42, 42, 0, -6, 0, 0.04); ring(c, 56, '#c8f8d0', 0.1, 3); ring(c, 88, '#8fe0a0', 0.2, 3); ring(c, 112, '#5fb070', 0.3, 2); },
    huntAmbushStance: (c) => { pillar(c, 44, 100, grad('rgba(70,140,90,', 'rgba(110,180,130,.8)'), '#78c090', 0.03); pop(c, star('#b0f0c0'), 36, 36, 0, -6, 0, 0.1); ring(c, 100, '#78c090', 0.2, 3); },
    triElementStance: (c) => { pop(c, star('#ff7a40'), 34, 34, -26, 2, 0, 0.04); pop(c, star('#70c8ff'), 34, 34, 0, -10, 0, 0.1); pop(c, star('#ffe050'), 34, 34, 26, 2, 0, 0.16); ring(c, 106, '#e0f0c8', 0.22, 3); ring(c, 76, '#ffffff', 0.34, 2); },
    // D2 ルビィ追加ルート
    manaBarrier: (c) => { pop(c, shield('rgba(120,160,255,.55)', '#a8c4ff'), 50, 60, 0, 0, 0, 0.03); ring(c, 96, '#a8c4ff', 0.16, 3); rise(c, flame('#7fa8ff', '#e0eaff'), 20, 32, 0, 28, 0, -26, 0.2); },
    azureBarrier: (c) => { pop(c, shield('rgba(90,140,255,.65)', '#80a8ff'), 58, 68, 0, 0, 0, 0.03); ring(c, 108, '#80a8ff', 0.14, 3); ring(c, 78, '#c0d4ff', 0.26, 2); for (let i = 0; i < 3; i++) orb(c, '#a8c4ff', 30, -30 + i * 30); },
    manaFocus: (c) => { pop(c, star('#9fc4ff'), 38, 38, 0, -6, 0, 0.04); ring(c, 56, '#d0e4ff', 0.1, 3); ring(c, 90, '#8fb4ff', 0.22, 2); rise(c, flame('#7fa8ff', '#e0eaff'), 20, 32, 0, 30, 0, -28, 0.16); },
    manaAbsorb: (c) => { rise(c, star('#a8d0ff'), 16, 16, -30, -20, -4, 6, 0.04); rise(c, star('#a8d0ff'), 16, 16, 30, -20, 4, 6, 0.1); rise(c, star('#a8d0ff'), 16, 16, 0, -34, 0, 6, 0.16); ring(c, 84, '#8fb4ff', 0.24, 3); },
    abyssBarrier: (c) => { pop(c, shield('rgba(80,100,200,.65)', '#6f88f0'), 54, 64, 0, 0, 0, 0.03); ring(c, 100, '#6f88f0', 0.16, 3); pillar(c, 30, 90, grad('rgba(100,120,220,', 'rgba(140,160,240,.7)'), '#8fa4ff', 0.1); },
    magicDefense: (c) => { pop(c, shield('rgba(130,150,240,.65)', '#98a8ff'), 56, 66, 0, 0, 0, 0.03); ring(c, 106, '#98a8ff', 0.14, 3); ring(c, 76, '#d0d8ff', 0.26, 2); rise(c, star('#e0e8ff'), 16, 16, -22, 30, -22, -34, 0.1); rise(c, star('#e0e8ff'), 16, 16, 22, 30, 22, -34, 0.16); },
    absoluteWard: (c) => { pop(c, shield('rgba(170,190,255,.7)', '#c8d4ff'), 62, 72, 0, 0, 0, 0.03); ring(c, 112, '#c8d4ff', 0.12, 3); ring(c, 82, '#ffffff', 0.24, 2); pillar(c, 44, 108, grad('rgba(170,190,255,', 'rgba(210,225,255,.8)'), '#c8d4ff', 0.06); for (let i = 0; i < 3; i++) orb(c, '#e8eeff', 30, -30 + i * 30); },
    mageSurge: (c) => { pillar(c, 46, 104, grad('rgba(130,110,230,', 'rgba(170,150,250,.8)'), '#a898f8', 0.03); pop(c, star('#d0c4ff'), 38, 38, 0, -4, 0, 0.1); ring(c, 100, '#a898f8', 0.2, 3); },
    manaReflux: (c) => { rise(c, star('#a8d8ff'), 16, 16, -28, -24, -4, 8, 0.04); rise(c, star('#a8d8ff'), 16, 16, 28, -24, 4, 8, 0.1); rise(c, flame('#7fb0ff', '#e0f0ff'), 22, 34, 0, 30, 0, -30, 0.16); ring(c, 94, '#7fb0ff', 0.22, 3); ring(c, 64, '#d8ecff', 0.32, 2); },
    // D2 シリア追加ルート
    reflectBless: (c) => { pop(c, shield('rgba(255,230,160,.55)', '#ffe8a8'), 50, 60, 0, 0, 0, 0.03); ring(c, 96, '#fff0c0', 0.16, 3); rise(c, star('#fff6d0'), 16, 16, -24, 30, -24, -34, 0.1); rise(c, star('#fff6d0'), 16, 16, 24, 30, 24, -34, 0.16); },
    guardPrayer: (c) => { pop(c, shield('rgba(255,240,190,.6)', '#fff0c0'), 54, 64, 0, 0, 0, 0.03); ring(c, 100, '#ffe8a8', 0.14, 3); orb(c, '#fff0c0', 34, -26); orb(c, '#fff0c0', 34, 26); },
    holyShieldGuard: (c) => { pop(c, shield('rgba(255,236,170,.65)', '#ffeaa8'), 58, 68, 0, 0, 0, 0.03); ring(c, 108, '#ffeaa8', 0.14, 3); ring(c, 78, '#ffffff', 0.26, 2); pillar(c, 36, 96, grad('rgba(255,240,190,', 'rgba(255,250,220,.7)'), '#fff0c0', 0.08); },
    holyReflection: (c) => { pop(c, shield('rgba(240,220,255,.6)', '#e8d8ff'), 52, 62, 0, 0, 0, 0.03); ring(c, 98, '#e8d8ff', 0.16, 3); rise(c, star('#f4ecff'), 16, 16, -22, 30, -22, -34, 0.1); rise(c, star('#f4ecff'), 16, 16, 22, 30, 22, -34, 0.16); orb(c, '#e8d8ff', 36, 0); },
    mirrorSanctuary: (c) => { pop(c, shield('rgba(230,210,255,.65)', '#e0ccff'), 58, 68, 0, 0, 0, 0.03); ring(c, 110, '#e0ccff', 0.14, 3); ring(c, 80, '#ffffff', 0.26, 2); for (let i = 0; i < 3; i++) orb(c, '#f0e4ff', 30, -30 + i * 30); },
    divineMirrorRetribution: (c) => { pop(c, shield('rgba(250,240,255,.7)', '#f8ecff'), 62, 72, 0, 0, 0, 0.03); ring(c, 114, '#f8ecff', 0.12, 3); ring(c, 84, '#ffd8f0', 0.24, 2); pillar(c, 44, 108, grad('rgba(240,220,255,', 'rgba(255,240,255,.8)'), '#f0d8ff', 0.06); rise(c, star('#ffffff'), 14, 14, 0, 30, 0, -40, 0.12); },
    holyShieldPrayer: (c) => { pop(c, shield('rgba(255,240,190,.6)', '#fff0c0'), 54, 64, 0, 0, 0, 0.03); ring(c, 100, '#ffe8a8', 0.14, 3); ring(c, 72, '#ffffff', 0.26, 2); rise(c, star('#fff6d0'), 16, 16, 0, 30, 0, -36, 0.12); },
    blessChain: (c) => { pop(c, star('#ffe8a8'), 38, 38, 0, -6, 0, 0.04); pop(c, shield('rgba(255,236,170,.5)', '#ffeaa8'), 44, 54, 0, 4, 0, 0.1); ring(c, 96, '#ffe8a8', 0.22, 3); rise(c, flame('#ffd878', '#fff8e0'), 20, 32, -22, 28, -22, -28, 0.16); },
    heavenShieldRing: (c) => { pop(c, shield('rgba(255,244,200,.65)', '#fff4c8'), 56, 66, 0, 0, 0, 0.03); ring(c, 108, '#fff4c8', 0.14, 3); ring(c, 76, '#ffe8a0', 0.26, 2); pillar(c, 40, 100, grad('rgba(255,236,170,', 'rgba(255,250,220,.8)'), '#fff0c0', 0.06); for (let i = 0; i < 3; i++) rise(c, star('#ffffff'), 14, 14, -24 + i * 24, 30, -24 + i * 24, -36, 0.08 * i); },
    counterStance: (c) => { pop(c, shield('rgba(255,190,110,.6)', '#ffc880'), 54, 64, -20, 2, 0, 0.04); rise(c, sword, 20, 60, 22, 26, 22, -14, 0.1); ring(c, 96, '#ffc880', 0.2, 3); orb(c, '#ffc880', 40, -24); },
    steelSpirit: (c) => { pop(c, shield('rgba(170,200,235,.6)', '#bcd6ff'), 52, 62, 0, 0, 0, 0.03); rise(c, flame('#9cc0ff', '#eaf2ff'), 24, 38, -26, 26, -26, -30, 0.1); rise(c, flame('#9cc0ff', '#eaf2ff'), 24, 38, 26, 26, 26, -30, 0.14); ring(c, 100, '#bcd6ff', 0.2, 3); },
    unyieldingWill: (c) => { pop(c, shield('rgba(255,210,120,.55)', '#ffd890'), 50, 60, 0, 0, 0, 0.03); for (let i = 0; i < 3; i++) rise(c, star('#fff0c0'), 16, 16, -26 + i * 26, 30, -26 + i * 26, -36, 0.08 * i); ring(c, 100, '#ffd890', 0.2, 3); },
    steelGiant: (c) => { for (let i = 0; i < 2; i++) pop(c, shield('rgba(150,185,230,.55)', '#a8c8ff'), 52 + i * 14, 62 + i * 14, 0, 0, 0, 0.05 * i); pillar(c, 52, 110, grad('rgba(150,190,255,', 'rgba(170,205,255,.8)'), '#a8c8ff', 0.04); rise(c, flame('#ffb070', '#fff0d8'), 26, 40, 0, 30, 0, -34, 0.12); ring(c, 118, '#a8c8ff', 0.22, 3); },
    unyieldingGiant: (c) => { pillar(c, 74, 146, grad('rgba(255,200,120,', 'rgba(255,170,90,.9)'), '#ff9a4a', 0); pop(c, shield('rgba(255,220,150,.65)', '#ffd890'), 70, 82, 0, 4, 0, 0.1); for (let i = 0; i < 3; i++) rise(c, flame('#ff8a4a', '#ffe0b0'), 24, 38, -28 + i * 28, 30, -28 + i * 28, -40, 0.06 * i); ring(c, 112, '#ffd890', 0.06, 3); ring(c, 154, '#ff9a4a', 0.18, 3); ring(c, 190, '#ffe0b0', 0.3, 2.5); orb(c, '#ffd890', -52, -34); orb(c, '#ffd890', 52, -34); },
    tailwindMark: (c) => { line(c, 'wind', 0, -10, 0, 90); rise(c, flame('#7fe0a0', '#e8fff0'), 24, 38, 0, 24, 0, -30, 0.08); ring(c, 90, '#7fe0a0', 0.2, 3); orb(c, '#e8fff0', -36, -22); },
    huntSignal: (c) => { line(c, 'wind', 0, -12, 0, 90); line(c, 'wind', 0, 8, 0.08, 90); rise(c, star('#e8fff0'), 20, 20, 0, 30, 0, -40, 0.1); ring(c, 100, '#4fd08a', 0.2, 3); orb(c, '#7fe0a0', 40, -24); },
    preyTracking: (c) => { ring(c, 74, '#4fd08a', 0, 3); ring(c, 40, '#ff5a5a', 0.1, 2.5); rise(c, flame('#4fd08a', '#e8fff0'), 24, 38, -20, 26, -20, -32, 0.1); rise(c, flame('#4fd08a', '#e8fff0'), 24, 38, 20, 26, 20, -32, 0.16); orb(c, '#e8fff0', 0, -34); },
    huntKingOath: (c) => { pillar(c, 60, 124, grad('rgba(90,200,130,', 'rgba(110,220,150,.85)'), '#4fd08a', 0); for (let i = 0; i < 3; i++) rise(c, star('#e8fff0'), 18, 18, -28 + i * 28, 30, -28 + i * 28, -40, 0.08 * i); ring(c, 110, '#7fe0a0', 0.1, 3); ring(c, 150, '#4fd08a', 0.22, 3); orb(c, '#e8fff0', -46, -28); },
    spiritStance: (c) => { rise(c, flame('#ffb060', '#fff0d8'), 26, 40, -16, 26, -16, -32, 0.05); rise(c, flame('#ffb060', '#fff0d8'), 26, 40, 16, 26, 16, -32, 0.12); ring(c, 96, '#ffb060', 0.2, 3); },
    auraRelease: (c) => { pillar(c, 44, 100, grad('rgba(255,170,90,', 'rgba(255,150,70,.8)'), '#ffb060', 0.04); rise(c, flame('#ffb060', '#fff0d8'), 28, 44, 0, 28, 0, -34, 0.1); ring(c, 104, '#ffd090', 0.2, 3); orb(c, '#ffd090', -38, -24); },
    relentless: (c) => { pop(c, shield('rgba(255,170,100,.55)', '#ffb878'), 54, 64, 0, 0, 0, 0.04); rise(c, flame('#ffa050', '#fff0d8'), 22, 36, -24, 30, -24, -28, 0.1); rise(c, flame('#ffa050', '#fff0d8'), 22, 36, 24, 30, 24, -28, 0.14); ring(c, 100, '#ffb878', 0.22, 3); },
    conquerorStance: (c) => { pillar(c, 64, 130, grad('rgba(255,160,70,', 'rgba(255,130,50,.9)'), '#ff9a3a', 0); pop(c, star('#fff0c0'), 52, 52, 0, -6, 0, 0.1); ring(c, 112, '#ffb060', 0.08, 3); ring(c, 152, '#ff9a3a', 0.2, 3); orb(c, '#fff0c0', -46, -30); orb(c, '#fff0c0', 46, -30); },
    manaSpring: (c) => { pop(c, star('#8fc4ff'), 40, 40, 0, -4, 0, 0.04); rise(c, flame('#7fb0ff', '#e0f0ff'), 22, 36, -20, 28, -20, -30, 0.1); rise(c, flame('#7fb0ff', '#e0f0ff'), 22, 36, 20, 28, 20, -30, 0.16); ring(c, 90, '#8fc4ff', 0.2, 3); },
    manaResonance: (c) => { ring(c, 70, '#8fc4ff', 0, 3); ring(c, 110, '#c0a0ff', 0.1, 3); pop(c, star('#e0f0ff'), 44, 44, 0, -2, 0, 0.06); orb(c, '#8fc4ff', -42, -26); orb(c, '#c0a0ff', 42, -26); },
    manaCritical: (c) => { pillar(c, 48, 106, grad('rgba(130,170,255,', 'rgba(140,180,255,.8)'), '#8fb8ff', 0.03); for (let i = 0; i < 3; i++) rise(c, star('#e0f0ff'), 16, 16, -24 + i * 24, 30, -24 + i * 24, -36, 0.08 * i); ring(c, 100, '#8fb8ff', 0.2, 3); },
    manaRunaway: (c) => { pillar(c, 66, 134, grad('rgba(150,120,255,', 'rgba(160,130,255,.9)'), '#9a7af0', 0); pop(c, star('#f0e0ff'), 54, 54, 0, -6, 0, 0.1); ring(c, 110, '#c0a0ff', 0.08, 3); ring(c, 150, '#9a7af0', 0.2, 3); orb(c, '#f0e0ff', -46, -30); orb(c, '#f0e0ff', 46, -30); },
    prayerGrace: (c) => { pop(c, shield('rgba(255,236,160,.55)', '#ffe48a'), 50, 60, 0, 0, 0, 0.04); rise(c, star('#fff6d0'), 16, 16, -20, 30, -20, -34, 0.08); rise(c, star('#fff6d0'), 16, 16, 20, 30, 20, -34, 0.14); ring(c, 96, '#ffe48a', 0.2, 3); },
    graceRing: (c) => { ring(c, 74, '#ffe48a', 0, 3); ring(c, 108, '#fff3b8', 0.1, 3); pop(c, shield('rgba(255,244,190,.55)', '#fff3b8'), 46, 56, 0, 0, 0, 0.06); orb(c, '#ffe48a', -40, -24); orb(c, '#ffe48a', 40, -24); },
    loveOath: (c) => { rise(c, flame('#ff9ec0', '#fff0f6'), 26, 40, -18, 28, -18, -32, 0.06); rise(c, flame('#ff9ec0', '#fff0f6'), 26, 40, 18, 28, 18, -32, 0.12); pop(c, star('#fff0f6'), 36, 36, 0, -8, 0, 0.1); ring(c, 100, '#ff9ec0', 0.2, 3); },
    sanctuaryPrayer: (c) => { pillar(c, 60, 126, grad('rgba(255,236,160,', 'rgba(255,226,120,.9)'), '#ffd45a', 0); pop(c, shield('rgba(255,244,190,.6)', '#ffe48a'), 62, 72, 0, 4, 0, 0.1); ring(c, 112, '#fff3b8', 0.06, 3); ring(c, 150, '#ffd45a', 0.18, 3); orb(c, '#fff3b8', -46, -30); orb(c, '#fff3b8', 46, -30); },
    creepingShadow: (c) => { pop(c, sil('rgba(120,80,200,.5)'), 30, 66, 0, 0, 0, 0.04); line(c, 'dark', 0, -10, 0.05, 90); ring(c, 84, '#8a6ad8', 0.2, 3); orb(c, '#b56bff', -36, -20); },
    shadowWalk: (c) => { pop(c, sil('rgba(120,80,200,.5)'), 28, 64, -18, 0, 0, 0.04); pop(c, sil('rgba(160,110,240,.4)'), 28, 64, 18, 0, 0, 0.12); line(c, 'dark', 0, 0, 0.05, 90); ring(c, 96, '#b56bff', 0.22, 3); },
    ambushStance: (c) => { pillar(c, 52, 112, grad('rgba(110,70,190,', 'rgba(130,80,220,.85)'), '#8a5ad8', 0.02); pop(c, sil('rgba(150,100,230,.5)'), 30, 68, 0, 0, 0, 0.08); line(c, 'dark', 0, -12, 0.1, 90); line(c, 'dark', 0, 12, 0.14, 90); ring(c, 108, '#b56bff', 0.22, 3); orb(c, '#d8b8ff', 42, -26); },
    windVeil: (c) => { line(c, 'wind', 0, -12, 0, 90); line(c, 'wind', 0, 8, 0.1, 90); pop(c, sil('rgba(140,230,200,.45)'), 28, 64, 0, 0, 0, 0.05); orb(c, '#8fe8c8', -40, -20); },
    hawkEye: (c) => { ring(c, 70, '#ffd45a', 0, 3); ring(c, 38, '#ff5a5a', 0.1, 2.5); line(c, 'heavy', 0, 0, 0.05, 90); line(c, 'heavy', 90, 0, 0.1, 90); orb(c, '#ffd45a', -40, -30); orb(c, '#ffd45a', 40, -30); },
    huntersMark: (c) => { for (let i = 0; i < 3; i++) rise(c, flame('#7fe0a0', '#e8fff0'), 24, 38, -22 + i * 22, 20, -22 + i * 22, -30, 0.07 * i); ring(c, 92, '#7fe0a0', 0.2, 3); orb(c, '#7fe0a0', -36, -26); },
    predatorStance: (c) => { rise(c, flame('#4fd08a', '#e8fff0'), 30, 46, -18, 26, -18, -36, 0.05); rise(c, flame('#4fd08a', '#e8fff0'), 30, 46, 18, 26, 18, -36, 0.12); ring(c, 100, '#4fd08a', 0.2, 3); orb(c, '#e8fff0', -40, -24); orb(c, '#e8fff0', 40, -24); },
    archerAdvent: (c) => { pillar(c, 56, 120, grad('rgba(120,230,170,', 'rgba(140,240,190,.85)'), '#4fd08a', 0); for (let i = 0; i < 4; i++) rise(c, star('#e8fff0'), 20, 20, -36 + i * 24, 30, -36 + i * 24, -42, 0.08 * i); ring(c, 116, '#4fd08a', 0.15, 3); orb(c, '#e8fff0', -44, -30); orb(c, '#e8fff0', 44, -30); },
    heroAdvent: (c) => { pillar(c, 70, 140, grad('rgba(255,235,150,', 'rgba(255,225,110,.9)'), '#ffd45a', 0); rise(c, sword, 32, 92, 0, 40, 0, -20, 0.08); ring(c, 100, '#fff3b8', 0.05, 3); ring(c, 140, '#ffd45a', 0.18, 3); ring(c, 180, '#fff3b8', 0.3, 2.5); pop(c, star('#fff6d0'), 56, 56, 0, -4, 0, 0.2); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; orb(c, '#ffd45a', Math.round(Math.cos(a) * 64), Math.round(Math.sin(a) * 64)); } },
  };
})();
