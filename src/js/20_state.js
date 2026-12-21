
/* ================= state ================= */
let _tutorialState = null;
const G = {
  p: null, view: 'town', run: null, last: null, modalOpen: false, noTimer: false, headless: false,
  opts: { speed: 1, autoSkill: true, skillMode: 'on', skipLaunchConfirm: false, skipCg: false, finisher: true, autoEquip: false, auto: { healAt: 80, potHp: { on: false, at: 40 }, potMp: { on: false, at: 20 }, minHp: 50 } },
  sel: Object.fromEntries(DUNGEONS.map(d => [d.id, DIFFS[0].id])),
  shopSel: [true, true, true, false],
  autoSellRarity: 2,   // -1=売却しない 0=コモン以下 1=アンコモン以下 2=レア以下 3=全て
  resetArm: false,
  smithOpen: false,
  townView: 'plaza',  // 'plaza'|'inn'|'shop'|'smith'|'bank'
  statusTab: 'hero',  // 'hero'|'gear'|'skill'|'mastery'|'data' (memory only)
  helpTab: 'intro',   // 'intro'|'world'|'dungeon'|'skill'|'status'|'gacha'|'endgame' (memory only)
  get tutorial() { return _tutorialState; },
  set tutorial(v) {
    _tutorialState = v;
    if ((!v || v.done) && this._charSelectOpen) {
      this._charSelectOpen = false;
      if (typeof closeModal === 'function') closeModal();
    }
  }
};

function towerEff(run) {
  const r = { atkMult: 1, defMult: 1, hpMult: 1, mpMult: 1, dmgMult: 1, takenMult: 1, ctRed: 0, healMult: 1, expMult: 1, goldMult: 1, coinMult: 1, killHeal: 0, killMp: 0, firstCrit: false, reviveOnce: false, bossDmg: 0, eventBoost: 0, lifeSteal: 0, thorns: 0 };
  if (!run || !run.tower || !run.tower.blessings) return r;
  const tens = Math.floor((run.floor || 1) / 10);
  let atkP = 0, defP = 0, hpP = 0, mpP = 0, dmgP = 0, takenP = 0;
  { const tw = (typeof G !== 'undefined' && G.p && G.p.tower) || null;   // 護符（そのキャラの分・塔の中だけ）
    if (tw) { takenP -= TOWER_AMULETS.def.per * Math.min(tw.amDef || 0, TOWER_AMULETS.def.prices.length); dmgP += TOWER_AMULETS.atk.per * Math.min(tw.amAtk || 0, TOWER_AMULETS.atk.prices.length); } }
  for (const id of run.tower.blessings) {
    const b = TOWER_BLESSINGS.find(x => x.id === id);
    if (!b || !b.eff) continue;
    const e = b.eff;
    if (e.atkPct) atkP += e.atkPct;
    if (e.defPct) defP += e.defPct;
    if (e.hpPct) hpP += e.hpPct;
    if (e.mpPct) mpP += e.mpPct;
    if (e.dmgPct) dmgP += e.dmgPct;
    if (e.takenPct) takenP += e.takenPct;
    if (e.ctRed) r.ctRed += e.ctRed;
    if (e.healPct) r.healMult += e.healPct;
    if (e.expPct) r.expMult += e.expPct;
    if (e.goldPct) r.goldMult += e.goldPct;
    if (e.coinPct) r.coinMult += e.coinPct;
    if (e.floorAtk10) atkP += e.floorAtk10 * tens;
    if (e.floorDef10) defP += e.floorDef10 * tens;
    if (e.floorHp10) hpP += e.floorHp10 * tens;
    if (e.floorDmg10) dmgP += e.floorDmg10 * tens;
    if (e.killHeal) r.killHeal += e.killHeal;
    if (e.killMp) r.killMp += e.killMp;
    if (e.firstCrit) r.firstCrit = true;
    if (e.reviveOnce) r.reviveOnce = true;
    if (e.bossDmg) r.bossDmg += e.bossDmg;
    if (e.eventBoost) r.eventBoost += e.eventBoost;
    if (e.lifeSteal) r.lifeSteal += e.lifeSteal;
    if (e.thorns) r.thorns += e.thorns;
  }
  r.atkMult = Math.max(0.2, 1 + atkP);
  r.defMult = Math.max(0.2, 1 + defP);
  r.hpMult = Math.max(0.2, 1 + hpP);
  r.mpMult = Math.max(0.2, 1 + mpP);
  r.dmgMult = Math.max(0.2, 1 + dmgP);
  r.takenMult = Math.max(0.2, 1 + takenP);
  return r;
}

