/* ================= デイリーダンジョン「鐘の試練」 ================= */
const dailyTheme = (date = new Date()) => DAILY_THEMES[date.getDay()];

// プレイヤーの強さ → 敵の強さ係数S。戦闘力とLvの両方を見て、既存ダンジョンの実測テーブルから補間する
let _dailyTbl = null;
function dailyTable() {
  if (_dailyTbl) return _dailyTbl;
  const cells = [];
  for (const d of DUNGEONS) d.rec.forEach((rec, i) => cells.push({ rec, pw: refPower(d, i), pow: d.pow[i] }));
  const mono = (key) => {
    const a = [...cells].sort((x, y) => x[key] - y[key] || x.pow - y.pow), out = []; let mx = 0;
    for (const c of a) { mx = Math.max(mx, c.pow); if (out.length && out[out.length - 1].x === c[key]) out[out.length - 1].y = mx; else out.push({ x: c[key], y: mx }); }
    return out;
  };
  return (_dailyTbl = { pw: mono('pw'), lv: mono('rec') });
}
function dailyInterp(t, x) {
  if (x <= t[0].x) return Math.max(0.25, t[0].y * x / Math.max(1, t[0].x));
  for (let i = 1; i < t.length; i++) if (x <= t[i].x) { const a = t[i - 1], b = t[i]; return a.y + (b.y - a.y) * (x - a.x) / Math.max(1e-9, b.x - a.x); }
  return t[t.length - 1].y;
}
function dailyScale(p, dfId) {
  const dfx = DAILY_DIFFS.find(x => x.id === dfId) || DAILY_DIFFS[1];
  const T = dailyTable();
  const sPw = dailyInterp(T.pw, playerPower(p)), sLv = dailyInterp(T.lv, p.lv);
  return Math.min(sPw, sLv * 1.25) * DAILY_CFG.ease * dfx.mul;
}

function ensureDaily(p) {
  if (!p.daily || typeof p.daily !== 'object') p.daily = {};
  const d = p.daily;
  if (typeof d.date !== 'string') d.date = '';
  d.used = Math.max(0, Math.floor(Number(d.used) || 0)); d.clears = Math.max(0, Math.floor(Number(d.clears) || 0));
  if (d.date !== todayStr()) { d.date = todayStr(); d.used = 0; }   // 日付が変わったら回数回復
  return d;
}
// 表示用（セーブ内容を書き換えない）。日付が変わっていれば使用回数0として扱う
const dailyUsed = p => (p.daily && p.daily.date === todayStr()) ? p.daily.used : 0;
const dailyLeft = p => Math.max(0, DAILY_CFG.perDay - dailyUsed(p));

function dailyDfOf(id) { return DAILY_DIFFS.find(x => x.id === id) || DAILY_DIFFS[1]; }
function startDailyRun(dfId) {
  if (G.run) return;
  const p = G.p, st = ensureDaily(p);
  if (st.used >= DAILY_CFG.perDay) { toast('今日の挑戦回数は使い切りました。日付が変わると回復します'); return; }
  const th = dailyTheme(), src = dungeonOf(th.src), dfx = dailyDfOf(dfId || G.dailyDf);
  st.used++;
  const d = Object.assign({}, src, { name: '鐘の試練', maxStar: 4, bossMaxStar: undefined });
  G.run = {
    d, df: DIFFS[1], floors: DAILY_CFG.floors, floor: 0, cleared: 0, phase: 'next', enemy: null, queued: null, guard: 0,
    gold: 0, sp: 0, items: [], potions: { hp: 0, mp: 0 }, kills: 0, startLv: p.lv, skKey: '', skillCt: {},
    daily: { theme: th, dfx, df: dfx.id, S0: dailyScale(p, dfx.id), expM: (th.bonus.exp || 1), goldM: (th.bonus.gold || 1) }
  };
  G.run.snap = statSnap(p);
  G.view = 'dungeon';
  $('#log').innerHTML = '';
  addLog(`鐘の試練「${th.name}」（${dfx.name}・全${DAILY_CFG.floors}階層・今日あと${DAILY_CFG.perDay - st.used}回）に突入した！`, 'l-sys');
  save();
  renderAll(); ensureLoop();
}

