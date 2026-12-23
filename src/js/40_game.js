
/* ================= toast ================= */
let toastTimer = null;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  if (/足りません|できません|不可|最大です|持てません/.test(msg)) Sound.play('error');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
}

/* ================= item generation ================= */
function rollRarity(diff, boost) {
  const cf = G.run && G.run.cycle ? CYCLE_CFG.rounds[G.run.cycle].rar : 1;
  const w = diff.rar.map((x, i) => [i, x * (i > 0 ? cf : 1) * (boost ? (i === 0 ? 0.35 : 1 + 0.5 * i) : 1)]);
  return weighted(w);
}
function genItem(diff, boost = false, slot = null, maxStar = MAX_STAR, forceStar = null) {
  const p = G.p;
  const pairs = diff.stars.filter(([s]) => s <= maxStar);
  const star = forceStar || weighted(pairs.length ? pairs : [[maxStar, 100]]);
  const sl = slot || weighted([['weapon', 40], ['armor', 40], ['acc', 20]]);
  if (sl === 'acc') {
    const kind = weighted(Object.keys(ACC_KINDS).map(k => [k, ACC_KINDS[k].w]));
    const props = rnd() < 0.25 ? [pick(Object.keys(ACC_PROPS))] : [];
    return mkItem(p, { slot: 'acc', kind, star, rarity: rollRarity(diff, boost), roll: Math.round((0.5 + rnd() * 0.5) * 100) / 100, props });
  }
  const it = mkItem(p, {
    slot: sl,
    star,
    rarity: rollRarity(diff, boost),
    roll: Math.round((0.5 + rnd() * 0.5) * 100) / 100,
    prop: null
  });
  if (it.slot === 'weapon' && rnd() < 0.3) { const pk = pick(Object.keys(PROPS)); it.prop = pk; it.props = [pk]; }
  return it;
}
function rollUniqueProps(slot, count) {
  const pool = Object.keys(slot === 'armor' ? ARMOR_PROPS : PROPS);
  const out = [];
  while (out.length < count && pool.length) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  return out;
}
function genMythic9(slot) {
  const s = slot || (rnd() < 0.5 ? 'weapon' : 'armor');
  const cnt = s === 'weapon'
    ? weighted([[0, 15], [1, 40], [2, 30], [3, 15]])
    : weighted([[0, 30], [1, 45], [2, 25]]);
  const ps = rollUniqueProps(s, cnt);
  return mkItem(G.p, { slot: s, star: 9, rarity: 4, roll: Math.round((0.75 + rnd() * 0.25) * 100) / 100, props: ps });
}
// returns a short outcome string for the log: 'equipped' | 'bag' | 'sold'（自動売却）| 'soldFull'（バッグ満杯で売却）
// ダンジョン別のドロップ記録（ダンジョン選択のドロップ一覧用）。通常ダンジョンの探索中のみ
function recDungeonDrop(key) {
  const r = G.run, p = G.p;
  if (!r || !r.d || r.tower || r.abyss || r.daily || !p) return;
  p.dex = p.dex || { enemies: {}, items: {}, rewards: {} };
  const d = p.dex.drops = p.dex.drops || {};
  (d[r.d.id] = d[r.d.id] || {})[key] = true;
}
function receiveItem(it) {
  const p = G.p, slot = it.slot, cap = p.bagCap || BAG_CAP;
  recDungeonDrop(slot + '_' + it.star);
  if (it.rarity >= 1) Sound.play('drop' + Math.min(4, it.rarity));
  recordDexItem(p, it);
  checkAchievements('item');
  if (slot === 'acc') {
    // アクセサリー: 自動装備ONなら、空き枠か同じ種類の弱い装備と入れ替える
    const si = G.opts.autoEquip ? accAutoSlot(p, it) : -1;
    if (si >= 0) {
      const old = p.accs[si]; p.accs[si] = it;
      if (old) { if (p.bag.length < cap) p.bag.push(old); else p.gold += sellValue(old); }
      return 'equipped';
    }
    // 自動売却するのは「同じ種類を装備中で、それより強くない」ものだけ（違う種類・空き枠があるときは売らない）
    const sameEq = accList(p).filter(x => x.kind === it.kind);
    const weak = p.accs.every(Boolean) && sameEq.length > 0 && sameEq.every(x => gearScore(x) >= gearScore(it));
    if (G.autoSellRarity >= 0 && it.rarity <= G.autoSellRarity && !it.locked && weak) { const v = sellValue(it); p.gold += v; if (G.run) G.run.gold += v; it.soldFor = v; return 'sold'; }
    if (p.bag.length >= cap) { const v = sellValue(it); p.gold += v; if (G.run) G.run.gold += v; it.soldFor = v; return 'soldFull'; }
    p.bag.push(it); return 'bag';
  }
  if (G.opts.autoEquip && !hasProp(it, 'madness') && gearScore(it) > gearScore(p[slot])) {
    const old = p[slot];
    p[slot] = it;
    if (old) {
      if (p.bag.length < cap) p.bag.push(old); else p.gold += sellValue(old);
    }
    return 'equipped';
  }
  // 自動売却フィルター
  // 今の装備より強い装備は、自分で装備を選べるよう自動売却しない（手動装備が既定のため）
  const betterThanNow = gearScore(it) > gearScore(p[slot]);
  if (G.autoSellRarity >= 0 && it.rarity <= G.autoSellRarity && !it.locked && !betterThanNow) {
    const v = sellValue(it); p.gold += v; if (G.run) G.run.gold += v; it.soldFor = v; return 'sold';
  }
  if (p.bag.length >= cap) { const v = sellValue(it); p.gold += v; if (G.run) G.run.gold += v; it.soldFor = v; return 'soldFull'; }
  p.bag.push(it);
  return 'bag';
}
// アクセサリーを付ける枠: 空き枠を優先、なければ同じ種類で自分より弱いもの（なければ-1）
function accAutoSlot(p, it) {
  p.accs = Array.isArray(p.accs) ? p.accs : [null, null];
  for (let i = 0; i < ACC_SLOTS; i++) if (!p.accs[i]) return i;
  let bi = -1, bs = gearScore(it);
  for (let i = 0; i < ACC_SLOTS; i++) { const c = p.accs[i]; if (c.kind === it.kind && gearScore(c) < bs) { bi = i; bs = gearScore(c); } }
  return bi;
}
function equipBestAcc() {
  const p = G.p; p.accs = Array.isArray(p.accs) ? p.accs : [null, null];
  const all = [...p.accs.filter(Boolean), ...p.bag.filter(x => x.slot === 'acc')];
  // 種類ごとの効果は足し算（上限あり）なので、スコア上位2つを選ぶ
  all.sort((a, b) => gearScore(b) - gearScore(a));
  const pick2 = all.slice(0, ACC_SLOTS);
  const same = pick2.every(x => p.accs.includes(x)) && p.accs.filter(Boolean).length === pick2.length;
  if (same) return 0;
  const old = p.accs.filter(Boolean);
  p.bag = p.bag.filter(x => !pick2.includes(x));
  for (const o of old) if (!pick2.includes(o)) p.bag.push(o);
  p.accs = [pick2[0] || null, pick2[1] || null];
  return 1;
}
function equipBest() {
  const p = G.p; let n = equipBestAcc();
  for (const slot of ['weapon', 'armor']) {
    const cur = p[slot];
    let best = cur && !hasProp(cur, 'madness') ? cur : null;
    for (const it of p.bag) if (it.slot === slot && !hasProp(it, 'madness') && gearScore(it) > gearScore(best)) best = it;
    if (best && best !== cur) {
      p.bag = p.bag.filter(x => x !== best);
      if (cur) p.bag.push(cur);
      p[slot] = best; n++;
    }
  }
  return n;
}

/* ================= dungeon run ================= */
const dungeonOf = id => DUNGEONS.find(d => d.id === id);
const diffOf = id => DIFFS.find(d => d.id === id);

function startRun(dId, dfId) {
  if (G.run) return;
  const d = dungeonOf(dId), df = diffOf(dfId);
  if (!d || !df) return;
  if (!isDiffUnlocked(G.p, d, df)) { toast('この難易度はまだ解放されていません'); return; }
  G.run = {
    d, df, floors: df.floors, floor: 0, cleared: 0, phase: 'next', enemy: null, queued: null, guard: 0,
    gold: 0, sp: 0, items: [], potions: { hp: 0, mp: 0 }, kills: 0, startLv: G.p.lv, skKey: '',
    skillCt: {}  // スキルクールタイム管理 { skillId: remaining_turns }
  };
  { const cy = G.p.cycle; if (df.id === 'extreme' && G.p.ending && cy && cy.sel > 0 && cy.sel <= cycleOpen(G.p)) G.run.cycle = cy.sel; }
  G.run.snap = statSnap(G.p);
  G.view = 'dungeon';
  $('#log').innerHTML = '';
  addLog(`ダンジョン${d.id}「${d.name}」（${df.name}・全${df.floors}階層）に突入した！`, 'l-sys');
  renderAll(); ensureLoop();
}