const isAbyssUnlocked = p => {
  if (!p || !p.cleared) return { ok: false, remaining: DUNGEONS.length };
  let rem = 0;
  for (const d of DUNGEONS) if (!(p.cleared[d.id] && p.cleared[d.id].extreme)) rem++;
  return { ok: rem === 0, remaining: rem };
};
const isAbyssDiffUnlocked = (p, lv) => {
  if (!isAbyssUnlocked(p).ok) return false;
  if (lv <= 1) return true;
  return !!(p.abyss && p.abyss.cleared && p.abyss.cleared[lv - 1]);
};
function abyssEff(run) {
  const lv = (run && run.abyss && run.abyss.lv) || 0;
  return {
    lv,
    healMult: lv >= 1 ? 0.5 : 1,
    ctAdd: lv >= 2 ? 1 : 0,
    enAtkMult: lv >= 3 ? 1.15 : 1,
    enHpMult: lv >= 4 ? 1.25 : 1,
    mpMult: lv >= 5 ? 0.75 : 1,
    noRest: lv >= 6,
    takenMult: lv >= 7 ? 1.2 : 1,
    preempt: lv >= 8 ? 0.3 : 0,
    dropMult: lv >= 9 ? 0.5 : 1,
    bossAtkMult: lv >= 10 ? 1.2 : 1
  };
}

const maxHp = p => Math.round((60 + p.lv * 12) * (1 + accBonus(p).hp) * (p.passiveSkills ? passiveBonus(p).hpMult : 1) * (p.mastery ? masteryBonus(p).hpMult : 1) * (G.run && G.run.tower ? towerEff(G.run).hpMult : 1) * weeklyHpMult() * trainMult(p, 'hp'));
const maxMp = p => Math.round((16 + p.lv * 4) * (1 + accBonus(p).mp) * (p.passiveSkills ? passiveBonus(p).mpMult : 1) * (p.mastery ? masteryBonus(p).mpMult : 1) * (G.run && G.run.tower ? towerEff(G.run).mpMult : 1) * (G.run && G.run.abyss ? abyssEff(G.run).mpMult : 1));
const baseAtk = p => 8 + p.lv * 2;
const baseDef = p => 2 + p.lv;
const expNeed = lv => Math.round(17.5 * Math.pow(lv, 1.55) * (lv >= 30 ? 1 + (lv - 29) * 0.015 : 1) * (lv >= 56 ? 1 + (lv - 55) * 0.022 : 1));