// finishRun から呼ぶ。結果の補足 {drops, gold, sp, chest} を返す
function dailyFinish(run, result) {
  const p = G.p, th = run.daily.theme, st = ensureDaily(p), out = { drops: 0, clearGold: 0, sp: 0, chest: null, theme: th, df: run.daily.df, dfName: run.daily.dfx.name };
  if (result === 'clear') {
    st.clears++;
    out.drops = run.daily.dfx.drops + (th.bonus.drops || 0);
    out.clearGold = Math.round(DAILY_CFG.clearGoldBase * run.daily.S0 / run.daily.dfx.mul * run.daily.dfx.gold * (th.bonus.gold || 1));
    out.sp = th.bonus.sp || 0;
    p.gold += out.clearGold; p.sp += out.sp; p.stats.clears++;
    addDrops(out.drops, '鐘の試練');
    if (th.bonus.chest) {
      const it = genItem(DIFFS[1], true, null, 4);
      receiveItem(it); run.items.push(it); out.chest = it;
    }
  }
  if (run.daily.weekly) weeklyFinish(run, result, out);
  p.hp = result === 'defeat' ? Math.max(1, Math.round(maxHp(p) * 0.25)) : maxHp(p);
  return out;
}

function renderDailyCard(p) {
  const th = dailyTheme(), left = dailyLeft(p), dfx = dailyDfOf(G.dailyDf);
  const pips = Array.from({ length: DAILY_CFG.perDay }, (_, i) => `<i class="dl-pip${i < left ? ' on' : ''}"></i>`).join('');
  const seg = DAILY_DIFFS.map(x => `<button class="seg-b ${x.id === dfx.id ? 'on' : ''}" aria-pressed="${x.id === dfx.id}" data-act="dailyDf" data-df="${x.id}">${x.name}<small>${x.tag}</small></button>`).join('');
  return `<article class="panel dcard dc-card dl-card" style="--a1:#2a2410;--a2:#14110a;--ac:#ffd45a">
    ${dgBanner(th.src, '鐘', `⏳ 日替わりダンジョン`, `鐘の試練「${esc(th.name)}」`, '')}
    <div class="dc-body">
    <p class="dc-blurb">敵の強さは今の自分に合わせて自動で調整されます。難易度は好きに選べます。1日3回まで、日付が変わると回復。</p>
    <div class="seg dl-seg" role="group" aria-label="難易度">${seg}</div>
    <p class="dc-info">全 <b>${DAILY_CFG.floors}階層</b>　今日の曜日ボーナス <b>${esc(th.bonusTxt)}</b><br>踏破報酬 <b>💧${dfx.drops + (th.bonus.drops || 0)}</b> ＋ Gold<span class="dl-pips" aria-label="残り${left}回">${pips}</span> 残り <b>${left}</b> / ${DAILY_CFG.perDay} 回</p>
    <button class="btn primary wide" data-act="goDaily" ${left > 0 ? '' : 'disabled'}>${left > 0 ? `${dfx.name}で挑戦する` : '本日は終了（明日また）'}</button>
    ${left === 0 ? adButtonHtml('daily') : ''}
    ${dailyNoteHtml(th)}
    </div></article>`;
}
const WD_NAMES = ['日', '月', '火', '水', '木', '金', '土'];
// 日替わりの「もらえるもの」の説明（難易度ごとのしずく・曜日ごとのボーナスの一覧）
function dailyNoteHtml(th) {
  const dr = DAILY_DIFFS.map(x => `${x.name}${x.drops}`).join('／'), n = DAILY_DIFFS.find(x => x.id === 'normal'), h = DAILY_DIFFS.find(x => x.id === 'hard');
  const rows = DAILY_THEMES.map(t => `<tr class="${t.wd === th.wd ? 'today' : ''}"><td>${WD_NAMES[t.wd]}${t.wd === th.wd ? '（今日）' : ''}</td><td>${esc(t.bonusTxt)}</td></tr>`).join('');
  return `<div class="dc-note"><h4>もらえるもの（踏破したとき・1回ごと）</h4>
    <p>💧 <b>鐘のしずく</b>　${dr}　＋曜日ボーナス</p>
    <p>💰 <b>Gold</b>　強いほど多い（${esc(h.name)}は${esc(n.name)}の約${(h.gold / n.gold).toFixed(1)}倍）</p>
    <p>途中で倒れると踏破報酬はもらえません。1日${DAILY_CFG.perDay}回、日付が変わると回復します。</p>
    <table class="dc-tb"><thead><tr><th>曜日</th><th>ボーナス</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

/* ================= 週課「鐘の週課」・塔の週間到達報酬 ================= */
// 週番号（月曜0時で切り替わる。端末の日付基準）
function weekIndex(date = new Date()) { const dayNum = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000); return Math.floor((dayNum - 4) / 7); }
const weeklyModOf = wk => WEEKLY_MODS[((wk % WEEKLY_MODS.length) + WEEKLY_MODS.length) % WEEKLY_MODS.length];
const WEEKLY_SRC = ['L', 'M', 'N', 'O'];
const weeklySrcOf = wk => { const th = DAILY_THEMES[((wk % DAILY_THEMES.length) + DAILY_THEMES.length) % DAILY_THEMES.length]; return Object.assign({}, th, { src: WEEKLY_SRC[((wk % WEEKLY_SRC.length) + WEEKLY_SRC.length) % WEEKLY_SRC.length] }); };
// 週課の走行中（終了前）だけ、条件を返す
function weeklyMod() { const r = G.run; return r && r.daily && r.daily.weekly && !r.daily.weekly.done ? r.daily.weekly.mod : null; }
const weeklyHpMult = () => { const m = weeklyMod(); return m && m.hpMult ? m.hpMult : 1; };
function ensureWeekly(p) {
  if (!p.weekly || typeof p.weekly !== 'object') p.weekly = {};
  const w = p.weekly, wk = weekIndex();
  const n = (v, lo = 0, hi = 1e6) => Math.max(lo, Math.min(hi, Math.floor(Number(v) || 0)));
  w.streak = n(w.streak, 0, 999); w.lastClearWk = Number.isFinite(Number(w.lastClearWk)) ? Math.floor(Number(w.lastClearWk)) : -999;
  if (w.wk !== wk) { w.wk = wk; w.cleared = false; w.towerBest = 0; w.towerGot = []; }
  w.cleared = !!w.cleared; w.towerBest = n(w.towerBest, 0, 500);
  w.towerGot = Array.isArray(w.towerGot) ? w.towerGot.map(Number).filter(f => WEEKLY_TOWER.some(r => r.floor === f)) : [];
  if (w.date !== todayStr()) { w.date = todayStr(); w.used = 0; }
  w.used = n(w.used, 0, 99);
  return w;
}
const weeklyLeft = p => { const w = p.weekly; return w && w.date === todayStr() ? Math.max(0, WEEKLY_CFG.perDay - (w.used || 0)) : WEEKLY_CFG.perDay; };
// 連続クリアの表示値（先週までつながっていなければ0）
const weeklyStreakNow = p => { const w = p.weekly; return w && w.lastClearWk >= weekIndex() - 1 ? (w.streak || 0) : 0; };
// 報酬の付与（守り札・しずく・石・コイン）。付与内容の文字列を返す
function grantRewards(p, r, label) {
  const parts = [];
  if (r.charms) { p.charms = Math.min(SMITH_RULE.charmMax, (p.charms || 0) + r.charms); parts.push(`🛡️守り札${r.charms}枚`); }
  if (r.drops) { addDrops(r.drops, label); parts.push(`💧鐘のしずく${r.drops}`); }
  if (r.stones) for (const [id, n] of Object.entries(r.stones)) { p.stones[id] = Math.min(999, (p.stones[id] || 0) + n); const st = STONES.find(s => s.id === id); parts.push(`${st ? st.name : id}×${n}`); }
  if (r.coins) { p.tower = p.tower || { best: 0, coins: 0, totalCoins: 0, title: null, titles: [] }; p.tower.coins = (p.tower.coins || 0) + r.coins; p.tower.totalCoins = (p.tower.totalCoins || 0) + r.coins; parts.push(`🪙${r.coins}`); }
  return parts.join('・');
}
function startWeeklyRun() {
  if (G.run) return;
  const p = G.p;
  if (!p.ending) { toast('本編クリア後に挑戦できます'); return; }
  const w = ensureWeekly(p);
  if (w.used >= WEEKLY_CFG.perDay) { toast('今日の挑戦回数は使い切りました。日付が変わると回復します'); return; }
  const wk = w.wk, mod = weeklyModOf(wk), th0 = weeklySrcOf(wk), src = dungeonOf(th0.src);
  w.used++;
  const d = Object.assign({}, src, { name: '鐘の週課', maxStar: 4, bossMaxStar: undefined });
  const dfx = { id: 'weekly', name: '週課', mul: WEEKLY_CFG.mul, drops: 0, gold: 1 };
  const th = { name: `鐘の週課「${mod.name}」`, src: th0.src, icon: mod.icon, bonus: {}, bonusTxt: '' };
  G.run = {
    d, df: DIFFS[1], floors: WEEKLY_CFG.floors, floor: 0, cleared: 0, phase: 'next', enemy: null, queued: null, guard: 0,
    gold: 0, sp: 0, items: [], potions: { hp: 0, mp: 0 }, kills: 0, startLv: p.lv, skKey: '', skillCt: {}, turns: 0,
    daily: { theme: th, dfx, df: 'weekly', S0: dailyScale(p, DAILY_DIFFS[1].id) * WEEKLY_CFG.mul * (mod.mulAdj || 1), expM: 1, goldM: 1, weekly: { mod, done: false } }
  };
  G.run.snap = statSnap(p);
  p.hp = Math.min(p.hp, maxHp(p)); p.mp = Math.min(p.mp, maxMp(p));
  G.view = 'dungeon';
  $('#log').innerHTML = '';
  addLog(`鐘の週課「${mod.name}」（${mod.desc}・全${WEEKLY_CFG.floors}階層・今日あと${WEEKLY_CFG.perDay - w.used}回）に突入した！`, 'l-sys');
  save();
  renderAll(); ensureLoop();
}
// dailyFinish から呼ぶ。条件の効果を解除し、週の初回クリア報酬を付与して out.weeklyLines に積む
function weeklyFinish(run, result, out) {
  const p = G.p, w = ensureWeekly(p);
  run.daily.weekly.done = true;   // 以後（HP全回復など）は条件を外す
  out.weekly = true; out.weeklyLines = [];
  if (result !== 'clear') return;
  out.drops = 0; out.clearGold = out.clearGold || 0;
  if (w.cleared) { out.weeklyLines.push('今週の初回クリア報酬は受け取り済みです'); return; }
  w.cleared = true;
  w.streak = (w.lastClearWk === w.wk - 1) ? w.streak + 1 : 1; w.lastClearWk = w.wk;
  out.weeklyLines.push('今週の初回クリア報酬：' + grantRewards(p, WEEKLY_CFG.clear, '鐘の週課'));
  if (w.streak % WEEKLY_CFG.streakEvery === 0) {
    out.weeklyLines.push(`${w.streak}週連続クリア！ ` + grantRewards(p, { charms: WEEKLY_CFG.streakCharms }, '鐘の週課'));
    if (!p.tower.titles.includes(WEEKLY_CFG.streakTitle)) { p.tower.titles.push(WEEKLY_CFG.streakTitle); const t = TOWER_TITLES.find(x => x.id === WEEKLY_CFG.streakTitle); out.weeklyLines.push(`称号「${t ? t.name : ''}」を獲得！`); }
  } else out.weeklyLines.push(`連続 ${w.streak}週（あと${WEEKLY_CFG.streakEvery - (w.streak % WEEKLY_CFG.streakEvery)}週で報酬）`);
}
// 塔の終了時に呼ぶ。今週の最高階を更新し、新しく届いた到達報酬を付与する（付与の文字列の配列を返す）
function weeklyTowerCheck(p, reached) {
  const w = ensureWeekly(p), lines = [];
  w.towerBest = Math.max(w.towerBest, reached);
  for (const r of WEEKLY_TOWER) {
    if (w.towerBest >= r.floor && !w.towerGot.includes(r.floor)) { w.towerGot.push(r.floor); lines.push(`${r.floor}階：` + grantRewards(p, r, '塔の週間報酬')); }
  }
  return lines;
}
function renderWeeklyCard(p) {
  const w = ensureWeekly(p), wk = w.wk, mod = weeklyModOf(wk), th = weeklySrcOf(wk), left = weeklyLeft(p), st = weeklyStreakNow(p);
  const pips = Array.from({ length: WEEKLY_CFG.perDay }, (_, i) => `<i class="dl-pip${i < left ? ' on' : ''}"></i>`).join('');
  const rw = grantPreview(WEEKLY_CFG.clear);
  const towerRows = WEEKLY_TOWER.map(r => { const got = w.towerGot.includes(r.floor), reach = w.towerBest >= r.floor;
    return `<li class="${got ? 'wk-got' : ''}">${got ? '✓ ' : reach ? '🎁 ' : ''}${r.floor}階：${grantPreview(r)}</li>`; }).join('');
  return `<article class="panel dcard dc-card dl-card" style="--a1:#10242a;--a2:#0a1418;--ac:#6fe0c8">
    ${dgBanner(th.src, '週', `${mod.icon} 週替わりの挑戦`, `鐘の週課「${esc(mod.name)}」`, '')}
    <div class="dc-body">
    <p class="dc-blurb">毎週月曜に条件が変わる挑戦です。<b>${esc(mod.name)}</b>：${esc(mod.desc)}。今週の敵は「${esc(dungeonOf(th.src).name)}」から借ります。</p>
    <p class="dc-info">全 <b>${WEEKLY_CFG.floors}階層</b>　今週の初回クリア報酬 <b>${w.cleared ? '✓ 受取済み' : rw}</b><br>連続クリア <b>${st}週</b>（${WEEKLY_CFG.streakEvery}週ごとに守り札${WEEKLY_CFG.streakCharms}枚、初回は称号）<span class="dl-pips" aria-label="今日の残り回数">${pips}</span></p>
    ${p.ending ? `<button class="btn primary wide" data-act="goWeekly" ${left > 0 ? '' : 'disabled'}>${left > 0 ? '挑戦する' : '本日は終了（明日また）'}</button>` : '<button class="btn primary wide" disabled>🔒 本編クリアで解放</button>'}
    ${weeklyNoteHtml()}
    <h3 style="font-size:14px;margin:12px 0 4px">塔の週間到達報酬（今週の最高 <b>${w.towerBest}</b> 階）</h3>
    <ul class="wk-list" style="margin:0;padding-left:18px;font-size:12px">${towerRows}</ul>
    </div></article>`;
}
// 週課の「もらえるもの」の説明
function weeklyNoteHtml() {
  const chips = grantPreview(WEEKLY_CFG.clear).split('・').map(x => `<span class="dc-ch">${esc(x)}</span>`).join('');
  return `<div class="dc-note"><h4>もらえるもの</h4>
    <p><b>今週の初回クリアだけ</b>（週に1回）：</p><p>${chips}</p>
    <p>2回目以降のクリアは、Goldだけです。1日${WEEKLY_CFG.perDay}回まで挑戦できます。</p>
    <p><b>連続クリア</b>：続けて挑戦すると、${WEEKLY_CFG.streakEvery}週ごとに守り札${WEEKLY_CFG.streakCharms}枚（初回は称号）。1週空くと0に戻ります。</p></div>`;
}
function grantPreview(r) {
  const parts = [];
  if (r.charms) parts.push(`🛡️守り札${r.charms}`); if (r.drops) parts.push(`💧${r.drops}`);
  if (r.stones) for (const [id, n] of Object.entries(r.stones)) { const st = STONES.find(s => s.id === id); parts.push(`${st ? st.name : id}×${n}`); }
  if (r.coins) parts.push(`🪙${r.coins}`);
  return parts.join('・');
}

/* ================= 周回モード「鐘の巡り」 ================= */
function ensureCycle(p) {
  if (!p.cycle || typeof p.cycle !== 'object') p.cycle = {};
  const c = p.cycle;
  c.sel = Math.max(0, Math.min(5, Math.floor(Number(c.sel) || 0)));
  c.marks = Math.max(0, Math.min(99999, Math.floor(Number(c.marks) || 0)));
  if (!c.clr || typeof c.clr !== 'object') c.clr = {};
  if (!c.bought || typeof c.bought !== 'object') c.bought = {};
  return c;
}
const cycleDone = (p, n) => { const c = p.cycle && p.cycle.clr && p.cycle.clr[n]; return DUNGEONS.filter(d => c && c[d.id]).length; };
// 挑戦できる最大の周回（本編クリアで1、前の周回の極級を全て踏破すると次が開く）
function cycleOpen(p) {
  if (!p.ending) return 0;
  let n = 1;
  while (n < 5 && cycleDone(p, n) >= DUNGEONS.length) n++;
  return n;
}
// 極級クリア時に呼ぶ。印の付与・周回の解放・称号を処理し、結果行を返す
function cycleClear(p, run) {
  const c = ensureCycle(p), n = run.cycle, cfg = CYCLE_CFG.rounds[n], res = { n, lines: [] };
  c.clr[n] = c.clr[n] || {};
  if (!c.clr[n][run.d.id]) {
    c.clr[n][run.d.id] = true; c.marks += cfg.marks;
    res.lines.push(`巡りの印 ${cfg.marks}個を獲得（初クリア・${cycleDone(p, n)}/${DUNGEONS.length}）`);
    if (cycleDone(p, n) >= DUNGEONS.length) {
      const tid = CYCLE_CFG.titles[n];
      if (!p.tower.titles.includes(tid)) { p.tower.titles.push(tid); const t = TOWER_TITLES.find(x => x.id === tid); res.lines.push(`称号「${t ? t.name : ''}」を獲得！`); }
      if (n < 5) res.lines.push(`🔁 巡り${n + 1}が開きました！`);
    }
  } else res.lines.push('この周回での初クリア報酬は受け取り済みです');
  return res;
}
function cycleBuy(id) {
  const p = G.p, c = ensureCycle(p), it = CYCLE_SHOP.find(x => x.id === id);
  if (!it) return false;
  if (it.once && c.bought[id]) { toast('購入済みです'); return false; }
  if (c.marks < it.cost) { toast('巡りの印が足りません'); return false; }
  if (it.give && it.give.charms && (p.charms || 0) >= SMITH_RULE.charmMax) { toast('守り札は上限です'); return false; }
  c.marks -= it.cost;
  if (it.once) c.bought[id] = true;
  if (it.give) grantRewards(p, it.give, '巡りの交換所');
  if (it.title && !p.tower.titles.includes(it.title)) p.tower.titles.push(it.title);
  save(); return true;
}
function renderCycleCard(p) {
  const open = cycleOpen(p), c = ensureCycle(p);
  if (!open) return `<article class="panel dcard is-locked"><div class="dc-body"><h3 style="margin:0 0 6px">🔁 鐘の巡り</h3><p class="dc-info">🔒 本編クリア（虚空の神殿・極級）で解放</p></div></article>`;
  const sel = Math.min(c.sel, open);
  const segs = [0, 1, 2, 3, 4, 5].map(n => `<button class="seg-b ${n === sel ? 'on' : ''}" aria-pressed="${n === sel}" data-act="cycleSel" data-n="${n}" ${n > open ? 'disabled' : ''}>${n === 0 ? '通常' : n > open ? '🔒' + n : n}</button>`).join('');
  const cfg = sel ? CYCLE_CFG.rounds[sel] : null;
  const info = sel ? `<b>巡り${sel}</b>：極級の敵 ×${cfg.mul}・EXP/Gold ×${cfg.expM}・レア装備が出やすい。各ダンジョンの初クリアで<b>巡りの印${cfg.marks}</b>（${cycleDone(p, sel)}/${DUNGEONS.length}）` : '通常の進行です。巡りを選ぶと、極級に挑む時だけ強い敵と報酬アップになります。';
  return `<article class="panel dcard" style="--a1:#2a1a10;--a2:#140c08;--ac:#ffb070"><div class="dc-body">
    <h3 style="margin:0 0 6px">🔁 鐘の巡り <small style="font-weight:400">（極級のみ）</small></h3>
    <div class="seg" style="grid-template-columns:repeat(6,1fr)" role="group" aria-label="周回">${segs}</div>
    <p class="dc-info">${info}</p>
    <div class="act" style="display:flex;gap:8px;flex-wrap:wrap"><span style="align-self:center">巡りの印 <b>${c.marks}</b></span><button class="btn" data-act="cycleShop">🎁 交換所</button></div>
  </div></article>`;
}
function openCycleShop() {
  const p = G.p, c = ensureCycle(p);
  const rows = CYCLE_SHOP.map(it => { const done = it.once && c.bought[it.id];
    return `<div class="row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin:6px 0"><span>${it.name}</span><button class="btn" data-act="cycleBuy" data-id="${it.id}" ${done || c.marks < it.cost ? 'disabled' : ''}>${done ? '購入済' : '印' + it.cost}</button></div>`; }).join('');
  $('#m-sheet').innerHTML = `<h2 id="m-title">🎁 巡りの交換所</h2><p class="sub" style="margin:0 0 8px">所持：巡りの印 <b>${c.marks}</b></p>${rows}<div class="act"><button class="btn" data-act="closeTowerModal">閉じる</button></div>`;
  $('#modal').hidden = false; G.modalOpen = true;
}