const towerBand = floor => TOWER_CFG.bands.find(b => floor <= b.maxFloor) || TOWER_CFG.bands[TOWER_CFG.bands.length - 1];
function rollTowerBlessings(owned, count = 3) {
  const pool = TOWER_BLESSINGS.filter(b => !owned.includes(b.id));
  const out = [];
  while (out.length < count && pool.length > 0) {
    const idx = Math.floor(rnd() * pool.length);
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}
function pickBlessing(id) {
  const run = G.run;
  if (!run || !run.tower || !run.tower.pendingChoice) return false;
  const b = run.tower.pendingChoice.find(x => x.id === id);
  if (!b) return false;
  run.tower.blessings.push(b.id);
  run.tower.pendingChoice = null;
  run.phase = 'next';
  const p = G.p;
  p.achStats = p.achStats || { totalGold: 0, blessings: 0, noDmgBoss: false };
  p.achStats.blessings = (p.achStats.blessings || 0) + 1;
  checkAchievements('bless');
  p.hp = Math.min(maxHp(p), p.hp);
  p.mp = Math.min(maxMp(p), p.mp);
  addLog(`祝福「${b.name}」を獲得！（${b.desc}）`, 'l-gold');
  if (!G.headless) { closeModal(); renderAll(); }
  ensureLoop();
  return true;
}
function startTowerRun() {
  if (G.run) return;
  if (!G.p || !G.p.ending) { toast('最終ボスを倒すと解放されます'); return; }
  G.run = {
    d: { id: 'T', name: '天蓋の塔', a1: '#1a1433', a2: '#0c091a', maxStar: 5 },
    df: DIFFS[4], floors: 0, floor: 0, cleared: 0, phase: 'next', enemy: null, queued: null, guard: 0,
    gold: 0, sp: 0, items: [], potions: { hp: 0, mp: 0 }, kills: 0, startLv: G.p.lv, skKey: '',
    skillCt: {},
    tower: { blessings: [], reviveUsed: false, pendingChoice: null, supply: { hp: 0, mp: 0, mpAcc: 0 } }
  };
  G.run.snap = statSnap(G.p);
  G.view = 'dungeon';
  $('#log').innerHTML = '';
  addLog('無限回廊「天蓋の塔」に突入した！', 'l-sys');
  // 交換所で買った準備品（そのキャラの分）を使う
  { const tw = G.p.tower = G.p.tower || { best: 0, coins: 0, totalCoins: 0, title: null, titles: [] }, sp = G.run.tower.supply;
    const n = Math.min(TOWER_PREP.pack.maxStock, Math.max(0, tw.packs || 0));
    if (n > 0) { sp.hp += TOWER_PREP.pack.hp * n; sp.mp += TOWER_PREP.pack.mp * n; tw.packs -= n; addLog(`補給パック×${n}を使った！（生命の薬 +${TOWER_PREP.pack.hp * n}・魔力の薬 +${TOWER_PREP.pack.mp * n}）`, 'l-good'); }
    if ((tw.book || 0) > 0) {
      const ch = rollTowerBlessings([], 3);
      if (ch.length) { tw.book--; G.run.tower.pendingChoice = ch; G.run.phase = 'bless'; addLog('祝福の予約を使った！祝福を1つ選ぼう。', 'l-good'); }
    }
    if (n > 0 || G.run.tower.pendingChoice) save();
  }
  renderAll();
  if (G.run.tower.pendingChoice && !G.headless) openBlessModal();
  ensureLoop();
}

function startAbyssRun(lv) {
  if (G.run) return;
  const n = Number(lv) || 1;
  const dfA = ABYSS_CFG.diffs[n];
  if (!dfA) return;
  if (!isAbyssDiffUnlocked(G.p, n)) { toast('この深淵難度はまだ解放されていません'); return; }
  G.run = {
    d: { id: 'Z', name: `深淵（難度${n}）`, a1: '#15081e', a2: '#07020c', maxStar: 5 },
    df: DIFFS[4], floors: ABYSS_CFG.floors, floor: 0, cleared: 0, phase: 'next', enemy: null, queued: null, guard: 0,
    gold: 0, sp: 0, items: [], potions: { hp: 0, mp: 0 }, kills: 0, startLv: G.p.lv, skKey: '',
    skillCt: {},
    abyss: { lv: n, dfA, mythicDrops: [], sup: (abyssSupOf(G.p) || {}).id || null }
  };
  G.run.snap = statSnap(G.p);
  G.view = 'dungeon';
  $('#log').innerHTML = '';
  addLog(`深淵（難度${n}・全${ABYSS_CFG.floors}階層）に突入した！（有効な呪い: ${n}個）`, 'l-sys');
  if (G.run.abyss.sup) addLog(`援護スキル「${SK[G.run.abyss.sup].name}」を使える。`, 'l-sys');
  renderAll(); ensureLoop();
}

// 塔の補給: 1階進むごとに薬が増える（塔の中だけ・上限なし）
function towerSupplyTick(run) {
  const sp = run.tower && run.tower.supply; if (!sp) return;
  sp.hp += TOWER_CFG.supplyHp;
  sp.mpAcc = (sp.mpAcc || 0) + TOWER_CFG.supplyMp;
  const k = Math.floor(sp.mpAcc + 1e-9); if (k > 0) { sp.mp += k; sp.mpAcc -= k; }
  if (run.floor % 5 === 0) addLog(`補給：生命の薬 ×${sp.hp}／魔力の薬 ×${sp.mp}（塔の中だけ使える）`, 'l-sys');
}
// 薬の所持数（塔の補給ぶん＋持ち込みぶん）と、使うときの減らし方（補給ぶんから先に使う）
function potCount(k) { const sp = G.run && G.run.tower && G.run.tower.supply; return (G.p.potions[k] || 0) + (sp ? (sp[k] || 0) : 0); }
function spendPotion(k) { const sp = G.run && G.run.tower && G.run.tower.supply; if (sp && sp[k] > 0) sp[k]--; else G.p.potions[k]--; }
function nextFloor() {
  const run = G.run;
  run.floor++;
  if (run.tower) towerSupplyTick(run);
  { const wm = weeklyMod(); if (wm && wm.floorHeal && run.floor >= 2) { const p = G.p, h = Math.round(maxHp(p) * wm.floorHeal), b = p.hp; p.hp = Math.min(maxHp(p), p.hp + h); if (p.hp > b) addLog(`鐘の加護でHPが${p.hp - b}回復した。`, 'l-good'); } }
  if (run.tower) {
    const boss = run.floor % 10 === 0;
    const mini5 = !boss && run.floor % 10 === 5;
    const evCh = 0.16 + towerEff(run).eventBoost;
    if (!boss && !mini5 && run.floor >= 2 && rnd() < evCh) { runEvent(); run.phase = 'pause'; run.cleared++; }
    else spawnEnemy(boss, mini5);
    return;
  }
  if (run.floor > run.floors) { finishRun('clear'); return; }
  const boss = run.floor === run.floors;
  const miniboss = !boss && run.floor >= 10 && run.floor % 10 === 0;
  if (!run.daily && !boss && !miniboss && run.floor >= 2 && rnd() < 0.16) { runEvent(); run.phase = 'pause'; run.cleared++; }
  else spawnEnemy(boss, miniboss);
}

const cellPow = run => run.d.pow[DIFFS.indexOf(run.df)];
// 塔の敵EXP用の倍率。from階までは S のまま、それより先は伸びを k 乗に抑える（連続）
function expScaleOf(run, S) {
  const c = run.tower && TOWER_CFG.expCurve;
  if (!c || run.floor <= c.from) return S;
  const S0 = scaleOf(run, c.from);
  return S0 * Math.pow(S / S0, c.k);
}
function scaleOf(run, floor) {
  if (run.tower) {
    // 100階（growth2From）より先は growth2 で伸ばす。既定は growth と同じ（＝従来どおり）
    const f = Math.max(0, floor - 1), from = (TOWER_CFG.growth2From || 100) - 1, g2 = TOWER_CFG.growth2 || TOWER_CFG.growth;
    return TOWER_CFG.basePow * Math.pow(TOWER_CFG.growth, Math.min(f, from)) * Math.pow(g2, Math.max(0, f - from));
  }
  if (run.daily) return run.daily.S0 * (1 + DAILY_CFG.floorSpan * (floor - 1) / Math.max(1, run.floors - 1));
  if (run.abyss) return run.abyss.dfA.pow * (1 + TUNE.floorSpan * (floor - 1) / Math.max(1, run.floors - 1));
  return cellPow(run) * (run.cycle ? CYCLE_CFG.rounds[run.cycle].mul : (G.cycleMul || 1)) * (1 + TUNE.floorSpan * (floor - 1) / Math.max(1, run.floors - 1));
}
function spawnEnemy(boss, miniboss = false) {
  const run = G.run, d = run.d;
  let base, name, bossFilter;
  if (run.tower) {
    const band = towerBand(run.floor);
    const dSrc = (boss && run.floor % 50 === 0) ? dungeonOf('O') : dungeonOf(pick(band.dIds));
    base = boss ? dSrc.boss : pick(dSrc.mobs);
    name = (boss ? `第${run.floor}層の` : '') + base.name;
    bossFilter = boss && run.floor % 50 === 0 ? 'hue-rotate(-45deg) saturate(1.7) contrast(1.15)' : (boss ? 'hue-rotate(38deg) saturate(1.35)' : '');
  } else if (run.abyss) {
    const ab = run.abyss.dfA;
    if (boss) {
      const b0 = ABYSS_BOSSES[ab.bossKey];
      base = b0;
      name = b0.name + (ab.bossSuffix || '');
      bossFilter = ab.bossSuffix ? 'hue-rotate(-35deg) saturate(1.5) contrast(1.12)' : '';
    } else {
      const band = ABYSS_CFG.bands.find(b => run.floor <= b.maxFloor) || ABYSS_CFG.bands[ABYSS_CFG.bands.length - 1];
      const dSrc = dungeonOf(pick(band.dIds));
      base = miniboss ? dSrc.mobs.reduce((a, b) => b.hp > a.hp ? b : a) : pick(dSrc.mobs);
      name = (miniboss ? '強敵 ' : '') + base.name;
      bossFilter = miniboss ? 'hue-rotate(155deg) saturate(1.45) contrast(1.12)' : '';
    }
  } else {
    base = boss ? d.boss : (miniboss ? d.mobs.reduce((a, b) => b.hp > a.hp ? b : a) : pick(d.mobs));
    name = (boss && run.df.bossPrefix ? run.df.bossPrefix : miniboss ? '強敵 ' : '') + base.name;
    bossFilter = boss && run.df.bossFilter ? run.df.bossFilter : (miniboss ? 'hue-rotate(155deg) saturate(1.45) contrast(1.12)' : '');
  }
  const S = scaleOf(run, run.floor);
  const ae = run.abyss ? abyssEff(run) : null;
  const ease = (!run.tower && !run.abyss && !run.daily && run.d && run.df) ? earlyEase(run.d.id, run.df.id) : { hp: 1, atk: 1 };
  const Shp = run.tower ? Math.pow(S, 0.45) : S;
  const Sa = run.tower ? Math.pow(S, 0.98) : Math.pow(S, TUNE.atkExp);
  const hpMult = run.tower ? (boss ? 1.85 : miniboss ? 1.3 : 1) : (boss ? (run.abyss ? run.abyss.dfA.bossMult * TUNE.bossHp * (run.abyss.dfA.bossHp || 1) : TUNE.bossHp) : miniboss ? 1.55 : 1) * (run.abyss && run.abyss.dfA.hpMult ? run.abyss.dfA.hpMult : 1);
  const atkMult = run.tower ? (boss ? 0.90 : miniboss ? 1.02 : 1) : (boss ? (run.abyss ? run.abyss.dfA.bossMult * TUNE.bossAtk * ae.bossAtkMult * (run.abyss.dfA.bossAtk || 1) : TUNE.bossAtk) : miniboss ? 1.15 : 1) * (run.abyss && run.abyss.dfA.atkMult ? run.abyss.dfA.atkMult : 1);
  const defMult = run.tower ? (boss ? 1.0 : 1) : (boss ? TUNE.bossDef : miniboss ? 1.1 : 1);
  const hp = Math.max(1, Math.round(base.hp * Shp * TUNE.hpScale * hpMult * (ae ? ae.enHpMult : 1) * ease.hp));
  run.enemy = {
    id: base.id, name, shape: base.shape, boss, miniboss, bossFilter, hp, maxHp: hp, firstHit: true,
    atk: Math.max(1, Math.round(base.atk * Sa * TUNE.atkScale * atkMult * (ae ? ae.enAtkMult : 1) * ease.atk)),
    def: Math.round(base.def * Sa * TUNE.defScale * defMult),
    exp: Math.max(1, Math.round(base.exp * expScaleOf(run, S) * TUNE.expScale * (run.df.expMult || 1) * ((!run.tower && !run.abyss && !run.daily && run.d && DUNGEON_EXP_MULT[run.d.id]) || 1) * (run.cycle ? CYCLE_CFG.rounds[run.cycle].expM : 1) * (run.daily ? run.daily.expM : 1) * (miniboss ? 1.5 : 1))),
    gold: Math.max(1, Math.round(base.gold * S * TUNE.goldScale * (run.cycle ? CYCLE_CFG.rounds[run.cycle].expM : 1) * (run.daily ? run.daily.goldM : 1) * ((!run.tower && !run.abyss && !run.daily && run.d && DUNGEON_GOLD_MULT[run.d.id]) || 1) * (0.8 + rnd() * 0.4) * (miniboss ? 1.5 : 1)))
  };
  run.phase = 'battle';
  Sound.setScene(run.tower ? 'tower' : (boss ? 'boss' : 'dungeon'));
  if (boss) { const ms = bossBanner(name); run.introUntil = ms ? Date.now() + ms : 0; }
  if (boss) run.bossHitTaken = false;
  recordDexEnemy(G.p, run.enemy.id, false);
  addLog(`【${run.floor}F】${boss ? 'ボス ' : miniboss ? '節目の強敵 ' : ''}${name}が現れた！`, (boss || miniboss) ? 'l-gold' : 'l-sys');
  if (typeof clearRageFx === 'function') clearRageFx();
  renderEnemy(true);
  if (ae && ae.preempt > 0 && rnd() < ae.preempt) {
    addLog(`奇襲の霧！ ${name}の先制攻撃！`, 'l-dmg');
    enemyAct();
    if (G.p.hp <= 0) { finishRun('defeat'); return; }
  }
}

function runEvent() {
  const run = G.run, p = G.p;
  const type = weighted([['chest', 40], ['spring', 30], ['bless', 30]]);
  if (type === 'chest') {
    const it = genItem(run.df, true, null, run.d.maxStar || MAX_STAR);
    const out = receiveItem(it); run.items.push(it);
    addLog(`【${run.floor}F】宝箱を見つけた！`, 'l-good');
    logDrop(it, out);
  } else if (type === 'spring') {
    const ae = run.abyss ? abyssEff(run) : null;
    if (ae && ae.healMult < 1) {
      const h = Math.round(maxHp(p) * 0.5), m = Math.round(maxMp(p) * 0.5);
      p.hp = Math.min(maxHp(p), p.hp + h); p.mp = Math.min(maxMp(p), p.mp + m);
      addLog(`【${run.floor}F】回復の泉だ。（呪いで回復半減：HP+${h} MP+${m}）`, 'l-good');
    } else {
      p.hp = maxHp(p); p.mp = maxMp(p);
      addLog(`【${run.floor}F】回復の泉だ。HPとMPが全回復した！`, 'l-good');
    }
  } else {
    const pool = activeGear(p);
    addLog(`【${run.floor}F】鍛冶屋の祝福を受けた。`, 'l-good');
    if (!pool.length) addLog('強化できる装備がなかった。', 'l-sys');
    else {
      const it = pick(pool);
      if (it.rarity >= 3) addLog(`${itemName(it)}はすでにレジェンド。祝福は不発に終わった…`, 'l-sys');
      else {
        const before = itemName(it);
        it.rarity++;
        addLog(`${before}が${RARITY[it.rarity].name}に進化した！（→ ${itemName(it)}）`, 'l-r' + it.rarity);
      }
    }
  }
}

function logDrop(it, out) {
  const tail = out === 'equipped' ? '（装備した）' : out === 'sold' ? '（自動売却）' : out === 'soldFull' ? '（バッグがいっぱいで売却）' : '';
  const stat = it.slot === 'acc' ? accText(it) : it.slot === 'weapon' ? `攻${gearPower(it)}` : `防${gearPower(it)}`;
  const ps = itemProps(it).map(k => propMeta(it.slot, k)?.name).filter(Boolean);
  addLog(`入手：${itemName(it)} ★${it.star}${ps.length ? ' ［' + ps.join('・') + '］' : ''} ${stat}${tail}`, 'l-r' + it.rarity);
}

/* ---- battle ---- */
function calcDmg(atk, def) {
  return Math.max(1, Math.round(atk * (0.9 + rnd() * 0.2) * 40 / (40 + Math.max(0, def))));
}
function barrierOnAct() {   // シリア: 回復や攻撃のたびバリア+1（gen.barrierOnAct {max}）
  const run = G.run, g = run && run.gen;
  if (g && g.turns > 0 && g.barrierOnAct) run.barrier = Math.min(g.barrierOnAct.max, (run.barrier || 0) + 1);
}
// 構え系バフ（SK.gen）は同時に1つだけ。効果中は別の構え系を使わない（重ねがけ可能なものは自分自身だけ撃ち直せる）
function genBlocked(run, id) {
  const s = SK[id], g = run && run.gen;
  if (!s || s.type !== 'buff' || !s.gen || !g || !(g.turns > 0)) return false;
  return !(s.gen.recast && g.nm === s.name);
}
// 装備中に「同時に使えない」構え系バフが2つ以上あるとき、その名前を返す
function genConflictNames(p) {
  const L = (p.equippedSkills || []).filter(id => id && SK[id] && SK[id].type === 'buff' && SK[id].gen);
  return L.length >= 2 ? L.map(id => SK[id].name) : [];
}
function canUse(id) {
  const p = G.p, run = G.run;
  if (id === 'attack') return true;
  if (!p.skills[id] && runSupId(run) !== id) return false;
  if (p.mp < skillMpCost(p, SK[id])) return false;
  if (run && (run.skillCt[id] || 0) > 0) return false;
  if (genBlocked(run, id)) return false;
  return true;
}
// HPを払うスキル（SK.hpCost）は、HPが設定の下限を下回っているときは使わない
function sacrificeOk(id) { const s = SK[id]; return !(s && s.hpCost) || (G.p.hp / maxHp(G.p) * 100 >= autoCfg().minHp && G.p.hp > Math.ceil(maxHp(G.p) * s.hpCost)); }
function chooseAction() {
  const p = G.p, run = G.run, en = run.enemy;
  if (!G._arena && !(G.tutorial && !G.tutorial.done)) {   // スキルの自動発動: ON／ボスのみ（ボス・強敵）／OFF
    const m = G.opts.skillMode;
    if (m === 'off' || (m === 'boss' && !(en && (en.boss || en.miniboss)))) return 'attack';
  }
  const slots = (p.equippedSkills || [null, null, null]).concat(runSupId(run) ? [runSupId(run)] : []);   // 深淵では援護枠も使う
  const hpRatio = p.hp / maxHp(p);
  // 優先度1: heal系 - HPが80%未満なら発動
  for (const id of slots) {
    if (!id || !canUse(id)) continue;
    if (SK[id].type === 'heal' && hpRatio < autoCfg().healAt / 100) return id;
  }
  // 優先度2: buff系 - CTが切れたら発動
  for (const id of slots) {
    if (!id || !canUse(id) || !sacrificeOk(id)) continue;
    if (SK[id].type === 'buff') return id;
  }
  // 優先度3: atk系 - CTが切れたら発動
  for (const id of slots) {
    if (!id || !canUse(id) || !sacrificeOk(id)) continue;
    if (SK[id].type === 'atk') return id;
  }
  return 'attack';
}

function tickSkillCt() {
  // 毎ターン全スキルのCTを1減らす
  const run = G.run; if (!run) return;
  for (const k of Object.keys(run.skillCt)) {
    run.skillCt[k] = Math.max(0, (run.skillCt[k] || 0) - 1);
  }
}
// R1b: 汎用バフ（SK.gen）の倍率。kind: 'atk' | 'def' | 'taken'
function genBuffMult(run, kind) {
  const g = run && run.gen;
  if (!g || !(g.turns > 0)) return 1;
  if (kind === 'atk') return (g.atkMult || 1) * (g.allMult || 1) * (g.stackAtk ? 1 + g.stackAtk.per * (g.stk || 0) : 1) * (g.recast && g.recast.per ? 1 + g.recast.per * (g.rcs || 0) : 1);   // stackAtk=被弾の層（1回受けるごとに攻撃が増える）
  if (kind === 'def') return (g.defMult || 1) * (g.allMult || 1);
  return (g.takenMult || 1) * (g.recast && g.recast.taken ? 1 - g.recast.taken * (g.rcs || 0) : 1);
}
// 防御→攻撃: バフ中、防御力の○%を攻撃力に加算（gen.defToAtk）
function genDefAdd(run, p) { const g = run && run.gen; return g && g.turns > 0 && g.defToAtk ? g.defToAtk * playerDef(p) * genBuffMult(run, 'def') : 0; }
// HPを払うスキル（SK.hpCost=最大HPの割合）。HPは最低1残る
function payHpCost(s) {
  if (!s || !s.hpCost) return;
  const p = G.p, cost = Math.min(Math.ceil(maxHp(p) * s.hpCost), Math.max(0, p.hp - 1));
  if (cost > 0) { p.hp -= cost; addLog(`${s.name}の代償でHPが${cost}減った。`, 'l-dmg'); popDamage('player', `-${cost}`, 'bad'); }
}
function useSkillEffect(id) {
  const p = G.p, run = G.run, en = run.enemy;
  const s = SK[id], te = towerEff(run), psb = p.passiveSkills ? passiveBonus(p) : { healMult: 1 }, pb = masteryBonus(p), ae = run.abyss ? abyssEff(run) : null;
  p.mp -= skillMpCost(p, s);
  payHpCost(s);
  // CTをセット
  if (s.ct) run.skillCt[id] = Math.max(1, s.ct - te.ctRed + (ae ? ae.ctAdd : 0) - (psb.ctRed || 0));
  if (s.type === 'heal') {
    const h = Math.max(1, Math.round(maxHp(p) * s.pct * te.healMult * psb.healMult * pb.healMult * (ae ? ae.healMult : 1))); const before = p.hp;
    p.hp = Math.min(maxHp(p), p.hp + h);
    addLog(`${s.name}！ HPが${p.hp - before}回復した。`, 'l-good'); popDamage('player', `+${p.hp - before}`, 'heal');
    if (run.gen && run.gen.stackAtk && run.gen.stackAtk.on === 'heal' && run.gen.turns > 0) run.gen.stk = Math.min(run.gen.stackAtk.max, (run.gen.stk || 0) + 1);   // 加護の層（回復するたび）
    if (s.mpFull) { const mb = p.mp; p.mp = maxMp(p); if (p.mp > mb) addLog(`MPが${p.mp - mb}回復した。`, 'l-good'); }
    if (s.defTurns) { run.defBuff = s.defTurns; run.defBuffMult = s.defMult || 1.5; run.defBuffNm = s.name; addLog(`${s.defTurns}ターン防御力${run.defBuffMult}倍！`, 'l-good'); }
    if (s.regen) { run.regenTurns = s.regen; run.regenPct = s.regenPct || s.pct; run.regenNm = s.name; }
    if (s.barrier) { run.barrier = (run.barrier || 0) + s.barrier; addLog(`バリアを${s.barrier}回張った！`, 'l-good'); }
    barrierOnAct();
    return true;
  }
  if (s.type === 'buff') {
    Sound.play('buff');
    if (s.gen) {
      const prevG = run.gen && run.gen.turns > 0 ? run.gen : null;
      run.gen = Object.assign({}, s.gen); run.gen.nm = s.name; if (run.gen.stackAtk) run.gen.stk = 0;
      if (run.gen.recast) run.gen.rcs = prevG && prevG.recast ? Math.min(run.gen.recast.max, (prevG.rcs || 0) + 1) : 0;   // 重ねがけ（効果中に重ね構えを撃ち直すと重なる）
      const parts = [];
      const g = s.gen;
      if (g.atkMult) parts.push(`攻撃力が${g.atkMult}倍`);
      if (g.defMult) parts.push(`防御力が${g.defMult}倍`);
      if (g.allMult) parts.push(`全ステータスが${g.allMult}倍`);
      if (g.takenMult) parts.push(`被ダメージが${g.takenMult}倍`);
      if (g.stackAtk) parts.push(`${g.stackAtk.on === 'hit' ? (SK[id] && SK[id].arrow ? '矢が当たる' : '攻撃が当たる') : g.stackAtk.on === 'heal' ? '回復する' : '攻撃を受ける'}たび攻撃力+${Math.round(g.stackAtk.per * 100)}%（最大${g.stackAtk.max}回）`);
      if (g.mpRegen) parts.push(`毎ターンMPが最大の${Math.round(g.mpRegen * 100)}%回復`);
      if (g.critAdd) parts.push(`会心率+${Math.round(g.critAdd * 100)}%`);
      if (g.critChain) parts.push('会心すると次の会心率が上がる');
      if (g.dodge) parts.push(`回避率${Math.round(g.dodge * 100)}%`);
      if (g.poison) parts.push(`攻撃に毒（攻撃力の${Math.round(g.poison.pct * 100)}%/ターン）`);
      if (g.stun) parts.push(`攻撃にスタン${Math.round(g.stun * 100)}%`);
      if (g.weak) parts.push(`敵HP${Math.round(g.weak.thr * 100)}%以下で攻撃+${Math.round(g.weak.add * 100)}%`);
      if (g.firstHit) parts.push('最初の一射が強くなる');
      if (g.arrow) parts.push('矢が火→氷→雷と切り替わる');
      if (g.mpShield) parts.push(`被ダメージの${Math.round(g.mpShield * 100)}%をMPが肩代わり`);
      if (g.mpOnHit) parts.push(`当てるたびMPが最大の${Math.round(g.mpOnHit * 100)}%回復`);
      if (g.mpCostMult) parts.push(`MP消費${Math.round(g.mpCostMult * 100)}%`);
      if (g.reflect) parts.push(`被ダメージの${Math.round(g.reflect * 100)}%を敵に返す`);
      if (g.barrierOnAct) parts.push('回復や攻撃のたびバリア+1');
      if (g.barrierRefill) parts.push(`毎ターンバリア+${g.barrierRefill.n}`);
      if (g.hitsAdd) parts.push(`攻撃スキルの回数+${g.hitsAdd}`);
      if (g.recast) parts.push('撃ち直すたび重なる');
      if (g.counterDef) parts.push(`被弾のたび防御力の${Math.round(g.counterDef * 100)}%の反撃`);
      if (g.defToAtk) parts.push(`防御力の${Math.round(g.defToAtk * 100)}%を攻撃に加算`);
      addLog(`${s.name}！ ${parts.join('・')}になった！`, 'l-good');
      if (s.barrier) { run.barrier = s.barrier; addLog(`ダメージを${s.barrier}回無効化する。`, 'l-good'); }
    }
    else if (id === 'guard') { run.guard = s.turns; addLog('鉄壁の構え！ 防御力が2倍になった。', 'l-good'); }
    else if (id === 'magicshield') { run.magicShield = s.turns; addLog('マジックシールド！ 防御力が1.5倍になった。', 'l-good'); }
    else if (id === 'berserk') { run.berserk = s.turns; addLog('バーサーク！ 攻撃力が3倍・防御力が半減した！', 'l-good'); }
    else if (id === 'warGod') { run.warGod = s.turns; addLog('鬼神の構え！ 攻撃力が1.8倍になった！', 'l-good'); }
    else if (s.shura) { run.shura = s.turns; addLog('修羅の構え！ 攻撃力が4倍になった！', 'l-good'); }
    else if (s.kishin) { run.kishin = s.turns; addLog('鬼神降臨！ 攻撃力が5倍になった！', 'l-good'); }
    else if (s.awaken) { run.awaken = s.turns; addLog('英雄の覚醒！ 全ステータスが2.5倍になった！', 'l-good'); }
    else if (s.advent) { run.advent = s.turns; addLog('勇者の光臨！ 全ステータスが3.5倍になった！', 'l-good'); }
    else if (s.barrier) { run.barrier = s.barrier; addLog(`${s.name}！ ダメージを${s.barrier}回無効化する。`, 'l-good'); }
    else addLog(`${s.name}を発動した！`, 'l-good');
    return true;
  }
  return false; // atk系は呼び出し元で処理
}
// 自動設定でONの薬を、HP/MPが設定を下回ったら使う（探索中のみ・チュートリアル中は使わない・各1個まで）
function autoPotions() {
  const p = G.p, a = autoCfg();
  if (!G.run || (G.tutorial && !G.tutorial.done)) return;
  if (a.potHp.on && potCount('hp') > 0 && p.hp < maxHp(p) && p.hp / maxHp(p) * 100 < a.potHp.at) usePotion('hp', true);
  if (a.potMp.on && potCount('mp') > 0 && p.mp < maxMp(p) && p.mp / maxMp(p) * 100 < a.potMp.at) usePotion('mp', true);
}
function playerAct() {
  const p = G.p, run = G.run, en = run.enemy;
  tickSkillCt();
  autoPotions();
  if (run.gen && run.gen.turns > 0 && run.gen.barrierRefill) run.barrier = Math.min(run.gen.barrierRefill.max, (run.barrier || 0) + run.gen.barrierRefill.n);   // バリア補充
  if (run.gen && run.gen.turns > 0 && run.gen.mpRegen) { const mb = p.mp; p.mp = Math.min(maxMp(p), p.mp + Math.ceil(maxMp(p) * run.gen.mpRegen)); if (p.mp > mb) addLog(`魔力が巡る。MPが${p.mp - mb}回復した。`, 'l-good'); }
  const id = chooseAction();
  run.lastAct = id; run.lastDealt = 0; run.lastCrits = 0;   // 演習場の測定用（挙動には影響しない）
  // heal/buff 系は useSkillEffect で完結
  if (id !== 'attack' && SK[id] && SK[id].type !== 'atk') {
    useSkillEffect(id);
    if (typeof playSkillFx === 'function') playSkillFx(id, 1);
    return;
  }
  // attack / atk系スキル
  const s = id === 'attack' ? { name: '攻撃', hits: 1, mult: 1 } : SK[id];
  const te = towerEff(run), ae = run.abyss ? abyssEff(run) : null;
  const pcb = p.passiveSkills ? passiveBonus(p) : { critAdd: 0, ctRed: 0 };
  const mpR0 = Math.max(0, Math.min(1, p.mp / Math.max(1, maxMp(p))));
  if (id !== 'attack') {
    p.mp -= skillMpCost(p, s);
    if (s.ct) run.skillCt[id] = Math.max(1, s.ct - te.ctRed + (ae ? ae.ctAdd : 0) - (pcb.ctRed || 0));
  }
  // 倍率の特殊指定: lowHp=HPが低いほど強い（背水）／ stackMult=被弾の層で強くなる（層は使い切る）
  let skMult = s.mult;
  if (s.lowHp) skMult = s.lowHp.base + (s.lowHp.max - s.lowHp.base) * (1 - Math.max(0, Math.min(1, p.hp / maxHp(p))));
  if (s.stackMult) { const stk = run.gen && run.gen.stackAtk ? (run.gen.stk || 0) : 0; skMult = s.stackMult.base + s.stackMult.per * stk; if (stk && run.gen) run.gen.stk = 0; }
  { const gW = run.gen && run.gen.turns > 0 ? run.gen : null, er = en.hp / Math.max(1, en.maxHp);   // リオ: 弱点狙い・初撃狙撃・矢の切り替え
    if (s.weak) skMult *= er <= s.weak.hp ? s.weak.mult : (s.weak.full && er >= 0.99 ? s.weak.full : 1);
    if (gW && gW.weak && er <= gW.weak.thr) skMult *= 1 + gW.weak.add;
    if (en.firstHit) { if (s.firstHit) skMult *= s.firstHit.mult; if (gW && gW.firstHit) skMult *= 1 + gW.firstHit.add; }
    if (gW && gW.arrow && id !== 'attack') { gW.ac = (gW.ac || 0) + 1; run.arrowKind = ['fire', 'ice', 'thunder'][(gW.ac - 1) % 3];
      if (s.rainbow && gW.ac >= 3) { skMult *= s.rainbow; gW.ac = 0; } } else run.arrowKind = null;
  }
  if (s.barrierMult) { skMult = Math.min(s.barrierMult.max, s.mult + s.barrierMult.per * (run.barrier || 0)); run.barrier = 0; }   // 破盾（バリアを使い切って威力に変える）
  if (s.recastMult) { const rg = run.gen && run.gen.turns > 0 && run.gen.recast ? run.gen : null; skMult = Math.min(s.recastMult.max, s.recastMult.per * ((rg ? rg.rcs || 0 : 0) + 1)); if (rg) rg.rcs = 0; }   // 重ねの極み（重なり数で倍率・全消費）
  if (s.mpAll) { skMult = Math.min(s.mpAll.max, s.mpAll.per * mpR0); p.mp = 0; }   // ルビィ: MP全消費（消費÷最大MP×倍率）
  if (s.mpPart) { const sp = Math.floor(p.mp * s.mpPart.pct); skMult = Math.max(1, Math.min(s.mpPart.max, s.mpPart.per * sp / Math.max(1, maxMp(p)))); p.mp -= sp; }
  if (s.mpFull && mpR0 >= 0.99) skMult *= s.mpFull;
  if (s.mpScale) skMult = s.mpScale.base + (s.mpScale.max - s.mpScale.base) * mpR0;   // 魔力循環（MPが多いほど強い）
  if (s.opener) skMult = en.hp >= en.maxHp * (s.opener.thr || 0.9) ? s.opener.full : s.opener.other;   // 奇襲（敵が無傷に近いほど強い）
  if (id !== 'attack') payHpCost(s);
  if (hasProp(p.weapon, 'madness')) {
    const loss = Math.ceil(maxHp(p) * 0.1), before = p.hp;
    p.hp = Math.max(1, p.hp - loss);
    if (before - p.hp > 0) { addLog(`狂気の代償でHPが${before - p.hp}減った。`, 'l-dmg'); popDamage('player', `-${before - p.hp}`, 'bad'); }
  }
  const pa = (playerAtk(p) + genDefAdd(run, p) + (s.defAdd ? s.defAdd * playerDef(p) * genBuffMult(run, 'def') : 0)) * (run.warGod > 0 ? 1.8 : 1) * (run.berserk > 0 ? 3 : 1) * (run.shura > 0 ? 4 : 1) * (run.kishin > 0 ? 5 : 1) * (run.awaken > 0 ? 2.5 : 1) * (run.advent > 0 ? 3.5 : 1) * (s.allMult || 1) * genBuffMult(run, 'atk');
  const pb = masteryBonus(p);
  if (run.warGod > 0) run.warGod--;
  if (run.awaken > 0) run.awaken--;
  if (run.advent > 0) run.advent--;
  if (s.allMult) { run.heroDef = 1; addLog(`${s.name}！ 全ステータスが${s.allMult}倍になった！`, 'l-good'); }
  let dealt = 0, crits = 0, hits = 0;
  const bossMult = en.boss ? (1 + te.bossDmg) : 1;
  const gA = run.gen && run.gen.turns > 0 ? run.gen : null;
  const hitsN = s.hits + (id !== 'attack' && gA ? (gA.hitsAdd || 0) + (gA.recast && gA.recast.hits ? gA.recast.hits * (gA.rcs || 0) : 0) : 0);   // 連剣（攻撃スキルの回数を増やす）
  for (let i = 0; i < hitsN; i++) {
    if (en.hp <= 0) break;
    const crit = (te.firstCrit && en.firstHit) ? true : (rnd() < (0.1 + pb.critAdd + (pcb.critAdd || 0) + (run.gen && run.gen.turns > 0 ? run.gen.critAdd || 0 : 0) + (gA && gA.critChain ? gA.critChain.per * Math.min(gA.critChain.max, gA.cc || 0) : 0)));   // 会心の連鎖（会心の次の会心率が上がる）
    en.firstHit = false;
    const ig = Math.min(0.9, (s.ignoreDef || 0) + (run.gen && run.gen.turns > 0 ? run.gen.ignoreDef || 0 : 0)) * (en.boss ? 0.5 : 1);   // 防御無視（ボスには半減）
    const dmg = calcDmg(pa * skMult * (crit ? 1.5 : 1) * te.dmgMult * pb.dmgMult * bossMult, en.def * (1 - ig));
    en.hp = Math.max(0, en.hp - dmg); dealt += dmg; hits++; if (crit) crits++;
    { const mo = (s.mpOnHit || 0) + (gA && gA.mpOnHit || 0); if (mo > 0) p.mp = Math.min(maxMp(p), p.mp + Math.ceil(maxMp(p) * mo)); }   // 吸収（当てるたびMP回復）
    if (gA && gA.critChain) gA.cc = crit ? Math.min(gA.critChain.max, (gA.cc || 0) + 1) : 0;
    popDamage('enemy', String(dmg), crit ? 'crit' : 'dmg');
    if (run.gen && run.gen.stackAtk && run.gen.stackAtk.on === 'hit' && !s.stackMult && run.gen.turns > 0) run.gen.stk = Math.min(run.gen.stackAtk.max, (run.gen.stk || 0) + 1);   // 狩りの印（当てるたび層が増える）
  }
  run.lastDealt = dealt; run.lastCrits = crits;
  if (id !== 'attack' && !s.stackMult && run.gen && run.gen.stackAtk && run.gen.stackAtk.on === 'cast' && run.gen.turns > 0) run.gen.stk = Math.min(run.gen.stackAtk.max, (run.gen.stk || 0) + 1);   // 剣気（攻撃スキルを使うたび層）
  hitFlash('enemy'); playAttackMotion();
  if (id !== 'attack' && typeof playSkillFx === 'function') playSkillFx(id, Math.max(1, hits || s.hits || 1));
  else if (id === 'attack' && hits > 0 && typeof playAttackFx === 'function') playAttackFx();
  addLog(`${id === 'attack' ? '' : s.name + '！ '}${en.name}に${hits > 1 ? hits + '回で合計' : ''}${dealt}ダメージ${crits ? '（会心！）' : ''}`, 'l-hit');
  if (hits > 0 && en.hp > 0) {
    const pz = s.poison || (gA && gA.poison);   // 毒（ターン毎に攻撃力×pct。ボスは半減）
    if (pz) { en.poison = { dmg: Math.max(1, Math.round(playerAtk(p) * pz.pct * (en.boss ? 0.5 : 1))), t: pz.turns }; addLog(`${en.name}は毒に侵された！`, 'l-good'); }
    const stc = (s.stun || 0) + (gA && gA.stun || 0);   // スタン（敵の行動を1回飛ばす。ボスは半減）
    if (stc > 0 && rnd() < stc * (en.boss ? 0.5 : 1)) { run.frozen = Math.max(run.frozen || 0, 1); addLog(`${en.name}は痺れて動けない！`, 'l-good'); }
  }
  if (hits > 0 && en.hp > 0 && run.arrowKind && run.gen && run.gen.arrow) {   // 属性矢: 火=毒／氷=敵の攻撃-／雷=スタン
    const ar = run.gen.arrow, k = run.arrowKind;
    if (k === 'fire') { en.poison = { dmg: Math.max(1, Math.round(playerAtk(p) * ar.fire * (en.boss ? 0.5 : 1))), t: 3 }; addLog(`火の矢！ ${en.name}は燃えている。`, 'l-good'); }
    else if (k === 'ice') { en.atkDown = { v: ar.ice, t: 3 }; addLog(`氷の矢！ ${en.name}の攻撃が弱まった。`, 'l-good'); }
    else if (rnd() < ar.thunder * (en.boss ? 0.5 : 1)) { run.frozen = Math.max(run.frozen || 0, 1); addLog(`雷の矢！ ${en.name}は痺れて動けない！`, 'l-good'); }
  }
  if (hits > 0) { barrierOnAct(); if (s.barrierGain) run.barrier = (run.barrier || 0) + s.barrierGain; }
  if (s.reflectAdd) run.reflectX = { v: s.reflectAdd.v, t: s.reflectAdd.t };
  if (s.dodgeAdd) run.dodgeX = { v: s.dodgeAdd.v, t: s.dodgeAdd.t };
  if (s.freeze && en.hp > 0) { run.frozen = typeof s.freeze === 'number' ? s.freeze : 1; addLog(`${en.name}は凍りついた！`, 'l-good'); }
  const stealPct = (hasProp(p.weapon, 'vamp') ? 0.1 : 0) + te.lifeSteal;
  if (stealPct > 0 && dealt > 0) {
    const h = Math.max(1, Math.round(dealt * stealPct)), before = p.hp;
    p.hp = Math.min(maxHp(p), p.hp + h);
    if (p.hp > before) { addLog(`吸収でHPが${p.hp - before}回復した。`, 'l-good'); popDamage('player', `+${p.hp - before}`, 'heal'); }
  }
}

function enemyAct() {
  const p = G.p, run = G.run, en = run.enemy, te = towerEff(run);
  if (en.poison && en.poison.t > 0) { en.poison.t--; en.hp = Math.max(0, en.hp - en.poison.dmg); popDamage('enemy', String(en.poison.dmg), 'dmg'); addLog(`毒で${en.name}に${en.poison.dmg}ダメージ！`, 'l-good'); if (en.hp <= 0) return; }
  if (run.frozen > 0) {
    run.frozen--;
    addLog(`${en.name}は凍って動けない！`, 'l-good');
    return;
  }
  // ボス・節目の強敵の予兆: 3ターン周期（通常攻撃→力を溜める→強攻撃×1.6）。防御効果があれば強攻撃は通常並み
  let teleMult = 1;
  if (BOSS_TELE.on && (en.boss || en.miniboss) && !run.tower && !run.abyss) {   // 塔・深淵は反撃系の祝福と相性が変わるため対象外（基準を保つ）
    en.cyc = ((en.cyc || 0) % BOSS_TELE.cycle) + 1;
    if (en.cyc === BOSS_TELE.cycle - 1) {
      en.tele = true;
      addLog(`${en.name}は力を溜めている……！ 次は強攻撃！（防御で軽減できる）`, 'l-dmg');
      if (typeof teleFx === 'function') teleFx(true);
      return;
    }
    if (en.cyc === BOSS_TELE.cycle && en.tele) {
      en.tele = false;
      const guarded = run.guard > 0 || run.defBuff > 0 || run.magicShield > 0 || run.heroDef > 0;
      teleMult = guarded ? 1 : BOSS_TELE.mult;
      if (typeof teleFx === 'function') teleFx(false);
      if (teleMult > 1 || !guarded) addLog(`${en.name}の強攻撃！`, 'l-dmg');
      else addLog('防御が間に合い、強攻撃を受け止めた！', 'l-good');
    }
  }
  { const dg = (run.gen && run.gen.turns > 0 ? run.gen.dodge || 0 : 0) + (run.dodgeX && run.dodgeX.t > 0 ? run.dodgeX.v : 0);
    if (run.dodgeX && run.dodgeX.t > 0) run.dodgeX.t--;
    if (dg > 0 && rnd() < Math.min(0.8, dg)) {   // 回避
      addLog(`${en.name}の攻撃をかわした！`, 'l-good'); popDamage('player', 'MISS', 'heal');
      if (run.gen && run.gen.turns > 0) { run.gen.turns--; if (run.gen.turns === 0) run.gen = null; }
      return;
    } }
  if (run.barrier > 0) {
    run.barrier--;
    addLog(`バリアが${en.name}の攻撃を防いだ！（残り${run.barrier}回）`, 'l-good');
    popDamage('player', 'BLOCK', 'heal');
    return;
  }
  const pb = masteryBonus(p), ae = run.abyss ? abyssEff(run) : null;
  const def = playerDef(p) * (run.guard > 0 ? 2 : 1) * (run.defBuff > 0 ? (run.defBuffMult || 1.5) : 1) * (run.berserk > 0 ? 0.5 : 1) * (run.magicShield > 0 ? 1.5 : 1) * (run.heroDef > 0 ? 2 : 1) * (run.awaken > 0 ? 2.5 : 1) * (run.advent > 0 ? 3.5 : 1) * genBuffMult(run, 'def');
  let dmg = Math.max(1, Math.round(calcDmg(en.atk, def) * teleMult * (run.shura > 0 ? 1.2 : 1) * (run.kishin > 0 ? 1.1 : 1) * genBuffMult(run, 'taken') * (en.atkDown && en.atkDown.t > 0 ? 1 - en.atkDown.v : 1) * (hasProp(p.armor, 'ward') ? 0.9 : 1) * te.takenMult * pb.takenMult * (ae ? ae.takenMult : 1)));
  if (en.atkDown && en.atkDown.t > 0) en.atkDown.t--;
  if (run.berserk > 0) run.berserk--;
  if (run.magicShield > 0) run.magicShield--;
  if (run.heroDef > 0) run.heroDef--;
  if (run.shura > 0) run.shura--;
  if (run.kishin > 0) run.kishin--;
  const genNow = run.gen && run.gen.turns > 0 ? run.gen : null;   // 反撃用（ターン消費の前に控える）
  if (genNow && genNow.mpShield && p.mp > 0) {   // MP障壁（被ダメの一部をMPが肩代わり。MP1で4ダメージ）
    const can = Math.min(Math.round(dmg * genNow.mpShield), p.mp * 4); p.mp -= Math.ceil(can / 4); dmg -= can;
    if (can > 0) addLog(`魔力の障壁が${can}ダメージを肩代わりした。（MP-${Math.ceil(can / 4)}）`, 'l-good');
  }
  if (run.gen && run.gen.turns > 0) { run.gen.turns--; if (run.gen.turns === 0) run.gen = null; }
  if (run.defBuff > 0) run.defBuff--;
  p.hp = Math.max(0, p.hp - dmg);
  run.lastTaken = (run.lastTaken || 0) + dmg;   // 演習場の測定用
  if (run.gen && run.gen.stackAtk && (run.gen.stackAtk.on || 'taken') === 'taken' && dmg > 0 && run.gen.turns > 0) run.gen.stk = Math.min(run.gen.stackAtk.max, (run.gen.stk || 0) + 1);   // 被弾の層
  if (run.enemy && run.enemy.boss && dmg > 0) run.bossHitTaken = true;
  addLog(`${en.name}の${en.raged ? '終焉の一撃' : '攻撃'}！ ${dmg}ダメージを受けた。`, 'l-dmg');
  popDamage('player', String(dmg), 'bad'); hitFlash('player');
  { const rf = (genNow && genNow.reflect || 0) + (run.reflectX && run.reflectX.t > 0 ? run.reflectX.v : 0);
    if (run.reflectX && run.reflectX.t > 0) run.reflectX.t--;
    if (rf > 0 && dmg > 0 && p.hp > 0 && en.hp > 0) { const rd = Math.max(1, Math.round(dmg * Math.min(1, rf))); en.hp = Math.max(0, en.hp - rd); popDamage('enemy', String(rd), 'dmg'); addLog(`反射！ ${rd}ダメージを返した。`, 'l-good'); } }   // 反射（被ダメの一部を敵に返す）
  if (genNow && genNow.counterDef && dmg > 0 && p.hp > 0 && en.hp > 0) {   // 反撃（被弾のたび、防御×係数のダメージを返す。防御無視と同じくボスにも通る）
    const cd = Math.max(1, Math.round(playerDef(p) * genNow.counterDef * genBuffMult(run, 'def') * (0.9 + rnd() * 0.2)));
    en.hp = Math.max(0, en.hp - cd); popDamage('enemy', String(cd), 'dmg'); addLog(`反撃！ ${cd}ダメージを返した。`, 'l-good');
  }
  if (run.guard > 0) { run.guard--; if (run.guard === 0) addLog('鉄壁の効果が切れた。', 'l-sys'); }
  if (hasProp(p.armor, 'thorns') && en.hp > 0 && p.hp > 0) {
    const ar = Math.max(1, Math.round(dmg * 0.15));
    en.hp = Math.max(0, en.hp - ar);
    addLog(`棘の鎧！ ${en.name}に${ar}ダメージ反射！`, 'l-hit');
  }
  if (te.thorns > 0 && en.hp > 0 && p.hp > 0) {
    const refl = Math.max(1, Math.round(playerDef(p) * te.thorns));
    en.hp = Math.max(0, en.hp - refl);
    addLog(`反撃の鎧！ ${en.name}に${refl}ダメージ！`, 'l-hit');
  }
}

function battleRound() {
  const p = G.p, run = G.run, en = run.enemy;
  { const wm = weeklyMod(); if (wm && wm.turnCap) { run.turns = (run.turns || 0) + 1; if (run.turns > wm.turnCap) { addLog('制限ターンを超えてしまった…', 'l-bad'); finishRun('defeat'); return; } } }
  playerAct();
  if (en.hp <= 0) { onKill(); return; }
  if (en.id === 'o_boss' && run.df.id === 'extreme' && !en.raged && en.hp <= en.maxHp * 0.5) {
    en.raged = true;
    en.fallbackId = en.id;
    en.id = (run.d.boss && run.d.boss.rageId) || 'o_boss_rage';
    en.name = (run.d.boss && run.d.boss.rageName) || '終焉神ニヒル・真';
    en.bossFilter = 'hue-rotate(140deg) saturate(1.6)';
    en.atk = Math.round(en.atk * 1.35);
    recordDexEnemy(p, en.id, false);
    addLog('ニヒルの仮面が砕け散った！ 終焉神ニヒル・真へと姿を変え、攻撃力が激増した！', 'l-dmg');
    renderEnemy(true);
    if (typeof triggerRageFx === 'function') triggerRageFx();
  }
  // 深淵の主（難度6〜10）は戦いが長引くほど攻撃力が上がる（耐久だけで押し切れないように。dfA.bossRage = 1ターンごとの上がり幅）
  if (run.abyss && en.boss && run.abyss.dfA.bossRage) {
    if (!en.atk0) { en.atk0 = en.atk; addLog(`${en.name}は時間がたつほど攻撃が激しくなる…！`, 'l-bad'); }
    en.rgT = (en.rgT || 0) + 1;
    en.atk = Math.round(en.atk0 * (1 + run.abyss.dfA.bossRage * en.rgT));
    if (en.rgT % 10 === 0) addLog(`${en.name}の攻撃がさらに激しくなった！`, 'l-dmg');
  }
  enemyAct();
  if (en.hp <= 0) { onKill(); return; }
  if (p.hp <= 0 && run.tower && towerEff(run).reviveOnce && !run.tower.reviveUsed) {
    run.tower.reviveUsed = true;
    p.hp = Math.max(1, Math.round(maxHp(p) * 0.5));
    addLog('不死鳥の羽が輝き、HP50%で蘇った！', 'l-good');
  }
  if (p.hp <= 0) { finishRun('defeat'); return; }
  if (hasProp(p.armor, 'regen') && p.hp > 0 && p.hp < maxHp(p)) {
    const h = Math.max(1, Math.round(maxHp(p) * 0.03)), b = p.hp;
    p.hp = Math.min(maxHp(p), p.hp + h);
    if (p.hp > b) addLog(`防具の再生でHPが${p.hp - b}回復した。`, 'l-good');
  }
  if (run.regenTurns > 0) {
    run.regenTurns--;
    const h = Math.max(1, Math.round(maxHp(p) * (run.regenPct || 0.15))), b = p.hp;
    p.hp = Math.min(maxHp(p), p.hp + h);
    if (p.hp > b) { addLog(`リジェネ効果でHPが${p.hp - b}回復した。`, 'l-good'); popDamage('player', `+${p.hp - b}`, 'heal'); }
  }
}

function onKill() {
  const p = G.p, run = G.run, en = run.enemy, te = towerEff(run), pb = masteryBonus(p);
  run.kills++; p.stats.kills++; run.cleared++;
  Sound.play(en.boss ? 'bossKill' : 'kill');
  const fxMs = killFx(en.boss, !!(en.boss || (en.miniboss && !run.tower)));
  if (fxMs) run.introUntil = Date.now() + fxMs; // ボス撃破演出が終わるまでリザルト・次の階へ進まない
  recordDexEnemy(p, en.id, true);
  const ab = accBonus(p);
  const cu = expCatchup(p);
  const expGain = Math.round(en.exp * te.expMult * Math.min(TOTAL_BONUS_CAP, pb.expMult * (1 + ab.exp)) * cu);
  const goldGain = Math.round(en.gold * te.goldMult * Math.min(TOTAL_BONUS_CAP, pb.goldMult * (1 + ab.gold)));
  addLog(`${en.name}を倒した！ EXP+${expGain}${cu > 1 ? `（追いつき×${cu}）` : ''}　${goldGain}G`, 'l-gold');
  p.gold += goldGain; run.gold += goldGain;
  p.achStats = p.achStats || { totalGold: 0, blessings: 0, noDmgBoss: false };
  p.achStats.totalGold = (p.achStats.totalGold || 0) + goldGain;
  if (en.boss && !run.bossHitTaken) p.achStats.noDmgBoss = true;
  gainExp(expGain);
  checkAchievements('kill');
  checkAchievements('gold');
  if (run.tower) {
    if (te.killHeal > 0) {
      const h = Math.max(1, Math.round(maxHp(p) * te.killHeal)), b = p.hp;
      p.hp = Math.min(maxHp(p), p.hp + h);
      if (p.hp > b) addLog(`魂の吸収でHP+${p.hp - b}`, 'l-good');
    }
    if (te.killMp > 0) {
      const m = Math.max(1, Math.round(maxMp(p) * te.killMp)), b = p.mp;
      p.mp = Math.min(maxMp(p), p.mp + m);
      if (p.mp > b) addLog(`魔力回収でMP+${p.mp - b}`, 'l-good');
    }
  }
  // drops (チュートリアル中はドロップなし)
  const drops = [];
  if ((!G.tutorial || G.tutorial.done) && !run.daily) {
    const tBand = run.tower ? towerBand(run.floor) : null;
    const capStar = tBand ? tBand.maxDropStar : (run.abyss ? 5 : (run.d.maxStar || MAX_STAR));
    const bStar = tBand ? tBand.bossCapStar : (run.abyss ? 8 : run.d.bossMaxStar);
    const ae = run.abyss ? abyssEff(run) : null;
    const rollBossItem = () => {
      let fs = null;
      if (bStar && bStar > capStar) {
        for (let s = bStar; s > capStar; s--) {
          const ch = s >= 9 ? (run.tower ? 0.04 : (run.df.id === 'extreme' ? 0.06 : 0.04)) : s === 8 ? 0.06 : 0.08;
          if (rnd() < ch) { fs = s; break; }
        }
      }
      return genItem(run.df, true, null, capStar, fs);
    };
    if (en.boss) {
      drops.push(rollBossItem()); drops.push(rollBossItem());
      if (run.abyss && rnd() < run.abyss.dfA.mythicRate) {
        const m9 = genMythic9();
        const out = receiveItem(m9);
        run.items.push(m9);
        run.abyss.mythicDrops.push(m9);
        addLog(`★ 深淵の主から ${itemName(m9)} が落ちた！！`, 'l-r4');
        logDrop(m9, out);
      }
    } else if (en.miniboss) drops.push(rollBossItem());
    else if (rnd() < 0.3 * (ae ? ae.dropMult : 1) * (1 + ab.drop)) drops.push(genItem(run.df, false, null, capStar));
    for (const it of drops) { const out = receiveItem(it); run.items.push(it); logDrop(it, out); }
    const r = rnd();
    if (r < 0.05) { if (p.potions.hp >= POTION_CAP) addLog(`生命の薬が見つかったが、${POTION_CAP}個までしか持てない。`, 'l-sys'); else { p.potions.hp++; run.potions.hp++; recDungeonDrop('potion_hp'); addLog('生命の薬を手に入れた！', 'l-good'); } }
    else if (r < 0.10) { if (p.potions.mp >= POTION_CAP) addLog(`魔力の薬が見つかったが、${POTION_CAP}個までしか持てない。`, 'l-sys'); else { p.potions.mp++; run.potions.mp++; recDungeonDrop('potion_mp'); addLog('魔力の薬を手に入れた！', 'l-good'); } }
    // 強化石ドロップ（ダンジョンA→初級、B→中級、C→上級 8% ／ D〜Fボス80%・強敵40%→時の欠片 ／ H〜Iボス80%・強敵40%→機神の核）
    if ((en.boss || en.miniboss) && ['D', 'E', 'F'].includes(run.d.id)) {
      if (rnd() < (en.boss ? 0.8 : 0.4)) {
        p.stones.stone_time = Math.min(999, (p.stones.stone_time || 0) + 1); recDungeonDrop('stone_time');
        addLog('時の欠片を手に入れた！', 'l-good');
      }
    } else if ((en.boss || en.miniboss) && ['H', 'I'].includes(run.d.id)) {
      if (rnd() < (en.boss ? 0.8 : 0.4)) {
        p.stones.stone_core = Math.min(999, (p.stones.stone_core || 0) + 1); recDungeonDrop('stone_core');
        addLog('機神の核を手に入れた！', 'l-good');
      }
    } else if ((en.boss || en.miniboss) && run.d.id === 'O') {
      if (rnd() < (en.boss ? 0.8 : 0.4)) {
        p.stones.stone_genesis = Math.min(999, (p.stones.stone_genesis || 0) + 1); recDungeonDrop('stone_genesis');
        addLog('創世の欠片を手に入れた！', 'l-good');
      }
    } else if (rnd() < 0.08) {
      const st = STONES.find(s => s.dId === run.d.id);
      if (st) { p.stones[st.id] = Math.min(999, (p.stones[st.id] || 0) + 1); recDungeonDrop(st.id); addLog(`${st.name}を手に入れた！`, 'l-good'); }
    }
  }
  run.guard = 0;
  if (typeof clearRageFx === 'function') clearRageFx();
  if (!(run.abyss && abyssEff(run).noRest) && TUNE.floorRegen > 0 && !en.boss) {
    const h = Math.round(maxHp(p) * TUNE.floorRegen), b = p.hp;
    p.hp = Math.min(maxHp(p), p.hp + h);
    if (p.hp > b) addLog(`小休止でHPが${p.hp - b}回復した。`, 'l-sys');
  }
  if (run.tower && en.boss && TOWER_LULU[run.floor]) {
    const tw = p.tower = p.tower || { best: 0, coins: 0, totalCoins: 0, title: null, titles: [] };
    tw.lulu = tw.lulu || {};
    if (!tw.lulu[run.floor]) { tw.lulu[run.floor] = true; save(); if (!G.headless) setTimeout(() => luluSay(TOWER_LULU[run.floor], 'joy'), 600); }
  }
  if (run.tower && (en.boss || (run.floor % 10 === 5))) {
    const choices = rollTowerBlessings(run.tower.blessings, en.boss ? 3 : 2);
    if (choices.length) {
      run.tower.pendingChoice = choices;
      run.phase = 'bless';
      renderEnemy(false);
      if (!G.headless) openBlessModal();
      ensureLoop();
      return;
    }
  }
  run.phase = 'pause';
  renderEnemy(false);
}

function gainExp(n) {
  const p = G.p, run = G.run;
  if (p.lv >= lvCapOf(p)) return;
  const lv0 = p.lv;
  p.exp += n;
  while (p.lv < lvCapOf(p) && p.exp >= expNeed(p.lv)) {
    p.exp -= expNeed(p.lv);
    const oh = maxHp(p), om = maxMp(p);
    p.lv++; p.sp++; run.sp++;
    const dh = maxHp(p) - oh, dm = maxMp(p) - om;
    p.hp = Math.min(maxHp(p), p.hp + dh + Math.round(maxHp(p) * 0.2));
    p.mp = Math.min(maxMp(p), p.mp + dm);
    addLog(`レベルアップ！ Lv${p.lv} になった。SP+1`, 'l-gold'); Sound.play('levelup'); levelBand(p.lv);
  }
  if (p.lv >= lvCapOf(p)) p.exp = 0;
  if (p.lv > lv0) checkAchievements('lv');
}

function finishRun(result) {
  const run = G.run, p = G.p;
  if (!run || G._arena) return;   // 演習場の測定中は終了処理をしない
  if (result === 'clear') { try { poseFlash('win', 0); } catch (e) {} }
  Sound.play(result === 'clear' ? 'win' : result === 'defeat' ? 'lose' : 'retreat'); Sound.setScene('town');
  let clearGold = 0, clearSp = 0, lost = 0, part1End = false, ending = false, towerRes = null, dailyRes = null, cycleRes = null;
  if (run.daily) {
    dailyRes = dailyFinish(run, result);
    clearGold = dailyRes.clearGold; clearSp = dailyRes.sp;
    if (result === 'defeat') { const before = p.gold; p.gold = Math.floor(p.gold / 2); lost = before - p.gold; }
  } else if (run.tower) {
    const reached = Math.max(0, result === 'defeat' ? run.floor - 1 : run.floor);
    const coins = Math.round(TOWER_CFG.coinsForFloor(reached) * towerEff(run).coinMult);
    p.tower = p.tower || { best: 0, coins: 0, totalCoins: 0, title: null, titles: [] };
    const isNewBest = reached > (p.tower.best || 0);
    if (isNewBest) p.tower.best = reached;
    { const cc = charClearOf(p, p.skin); cc.tower = Math.max(cc.tower || 0, reached); }   // キャラ別の塔の最高階
    if (p.tower.best >= 10) queueStoryOnce(p, 'TWR');
    p.tower.coins += coins;
    p.tower.totalCoins += coins;
    const newTitles = [];
    for (const t of TOWER_TITLES) {
      if (t.floor && p.tower.best >= t.floor && !p.tower.titles.includes(t.id)) {
        p.tower.titles.push(t.id);
        newTitles.push(t.name);
      }
    }
    if (result === 'defeat') {
      const before = p.gold; p.gold = Math.floor(p.gold / 2); lost = before - p.gold;
      p.hp = Math.max(1, Math.round(maxHp(p) * 0.25));
    } else {
      p.hp = maxHp(p);
    }
    towerRes = { reached, coins, isNewBest, blessings: [...run.tower.blessings], newTitles };
    { const wl = weeklyTowerCheck(p, reached); if (wl.length) { towerRes.weeklyLines = wl; wl.forEach(l => addLog('📅 週間到達報酬 ' + l, 'l-sys')); } }
  } else if (run.abyss && result === 'clear') {
    const lv = run.abyss.lv, dfA = run.abyss.dfA;
    p.abyss = p.abyss || { best: 0, cleared: {} };
    p.abyss.cleared = p.abyss.cleared || {};
    p.abyss.cleared[lv] = true;
    p.abyss.best = Math.max(p.abyss.best || 0, lv);
    queueStoryOnce(p, 'ABY');
    clearGold = dfA.clearGold;
    p.gold += clearGold;
    p.tower = p.tower || { best: 0, coins: 0, totalCoins: 0, title: null, titles: [] };
    p.tower.coins += dfA.coins;
    p.tower.totalCoins += dfA.coins;
    p.stats.clears++;
    p.hp = maxHp(p);
  } else if (result === 'clear') {
    p.cleared = p.cleared || {};
    p.cleared[run.d.id] = p.cleared[run.d.id] || {};
    const firstClear = !p.cleared[run.d.id][run.df.id];
    if (run.d.id === 'I' && run.df.id === 'high' && firstClear && !p.part1Cleared) {
      p.part1Cleared = true;
      part1End = true;
    }
    if (run.d.id === 'O' && run.df.id === 'extreme' && firstClear && !p.ending) {
      p.ending = true;
      ending = true;
      flushPendingAchCoins(p);
    }
    clearGold = Math.round(run.df.clearGold * DUNGEON_REWARD[run.d.id]);
    clearSp = firstClear ? run.df.clearSp : 0;
    p.gold += clearGold; p.sp += clearSp; p.stats.clears++;
    p.cleared[run.d.id][run.df.id] = true;
    if (run.cycle) cycleRes = cycleClear(p, run);
    if (run.d.id === 'O' && run.df.id === 'extreme') charClearOf(p, p.skin).ending = true;   // キャラ別の本編クリア記録
    queueStory(p, run.d.id, run.df.id, firstClear);
    if (SMITH_RULE.on && run.df.id === 'extreme' && SMITH_RULE.charmDungeons.includes(run.d.id) && rnd() < SMITH_RULE.charmDropChance) { p.charms = Math.min(SMITH_RULE.charmMax, (p.charms || 0) + 1); addLog('🛡️ 鍛冶の守り札を手に入れた！', 'l-sys'); toast('🛡️ 鍛冶の守り札を手に入れた！'); }
    if (firstClear && FIRST_CLEAR_DROPS[run.df.id]) addDrops(FIRST_CLEAR_DROPS[run.df.id], '初踏破');
    if (!G.headless && reviewEligible(run)) G._reviewPending = true;   // ストアレビューのお願い（結果画面を閉じたあと一度だけ）
    p.hp = maxHp(p);  // 街帰還: HP全回復
  } else if (result === 'retreat') {
    p.hp = maxHp(p);  // 街帰還: HP全回復
  } else if (result === 'defeat') {
    const before = p.gold; p.gold = Math.floor(p.gold / 2); lost = before - p.gold;
    p.hp = Math.max(1, Math.round(maxHp(p) * 0.25));
  }
  p.stats.runs++;
  if (clearGold > 0) {
    p.achStats = p.achStats || { totalGold: 0, blessings: 0, noDmgBoss: false };
    p.achStats.totalGold = (p.achStats.totalGold || 0) + clearGold;
  }
  checkAchievements('run');
  if (clearGold > 0) checkAchievements('gold');
  if (!p.abyssNoticeShown && isAbyssUnlocked(p).ok) {
    p.abyssNoticeShown = true;
    if (!G.headless) toast('🕳️ 深淵ダンジョンが解放されました！');
  }
  G.last = {
    result, d: run.d, df: run.df, floors: run.floors, floor: Math.min(run.floor, run.floors || run.floor), cleared: run.cleared,
    gold: run.gold + clearGold, clearGold, lost, sp: run.sp + clearSp, items: run.items, potions: run.potions,
    lvFrom: run.startLv, lvTo: p.lv, snap: run.snap || null, after: statSnap(p), kills: run.kills, part1End, ending, tower: towerRes, daily: dailyRes, cycle: cycleRes,
    abyss: run.abyss ? { lv: run.abyss.lv, coins: result === 'clear' ? run.abyss.dfA.coins : 0, mythicDrops: run.abyss.mythicDrops } : null
  };
  G.run = null; G.paused = false;
  if (typeof clearAllBattleFx === 'function') clearAllBattleFx();
  G.townView = 'plaza';  // 街帰還時は広場に戻る
  save(true);   // ダンジョン帰還は自動バックアップの区切り
  renderAll();
  openModal();
  if (towerRes && towerRes.isNewBest && p.tower.rankOptIn && towerBestAll(p) > (p.tower.sentBest || 0) && isRankingSubmitConfigured()) {
    submitTowerRank(towerBestAll(p));
  }
  ensureLoop();
}

/* ================= loop ================= */
let loopTimer = null;
function tick() {
  const run = G.run; if (!run) return;
  if (G._titleUp || G._storyUp || G.paused) return; // タイトル表示中・一時停止中は進めない
  if (run.introUntil && Date.now() < run.introUntil) return; // ボス登場演出中は戦闘を止める
  try {
    if (run.phase === 'next') nextFloor();
    else if (run.phase === 'pause') run.phase = 'next';
    else if (run.phase === 'battle') battleRound();
  } catch (e) { console.error(e); toast('エラーが発生しました: ' + e.message); }
  // チュートリアル step 2: HP50%以下になったら一時停止して撤退を促す
  if (G.tutorial && !G.tutorial.done && G.tutorial.step === 2 && G.run) {
    const p = G.p;
    // HPが半分を切るか、3階に着いたら撤退の練習へ（やり直しで強いままだと、ボスまで倒せてしまうため）
    const lowHp = p.hp / maxHp(p) < 0.5;
    if (lowHp || G.run.floor >= 3) {
      G.noTimer = true;
      G.tutorial.byHp = lowHp;
      tutStep(3);
    }
  }
  if (!G.headless) { if (G.run) renderBattle(); renderHUD(); }
}
function ensureLoop() {
  clearTimeout(loopTimer); loopTimer = null;
  if (G.noTimer || G.paused) return;
  if (G.run && G.view === 'dungeon' && !G.modalOpen && G.run.phase !== 'bless') {
    loopTimer = setTimeout(() => { loopTimer = null; tick(); ensureLoop(); }, Math.round(TICK_MS / G.opts.speed));
  }
}

/* ================= actions ================= */
function usePotion(k, auto) {
  const p = G.p;
  { const wm = weeklyMod(); if (wm && wm.id === 'nopot') { if (!auto) toast('この週課では薬が使えません'); return; } }
  if (potCount(k) <= 0) { toast('薬がありません'); return; }
  if (k === 'hp') {
    if (p.hp >= maxHp(p)) { toast('HPはすでに満タンです'); return; }
    const ae = G.run && G.run.abyss ? abyssEff(G.run) : null;
    const b = p.hp; p.hp = Math.min(maxHp(p), p.hp + Math.round(maxHp(p) * 0.3 * (ae ? ae.healMult : 1))); spendPotion('hp');
    if (G.run) { addLog(`${auto ? '自動で' : ''}生命の薬を使った。HP+${p.hp - b}`, 'l-good'); popDamage('player', `+${p.hp - b}`, 'heal'); } else toast(`HPが${p.hp - b}回復しました`);
  } else {
    if (p.mp >= maxMp(p)) { toast('MPはすでに満タンです'); return; }
    const b = p.mp; p.mp = Math.min(maxMp(p), p.mp + Math.round(maxMp(p) * 0.5)); spendPotion('mp');
    if (G.run) addLog(`${auto ? '自動で' : ''}魔力の薬を使った。MP+${p.mp - b}`, 'l-good'); else toast(`MPが${p.mp - b}回復しました`);
  }
  if (!G.run) save();
  if (!auto) renderAll();
}

function sellBag() {
  const p = G.p;
  const targets = p.bag.filter(it => !it.locked && G.shopSel[it.rarity]);
  if (!targets.length) { toast('売却できる装備がありません'); return; }
  const total = targets.reduce((s, it) => s + sellValue(it), 0);
  p.bag = p.bag.filter(it => !targets.includes(it));
  p.gold += total; save();
  if (targets.some(it => it.rarity >= 4)) npcReact('shop', 'surprise');
  Sound.play('sell');
  toast(`${targets.length}個を売却して ${fmt(total)}G を手に入れた`);
  renderAll();
}
/* --- 鍛冶屋・ショップ・バッグ拡張・スキルリセット費用 --- */
function smithCost(it) {
  // star³ × 28 × rarityMult
  return Math.floor(Math.pow(it.star, 3) * 28 * RARITY[it.rarity].mult);
}
function reforgeCost(it) {
  return Math.max(80, Math.floor(smithCost(it) * 0.9));
}
function rerollQualityCost(it) {
  return Math.max(50, Math.floor(smithCost(it) * 0.5));
}
function bagExpandCost(cap) {
  return BAG_EXPAND_COSTS[cap] || 0;
}
function skillResetCost(p) {
  return Math.max(50, (p ? p.lv : 1) * 50);
}
/* ---- はじめの目標 / 初回ヒント ---- */
const FIRST_GOALS = [
  { id: 'clearA', text: 'ダンジョンAを踏破する', go: 'dungeon', done: p => !!(p.cleared && p.cleared.A && Object.values(p.cleared.A).some(Boolean)) },
  { id: 'equip', text: '装備を切り替える（ステータス＞装備）', go: 'gear', done: p => !!(p.goalFlags && p.goalFlags.equip) || (p.stats && p.stats.clears >= 3) },
  { id: 'skill', text: 'SPでスキルを1つ習得する', go: 'skill', done: p => Object.keys(p.skills || {}).length > 0 },
  { id: 'rank', text: '戦闘力ランク「駆け出し」に到達', go: 'hero', done: p => playerPower(p) >= POWER_RANKS[1].min },
  { id: 'tryB', text: 'ダンジョンBに挑戦する', go: 'dungeon', done: p => !!(p.goalFlags && p.goalFlags.tryB) || !!(p.cleared && p.cleared.B && Object.values(p.cleared.B).some(Boolean)) }
];
function goalState(p) { return FIRST_GOALS.map(g => ({ g, ok: !!g.done(p) })); }
function checkGoals(silent) {
  const p = G.p; if (!p) return;
  if (!G._goalDone) { G._goalDone = {}; silent = true; }
  for (const { g, ok } of goalState(p)) {
    if (ok && !(p.goalDrops && p.goalDrops[g.id])) { p.goalDrops = p.goalDrops || {}; p.goalDrops[g.id] = true; addDrops(2, '目標達成'); }
    if (ok && !G._goalDone[g.id]) {
      G._goalDone[g.id] = true;
      if (!silent) G._goalJoy = goalState(p).every(x => x.ok) ? 'surprise' : 'joy'; // ルルが次に広場で見せる表情
      if (!silent && !(G.tutorial && !G.tutorial.done)) setTimeout(() => toast(`🎯 目標達成！「${g.text}」`), 2200);
    }
  }
}
function goalsVisible(p) {
  if (G.tutorial && !G.tutorial.done) return false;
  return goalState(p).some(x => !x.ok);
}
function hintBox(key, text) {
  const p = G.p; if (!p || (p.hints && p.hints[key]) || (G.tutorial && !G.tutorial.done)) return '';
  return `<div class="hint-bubble"><span>💡 ${text}</span><button class="btn small" data-act="hintOk" data-k="${key}">わかった</button></div>`;
}
function buildBookPrice(p) { return BUILD_BOOK_PRICES[Math.min(p.buildSlots | 0, BUILD_BOOK_PRICES.length - 1)]; }
function buyBuildBook() {
  const p = G.p;
  if ((p.buildSlots | 0) >= BUILD_MAX - 1) { toast('ビルドは最大3つです'); return; }
  const price = buildBookPrice(p);
  if (p.gold < price) { toast(`所持金が足りません（${fmt(price)}G必要）`); return; }
  p.gold -= price; p.buildSlots = (p.buildSlots | 0) + 1;
  syncActiveCharState(p);
  save(); toast(`ビルドの書を使った！ビルド枠が ${buildCount(p)} つになった`); renderAll();
}
function switchBuild(idx) {
  const p = G.p, c = p.chars[p.skin];
  idx = Number(idx);
  if (G.run) { toast('ダンジョン攻略中はビルドを切り替えられません'); return false; }
  if (!(idx >= 0 && idx < buildCount(p)) || idx === c.activeBuild) return false;
  const tgt = c.builds[idx], need = spentSp(tgt.skillPts) - spentSp(c.skillPts);
  if (need > p.sp) { toast(`SPが足りません（このビルドを再現するには あと${need - p.sp}SP 必要）`); return false; }
  p.sp -= need;
  c.activeBuild = idx; c.skillPts = tgt.skillPts; c.equippedSkills = tgt.equippedSkills;
  syncActiveCharState(p);
  p.hp = Math.min(maxHp(p), p.hp); p.mp = Math.min(maxMp(p), p.mp);
  save(); toast(`「${tgt.name}」に切り替えた`); renderHUD(); renderStatus();
  return true;
}
function allResetInfo(p) {
  const pts = p.skillPts || {};
  const n = Object.values(pts).filter(v => v > 0).length;
  return { trees: n, sp: spentSp(pts), cost: n * skillResetCost(p) };
}
function resetAllTrees() {
  const p = G.p, info = allResetInfo(p);
  if (!info.trees) { toast('振り直すSPがありません'); return; }
  if (!G.resetAllArm) {
    G.resetAllArm = true; renderStatus();
    setTimeout(() => { if (G.resetAllArm) { G.resetAllArm = false; if (G.view === 'status') renderStatus(); } }, 5000);
    return;
  }
  G.resetAllArm = false;
  if (p.gold < info.cost) { toast(`リセットには ${fmt(info.cost)}G 必要です`); renderStatus(); return; }
  p.gold -= info.cost; p.sp += info.sp;
  for (const k of Object.keys(p.skillPts)) p.skillPts[k] = 0;
  for (let i = 0; i < 3; i++) p.equippedSkills[i] = null;
  syncActiveCharState(p);
  p.hp = Math.min(maxHp(p), p.hp); p.mp = Math.min(maxMp(p), p.mp);
  save(); toast(`全ツリーをリセットした（SP +${info.sp} 返還）`); renderHUD(); renderStatus();
}
// 強化の成功率（連続失敗の救済込み）と、失敗時に★維持になる確率
function smithChance(it) {
  const R = SMITH_RULE;
  if (!R.on) return { base: 1, rate: 1, keep: 1, pity: 0 };
  const base = R.rate[it.star] != null ? R.rate[it.star] : 1;
  const pity = Math.min(R.pityCap, R.pityStep * (it.fail || 0));
  return { base, rate: Math.min(1, base + (base < 1 ? pity : 0)), keep: it.star <= 4 ? 1 : (R.keep[it.star] != null ? R.keep[it.star] : 0), pity: base < 1 ? pity : 0 };
}
function smithUpgrade(id) {
  const p = G.p;
  const it = activeGear(p).find(x => x.id === Number(id));
  if (!it) { toast('アイテムが見つかりません'); return; }
  if (it.star >= SMITH_MAX_STAR) { toast('これ以上強化できません'); return; }
  const cost = smithCost(it);
  if (p.gold < cost) { toast(`所持金が足りません（${fmt(cost)}G必要）`); return; }
  const stoneId = STONE_REQ[it.star];
  if (stoneId) {
    if ((p.stones[stoneId] || 0) < 1) {
      const st = STONES.find(s => s.id === stoneId);
      toast(`${st.name}が足りません`); return;
    }
    p.stones[stoneId]--;
  }
  p.gold -= cost;
  const ch = smithChance(it);
  if (!SMITH_RULE.on || rnd() < ch.rate) {
    it.star++; delete it.fail;
    if (it.star >= 9) npcReact('smith', 'surprise');
    checkAchievements('item');
    save();
    toast(`${itemName(it)} に強化した！（★${it.star}）`);
    renderAll();
    return;
  }
  // 失敗: 石とゴールドは消費済み。★は維持か、1つ下がる（守り札で下がらない）
  it.fail = (it.fail || 0) + 1;
  let msg;
  const canDown = it.star > tierOf(it);   // 母体の★より下には下がらない
  if (!canDown || rnd() < ch.keep) msg = `強化に失敗…（★${it.star} のまま）`;
  else if (G.useCharm && (p.charms || 0) > 0) { p.charms--; msg = `強化に失敗…守り札が★ダウンを防いだ（★${it.star} のまま・残り${p.charms}枚）`; }
  else { it.star--; msg = `強化に失敗…★が ★${it.star} に下がった`; }
  if (G.useCharm && !(p.charms > 0)) G.useCharm = false;
  save();
  toast(msg);
  renderAll();
}
// 品質リロール: 品質（0.50〜1.00）を振り直す。結果はそのまま反映される（下がることもある）。武器・防具のみ
function smithRerollQuality(id) {
  const p = G.p;
  const it = activeGear(p).find(x => x.id === Number(id));
  if (!it) { toast('アイテムが見つかりません'); return; }
  if (it.slot === 'acc') { toast('アクセサリーは振り直せません'); return; }
  const cost = rerollQualityCost(it);
  if (p.gold < cost) { toast(`所持金が足りません（${fmt(cost)}G必要）`); return; }
  p.gold -= cost;
  const before = Math.round(it.roll * 100);
  it.roll = Math.round((0.5 + rnd() * 0.5) * 100) / 100;
  const after = Math.round(it.roll * 100);
  G._rrArm = null;
  save();
  toast(`品質 ${before}% → ${after}%${after > before ? '（上がった！）' : after < before ? '（下がった…）' : '（変わらず）'}`);
  renderAll();
}
function smithReforge(id) {
  const p = G.p;
  const it = activeGear(p).find(x => x.id === Number(id));
  if (!it) { toast('アイテムが見つかりません'); return; }
  const isMythic9 = it.rarity === 4 && it.star === 9;
  if (it.slot === 'acc') { toast('アクセサリーは再鍛造できません'); return; }
  const cost = reforgeCost(it);
  if (p.gold < cost) { toast(`所持金が足りません（${fmt(cost)}G必要）`); return; }
  p.gold -= cost;
  if (isMythic9) {
    const cnt = it.slot === 'weapon'
      ? weighted([[0, 15], [1, 40], [2, 30], [3, 15]])
      : weighted([[0, 30], [1, 45], [2, 25]]);
    it.props = rollUniqueProps(it.slot, cnt);
    it.prop = it.props[0] || null;
    const names = it.props.map(k => propMeta(it.slot, k)?.name).filter(Boolean);
    toast(names.length ? `再鍛造で［${names.join('・')}］が付与された！` : '再鍛造の結果、特性は付かなかった…');
  } else if (it.slot === 'armor') {   // 通常の防具: 50%で特性1個
    it.prop = rnd() < 0.5 ? pick(Object.keys(ARMOR_PROPS)) : null;
    it.props = it.prop ? [it.prop] : [];
    toast(it.prop ? `再鍛造で［${ARMOR_PROPS[it.prop].name}］が付与された！` : '再鍛造の結果、特性は付かなかった…');
  } else {
    it.prop = rnd() < 0.72 ? pick(Object.keys(PROPS)) : null;
    it.props = it.prop ? [it.prop] : [];
    toast(it.prop ? `再鍛造で［${PROPS[it.prop].name}］が付与された！` : '再鍛造の結果、特性は付かなかった…');
  }
  save();
  renderAll();
}
function buyShopItem(id) {
  const p = G.p, item = SHOP_ITEMS.find(x => x.id === id);
  if (!item) return;
  if (p.gold < item.price) { toast(`所持金が足りません（${fmt(item.price)}G必要）`); return; }
  if (item.kind === 'potion') {
    if ((p.potions[item.key] || 0) >= POTION_CAP) { toast(`薬は${POTION_CAP}個までしか持てません`); return; }
    p.gold -= item.price; p.potions[item.key] = (p.potions[item.key] || 0) + 1;
  } else if (item.kind === 'stone') {
    if ((p.stones[item.key] || 0) >= 999) { toast('これ以上持てません'); return; }
    p.gold -= item.price; p.stones[item.key] = (p.stones[item.key] || 0) + 1;
  }
  Sound.play('buy'); save(); toast(`${item.name}を1個購入した`); renderAll();
}
function expandBag() {
  const p = G.p, cap = p.bagCap || BAG_CAP;
  if (cap >= MAX_BAG_CAP) { toast('バッグは最大サイズです'); return; }
  const cost = bagExpandCost(cap);
  if (p.gold < cost) { toast(`所持金が足りません（${fmt(cost)}G必要）`); return; }
  p.gold -= cost;
  p.bagCap = cap + 10;
  save(); toast(`バッグ容量が ${p.bagCap} 枠に拡張された！`); renderAll();
}

function bankMove(dir, all) {
  const p = G.p;
  let amt = all ? (dir === 'dep' ? p.gold : p.bank) : Math.floor(Number($('#bank-amt').value));
  if (!isFinite(amt) || amt <= 0) { toast(all ? '対象のお金がありません' : '1以上の金額を入力してください'); return; }
  if (dir === 'dep') { if (amt > p.gold) { toast('所持金が足りません'); return; } p.gold -= amt; p.bank += amt; toast(`${fmt(amt)}G を預けました`); }
  else { if (amt > p.bank) { toast('預金が足りません'); return; } p.bank -= amt; p.gold += amt; toast(`${fmt(amt)}G を引き出しました`); }
  save(); renderAll();
}

/* ================= ranking ================= */
const isRankingSubmitConfigured = () => !!(RANKING_CFG.formUrl && RANKING_CFG.entryName && RANKING_CFG.entryFloor);

function validateRankingData(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.entries)) return null;
  const entries = [];
  for (const e of raw.entries) {
    if (!e || typeof e !== 'object' || typeof e.name !== 'string') continue;
    const nm = e.name.replace(/[\u0000-\u001f\u007f]/g, '').trim();
    if (!nm || nm.length > RANKING_CFG.nameMax) continue;
    const fl = e.floor;
    if (typeof fl !== 'number' || !Number.isInteger(fl) || fl < 1 || fl > RANKING_CFG.maxFloor) continue;
    entries.push({ name: nm, floor: fl, date: typeof e.date === 'string' ? e.date : '' });
  }
  entries.sort((a, b) => b.floor - a.floor);
  return {
    updated: typeof raw.updated === 'string' ? raw.updated : '',
    entries: entries.slice(0, RANKING_CFG.top)
  };
}