const itemProps = it => !it ? [] : (it.slot === 'weapon' && weeklyMod() && weeklyMod().noProps) ? [] : (Array.isArray(it.props) && it.props.length ? it.props : (it.prop ? [it.prop] : []));
const hasProp = (it, k) => itemProps(it).includes(k);
const propMeta = (slot, k) => (slot === 'armor' ? ARMOR_PROPS[k] : slot === 'acc' ? ACC_PROPS[k] : PROPS[k]);
// ---- アクセサリー ----
const accVal = it => !it || it.slot !== 'acc' || !ACC_KINDS[it.kind] ? 0 : ACC_KINDS[it.kind].base[it.star - 1] / 100 * ACC_RMULT[it.rarity] * it.roll * itemProps(it).reduce((m, k) => m * ((ACC_PROPS[k] && ACC_PROPS[k].mult) || 1), 1);
const accList = p => (p && Array.isArray(p.accs) ? p.accs : []).filter(Boolean);
// 今のキャラの装備・バッグ（バッグには全キャラ共通のアクセ品も含む）
const activeGear = p => [p.weapon, p.armor, ...(Array.isArray(p.accs) ? p.accs : []), ...p.bag].filter(Boolean);
// 全キャラ分（図鑑・実績・セーブ検査用）
const allGear = p => {
  const out = activeGear(p);
  if (p.chars) for (const k of Object.keys(p.chars)) {
    const g = p.chars[k] && p.chars[k].gear;
    if (!g || k === p.gearOwner) continue;
    out.push(g.weapon, g.armor, ...(Array.isArray(g.bag) ? g.bag : []));
  }
  return out.filter(Boolean);
};
const ACC_NOSTACK = ['gold', 'exp', 'drop'];
const TOTAL_BONUS_CAP = 1.5;   // 経験値・ゴールドの恒常ボーナス（極意×アクセサリー）の合計上限（1.5倍）
function accBonus(p) {
  const b = { hp: 0, mp: 0, gold: 0, exp: 0, drop: 0 };
  for (const it of accList(p)) {
    if (ACC_NOSTACK.includes(it.kind)) b[it.kind] = Math.max(b[it.kind], accVal(it));   // 経験値・ゴールド・ドロップは重複せず、強い1個だけ有効
    else b[it.kind] += accVal(it);
    for (const k of itemProps(it)) { const m = ACC_PROPS[k]; if (m) { b.hp += m.hp || 0; b.mp += m.mp || 0; b.drop += m.drop || 0; } }
  }
  for (const k of Object.keys(b)) b[k] = Math.min(b[k], ACC_KINDS[k].cap);
  return b;
}
const accText = it => { const m = ACC_KINDS[it.kind]; return m ? `${m.short} +${Math.round(accVal(it) * 1000) / 10}%` : ''; };
const itemPower = it => it.slot === 'acc' ? Math.round(accVal(it) * 100) : Math.max(1, Math.round((it.slot === 'weapon' ? WEAPON_BASE : ARMOR_BASE)[it.star] * RARITY[it.rarity].mult * it.roll));
const weaponAtk = it => it ? Math.round(itemPower(it) * itemProps(it).reduce((m, k) => m * ((PROPS[k] && PROPS[k].atkMult) || 1), 1)) : 0;
const armorDef = it => it ? Math.round(itemPower(it) * itemProps(it).reduce((m, k) => m * ((ARMOR_PROPS[k] && ARMOR_PROPS[k].defMult) || 1), 1)) : 0;
const itemName = (it, skinId) => {
  const sk = skinId || (G.p && G.p.skin) || 'ruby', t = tierOf(it), up = it.star - t, plus = up > 0 ? ` +${up}` : '';   // 名前は母体の★、強化分は「+n」
  if (it.slot === 'acc') return ACC_MATS[t] && (PREFIX[it.rarity] + ACC_MATS[t] + (ACC_KINDS[it.kind] ? ACC_KINDS[it.kind].name : 'アクセサリー') + plus);
  const base = gearBaseName(it.slot, t, sk);
  return PREFIX[it.rarity] + base + plus;
};
const sellValue = it => Math.max(1, Math.round(RARITY[it.rarity].sell * 0.65 * (1 + (it.star - 1) * 0.5) * (0.6 + 0.4 * it.roll)));
// 戦力値（表示用）: 武器は実効攻撃力、防具は実効防御力
const gearPower = it => !it ? 0 : (it.slot === 'weapon' ? weaponAtk(it) : it.slot === 'acc' ? Math.round(accVal(it) * 100) : armorDef(it));
// 自動装備・おすすめ判定用スコア（P1前と同等: 狂気はHP消費リスクのため攻撃2倍を評価せず倍率1.0）
const gearScore = it => {
  if (!it) return 0;
  const pw = itemPower(it), ps = itemProps(it);
  if (it.slot === 'acc') return accVal(it) * 100 + ps.length * 3;
  if (it.slot === 'armor') return Math.round(armorDef(it) * (1 + ps.filter(k => k !== 'aegis').length * 0.08));
  return pw * ps.reduce((m, k) => m * (k === 'flame' ? 1.2 : k === 'vamp' ? 1.05 : 1), 1);
};
const bestGearItem = (p, slot) => {
  if (!p) return null;
  let best = p[slot] && p[slot].slot === slot && !hasProp(p[slot], 'madness') ? p[slot] : null;
  for (const it of (p.bag || [])) {
    if (it && it.slot === slot && !hasProp(it, 'madness') && gearScore(it) > gearScore(best)) best = it;
  }
  return best;
};
// 深淵の援護枠のスキルは消費MP0（G.run.abyss.sup）
const skillMpCost = (p, s) => (!s || !s.mp || (G.run && G.run.abyss && G.run.abyss.sup === s.id)) ? 0 : Math.max(1, Math.round(s.mp * (p && p.passiveSkills ? passiveBonus(p).mpCostMult : 1) * (G.run && G.run.gen && G.run.gen.turns > 0 && G.run.gen.mpCostMult ? G.run.gen.mpCostMult : 1)));
const playerAtk = p => Math.round((baseAtk(p) + weaponAtk(p.weapon)) * trainMult(p, 'atk') * (p.passiveSkills ? passiveBonus(p).atkMult : 1) * (p.mastery ? masteryBonus(p).atkMult : 1) * (G.run && G.run.tower ? towerEff(G.run).atkMult : 1));
const playerDef = p => Math.round((baseDef(p) + armorDef(p.armor)) * trainMult(p, 'def') * (p.mastery ? masteryBonus(p).defMult : 1) * (G.run && G.run.tower ? towerEff(G.run).defMult : 1));
// 総合戦力（UI表示用）: 攻撃力＋防御力＋最大HP/8＋最大MP/20。装備・Lv・スキル・極意の強化が一目でわかる指標（戦闘計算には使わない）
const playerPower = p => Math.round(playerAtk(p) + playerDef(p) + maxHp(p) / 8 + maxMp(p) / 20);
// ---- 戦闘力（総合戦力）のランクと、ダンジョン別の目安 ----
const POWER_RANKS = [
  { min: 0,    name: '見習い',   color: '#9aa7b4' }, { min: 100,  name: '駆け出し', color: '#7ec8a0' }, { min: 180,  name: '冒険者',   color: '#5ad0e0' },
  { min: 280,  name: '一人前',   color: '#6aa6ff' }, { min: 400,  name: '熟練者',   color: '#b48cff' }, { min: 550,  name: '精鋭',     color: '#ff8ad8' },
  { min: 800,  name: '英雄',     color: '#ffb347' }, { min: 1200, name: '伝説',     color: '#ff7a5a' }, { min: 2000, name: '神話',     color: '#ffe066' }
];
function powerRank(pw) {
  let i = 0; for (let k = 0; k < POWER_RANKS.length; k++) if (pw >= POWER_RANKS[k].min) i = k;
  const cur = POWER_RANKS[i], nxt = POWER_RANKS[i + 1] || null;
  return { idx: i, name: cur.name, color: cur.color, min: cur.min, next: nxt, pct: nxt ? Math.max(0, Math.min(1, (pw - cur.min) / (nxt.min - cur.min))) : 1 };
}
// 各ダンジョン×難易度の「目安戦闘力」：推奨Lv・そのダンジョンの装備★に見合った標準装備で計算（実際の式を使うので調整に追従する）
const _refPow = {};
function refPower(d, dfIdx) {
  const key = d.id + dfIdx; if (_refPow[key] != null) return _refPow[key];
  const p = newPlayer(); p.lv = d.rec[dfIdx];
  const st = Math.min(d.maxStar, Math.max(1, Math.round(d.maxStar * (0.55 + 0.1 * dfIdx))));
  for (const slot of ['weapon', 'armor']) p[slot] = { id: 0, slot, star: st, rarity: 1, roll: 0.7, props: [], prop: null };
  return (_refPow[key] = playerPower(p));
}
// 戦闘力(攻撃・防御中心)だけだと「装備は強いがLvが低くHPが少ない」状態が「余裕」と出てしまうため、推奨Lvとの比も加味して厳しい方を採用する
const VERDICTS = [{ k: 'easy', label: '余裕' }, { k: 'ok', label: '適正' }, { k: 'warn', label: 'やや危険' }, { k: 'bad', label: '危険' }];
function powerVerdict(mine, ref, lv, rec) {
  const r = mine / Math.max(1, ref);
  let i = r >= 1.3 ? 0 : r >= 0.9 ? 1 : r >= 0.65 ? 2 : 3, lvLow = false;
  if (lv != null && rec) {
    const lr = lv / rec, li = lr >= 1 ? 0 : lr >= 0.8 ? 1 : lr >= 0.6 ? 2 : 3;
    if (li > i) { i = li; }
    lvLow = lr < 1;
  }
  return { k: VERDICTS[i].k, label: VERDICTS[i].label, r, lvLow };
}
const gearSnap = it => it ? { id: it.id, name: itemName(it), pw: gearPower(it), score: gearScore(it) } : null;
const statSnap = p => ({ lv: p.lv, atk: playerAtk(p), def: playerDef(p), hp: maxHp(p), mp: maxMp(p), power: playerPower(p), weapon: gearSnap(p.weapon), armor: gearSnap(p.armor) });

