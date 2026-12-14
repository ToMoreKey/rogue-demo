/* ================= 無限回廊「天蓋の塔」データ ================= */
const TOWER_CFG = {
  // 階層ごとの出現敵帯（DUNGEONS のインデックス範囲）
  bands: [
    { maxFloor: 10, dIds: ['A', 'B', 'C'], maxDropStar: 4, bossCapStar: 5 },
    { maxFloor: 20, dIds: ['D', 'E', 'F'], maxDropStar: 5, bossCapStar: 6 },
    { maxFloor: 35, dIds: ['G', 'H', 'I'], maxDropStar: 5, bossCapStar: 8 },
    { maxFloor: 50, dIds: ['J', 'K', 'L'], maxDropStar: 5, bossCapStar: 8 },
    { maxFloor: 999999, dIds: ['M', 'N', 'O'], maxDropStar: 5, bossCapStar: 9 }
  ],
  // 基礎倍率と指数成長率（1階ごとに growth 倍）
  basePow: 3.10,
  growth: 1.072,
  growth2: 1.055,      // growth2From階より先の成長率
  growth2From: 100,
  // 敵の獲得EXPの伸び: from階までは S に比例（従来どおり）、それより先は S0×(S/S0)^k に抑える（S0 = from階の S。階をまたいで連続）
  expCurve: { from: 50, k: 0.6 },
  supplyHp: 2,         // 1階進むごとに補給される生命の薬の数（塔の中だけ・上限なし。塔を出たら消える）
  supplyMp: 1,         // 同・魔力の薬（小数を指定しても端数をためて整数ぶんずつ補給）
  // 獲得コイン計算: 到達階 + 10階ごとのボーナス（50階以降は2倍）
  coinsForFloor(floor) {
    if (floor <= 0) return 0;
    const tens = Math.floor(floor / 10);
    let bonus = 0;
    for (let k = 1; k <= tens; k++) bonus += 4 + k * 2;
    const raw = floor + bonus;
    return floor >= 50 ? raw * 2 : raw;
  }
};

