/* ================= デイリーダンジョン「鐘の試練」 ================= */
const DAILY_CFG = {
  perDay: 3,            // 1日の挑戦回数
  floors: 10,           // 階層数（最後がボス）
  ease: 0.6,            // 敵の強さの係数（Lv・戦闘力に合わせた「適正よりやや易しめ」）
  floorSpan: 0.35,      // 最上階で最下階の何倍まで強くなるか（1+この値）
  clearDrops: 2,        // 踏破で貰える鐘のしずく（基本）
  clearGoldBase: 160    // 踏破ボーナスGold = これ × 強さ係数 × 曜日倍率
};
// 週課「鐘の週課」: 毎週月曜に切り替わる条件付きダンジョン（日替わりの仕組みを流用）
const WEEKLY_CFG = {
  floors: 12, mul: 1.6, perDay: 5,
  clear: { charms: 2, drops: 10, coins: 30, stones: { stone_hi: 2, stone_time: 1 } },   // 週の初回クリア報酬
  streakEvery: 4, streakCharms: 3, streakTitle: 'a_weekly'                               // 連続クリア（4週で称号、以降4週ごとに守り札）
};
const WEEKLY_MODS = [
  { id: 'nopot',  name: '薬なし',     icon: '🚫', desc: '薬が使えない（敵は弱め・階層ごとにHPが25%回復）', floorHeal: 0.25, mulAdj: 0.75 },
  { id: 'small',  name: '小さな体',   icon: '🐁', desc: '最大HPが半分', hpMult: 0.5 },
  { id: 'turns',  name: '制限ターン', icon: '⏳', desc: '戦闘の全体ターン数に上限（150ターン。超えると失敗）', turnCap: 150 },
  { id: 'noprop', name: '装備封印',   icon: '🔒', desc: '武器の特性が効かない', noProps: true }
];
// 塔の週間到達報酬（その週の最高到達階。1週につき各1回）
const WEEKLY_TOWER = [
  { floor: 20, drops: 3 },
  { floor: 40, charms: 1 },
  { floor: 60, stones: { stone_hi: 2, stone_time: 1 } },
  { floor: 80, charms: 2, drops: 5 }
];
// 難易度（挑戦者が選ぶ）: mul=敵の強さの係数（ease に掛ける）、drops=踏破しずくの基本値、gold=踏破Goldの倍率
const DAILY_DIFFS = [
  { id: 'easy',   name: 'やさしい', tag: '気軽に',   mul: 0.75, drops: 1, gold: 0.7 },
  { id: 'normal', name: 'ふつう',   tag: '標準',     mul: 1.0,  drops: 2, gold: 1 },
  { id: 'hard',   name: 'むずかしい', tag: '歯ごたえ', mul: 1.5,  drops: 3, gold: 1.6 }
];
const DAILY_DF_KEY = 'rogue_' + (IS_DEV_BUILD ? 'dev_' : '') + 'daily_df';
// 曜日（0=日〜6=土）で変わる試練。src=敵とボスを借りるダンジョン、bonus=踏破の曜日ボーナス
const DAILY_THEMES = [
  { wd: 0, src: 'I', name: '魔王城の試練',   icon: '🏰', bonus: { drops: 2 }, bonusTxt: 'しずく +2' },
  { wd: 1, src: 'B', name: '炎の試練',       icon: '🔥', bonus: { exp: 1.6 }, bonusTxt: '獲得EXP ×1.6' },
  { wd: 2, src: 'C', name: '氷の試練',       icon: '❄️', bonus: { gold: 2.5 }, bonusTxt: '獲得Gold ×2.5' },
  { wd: 3, src: 'D', name: '森の試練',       icon: '🌲', bonus: { chest: 1 }, bonusTxt: '踏破で装備宝箱 1個' },
  { wd: 4, src: 'H', name: '機巧の試練',     icon: '⚙️', bonus: { sp: 1 }, bonusTxt: '踏破で SP +1' },
  { wd: 5, src: 'L', name: '聖堂の試練',     icon: '⛪', bonus: { drops: 1 }, bonusTxt: 'しずく +1' },
  { wd: 6, src: 'G', name: '雷鳴の試練',     icon: '⚡', bonus: { exp: 1.3, gold: 1.5 }, bonusTxt: 'EXP ×1.3・Gold ×1.5' }
];

// 周回モード「鐘の巡り」（極級のみ。周回1〜5）
const CYCLE_CFG = {
  rounds: [null,
    { mul: 1.6, expM: 1.25, rar: 1.0, marks: 1 },
    { mul: 2.3, expM: 1.5,  rar: 1.3, marks: 1 },
    { mul: 3.2, expM: 1.75, rar: 1.6, marks: 2 },
    { mul: 4.4, expM: 2.0,  rar: 1.6, marks: 2 },
    { mul: 6.0, expM: 2.5,  rar: 2.0, marks: 3 } ],
  titles: [null, 'a_cyc1', 'a_cyc2', 'a_cyc3', 'a_cyc4', 'a_cyc5']
};
const CYCLE_SHOP = [
  { id: 'charm', name: '🛡️ 守り札 1枚', cost: 2, give: { charms: 1 } },
  { id: 'drops', name: '💧 鐘のしずく 10', cost: 2, give: { drops: 10 } },
  { id: 'coins', name: '🪙 回廊コイン 30', cost: 2, give: { coins: 30 } },
  { id: 'bundle', name: '🪨 強化石束（上級×2＋時の欠片×1）', cost: 3, give: { stones: { stone_hi: 2, stone_time: 1 } } },
  { id: 'title', name: '🏷️ 称号「巡る者」', cost: 10, once: true, title: 'a_cyc_shop' }
];