// 入手した装備の記録（ダンジョンのドロップ一覧で、全ダンジョン共通の「入手済み」に使う）
function markGear(p, slot, star) {
  if (!p || !slot || !(star >= 1)) return;
  p.dex = p.dex || { enemies: {}, items: {}, rewards: {} };
  (p.dex.gear = p.dex.gear || {})[slot + '_' + star] = true;
}
function mkItem(p, o) {
  markGear(p, o.slot, o.star);
  if (o.slot === 'acc') return { id: p.nextId++, slot: 'acc', kind: o.kind, star: o.star, tier: o.star, rarity: o.rarity, roll: o.roll, prop: (o.props && o.props[0]) || null, props: o.props ? [...new Set(o.props)] : [], locked: false };
  const ps = Array.isArray(o.props) ? [...new Set(o.props)] : (o.prop ? [o.prop] : []);
  return { id: p.nextId++, slot: o.slot, star: o.star, tier: o.star, rarity: o.rarity, roll: o.roll, prop: ps[0] || null, props: ps, locked: false };
}
function isDungeonUnlocked(p, d) {
  if (!d) return false;
  if (!d.unlock) return true;
  return !!(p && p.cleared && p.cleared[d.unlock.d] && p.cleared[d.unlock.d][d.unlock.df]);
}
function isDiffUnlocked(p, d, df) {
  if (!d || !df || !isDungeonUnlocked(p, d)) return false;
  if (!df.reqDiff) return true;
  const cm = (p && p.cleared && p.cleared[d.id]) || {};
  if (cm[df.reqDiff]) return true;
  // 以前のセーブ対策: すでにこの難易度以上をクリア済みなら解放済みとして扱う
  const idx = DIFFS.indexOf(df); return DIFFS.some((x, i) => i >= idx && cm[x.id]);
}
function makeDefaultChars() {
  const out = {};
  for (const cid of CHAR_IDS) {
    const trees = getCharTrees(cid);
    const sp = {};
    for (const t of trees) sp[t.id] = 0;
    const eq = [null, null, null];
    out[cid] = { lv: 1, exp: 0, sp: 3, tower: { best: 0, coins: 0, totalCoins: 0 }, skillPts: sp, equippedSkills: eq, activeBuild: 0, builds: [{ name: 'ビルド1', skillPts: sp, equippedSkills: eq }] };
  }
  return out;
}