// 祝福（10階ごとのボス撃破で3択・5階ごとの節目の敵で2択を提示・ラン中のみ有効）
const TOWER_BLESSINGS = [
  // 純粋な強化（12種）
  { id: 'b_atk15',  cat: '強化', name: '戦神の加護',     desc: '攻撃力 +25%',               eff: { atkPct: 0.25 } },
  { id: 'b_atk25',  cat: '強化', name: '覇王の気迫',     desc: '攻撃力 +35%',               eff: { atkPct: 0.35 } },
  { id: 'b_def20',  cat: '強化', name: '金剛の守り',     desc: '防御力 +30%',               eff: { defPct: 0.30 } },
  { id: 'b_def35',  cat: '強化', name: '聖盾の加護',     desc: '防御力 +45%',               eff: { defPct: 0.45 } },
  { id: 'b_hp25',   cat: '強化', name: '巨人の活力',     desc: '最大HP +35%',               eff: { hpPct: 0.35 } },
  { id: 'b_mp30',   cat: '強化', name: '魔力の泉',       desc: '最大MP +40%',               eff: { mpPct: 0.40 } },
  { id: 'b_dmg20',  cat: '強化', name: '必殺の極意',     desc: '与えるダメージ +30%',       eff: { dmgPct: 0.30 } },
  { id: 'b_taken15',cat: '強化', name: '守護の結界',     desc: '受けるダメージ -25%',       eff: { takenPct: -0.25 } },
  { id: 'b_ct1',    cat: '強化', name: '迅速の詠唱',     desc: '全スキルのCT -1ターン',     eff: { ctRed: 1 } },
  { id: 'b_heal30', cat: '強化', name: '慈愛の祈り',     desc: '回復スキル効果 +45%',       eff: { healPct: 0.45 } },
  { id: 'b_exp30',  cat: '強化', name: '叡智の光',       desc: '獲得EXP +35%',              eff: { expPct: 0.35 } },
  { id: 'b_gold40', cat: '強化', name: '黄金の風',       desc: '獲得ゴールド +50%',         eff: { goldPct: 0.50 } },
  // 取引型（6種）
  { id: 'b_glass',  cat: '取引', name: '背水の刃',       desc: '被ダメ+20%の代わりに攻撃力+65%',      eff: { atkPct: 0.65, takenPct: 0.20 } },
  { id: 'b_blood',  cat: '取引', name: '血の契約',       desc: '最大HP-25%の代わりに与ダメ+55%',      eff: { hpPct: -0.25, dmgPct: 0.55 } },
  { id: 'b_nomp',   cat: '取引', name: '無心の境地',     desc: '最大MP-40%の代わりに攻撃力+50%',      eff: { mpPct: -0.40, atkPct: 0.50 } },
  { id: 'b_ironpay', cat: '取引', name: '鉄壁の代償',     desc: '与ダメ-15%の代わりに被ダメ-35%',      eff: { dmgPct: -0.15, takenPct: -0.35 } },
  { id: 'b_berserk',cat: '取引', name: '修羅の契約',     desc: '防御力-25%の代わりに与ダメ+50%',      eff: { defPct: -0.25, dmgPct: 0.50 } },
  { id: 'b_might',   cat: '取引', name: '剛腕の代償',     desc: '防御力-20%の代わりに攻撃力+45%',      eff: { defPct: -0.20, atkPct: 0.45 } },
  // 成長型（6種・50階時点で純粋強化を上回る）
  { id: 'b_g_atk',  cat: '成長', name: '積層の力',       desc: '10階ごとに攻撃力 +12%',               eff: { floorAtk10: 0.12 } },
  { id: 'b_g_def',  cat: '成長', name: '不屈の積み重ね', desc: '10階ごとに防御力 +14%',               eff: { floorDef10: 0.14 } },
  { id: 'b_g_hp',   cat: '成長', name: '深層の生命',     desc: '10階ごとに最大HP +12%',               eff: { floorHp10: 0.12 } },
  { id: 'b_kill_hp',cat: '成長', name: '魂の吸収',       desc: '敵を倒すたびHP 8%回復',               eff: { killHeal: 0.08 } },
  { id: 'b_kill_mp',cat: '成長', name: '魔力回収',       desc: '敵を倒すたびMP 10%回復',              eff: { killMp: 0.10 } },
  { id: 'b_g_dmg',  cat: '成長', name: '天蓋の蓄積',     desc: '10階ごとに与ダメージ +10%',           eff: { floorDmg10: 0.10 } },
  // 特殊（6種）
  { id: 'b_firstcrit', cat: '特殊', name: '先制の一閃',  desc: '各戦闘の初撃が必ず会心になる',        eff: { firstCrit: true } },
  { id: 'b_revive',    cat: '特殊', name: '不死鳥の羽',  desc: '1ランに1度だけ致死ダメージをHP50%で耐える', eff: { reviveOnce: true } },
  { id: 'b_bossdmg',   cat: '特殊', name: '巨獣殺し',    desc: 'ボスへの与ダメージ +50%',             eff: { bossDmg: 0.50 } },
  { id: 'b_events',    cat: '特殊', name: '幸運の導き',  desc: '宝箱・回復の泉の出現率アップ',        eff: { eventBoost: 0.10 } },
  { id: 'b_vamp',      cat: '特殊', name: '深紅の祝福',  desc: '与えたダメージの10%分HPを回復',       eff: { lifeSteal: 0.10 } },
  { id: 'b_thorns',    cat: '特殊', name: '反撃の鎧',    desc: '被弾時、敵に防御力の80%ダメージ',     eff: { thorns: 0.80 } }
];

