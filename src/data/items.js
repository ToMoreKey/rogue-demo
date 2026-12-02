const RARITY = [
  { id: 'common', name: 'コモン',     mult: 1.0, sell: 10 },
  { id: 'rare',   name: 'レア',       mult: 1.4, sell: 30 },
  { id: 'unique', name: 'ユニーク',   mult: 2.0, sell: 80 },
  { id: 'legend', name: 'レジェンド', mult: 3.5, sell: 250 },
  { id: 'mythic', name: '神話',       mult: 6.0, sell: 1200 }
];
// 強化石: A→初級, B→中級, C→上級, D〜F→時の欠片, H〜I→機神の核, O→創世の欠片
const STONES = [
  { id: 'stone_nov',     name: '初級の強化石', dId: 'A',     color: '#8fd1a8' },
  { id: 'stone_mid',     name: '中級の強化石', dId: 'B',     color: '#ffb06e' },
  { id: 'stone_hi',      name: '上級の強化石', dId: 'C',     color: '#9dd0ff' },
  { id: 'stone_time',    name: '時の欠片',     dId: 'D,E,F', color: '#e6b8ff' },
  { id: 'stone_core',    name: '機神の核',     dId: 'H,I',   color: '#78e6ff' },
  { id: 'stone_genesis', name: '創世の欠片',   dId: 'O',     color: '#ff96e6' }
];
// ★3→4: stone_nov, ★4→5: stone_mid, ★5→6: stone_hi, ★6→7: stone_time, ★7→8: stone_core, ★8→9: stone_genesis
const STONE_REQ = { 3: 'stone_nov', 4: 'stone_mid', 5: 'stone_hi', 6: 'stone_time', 7: 'stone_core', 8: 'stone_genesis' };
const PROPS = {
  madness: { name: '狂気', desc: '攻撃するたびHPが1割減る代わりに、武器攻撃力が2倍', atkMult: 2 },
  flame:   { name: '炎上', desc: '武器攻撃力が1.2倍', atkMult: 1.2 },
  vamp:    { name: '吸血', desc: '与えたダメージの10%分HPを回復', atkMult: 1 }
};
const ARMOR_PROPS = {
  aegis:  { name: '聖域',   desc: '防具防御力が1.15倍', defMult: 1.15 },
  ward:   { name: '守護',   desc: '受けるダメージが10%減少', defMult: 1 },
  thorns: { name: '棘の鎧', desc: '受けたダメージの15%を敵に反射', defMult: 1 },
  regen:  { name: '再生',   desc: '毎ターン最大HPの3%回復', defMult: 1 }
};
// ---- アクセサリー（2枠・補助効果） ----
const ACC_KINDS = {
  hp:   { name: '生命の指輪',   short: '最大HP',     w: 30, cap: 1.0, base: [3, 4, 5, 6, 8, 10, 12, 15, 18] },
  mp:   { name: '魔力の首飾り', short: '最大MP',     w: 25, cap: 1.0, base: [4, 5, 6, 8, 10, 12, 15, 18, 22] },
  gold: { name: '黄金の腕輪',   short: '獲得ゴールド', w: 15, cap: 0.2, base: [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8] },
  exp:  { name: '叡智の耳飾り', short: '獲得EXP',    w: 15, cap: 0.2, base: [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8] },
  drop: { name: '幸運のお守り', short: '装備ドロップ率', w: 15, cap: 0.2, base: [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8] }
};
const ACC_RMULT = [1.0, 1.2, 1.5, 2.0, 2.6];
const ACC_MATS = ['', '木の', '銅の', '銀の', '金の', '星屑の', '竜玉の', '時渡りの', '機神の', '創世の'];
const ACC_PROPS = {
  bless:  { name: '祝福', desc: '主効果が1.25倍', mult: 1.25 },
  vital:  { name: '活力', desc: '最大HP +3%', hp: 0.03 },
  mystic: { name: '神秘', desc: '最大MP +3%', mp: 0.03 },
  luck:   { name: '強運', desc: '装備ドロップ率 +3%', drop: 0.03 }
};
const ACC_SLOTS = 2;
const WEAPON_BASE = [0, 6, 12, 20, 32, 50, 80, 125, 190, 280];
const ARMOR_BASE  = [0, 3, 6, 10, 16, 25, 40, 62, 95, 140];
const WEAPON_NAMES = ['', '見習いの剣', '鉄の剣', '鋼の長剣', '魔銀の大剣', '星砕きの聖剣', '竜殺しの大剣', '時渡りの剣', '魔王殺しの神剣', '創世の剣'];
const ARMOR_NAMES  = ['', '布の服', '革の鎧', '鎖かたびら', '魔銀の鎧', '竜鱗の鎧', '古竜の鎧', '雷霆の鎧', '機神の鎧', '創世の鎧'];
// ★5防具はキャラごとに別名（見た目のテーマに合わせる）
const ARMOR_STAR5_NAMES = {
  ruby:   '星詠みのローブ',
  stella: '竜騎士の鎧',
  silia:  '聖女の法衣',
  chloe:  '影縫いの忍装束',
  dain:   '守護騎士の重鎧',
  rio:    '風狩りの外套'
};
// キャラ別の武器・防具名（★1〜9）。ステラは従来名のまま
const CHAR_WEAPON_NAMES = {
  stella: WEAPON_NAMES,
  ruby:   ['', '見習いの杖', '樫の杖', '銀鈴の杖', '魔銀の魔杖', '星詠みの大杖', '竜眼の魔杖', '時渡りの杖', '星海の神杖', '創世の杖'],
  silia:  ['', '見習いのメイス', '鉄の鎚矛', '鋼の聖槌', '魔銀の祓魔槌', '聖女の錫杖', '竜祓いの大槌', '時渡りの聖鐘', '魔王封じの神槌', '創世の聖杖'],
  chloe:  ['', '見習いの短剣', '鉄の小刀', '鋼の苦無', '魔銀の双刃', '影縫いの双刃', '竜殺しの暗刃', '時渡りの刃', '魔王殺しの神刀', '創世の刃'],
  dain:   ['', '見習いの斧', '鉄の戦斧', '鋼の大斧', '魔銀の大戦斧', '守護騎士の大斧', '竜殺しの大斧', '雷霆の大斧', '魔王殺しの神斧', '創世の斧'],
  rio:    ['', '見習いの弓', '鉄の弓', '鋼の長弓', '魔銀の大弓', '風狩りの聖弓', '竜殺しの大弓', '時渡りの弓', '魔王殺しの神弓', '創世の弓']
};
const CHAR_ARMOR_NAMES = {
  stella: ['', '布の服', '革の鎧', '鎖かたびら', '魔銀の鎧', '竜騎士の鎧', '古竜の鎧', '雷霆の鎧', '機神の鎧', '創世の鎧'],
  ruby:   ['', '見習いのローブ', '絹のローブ', '銀糸のローブ', '魔銀のローブ', '星詠みのローブ', '古竜のローブ', '雷霆のローブ', '星海のローブ', '創世のローブ'],
  silia:  ['', '見習いの法衣', '麻の法衣', '銀糸の法衣', '魔銀の法衣', '聖女の法衣', '古竜の法衣', '雷霆の法衣', '機神の法衣', '創世の法衣'],
  chloe:  ['', '布の忍装束', '革の忍装束', '鎖の忍装束', '魔銀の忍装束', '影縫いの忍装束', '古竜の忍装束', '雷霆の忍装束', '機神の忍装束', '創世の忍装束'],
  dain:   ['', '見習いの鎧', '鉄の重鎧', '鋼の重鎧', '魔銀の重鎧', '守護騎士の重鎧', '古竜の重鎧', '雷霆の重鎧', '機神の重鎧', '創世の重鎧'],
  rio:    ['', '布の外套', '革の外套', '狩人の外套', '魔銀の外套', '風狩りの外套', '古竜の外套', '雷霆の外套', '機神の外套', '創世の外套']
};
const gearBaseName = (slot, star, skin) => ((slot === 'weapon' ? CHAR_WEAPON_NAMES : CHAR_ARMOR_NAMES)[skin] || (slot === 'weapon' ? WEAPON_NAMES : ARMOR_NAMES))[star] || '';
// 装備の最大★（データ定義上限） / 鍛冶屋での強化上限（★9は創世の欠片で強化解放）
const MAX_STAR = WEAPON_BASE.length - 1;
const SMITH_MAX_STAR = 9;
// 装備の「母体」★（拾った時の★）。名前・見た目・図鑑は母体のまま、強化で上がった★は数値だけを上げる（古いセーブは現在の★が母体）
const tierOf = it => (it && (it.tier >= 1 && it.tier <= it.star ? it.tier : it.star)) || 0;
// 鍛冶屋の強化は確率制。rate[現在★]=成功率（★1〜2は100%）、keep[現在★]=失敗時に★維持になる確率（★4以下は常に維持）。
// 連続失敗ごとに成功率 +pityStep（上限 pityCap、装備ごと）。守り札を使うと失敗しても★維持（★が下がる場面だけ1枚消費）。
const SMITH_RULE = {
  on: true,
  rate: { 3: 0.97, 4: 0.93, 5: 0.85, 6: 0.39, 7: 0.35, 8: 0.30 },
  keep: { 5: 0.6, 6: 0.5, 7: 0.4, 8: 0.3 },
  pityStep: 0.05, pityCap: 0.25,
  charmMax: 99, charmDropChance: 0.10, charmDungeons: ['L', 'M', 'N', 'O']   // 守り札: 後半(L〜O)の極級クリアで10%
};
const MAX_RARITY = RARITY.length - 1;
const POTION_CAP = 5;   // 生命の薬・魔力の薬を持てる数（薬ごと）。購入・ドロップともこの数まで
const PREFIX = ['', '上質な', '名工の', '伝説の', '神話の'];
// ショップ販売品（薬・強化石）
const SHOP_ITEMS = [
  { id: 'hp',        kind: 'potion', key: 'hp',        name: '生命の薬',     desc: 'HP30%回復',   price: 200 },
  { id: 'mp',        kind: 'potion', key: 'mp',        name: '魔力の薬',     desc: 'MP50%回復',   price: 250 },
  { id: 'stone_nov', kind: 'stone',  key: 'stone_nov', name: '初級の強化石', desc: '★3→4強化用', price: 800 },
  { id: 'stone_mid', kind: 'stone',  key: 'stone_mid', name: '中級の強化石', desc: '★4→5強化用', price: 2800 },
  { id: 'stone_hi',  kind: 'stone',  key: 'stone_hi',  name: '上級の強化石', desc: '★5→6強化用', price: 9000 }
];
const BAG_EXPAND_COSTS = { 60: 4000, 70: 8000, 80: 16000, 90: 26000, 100: 40000, 110: 56000 };