const BUILD_MAX = 3;
const BUILD_BOOK_PRICES = [5000, 60000];   // 1冊目は安め・2冊目から高め（暫定）
function buildCount(p) { return 1 + Math.max(0, Math.min(BUILD_MAX - 1, (p && p.buildSlots) | 0)); }
function spentSp(pts) { let n = 0; for (const v of Object.values(pts || {})) n += Number(v) || 0; return n; }
// ---- キャラ別の武器・防具 ----
// p.weapon / p.armor / p.bag は「今のキャラの分」。p.bag には全キャラ共通のアクセ品（p.accPool）も混ぜて持つ。
// 他キャラの分は p.chars[cid].gear = { weapon, armor, bag }。p.gearOwner = いま p.weapon 等が指しているキャラ。
function starterGear(p) {
  return { weapon: mkItem(p, { slot: 'weapon', star: 1, rarity: 0, roll: 0.8 }), armor: mkItem(p, { slot: 'armor', star: 1, rarity: 0, roll: 0.8 }), bag: [] };
}

/* --- キャラ別のレベル・経験値・SP・塔コイン・塔の最高階 ---
   いま使っているキャラの値は p.lv / p.exp / p.sp / p.tower.best・coins・totalCoins に置く（従来どおり）。
   キャラを切り替えるとき（と保存のとき）に p.chars[キャラ].lv 等へしまい、切替先の値を取り出す。 */
