/* ================= 演習場（自分の火力を測る） =================
   木人を相手に、実際の戦闘処理（battleRound）を回して 1ターン最大火力・平均火力・耐久などを測る。
   測定は一時的な状態の中で行い、終わったらHP/MP/薬/乱数/装備スキルを元に戻す（セーブ・ログ・音・実績・統計には触れない）。
   結果は保存しない。表示は、測定した1回分の記録を戦闘画面ふうのアリーナで再生する。 */
const RANGE_CFG = {
  turns: 20,          // 1回の測定のターン数
  trials: 20,         // 平均を取る回数（乱数の揺れを減らす）
  hitPct: 0.03,       // 木人の反撃: 最大HPの約3%/ターン（被弾で積み上がる系・バフの持続を進めるため）
  survCap: 80, survTrials: 8,
  defs: [{ id: 'zero', name: '防御0', note: '素の火力' }, { id: 'std', name: '標準', note: '目標ボス相当' }, { id: 'high', name: '高防御', note: '目標ボスの2倍' }]
};
function rangeGoal(p) {
  const g = dgNextGoal(p);
  return g || { d: DUNGEONS[DUNGEONS.length - 1], df: DIFFS[DIFFS.length - 1] };
}
// 目標ダンジョンのボスの数値（spawnEnemy の通常ダンジョン・ボスと同じ式。テストで実際の値と照合する）
function rangeBossStats(goal) {
  const d = goal.d, df = goal.df, run = { d, df, floors: df.floors, floor: df.floors };
  const S = scaleOf(run, df.floors), ease = earlyEase(d.id, df.id), Sa = Math.pow(S, TUNE.atkExp), base = d.boss;
  return {
    id: base.id, shape: base.shape, name: (df.bossPrefix || '') + base.name,
    hp: Math.max(1, Math.round(base.hp * S * TUNE.hpScale * TUNE.bossHp * ease.hp)),
    atk: Math.max(1, Math.round(base.atk * Sa * TUNE.atkScale * TUNE.bossAtk * ease.atk)),
    def: Math.round(base.def * Sa * TUNE.defScale * TUNE.bossDef)
  };
}
function rangeSeed(n) { let s = (n * 2654435761 + 12345) >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function rangeSandbox(fn) {
  const p = G.p, sv = { run: G.run, hl: G.headless, ar: G._arena, hp: p.hp, mp: p.mp, eq: p.equippedSkills, pot: p.potions, rng };
  try { G.headless = true; G._arena = true; p.potions = { hp: 0, mp: 0 }; return fn(); }
  finally { G.run = sv.run; G.headless = sv.hl; G._arena = sv.ar; p.hp = sv.hp; p.mp = sv.mp; p.equippedSkills = sv.eq; p.potions = sv.pot; rng = sv.rng; }
}
function rangeFreshRun(goal, en) {
  const p = G.p;
  G.run = { d: goal.d, df: goal.df, floors: goal.df.floors, floor: 1, cleared: 0, phase: 'battle', enemy: en, guard: 0, gold: 0, sp: 0, items: [], potions: { hp: 0, mp: 0 }, kills: 0, startLv: p.lv, skKey: '', skillCt: {} };
  p.hp = maxHp(p); p.mp = maxMp(p);
  return G.run;
}
const rangeDummy = (def, atk) => ({ id: 'range_dummy', name: '木人', shape: 'boss', boss: false, miniboss: false, hp: 1e12, maxHp: 1e12, firstHit: true, atk: atk || 1, def, exp: 0, gold: 0 });
function rangeCritRate(p) {
  const pb = masteryBonus(p), pcb = p.passiveSkills ? passiveBonus(p) : { critAdd: 0 };
  return Math.min(1, 0.1 + (pb.critAdd || 0) + (pcb.critAdd || 0));
}
// 測定の本体。defId: 'zero' | 'std' | 'high'
function rangeMeasure(defId) {
  const p = G.p, goal = rangeGoal(p), boss = rangeBossStats(goal), T = RANGE_CFG.turns, N = RANGE_CFG.trials;
  const def = defId === 'zero' ? 0 : defId === 'high' ? boss.def * 2 : boss.def;
  const slots = (p.equippedSkills || []).filter(id => id && SK[id]);
  const res = { goal, boss, def, defId, turns: T, trials: N, slots, crit: rangeCritRate(p), critMult: 1.5 };
  rangeSandbox(() => {
    // --- 1) 木人への火力（N回 × Tターン）---
    const traces = [];
    for (let k = 0; k < N; k++) {
      rng = rangeSeed(k + 1);
      const run = rangeFreshRun(goal, rangeDummy(def)), en = run.enemy, tr = [];
      for (let t = 0; t < T; t++) {
        en.atk = Math.max(1, Math.round(maxHp(p) * RANGE_CFG.hitPct * (40 + playerDef(p)) / 40));
        run.lastTaken = 0; battleRound(); en.hp = en.maxHp;
        tr.push({ d: run.lastDealt || 0, a: run.lastAct, c: run.lastCrits || 0, mp: p.mp });
        if (p.hp <= 0) { p.hp = 1; }
      }
      traces.push(tr);
    }
    const all = traces.flat(), sum = a => a.reduce((x, y) => x + y.d, 0);
    const best = all.reduce((m, x) => x.d > m.d ? x : m, all[0]);
    const nc = all.filter(x => !x.c); const bestNc = nc.length ? nc.reduce((m, x) => x.d > m.d ? x : m, nc[0]) : best;
    const atkTurns = all.filter(x => x.d > 0);
    res.max = { d: best.d, a: best.a, c: best.c > 0 }; res.maxNc = { d: bestNc.d, a: bestNc.a };
    res.avg = sum(all) / all.length; res.avgAtk = atkTurns.length ? sum(atkTurns) / atkTurns.length : 0;
    const mean = (from, to) => { let s = 0, n = 0; traces.forEach(tr => tr.slice(from, to).forEach(x => { s += x.d; n++; })); return n ? s / n : 0; };
    res.early = mean(0, 3); res.late = mean(10, T);
    res.curve = Array.from({ length: T }, (_, i) => traces.reduce((s, tr) => s + tr[i].d, 0) / N);
    res.trace = traces[0];
    // MPが尽きるまでのターン数（装備スキルの最小消費MPを下回るまで）
    const costs = slots.filter(id => SK[id].type !== 'heal').map(id => skillMpCost(p, SK[id])).filter(c => c > 0);
    if (!costs.length) res.mpTurns = null;
    else {
      const minC = Math.min(...costs);
      const ts = traces.map(tr => { const i = tr.findIndex(x => x.mp < minC); return i < 0 ? T + 1 : i + 1; });
      res.mpTurns = ts.reduce((a, b) => a + b, 0) / ts.length; res.mpOver = ts.every(x => x > T);
    }
    // --- 2) スキル別の単発ダメージ（装備中の攻撃スキル・通常攻撃）---
    res.skills = [{ id: 'attack', name: '通常攻撃', type: 'atk' }].concat(slots.map(id => ({ id, name: SK[id].name, type: SK[id].type, s: SK[id] }))).map(r => {
      if (r.type !== 'atk') return r;
      const ds = [], ncs = [];
      for (let k = 0; k < 12; k++) {
        rng = rangeSeed(100 + k);
        const run = rangeFreshRun(goal, rangeDummy(def));
        p.equippedSkills = r.id === 'attack' ? [] : [r.id];
        playerAct(); ds.push(run.lastDealt || 0); if (!run.lastCrits) ncs.push(run.lastDealt || 0);
      }
      const m = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
      r.avg = m(ds); r.nc = m(ncs) != null ? m(ncs) : r.avg;
      return r;
    });
    // --- 3) 耐久と回復力（目標ボスの攻撃を受け続ける。薬なし。ボスのHPは減らさない）---
    const sv = [], hl = [];
    for (let k = 0; k < RANGE_CFG.survTrials; k++) {
      rng = rangeSeed(500 + k);
      const en = rangeDummy(boss.def, boss.atk); en.boss = true; en.hp = en.maxHp = 1e12;
      const run = rangeFreshRun(goal, en); let n = 0, healed = 0;
      while (n < RANGE_CFG.survCap) {
        const hp0 = p.hp; run.lastTaken = 0; battleRound(); n++; en.hp = en.maxHp;
        healed += Math.max(0, (p.hp - hp0) + (run.lastTaken || 0));
        if (p.hp <= 0) break;
      }
      sv.push(n); hl.push(healed / n);
    }
    res.surv = sv.reduce((a, b) => a + b, 0) / sv.length; res.survMin = Math.min(...sv); res.survCap = sv.every(x => x >= RANGE_CFG.survCap);
    res.heal = hl.reduce((a, b) => a + b, 0) / hl.length; res.hpMax = maxHp(p);
  });
  return res;
}

/* ---------- 表示 ---------- */
const rangeAct = id => id === 'attack' ? '通常攻撃' : (SK[id] ? SK[id].name : id);
function rangeDummySvg() {
  return `<svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true"><rect x="29" y="14" width="6" height="46" rx="2" fill="#8a5a32"/><rect x="14" y="22" width="36" height="6" rx="3" fill="#a06c3c"/><circle cx="32" cy="12" r="9" fill="#d8b878" stroke="#7a5230" stroke-width="2"/><circle cx="32" cy="12" r="5" fill="none" stroke="#c0392b" stroke-width="2"/><circle cx="32" cy="12" r="1.6" fill="#c0392b"/><rect x="22" y="58" width="20" height="4" rx="2" fill="#5a3b20"/></svg>`;
}
function rangeFxTarget() {
  return { isDebug: true, arena: $('#rng-arena'), layer: $('#rng-layer'), fp: $('#rng-player'), fe: $('#rng-enemy'), nm: null, timerHost: G._rangeFx = G._rangeFx || { cleanupTimer: null, rageBurstTimer: null }, speed: Math.max(1, (G.range && G.range.speed) || 1), forceFx: true, buffTone: 'none' };
}
function rangeBars(curve) {
  const W = 320, H = 90, n = curve.length, mx = Math.max(1, ...curve), bw = W / n;
  const bars = curve.map((v, i) => { const h = Math.max(1, Math.round(v / mx * (H - 14))); return `<rect x="${(i * bw + 1).toFixed(1)}" y="${H - h}" width="${(bw - 2).toFixed(1)}" height="${h}" rx="1.5" fill="var(--accent)" opacity=".85"><title>${i + 1}ターン目 平均${fmt(Math.round(v))}</title></rect>`; }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="rng-bars" role="img" aria-label="ターンごとの平均ダメージ">${bars}</svg><div class="rng-bar-ax"><span>1</span><span>ターン</span><span>${n}</span></div>`;
}
function rangeResultHtml(r) {
  const f = x => fmt(Math.round(x));
  const card = (k, v, sub) => `<div class="rng-card"><small>${k}</small><b>${v}</b>${sub ? `<span>${sub}</span>` : ''}</div>`;
  const skRows = r.skills.map(s => s.type === 'atk'
    ? `<tr><td>${esc(s.name)}</td><td>${s.id === 'attack' ? '—' : `${SK[s.id].hits}回×${SK[s.id].mult || '可変'}倍`}</td><td><b>${f(s.avg)}</b></td><td>${f(s.nc)}</td></tr>`
    : `<tr><td>${esc(s.name)}</td><td colspan="3" class="sub">${s.type === 'heal' ? '回復' : '強化'}：${esc((s.s && s.s.desc) || '')}</td></tr>`).join('');
  const mpTxt = r.mpTurns == null ? 'MP消費なし' : r.mpOver ? `${r.turns}ターン以上` : `約${r.mpTurns.toFixed(1)}ターン`;
  const survTxt = r.survCap ? `${RANGE_CFG.survCap}ターン以上` : `約${r.surv.toFixed(1)}ターン`;
  return `<div class="rng-grid">
    ${card('1ターン最大火力', f(r.max.d), `${esc(rangeAct(r.max.a))}${r.max.c ? '（会心）' : ''}`)}
    ${card('最大（会心なし）', f(r.maxNc.d), esc(rangeAct(r.maxNc.a)))}
    ${card('平均火力／ターン', f(r.avg), `攻撃ターンのみ ${f(r.avgAtk)}`)}
    ${card('初動 → 後半', `${f(r.early)} → ${f(r.late)}`, '1〜3ターン → 11〜20ターン')}
    ${card('MPが持つ目安', mpTxt, '装備スキルの最小消費MPを下回るまで')}
    ${card('会心', `${Math.round(r.crit * 100)}%`, `会心時 ×${r.critMult}`)}
    ${card('耐久（生存ターン数）', survTxt, `目標ボス「${esc(r.boss.name)}」の攻撃を薬なしで`)}
    ${card('回復力／ターン', f(r.heal), `最大HP ${fmt(r.hpMax)} の ${(r.heal / r.hpMax * 100).toFixed(1)}%`)}
  </div>
  <h3 class="rng-h">ターンごとの平均ダメージ</h3>${rangeBars(r.curve)}
  <h3 class="rng-h">装備スキル別の単発ダメージ</h3>
  <div class="rng-tw"><table class="rng-tb"><thead><tr><th>スキル</th><th>倍率</th><th>平均</th><th>会心なし</th></tr></thead><tbody>${skRows}</tbody></table></div>
  <p class="sub rng-note">条件：木人（防御${fmt(Math.round(r.def))}）に${r.turns}ターン×${r.trials}回の平均。木人は最大HPの約${Math.round(RANGE_CFG.hitPct * 100)}%で反撃し、薬は使いません。敵のHPは減らないため、「奇襲」などHP依存のスキルは満タンの敵を相手にした値、「背水」は被弾に応じた値です。耐久・回復力は目標ダンジョン（${esc(r.goal.d.id)}「${esc(r.goal.d.name)}」${esc(r.goal.df.name)}）のボスを相手にした値です。</p>`;
}
function renderRangeFacility(p) {
  const R = G.range = G.range || { def: 'std', speed: 1, phase: 'idle', res: null, i: 0 };
  const inRun = !!G.run;
  const defBtns = RANGE_CFG.defs.map(d => `<button class="btn small${R.def === d.id ? ' on' : ''}" aria-pressed="${R.def === d.id}" data-act="rangeDef" data-v="${d.id}">${d.name}<small>${d.note}</small></button>`).join('');
  const spdBtns = [1, 2, 4].map(v => `<button class="btn small${R.speed === v ? ' on' : ''}" aria-pressed="${R.speed === v}" data-act="rangeSpeed" data-v="${v}">×${v}</button>`).join('');
  const running = R.phase === 'run';
  return `<h2>🎯 演習場</h2>
    <p class="sub" style="margin:0 0 8px">木人を相手に、今の装備・スキル・ビルドの火力を測ります。無料で、セーブや所持品には影響しません（薬も使いません）。</p>
    <div class="rng-row"><span class="sub">木人の防御</span>${defBtns}</div>
    <div class="arena fxd-arena rng-arena" id="rng-arena">
      <div class="fx-layer" id="rng-layer" aria-hidden="true"></div>
      <div class="arena-row">
        <div class="fighter" id="rng-player"><div class="spr" id="rng-spr-player">${getPlayerSVG()}</div><div class="fname">勇者</div></div>
        <div class="fighter" id="rng-enemy"><div class="spr" id="rng-spr-enemy">${rangeDummySvg()}</div><div class="fname">木人</div></div>
      </div>
    </div>
    <div class="rng-status" id="rng-status" aria-live="polite">${running ? '' : R.phase === 'done' ? '測定完了' : '「測定開始」を押すと、20ターンの戦いが始まります。'}</div>
    <div class="rng-row"><button class="btn primary" data-act="rangeStart" ${inRun || running ? 'disabled' : ''}>${R.phase === 'done' ? 'もう一度測る' : '測定開始'}</button>
      <button class="btn small" data-act="rangeSkip" ${running ? '' : 'disabled'}>結果へスキップ</button><span class="sub">速度</span>${spdBtns}</div>
    <div id="rng-result">${R.phase === 'done' && R.res ? rangeResultHtml(R.res) : ''}</div>`;
}
function rangeStop() { if (G._rangeT) { clearInterval(G._rangeT); G._rangeT = null; } }
function rangeFinish() {
  rangeStop(); const R = G.range; if (!R || !R.res) return;
  R.phase = 'done'; R.i = R.res.trace.length;
  if (document.getElementById('rng-arena')) renderTown();
}
function rangeStep() {
  const R = G.range; if (!R || R.phase !== 'run' || !document.getElementById('rng-arena')) { rangeStop(); return; }
  const tr = R.res.trace; if (R.i >= tr.length) { rangeFinish(); return; }
  const x = tr[R.i], host = document.getElementById('rng-spr-enemy'), t = rangeFxTarget();
  R.i++; R.total = (R.total || 0) + x.d;
  try { if (x.a !== 'attack' && SK[x.a]) playSkillFx(x.a, Math.max(1, SK[x.a].hits || 1), t); } catch (e) {}
  if (x.d > 0 && host) {
    const s = document.createElement('span'); s.className = 'pop ' + (x.c ? 'crit' : 'dmg'); s.textContent = x.c ? 'CRITICAL!\n' + fmt(x.d) : fmt(x.d); host.appendChild(s);
    setTimeout(() => s.remove(), 900);
  }
  const st = document.getElementById('rng-status');
  if (st) st.textContent = `${R.i} / ${tr.length} ターン　${rangeAct(x.a)}${x.d > 0 ? `　${fmt(x.d)}ダメージ` : ''}　累計 ${fmt(R.total)}`;
  if (R.i >= tr.length) setTimeout(rangeFinish, 500 / R.speed + 200);
}
function rangeStart() {
  if (G.run) { toast('ダンジョン攻略中は使えません'); return; }
  const R = G.range = G.range || { def: 'std', speed: 1 };
  rangeStop();
  R.res = rangeMeasure(R.def); R.phase = 'run'; R.i = 0; R.total = 0;
  renderTown();
  const tick = () => rangeStep();
  G._rangeT = setInterval(tick, Math.round(700 / R.speed));
}
Object.assign(ACTS, {
  rangeDef(d) { rangeStop(); const R = G.range = G.range || { speed: 1 }; R.def = d.v; R.phase = 'idle'; R.res = null; renderTown(); },
  rangeSpeed(d) { const R = G.range = G.range || { def: 'std' }; R.speed = Number(d.v) || 1; if (R.phase === 'run') { rangeStop(); G._rangeT = setInterval(rangeStep, Math.round(700 / R.speed)); } renderTown(); },
  rangeStart() { rangeStart(); },
  rangeSkip() { rangeFinish(); }
});