// 交換所アイテム（★8神話装備のみ。★9神話は交換不可）
const TOWER_SHOP = [
  { id: 'mythic_w8', kind: 'mythic', slot: 'weapon', star: 8, name: '神話の魔王殺しの神剣', desc: '★8 神話レア武器（基礎ATK190 × 6.0）', price: 600 },
  { id: 'mythic_a8', kind: 'mythic', slot: 'armor',  star: 8, name: '神話の機神の鎧',       desc: '★8 神話レア防具（基礎DEF95 × 6.0）',  price: 600 }
];
// 鍛錬（クリア後・キャラ別・回廊コインで恒久強化。通常ダンジョンも塔も深淵も有効）
const TRAIN_CFG = {
  maxLv: 15,
  prices: [300, 600, 1200, 2400, 4000, 6500, 10000, 16000, 25000, 40000, 50000, 65000, 85000, 110000, 150000],
  max: { hp: 0.05, atk: 0.10, def: 0.10 },                       // Lv最大のときの上昇率
  keys: { hp: 'trHp', atk: 'trAtk', def: 'trDef' },
  names: { hp: '体力', atk: '攻撃', def: '守り' }
};
// 上限解放（クリア後・キャラ別・回廊コイン）: 基本のLv上限 LV_CAP から 10Lvずつ最大180まで
const LV_BREAK = { steps: [{ cap: 150, price: 20000 }, { cap: 160, price: 40000 }, { cap: 170, price: 70000 }, { cap: 180, price: 110000 }] };
const trainLv = (p, k) => Math.min(TRAIN_CFG.maxLv, Math.max(0, Number(p && p.tower && p.tower[TRAIN_CFG.keys[k]]) || 0));
const trainMult = (p, k) => 1 + TRAIN_CFG.max[k] * trainLv(p, k) / TRAIN_CFG.maxLv;
const lvBreakN = p => Math.min(LV_BREAK.steps.length, Math.max(0, Number(p && p.tower && p.tower.lvBrk) || 0));
const lvCapOf = p => LV_CAP + 10 * lvBreakN(p);
// 塔の準備品・護符（コインはキャラごと。買ったぶんも、そのキャラの持ち分）
const TOWER_PREP = {
  pack: { name: '補給パック', price: 100, maxStock: 3, hp: 8, mp: 4,
          desc: '次の塔ランの開始時に、生命の薬 +8・魔力の薬 +4 を持っていく（最大3個までためられる）' },
  book: { name: '祝福の予約', price: 250, maxStock: 1,
          desc: '次の塔ランの開始時に、祝福を3択から1つ選べる（1個までためられる）' }
};
// 護符：塔の中だけ有効。Lv1〜5（キャラ別）
const TOWER_AMULETS = {
  def: { name: '守りの護符', per: 0.02, desc: '塔の中だけ、受けるダメージ −2%／Lv', prices: [400, 700, 1100, 1700, 2600] },
  atk: { name: '力の護符',   per: 0.03, desc: '塔の中だけ、与えるダメージ +3%／Lv', prices: [400, 700, 1100, 1700, 2600] }
};

// 塔カードの「次の目標」に出す節目の階（200F以降は50階刻みで「次の節目」だけ出す）
const TOWER_GOAL_FLOORS = [10, 20, 30, 50, 75, 100, 150, 160, 180, 200];
function towerNextGoal(best) {
  best = best || 0;
  const f = TOWER_GOAL_FLOORS.find(x => x > best);
  if (f) {
    const parts = [];
    const t = TOWER_TITLES.find(x => x.floor === f); if (t) parts.push(`称号「${t.name}」`);
    const a = ACHIEVEMENTS.find(x => x.id === 'tw_' + f); if (a && a.coins) parts.push(`実績コイン${a.coins}枚`);
    return { floor: f, label: '次の目標', reward: parts.join('＋') };
  }
  return { floor: Math.floor(best / 50) * 50 + 50, label: '次の節目', reward: '' };
}
// 塔の節目のボスを初めて倒したときの、ルルのひと言（初回のみ）
const TOWER_LULU = {
  10:  'やったね！\nここが塔の入口なんだって。\nまだまだ続くよ♪',
  50:  '50階だよ！\nここまで来た人、\nそんなにいないんじゃないかな…！',
  100: '100階…！\n鐘の音が、\nずっと遠くまで届いてる気がするよ',
  150: '150階。\nもう、雲の上のそのまた上だね…',
  200: '200階！\nあなたは本当に、天蓋の果てまで来たんだね。\nおめでとう！'
};