function stashStats(p) {
  const o = p && p.statOwner;
  if (!o || !p.chars || !p.chars[o]) return;
  const c = p.chars[o], t = p.tower || {};
  c.lv = p.lv; c.exp = p.exp; c.sp = p.sp;
  c.tower = { best: t.best || 0, coins: t.coins || 0, totalCoins: t.totalCoins || 0, packs: t.packs || 0, book: t.book || 0, amDef: t.amDef || 0, amAtk: t.amAtk || 0, trHp: t.trHp || 0, trAtk: t.trAtk || 0, trDef: t.trDef || 0, lvBrk: t.lvBrk || 0 };
}
function switchStats(p, cid) {
  if (!p.chars || !p.chars[cid]) return;
  if (!p.statOwner || !p.chars[p.statOwner]) { p.statOwner = cid; stashStats(p); return; }
  if (p.statOwner === cid) return;
  stashStats(p);
  const c = p.chars[cid];
  p.lv = c.lv; p.exp = c.exp; p.sp = c.sp;
  p.tower = p.tower || { best: 0, coins: 0, totalCoins: 0, title: null, titles: [] };
  p.tower.best = c.tower.best; p.tower.coins = c.tower.coins; p.tower.totalCoins = c.tower.totalCoins;
  p.tower.packs = c.tower.packs || 0; p.tower.book = c.tower.book || 0; p.tower.amDef = c.tower.amDef || 0; p.tower.amAtk = c.tower.amAtk || 0;
  p.tower.trHp = c.tower.trHp || 0; p.tower.trAtk = c.tower.trAtk || 0; p.tower.trDef = c.tower.trDef || 0; p.tower.lvBrk = c.tower.lvBrk || 0;
  p.statOwner = cid;
}
function maxLvAll(p) {
  let m = p.lv || 1;
  if (p.chars) for (const k of Object.keys(p.chars)) if (k !== p.statOwner && p.chars[k] && p.chars[k].lv > m) m = p.chars[k].lv;
  return m;
}
function towerBestAll(p) {
  let m = (p.tower && p.tower.best) || 0;
  if (p.chars) for (const k of Object.keys(p.chars)) if (k !== p.statOwner && p.chars[k] && p.chars[k].tower && p.chars[k].tower.best > m) m = p.chars[k].tower.best;
  return m;
}
function expCatchup(p) {
  // 基準は全キャラの最高Lv。ただし上限解放（141〜180）の分は数えない（1人を180にしても、ほかのキャラが育ちすぎないように）
  const gap = Math.min(maxLvAll(p), LV_CAP) - (p.lv || 1);
  for (const [g, m] of CATCHUP) if (gap >= g) return m;
  return 1;
}
function stashGear(p) {
  stashStats(p);
  const o = p && p.gearOwner;
  if (!o || !p.chars || !p.chars[o]) return;
  const bag = Array.isArray(p.bag) ? p.bag.filter(Boolean) : [];
  p.chars[o].gear = { weapon: p.weapon, armor: p.armor, bag: bag.filter(x => x.slot !== 'acc') };
  p.accPool = bag.filter(x => x.slot === 'acc');
}
function switchGear(p, cid) {
  if (!p.chars || !p.chars[cid]) return;
  if (!p.gearOwner || !p.chars[p.gearOwner]) {
    // 初回（旧セーブ・新規）: いまの p.weapon 等を cid のものにする
    const bag = Array.isArray(p.bag) ? p.bag.filter(Boolean) : [];
    p.chars[cid].gear = { weapon: p.weapon, armor: p.armor, bag: bag.filter(x => x.slot !== 'acc') };
    p.accPool = bag.filter(x => x.slot === 'acc');
    p.gearOwner = cid;
  } else if (p.gearOwner !== cid) stashGear(p);
  for (const k of CHAR_IDS) {
    const g = p.chars[k].gear;
    if (!g || typeof g !== 'object') p.chars[k].gear = starterGear(p);
    else {
      if (!g.weapon || g.weapon.slot !== 'weapon') g.weapon = mkItem(p, { slot: 'weapon', star: 1, rarity: 0, roll: 0.8 });
      if (!g.armor || g.armor.slot !== 'armor') g.armor = mkItem(p, { slot: 'armor', star: 1, rarity: 0, roll: 0.8 });
      if (!Array.isArray(g.bag)) g.bag = [];
    }
  }
  if (p.gearOwner !== cid || !Array.isArray(p.accPool)) {
    if (!Array.isArray(p.accPool)) p.accPool = [];
    const g = p.chars[cid].gear;
    p.weapon = g.weapon; p.armor = g.armor; p.bag = [...g.bag, ...p.accPool]; p.gearOwner = cid;
  }
}
function syncActiveCharState(p) {
  if (!p) return;
  const cid = (p.skin && CHAR_TREES[p.skin]) ? p.skin : 'ruby';
  p.skin = cid;
  if (!p.chars || typeof p.chars !== 'object') p.chars = makeDefaultChars();
  const def = makeDefaultChars();
  for (const k of CHAR_IDS) {
    if (!p.chars[k] || typeof p.chars[k] !== 'object') p.chars[k] = def[k];
    if (!p.chars[k].skillPts || typeof p.chars[k].skillPts !== 'object') p.chars[k].skillPts = def[k].skillPts;
    for (const t of getCharTrees(k)) {
      if (typeof p.chars[k].skillPts[t.id] !== 'number') p.chars[k].skillPts[t.id] = 0;
    }
    { const c = p.chars[k]; if (typeof c.lv !== 'number' || !(c.lv >= 1)) c.lv = 1; if (typeof c.exp !== 'number') c.exp = 0; if (typeof c.sp !== 'number') c.sp = 0;
      if (!c.tower || typeof c.tower !== 'object') c.tower = { best: 0, coins: 0, totalCoins: 0 }; for (const q of ['best', 'coins', 'totalCoins']) if (typeof c.tower[q] !== 'number') c.tower[q] = 0; }
    if (p.chars[k].abyssSup != null && !(typeof p.chars[k].abyssSup === 'string' && SK[p.chars[k].abyssSup])) delete p.chars[k].abyssSup;
    if (!Array.isArray(p.chars[k].equippedSkills) || p.chars[k].equippedSkills.length !== 3) {
      p.chars[k].equippedSkills = [null, null, null];
    }
  }
  p.buildSlots = Math.max(0, Math.min(BUILD_MAX - 1, Number(p.buildSlots) | 0));
  const nb = buildCount(p);
  for (const k of CHAR_IDS) {
    const c = p.chars[k];
    if (!Array.isArray(c.builds)) c.builds = [];
    c.builds.length = nb;
    c.activeBuild = Math.max(0, Math.min(nb - 1, Number(c.activeBuild) | 0));
    for (let i = 0; i < nb; i++) {
      let b = c.builds[i];
      if (!b || typeof b !== 'object') b = c.builds[i] = {};
      b.name = (typeof b.name === 'string' && b.name.trim()) ? b.name.slice(0, 8) : 'ビルド' + (i + 1);
      if (i === c.activeBuild) { b.skillPts = c.skillPts; b.equippedSkills = c.equippedSkills; continue; }
      const z = {}; for (const t of getCharTrees(k)) z[t.id] = Math.max(0, Math.min(t.maxSp || 30, Number(b.skillPts && b.skillPts[t.id]) || 0));
      b.skillPts = z;
      const eq = Array.isArray(b.equippedSkills) ? b.equippedSkills.slice(0, 3) : [];
      while (eq.length < 3) eq.push(null);
      b.equippedSkills = eq.map(x => (x && SK[x]) ? x : null);
    }
  }
  switchGear(p, cid);
  switchStats(p, cid);
  const active = p.chars[cid];
  p.skillPts = active.skillPts;
  p.equippedSkills = active.equippedSkills;
  const skills = {}, passives = {};
  for (const t of getCharTrees(cid)) {
    const pts = Number(active.skillPts[t.id]) || 0;
    for (const ms of t.milestones) {
      if (pts >= ms.sp) {
        if (ms.id && SK[ms.id]) skills[ms.id] = true;
        if (ms.passive) passives[ms.passive] = true;
      }
    }
  }
  p.skills = skills;
  p.passiveSkills = passives;
  for (let i = 0; i < 3; i++) {
    const sid = active.equippedSkills[i];
    if (sid && !skills[sid]) active.equippedSkills[i] = null;
  }
}