function calcRankPosition(best, entries) {
  const b = Math.floor(Number(best) || 0);
  if (b < 1 || !Array.isArray(entries) || !entries.length) return { rank: null, text: '圏外' };
  const higher = entries.filter(e => e.floor > b).length;
  const rank = higher + 1;
  return rank <= RANKING_CFG.top ? { rank, text: `${rank}位相当` } : { rank: null, text: '圏外' };
}

function loadRankingCache() {
  try {
    const s = localStorage.getItem(RANKING_CFG.cacheKey);
    return s ? validateRankingData(JSON.parse(s)) : null;
  } catch { return null; }
}

function saveRankingCache(data) {
  try { localStorage.setItem(RANKING_CFG.cacheKey, JSON.stringify(data)); } catch {}
}

async function fetchRanking() {
  try {
    const res = await fetch(RANKING_CFG.rankingUrl, { cache: 'no-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const raw = await res.json();
    const data = validateRankingData(raw);
    if (!data) throw new Error('invalid ranking');
    saveRankingCache(data);
    return { ok: true, offline: false, data };
  } catch {
    const cached = loadRankingCache();
    if (cached) return { ok: true, offline: true, data: cached };
    return { ok: false, offline: true, data: null };
  }
}

function cleanRankNick(s) {
  const nm = String(s || '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g, '').trim();
  if (!nm) return { ok: false, error: 'ニックネームを入力してください（1〜12文字）' };
  if (nm.length > RANKING_CFG.nameMax) return { ok: false, error: `ニックネームは${RANKING_CFG.nameMax}文字以内で入力してください` };
  if (/https?:|www\.|@/i.test(nm)) return { ok: false, error: 'URLや@を含むニックネームは使用できません' };
  return { ok: true, name: nm };
}

let rankSending = false;
async function submitTowerRank(best, opts = {}) {
  const p = G.p, tw = p && p.tower;
  if (!isRankingSubmitConfigured()) {
    if (opts.manual) toast('ランキング送信は準備中です');
    return { ok: false, reason: 'unconfigured' };
  }
  if (!tw || !tw.rankOptIn) return { ok: false, reason: 'optout' };
  const nc = cleanRankNick(tw.nick);
  if (!nc.ok) {
    if (opts.manual) toast(nc.error);
    return { ok: false, reason: 'invalid_nick', error: nc.error };
  }
  const fl = Math.floor(Number(best) || 0);
  if (!Number.isInteger(fl) || fl < 1 || fl > RANKING_CFG.maxFloor) return { ok: false, reason: 'invalid_floor' };
  if (fl <= (tw.sentBest || 0)) return { ok: false, reason: 'already_sent' };
  if (rankSending) return { ok: false, reason: 'busy' };
  rankSending = true;
  try {
    const body = new URLSearchParams({ [RANKING_CFG.entryName]: nc.name, [RANKING_CFG.entryFloor]: String(fl) });
    await fetch(RANKING_CFG.formUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body
    });
    tw.sentBest = fl;
    save();
    G.rankMsg = '記録を送信しました（ランキングへの反映には時間がかかります）';
    const el = $('#rk-res-status') || $('#rk-form-msg');
    if (el) el.textContent = G.rankMsg;
    if (opts.manual) toast(G.rankMsg);
    return { ok: true, floor: fl };
  } catch {
    G.rankMsg = '送信できませんでした';
    const el = $('#rk-res-status') || $('#rk-form-msg');
    if (el) el.textContent = G.rankMsg;
    if (opts.manual) toast(G.rankMsg);
    return { ok: false, reason: 'network' };
  } finally {
    rankSending = false;
  }
}

function claimDexReward(key) {
  const p = G.p;
  if (!p || !p.ending) { toast('本編クリアで受け取り可能になります'); return { ok: false, reason: 'locked' }; }
  p.dex = p.dex || { enemies: {}, items: {}, rewards: {} };
  p.dex.rewards = p.dex.rewards || {};
  if (p.dex.rewards[key]) { toast('すでに受け取り済みです'); return { ok: false, reason: 'claimed' }; }
  const enMap = p.dex.enemies || {}, itMap = p.dex.items || {};
  const groups = dexEnemyGroups();
  let coins = 0, titleId = null;
  if (key === 'all_enemies') {
    const all = groups.flatMap(g => g.list);
    if (!all.every(e => enMap[e.id] && enMap[e.id].seen)) return { ok: false, reason: 'incomplete' };
    coins = 100; titleId = 't_dex_en';
  } else if (key === 'all_items') {
    const req = [];
    for (const sl of ['weapon', 'armor']) {
      for (const st of DEX_STARS) req.push(`${sl}_${st}`);
      for (const st of DEX_MYTHICS) req.push(`${sl}_m${st}`);
    }
    if (!req.every(k => itMap[k])) return { ok: false, reason: 'incomplete' };
    coins = 100; titleId = 't_dex_it';
  } else if (key === 'items_90') {   // 装備図鑑 達成率90%
    const req = [];
    for (const sl of ['weapon', 'armor']) { for (const st of DEX_STARS) req.push(`${sl}_${st}`); for (const st of DEX_MYTHICS) req.push(`${sl}_m${st}`); }
    if (req.filter(k => itMap[k]).length < Math.ceil(req.length * 0.9)) return { ok: false, reason: 'incomplete' };
    coins = 20; p.charms = Math.min(SMITH_RULE.charmMax, (p.charms || 0) + 2);
  } else if (key && key.startsWith('grp_')) {
    const gid = key.slice(4);
    const g = groups.find(x => x.id === gid);
    if (!g) return { ok: false, reason: 'invalid' };
    const reqList = gid === 'O' ? g.list.slice(0, 6) : g.list; // 通常敵5＋ボス1（深淵は主3体）
    if (!reqList.every(e => enMap[e.id] && enMap[e.id].seen)) return { ok: false, reason: 'incomplete' };
    coins = g.rewardCoins;
  } else {
    return { ok: false, reason: 'invalid' };
  }
  p.dex.rewards[key] = true;
  p.tower = p.tower || { best: 0, coins: 0, totalCoins: 0, title: null, titles: [], nick: '', rankOptIn: false, sentBest: 0 };
  p.tower.coins = (p.tower.coins || 0) + coins;
  p.tower.totalCoins = (p.tower.totalCoins || 0) + coins;
  let titleName = '';
  if (titleId) {
    p.tower.titles = p.tower.titles || [];
    if (!p.tower.titles.includes(titleId)) p.tower.titles.push(titleId);
    const tObj = TOWER_TITLES.find(t => t.id === titleId);
    titleName = tObj ? tObj.name : '';
  }
  save();
  checkAchievements('dex');
  toast(titleName ? `回廊コイン ${coins}枚と称号「${titleName}」を獲得！` : `回廊コイン ${coins}枚を獲得！`);
  return { ok: true, coins, title: titleName };
}