// 称号（到達階自動取得 + コイン交換）
const TOWER_TITLES = [
  { id: 't_f10',  name: '塔の挑戦者',     desc: '天蓋の塔 10階到達で獲得',  floor: 10 },
  { id: 't_f20',  name: '雲上の探索者',   desc: '天蓋の塔 20階到達で獲得',  floor: 20 },
  { id: 't_f30',  name: '塔の踏破者',     desc: '天蓋の塔 30階到達で獲得',  floor: 30 },
  { id: 't_f50',  name: '天蓋の覇者',     desc: '天蓋の塔 50階到達で獲得',  floor: 50 },
  { id: 't_f75',  name: '星界の征服者',   desc: '天蓋の塔 75階到達で獲得',  floor: 75 },
  { id: 't_f100', name: '天を衝く者',     desc: '天蓋の塔 100階到達で獲得', floor: 100 },
  { id: 't_f150', name: '雲を裂く者',     desc: '天蓋の塔 150階到達で獲得', floor: 150 },
  { id: 't_f160', name: '雲海を渡る者',   desc: '天蓋の塔 160階到達で獲得', floor: 160 },
  { id: 't_f180', name: '天蓋の深層の住人', desc: '天蓋の塔 180階到達で獲得', floor: 180 },
  { id: 't_f200', name: '天蓋の果てを見た者', desc: '天蓋の塔 200階到達で獲得', floor: 200 },
  { id: 't_c1',   name: '黄金の収集家',   desc: '交換所で獲得',             price: 200 },
  { id: 't_c2',   name: '神話の担い手',   desc: '交換所で獲得',             price: 400 },
  { id: 't_c3',   name: '祝福を纏う者',   desc: '交換所で獲得',             price: 700 },
  { id: 't_c4',   name: '無限の求道者',   desc: '交換所で獲得',             price: 1100 },
  { id: 't_c5',   name: '終焉を超えし者', desc: '交換所で獲得',             price: 1600 },
  { id: 't_c6',   name: '天蓋の守護神',   desc: '交換所で獲得',             price: 2400 },
  { id: 't_c7',   name: '鐘鳴りの超越者', desc: '交換所で獲得',             price: 3500 },
  { id: 't_c8',   name: '天蓋の主',       desc: '交換所で獲得',             price: 5000 },
  { id: 't_c9',   name: '果てなき塔の伝説', desc: '交換所で獲得',           price: 8000 },
  { id: 't_dex_en', name: '図鑑博士',     desc: '敵図鑑を全コンプリートで獲得' },
  { id: 't_dex_it', name: '蒐集家',       desc: '装備図鑑を全コンプリートで獲得' },
  { id: 'a_part1',   name: '魔王殺し',       desc: '実績「魔王殺し」で獲得' },
  { id: 'a_ending',  name: '世界の救済者',   desc: '実績「世界の救済者」で獲得' },
  { id: 'a_cyc1', name: '一巡りの者', desc: '鐘の巡り1周目で、全ダンジョンの極級をクリア' },
  { id: 'a_cyc2', name: '二巡りの者', desc: '鐘の巡り2周目を踏破' },
  { id: 'a_cyc3', name: '三巡りの者', desc: '鐘の巡り3周目を踏破' },
  { id: 'a_cyc4', name: '四巡りの者', desc: '鐘の巡り4周目を踏破' },
  { id: 'a_cyc5', name: '鐘の巡り人', desc: '鐘の巡り5周目を踏破' },
  { id: 'a_cyc_shop', name: '巡る者', desc: '巡りの印の交換所で獲得' },
  { id: 'a_weekly',   name: '鐘の週課',     desc: '鐘の週課を4週連続でクリアして獲得' },
  { id: 'a_six_end',   name: '鐘の継ぎ手',   desc: '実績「六人の継ぎ手」で獲得' },
  { id: 'a_six_tower', name: '天蓋の継ぎ手', desc: '実績「六人の登攀者」で獲得' },
  { id: 'a_high',    name: '熟練の踏破者',   desc: '実績「熟練の踏破者」で獲得' },
  { id: 'a_extreme', name: '極めし者',       desc: '実績「極級完全制覇」で獲得' },
  { id: 'a_s9',      name: '創世の継承者',   desc: '実績「創世の継承者」で獲得' },
  { id: 'a_mythic',  name: '神話の所持者',   desc: '実績「神話の目覚め」で獲得' },
  { id: 'a_m9',      name: '深淵の寵児',     desc: '実績「深淵の神話」で獲得' },
  { id: 'a_tw50',    name: '雲上の挑戦者',   desc: '実績「雲上の挑戦者」で獲得' },
  { id: 'a_tw70',    name: '星辰の旅人',     desc: '実績「星辰の旅人」で獲得' },
  { id: 'a_tw100',   name: '天蓋の頂',       desc: '実績「天蓋の頂」で獲得' },
  { id: 'a_bless',   name: '祝福されし者',   desc: '実績「祝福されし者」で獲得' },
  { id: 'a_ab5',     name: '深淵の歩み手',   desc: '実績「深淵の歩み手」で獲得' },
  { id: 'a_ab10',    name: '深淵の覇者',     desc: '実績「深淵の覇者」で獲得' },
  { id: 'a_ab3',     name: '主を屠る者',     desc: '実績「主を屠る者」で獲得' },
  { id: 'a_lv100',   name: '百戦錬磨',       desc: '実績「百戦錬磨」で獲得' },
  { id: 'a_lv140',   name: '限界突破',       desc: '実績「限界突破」で獲得' },
  { id: 'a_mast1',   name: '一芸の極み',     desc: '実績「一芸の極み」で獲得' },
  { id: 'a_kill10k', name: '万夫不当',       desc: '実績「万夫不当」で獲得' },
  { id: 'a_gold1m',  name: '黄金王',         desc: '実績「黄金王」で獲得' },
  { id: 'a_nodmg',   name: '完全なる勝利',   desc: '実績「完全なる勝利」で獲得' }
];