function newPlayer() {
  const stones = {}; for (const st of STONES) stones[st.id] = 0;
  const chars = makeDefaultChars();
  const p = { lv: 1, exp: 0, hp: 1, mp: 1, sp: 3, buildSlots: 0, gold: 50, bank: 0, skin: 'ruby', statOwner: 'ruby', chars, v9ResetNoticePending: false, charms: 0, charClear: {}, weekly: {}, cycle: { sel: 0, marks: 0, clr: {}, bought: {} }, weapon: null, armor: null, accs: [null, null], bag: [], bagCap: BAG_CAP, cleared: {}, part1Cleared: false, ending: false, unlockNoticeShown: false, abyssNoticeShown: false, tower: { best: 0, coins: 0, totalCoins: 0, title: null, titles: [], nick: '', rankOptIn: false, sentBest: 0 }, abyss: { best: 0, cleared: {} }, mastery: {}, dex: { enemies: {}, items: { weapon_1: true, armor_1: true }, rewards: {} }, ach: {}, pendingAchCoins: 0, achStats: { totalGold: 0, blessings: 0, noDmgBoss: false }, skills: {}, skillPts: chars.ruby.skillPts, passiveSkills: {}, equippedSkills: chars.ruby.equippedSkills, potions: { hp: 0, mp: 0 }, stones, stats: { runs: 0, clears: 0, kills: 0 }, nextId: 1 };
  p.weapon = mkItem(p, { slot: 'weapon', star: 1, rarity: 0, roll: 0.8 });
  p.armor = mkItem(p, { slot: 'armor', star: 1, rarity: 0, roll: 0.8 });
  switchGear(p, p.skin);   // 全キャラの初期装備を用意
  p.hp = maxHp(p); p.mp = maxMp(p);
  return p;
}
// 図鑑の「NEW」印。kind: e=敵 / i=装備 / a=実績。見た時点（図鑑を開いた時）で消える
function markDexNew(p, kind, id) {
  if (!p || !id) return;
  p.dexNew = p.dexNew || { e: {}, i: {}, a: {} };
  (p.dexNew[kind] = p.dexNew[kind] || {})[id] = true;
}
function dexNewCount(p) {
  const d = (p && p.dexNew) || {};
  return ['e', 'i', 'a'].reduce((n, k) => n + Object.keys(d[k] || {}).length, 0);
}
function recordDexEnemy(p, id, isKill = false) {
  if (!p || !id) return;
  p.dex = p.dex || { enemies: {}, items: {}, rewards: {} };
  p.dex.enemies = p.dex.enemies || {};
  const cur = p.dex.enemies[id] || { seen: true, kills: 0 };
  if (!p.dex.enemies[id] || !p.dex.enemies[id].seen) { markDexNew(p, 'e', id); if (!G.headless && G.run && G.run.enemy && G.run.enemy.id === id) toast(`📖 図鑑に登録：${G.run.enemy.name}`); }
  cur.seen = true;
  if (isKill) cur.kills = (cur.kills || 0) + 1;
  p.dex.enemies[id] = cur;
}
function recordDexItem(p, it) {
  if (!p || !it) return;
  markGear(p, it.slot, tierOf(it));
  p.dex = p.dex || { enemies: {}, items: {}, rewards: {} };
  p.dex.items = p.dex.items || {};
  const k = dexItemKey(it);
  if (k && !p.dex.items[k]) { markDexNew(p, 'i', k); if (!G.headless && G.p === p) toast(`📖 装備図鑑に登録：${itemName(it)}`); }
  if (k) p.dex.items[k] = true;
}
function flushPendingAchCoins(p, silent = false) {
  if (!p || !p.ending || !(p.pendingAchCoins > 0)) return 0;
  const c = p.pendingAchCoins;
  p.pendingAchCoins = 0;
  p.tower = p.tower || { best: 0, coins: 0, totalCoins: 0, title: null, titles: [], nick: '', rankOptIn: false, sentBest: 0 };
  p.tower.coins = (p.tower.coins || 0) + c;
  p.tower.totalCoins = (p.tower.totalCoins || 0) + c;
  if (!silent && !G.headless) toast(`保留していた実績報酬 コイン+${c}枚を受け取りました！`);
  return c;
}
// キャラ別の到達記録（本編クリア・塔の最高階）。キャラ別の実績に使う
function charClearOf(p, id) { p.charClear = p.charClear || {}; return p.charClear[id] || (p.charClear[id] = { ending: false, tower: 0 }); }
const charAll = (p, f) => CHAR_IDS.every(id => f(charClearOf(p, id)));
// 実績の報酬の表示（コインが無い実績は守り札だけ、など）
const achRewardParts = a => [a.coins > 0 ? `🪙${a.coins}` : '', a.charms > 0 ? `🛡️守り札${a.charms}枚` : ''].filter(Boolean);
function checkAchievements(ev = null, silent = false) {
  const p = G.p;
  if (!p) return [];
  p.ach = p.ach || {};
  p.tower = p.tower || { best: 0, coins: 0, totalCoins: 0, title: null, titles: [], nick: '', rankOptIn: false, sentBest: 0 };
  p.tower.titles = p.tower.titles || [];
  const unlocked = [];
  const today = new Date().toISOString().slice(0, 10);
  for (const a of ACHIEVEMENTS) {
    if (ev && a.ev !== ev) continue;
    if (p.ach[a.id]) continue;
    if (!a.cond(p)) continue;
    p.ach[a.id] = today; markDexNew(p, 'a', a.id);
    if (a.titleId && !p.tower.titles.includes(a.titleId)) p.tower.titles.push(a.titleId);
    if (a.charms > 0) p.charms = Math.min(SMITH_RULE.charmMax, (p.charms || 0) + a.charms);
    if (a.coins > 0) {
      if (p.ending) {
        p.tower.coins = (p.tower.coins || 0) + a.coins;
        p.tower.totalCoins = (p.tower.totalCoins || 0) + a.coins;
      } else {
        p.pendingAchCoins = (p.pendingAchCoins || 0) + a.coins;
      }
    }
    unlocked.push(a);
    try { rewardDropsAch(a); } catch (e) {}
    if (!silent && !G.headless) {
      const tObj = a.titleId && TOWER_TITLES.find(t => t.id === a.titleId);
      const tail = a.coins > 0 ? (p.ending ? `🪙+${a.coins}` : `🪙+${a.coins}(クリア後付与)`) : '';
      const tailAll = [tail, a.charms > 0 ? `🛡️守り札+${a.charms}` : ''].filter(Boolean).join(' ');
      achBanner(a, tailAll, tObj);
    }
  }
  return unlocked;
}

/* ===== 自動設定（回復スキルを使うHP・薬の自動使用・HPを払うスキルのHP下限）。値は%（10〜90、10刻み） ===== */
const AUTO_DEF = { healAt: 80, potHp: { on: false, at: 40 }, potMp: { on: false, at: 20 }, minHp: 50 };
function autoPct(v, d) { v = Math.round(Number(v) / 10) * 10; return Number.isFinite(v) ? Math.max(10, Math.min(90, v)) : d; }
function autoSanitize(a) {
  a = a && typeof a === 'object' ? a : {};
  return {
    healAt: autoPct(a.healAt, AUTO_DEF.healAt),
    potHp: { on: !!(a.potHp && a.potHp.on), at: autoPct(a.potHp && a.potHp.at, AUTO_DEF.potHp.at) },
    potMp: { on: !!(a.potMp && a.potMp.on), at: autoPct(a.potMp && a.potMp.at, AUTO_DEF.potMp.at) },
    minHp: autoPct(a.minHp, AUTO_DEF.minHp)
  };
}
function autoCfg() { if (!G.opts.auto) G.opts.auto = autoSanitize(null); return G.opts.auto; }
