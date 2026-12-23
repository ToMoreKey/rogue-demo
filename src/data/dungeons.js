
const DIFFS = [
  { id: 'novice',  name: '初級', tag: '入口',   floors: 5,  stars: [[1, 70], [2, 30]],          rar: [70, 24, 5.5, 0.5], clearGold: 60,   clearSp: 1, expMult: 1.60, reqDiff: null },
  { id: 'mid',     name: '中級', tag: '道中',   floors: 10, stars: [[2, 45], [3, 40], [4, 15]], rar: [55, 33, 10, 2],    clearGold: 260,  clearSp: 1, expMult: 1.80, reqDiff: 'novice' },
  { id: 'high',    name: '上級', tag: '最深部', floors: 20, stars: [[3, 50], [4, 35], [5, 15]], rar: [40, 38, 17, 5],    clearGold: 650,  clearSp: 2, expMult: 1.40, reqDiff: 'mid' },
  { id: 'super',   name: '超級', tag: '深層',   floors: 50, stars: [[4, 55], [5, 35], [6, 10]], rar: [28, 39, 23, 10],   clearGold: 1000, clearSp: 2, expMult: 0.37, reqDiff: 'high',  bossPrefix: '古の',         bossFilter: 'hue-rotate(38deg) saturate(1.35) contrast(1.08)' },
  { id: 'extreme', name: '極級', tag: '極致',   floors: 80, stars: [[5, 65], [6, 35]],          rar: [18, 37, 29, 16],   clearGold: 1800, clearSp: 3, expMult: 1.25, reqDiff: 'super', bossPrefix: '鬼気を帯びた', bossFilter: 'hue-rotate(-45deg) saturate(1.7) contrast(1.15) brightness(0.95)' }
];

// 2026-12-23: 同じ難易度なら A→O で踏破ボーナス＋敵ゴールドの合計が必ず増えるよう、D〜O を倍率で底上げ（1段あたり+5%以上・BOT50回平均で確認）
const DUNGEON_REWARD = { A: 1, B: 1.35, C: 1.8, D: 0.9675, E: 0.8955, F: 0.837, G: 0.7625, H: 0.6925, I: 0.7175, J: 0.0732, K: 0.0714, L: 0.0704, M: 0.0686, N: 0.0692, O: 0.0688 };
// 通常ダンジョンD〜Oの敵ゴールド倍率（中盤の資金を軽くする。塔・深淵・日替わりは対象外）
const DUNGEON_GOLD_MULT = { D: 14.835, E: 14.925, F: 15.066, G: 17.69, H: 16.066, I: 12.628, J: 62.22, K: 64.26, L: 66.88, M: 68.6, N: 72.66, O: 75.68 };
// 通常ダンジョンの敵EXP倍率（同じ難易度なら A→O で必ず経験値が増えるよう、落ち込んでいた D・G・H・I を底上げ。塔・深淵・日替わりは対象外）
const DUNGEON_EXP_MULT = { D: 1.07, G: 1.56, H: 1.33, I: 1.16 };
const DUNGEONS = [
  { id: 'A', name: '苔むす地下墓地', blurb: '湿った石室に、眠れぬ者たちが巣くう。', pow: [0.54, 1.35, 2.9, 5.2, 8.8], a1: '#17261f', a2: '#0f1815', rec: [1, 9, 18, 30, 42], maxStar: 4, unlock: null,
    mobs: [
      { id: 'a_slime',  name: 'モスライム',   shape: 'slime', hp: 22, atk: 7,  def: 1, exp: 6, gold: 5 },
      { id: 'a_bat',    name: 'ホラーバット', shape: 'bat',   hp: 16, atk: 9,  def: 0, exp: 7, gold: 6 },
      { id: 'a_skel',   name: 'スケルトン',   shape: 'skull', hp: 30, atk: 8,  def: 3, exp: 9, gold: 8 },
      { id: 'a_zombie', name: '這い出る亡者', shape: 'skull', hp: 26, atk: 8,  def: 2, exp: 8, gold: 7 },
      { id: 'a_ghost',  name: '迷える亡霊',   shape: 'bat',   hp: 18, atk: 10, def: 1, exp: 8, gold: 7 }],
    boss: { id: 'a_boss', name: '墓守の王', shape: 'boss', hp: 90, atk: 11, def: 5, exp: 60, gold: 60 } },
  { id: 'B', name: '灼熱の火山窟', blurb: '溶岩の熱が壁を赤く照らす坑道。', pow: [0.75, 1.65, 3.1, 5.3, 8.5], a1: '#2a1713', a2: '#190e0b', rec: [6, 14, 25, 37, 48], maxStar: 4, unlock: null,
    mobs: [
      { id: 'b_imp',     name: 'ファイアインプ',   shape: 'slime', hp: 26, atk: 8,  def: 2, exp: 7,  gold: 6 },
      { id: 'b_sala',    name: 'サラマンダー',     shape: 'bat',   hp: 19, atk: 11, def: 1, exp: 8,  gold: 7 },
      { id: 'b_warrior', name: '炎の戦士',         shape: 'skull', hp: 36, atk: 10, def: 4, exp: 10, gold: 9 },
      { id: 'b_golem',   name: 'ラヴァゴーレム',   shape: 'skull', hp: 31, atk: 10, def: 3, exp: 9,  gold: 8 },
      { id: 'b_spirit',  name: 'フレイムスピリット', shape: 'bat', hp: 22, atk: 12, def: 1, exp: 9,  gold: 8 }],
    boss: { id: 'b_boss', name: '炎竜ヴォルカ', shape: 'boss', hp: 105, atk: 13, def: 6, exp: 70, gold: 70 } },
  { id: 'C', name: '凍てつく氷晶窟', blurb: '音まで凍る、青白い結晶の回廊。', pow: [0.85, 1.95, 3.5, 6.4, 9.8], a1: '#14243a', a2: '#0c1624', rec: [10, 20, 33, 45, 56], maxStar: 5, unlock: null,
    mobs: [
      { id: 'c_snowman', name: 'ユキダルマ',       shape: 'slime', hp: 36, atk: 11, def: 3, exp: 10, gold: 9 },
      { id: 'c_wolf',    name: 'フロストウルフ',   shape: 'bat',   hp: 26, atk: 16, def: 2, exp: 11, gold: 10 },
      { id: 'c_knight',  name: '氷結騎士',         shape: 'skull', hp: 52, atk: 15, def: 7, exp: 14, gold: 13 },
      { id: 'c_spider',  name: 'クリスタルスパイダー', shape: 'skull', hp: 44, atk: 14, def: 5, exp: 12, gold: 11 },
      { id: 'c_witch',   name: '吹雪の魔女',       shape: 'bat',   hp: 30, atk: 17, def: 2, exp: 12, gold: 11 }],
    boss: { id: 'c_boss', name: '氷帝グラシア', shape: 'boss', hp: 150, atk: 20, def: 10, exp: 105, gold: 105 } },
  { id: 'D', name: '古代樹の森', blurb: '巨木の根が絡み合い、濃い瘴気と精霊が息づく森。', pow: [1.35, 2.35, 3.8, 5.8, 7.8], a1: '#14281a', a2: '#0c1a10', rec: [24, 33, 44, 56, 68], maxStar: 5, bossMaxStar: 6, unlock: { d: 'C', df: 'high' },
    mobs: [
      { id: 'd_mushroom', name: 'マッドマッシュ', shape: 'slime', hp: 44, atk: 14, def: 4, exp: 13, gold: 1 },
      { id: 'd_moth',     name: '毒蛾の群れ',     shape: 'bat',   hp: 34, atk: 20, def: 3, exp: 14, gold: 1 },
      { id: 'd_treant',   name: '若木の番人',     shape: 'skull', hp: 62, atk: 18, def: 9, exp: 17, gold: 2 },
      { id: 'd_beetle',   name: '鎧甲虫',         shape: 'skull', hp: 54, atk: 17, def: 8, exp: 15, gold: 2 },
      { id: 'd_dryad',    name: '森の精霊',       shape: 'bat',   hp: 38, atk: 21, def: 4, exp: 15, gold: 2 }],
    boss: { id: 'd_boss', name: '古樹の王ユグ', shape: 'boss', hp: 185, atk: 25, def: 12, exp: 130, gold: 15 } },
  { id: 'E', name: '砂塵の遺跡', blurb: '砂嵐に埋もれた古代王朝の石造迷宮。', pow: [1.6, 2.7, 4.2, 6.2, 8.3], a1: '#33281a', a2: '#211a10', rec: [30, 39, 50, 62, 72], maxStar: 5, bossMaxStar: 6, unlock: { d: 'D', df: 'high' },
    mobs: [
      { id: 'e_scarab',  name: 'スカラベ',       shape: 'slime', hp: 52, atk: 17, def: 6,  exp: 16, gold: 1 },
      { id: 'e_vulture', name: '砂漠コンドル',   shape: 'bat',   hp: 40, atk: 24, def: 4,  exp: 17, gold: 1 },
      { id: 'e_mummy',   name: 'ミイラ兵',       shape: 'skull', hp: 74, atk: 22, def: 11, exp: 21, gold: 2 },
      { id: 'e_golem',   name: '砂岩のゴーレム', shape: 'skull', hp: 66, atk: 21, def: 10, exp: 19, gold: 2 },
      { id: 'e_djinn',   name: '砂塵の精霊',     shape: 'bat',   hp: 46, atk: 25, def: 5,  exp: 19, gold: 2 }],
    boss: { id: 'e_boss', name: '砂王ネフェル', shape: 'boss', hp: 220, atk: 30, def: 15, exp: 160, gold: 18 } },
  { id: 'F', name: '水没神殿', blurb: '蒼い深淵に沈んだ、太古の海神を祀る神殿。', pow: [1.85, 3.05, 4.6, 6.6, 8.7], a1: '#103038', a2: '#0a2028', rec: [36, 45, 55, 66, 76], maxStar: 5, bossMaxStar: 6, unlock: { d: 'E', df: 'high' },
    mobs: [
      { id: 'f_jelly',   name: 'ディープジェリー', shape: 'slime', hp: 62, atk: 20, def: 7,  exp: 20, gold: 1 },
      { id: 'f_piranha', name: '牙魚',             shape: 'bat',   hp: 48, atk: 28, def: 5,  exp: 21, gold: 1 },
      { id: 'f_priest',  name: '溺れた神官',       shape: 'skull', hp: 88, atk: 26, def: 13, exp: 25, gold: 2 },
      { id: 'f_crab',    name: '珊瑚蟹の戦士',     shape: 'skull', hp: 78, atk: 25, def: 12, exp: 23, gold: 2 },
      { id: 'f_siren',   name: 'セイレーン',       shape: 'bat',   hp: 54, atk: 30, def: 6,  exp: 23, gold: 2 }],
    boss: { id: 'f_boss', name: '深海王クラーケン', shape: 'boss', hp: 260, atk: 36, def: 18, exp: 200, gold: 20 } },
  { id: 'G', name: '雷鳴の空中庭園', blurb: '雲海の上に浮かび、雷光と守護像が番をする天空の庭園。', pow: [1.45, 2.25, 3.25, 4.4, 5.5], a1: '#1c1a3a', a2: '#12102a', rec: [42, 51, 61, 71, 80], maxStar: 5, bossMaxStar: 7, unlock: { d: 'F', df: 'high' },
    mobs: [
      { id: 'g_sprite',   name: '雷雲のスプライト', shape: 'slime', hp: 72,  atk: 23, def: 8,  exp: 22, gold: 2 },
      { id: 'g_hawk',     name: '雷鷹',             shape: 'bat',   hp: 58,  atk: 32, def: 6,  exp: 23, gold: 2 },
      { id: 'g_gargoyle', name: 'ガーゴイル',       shape: 'skull', hp: 102, atk: 30, def: 15, exp: 26, gold: 3 },
      { id: 'g_sentinel', name: '庭園の守護像',     shape: 'skull', hp: 92,  atk: 29, def: 14, exp: 25, gold: 2 },
      { id: 'g_valkyrie', name: '雷の乙女',         shape: 'bat',   hp: 64,  atk: 34, def: 8,  exp: 25, gold: 3 }],
    boss: { id: 'g_boss', name: '雷竜ボルテクス', shape: 'boss', hp: 310, atk: 42, def: 21, exp: 200, gold: 24 } },
  { id: 'H', name: '機巧の地下都市', blurb: '歯車と毒霧が渦巻き、古代の自動機械が徘徊する地下都市。', pow: [1.65, 2.55, 3.65, 4.8, 6.0], a1: '#22282c', a2: '#161a1e', rec: [48, 57, 66, 75, 84], maxStar: 5, bossMaxStar: 7, unlock: { d: 'G', df: 'high' },
    mobs: [
      { id: 'h_sludge',  name: '毒液スライム',       shape: 'slime', hp: 84,  atk: 27, def: 10, exp: 25, gold: 2 },
      { id: 'h_drone',   name: '偵察ドローン',       shape: 'bat',   hp: 68,  atk: 36, def: 8,  exp: 26, gold: 2 },
      { id: 'h_gear',    name: '歯車兵',             shape: 'skull', hp: 118, atk: 34, def: 17, exp: 29, gold: 3 },
      { id: 'h_turret',  name: '自走砲台',           shape: 'skull', hp: 108, atk: 35, def: 16, exp: 28, gold: 3 },
      { id: 'h_android', name: '魔導アンドロイド',   shape: 'bat',   hp: 76,  atk: 39, def: 10, exp: 29, gold: 3 }],
    boss: { id: 'h_boss', name: '機神ゼクス', shape: 'boss', hp: 370, atk: 48, def: 24, exp: 240, gold: 28 } },
  { id: 'I', name: '魔王城', blurb: '紅き月を背に聳え立つ、悪魔と暗黒騎士が守る魔王の居城。', pow: [1.85, 2.85, 4.0, 5.2, 6.5], a1: '#2a1018', a2: '#1a0a10', rec: [54, 63, 72, 81, 90], maxStar: 5, bossMaxStar: 8, unlock: { d: 'H', df: 'high' },
    mobs: [
      { id: 'i_familiar', name: '闇の使い魔', shape: 'slime', hp: 98,  atk: 31, def: 12, exp: 28, gold: 3 },
      { id: 'i_raven',    name: '闇鴉',       shape: 'bat',   hp: 78,  atk: 42, def: 9,  exp: 29, gold: 3 },
      { id: 'i_knight',   name: '暗黒騎士',   shape: 'skull', hp: 136, atk: 40, def: 20, exp: 33, gold: 4 },
      { id: 'i_demon',    name: '下級悪魔',   shape: 'skull', hp: 124, atk: 41, def: 18, exp: 31, gold: 4 },
      { id: 'i_witch',    name: '魔女',       shape: 'bat',   hp: 88,  atk: 45, def: 11, exp: 32, gold: 4 }],
    boss: { id: 'i_boss', name: '魔王ガルゼ', shape: 'boss', hp: 440, atk: 56, def: 28, exp: 280, gold: 35 } },
  { id: 'J', name: '幻霧の大湿原', blurb: '濃い霧と鬼火が彷徨い、底なしの沼が旅人を誘う湿原。', pow: [1.8, 2.65, 3.65, 4.7, 5.8], a1: '#1c2a22', a2: '#101a15', rec: [60, 69, 78, 87, 96], maxStar: 5, bossMaxStar: 8, unlock: { d: 'I', df: 'high' },
    mobs: [
      { id: 'j_bog',     name: '泥人形ボグ',     shape: 'slime', hp: 65,  atk: 35, def: 9,  exp: 42, gold: 1 },
      { id: 'j_wisp',    name: '彷徨う鬼火',     shape: 'bat',   hp: 52,  atk: 46, def: 7,  exp: 44, gold: 1 },
      { id: 'j_hag',     name: '沼の魔婆',       shape: 'skull', hp: 86,  atk: 44, def: 13, exp: 50, gold: 1 },
      { id: 'j_lizard',  name: '沼鰐の戦士',     shape: 'skull', hp: 79,  atk: 45, def: 12, exp: 48, gold: 1 },
      { id: 'j_banshee', name: '霧のバンシー',   shape: 'bat',   hp: 58,  atk: 50, def: 8,  exp: 49, gold: 1 }],
    boss: { id: 'j_boss', name: '沼の主ヒュドラ', shape: 'boss', hp: 300, atk: 58, def: 20, exp: 430, gold: 10 } },
  { id: 'K', name: '水晶の大鉱脈', blurb: '青白い結晶が輝き、狂える鉱夫とゴーレムが守る大鉱脈。', pow: [1.9, 2.75, 3.75, 4.8, 5.9], a1: '#18283a', a2: '#0e1826', rec: [66, 75, 84, 93, 102], maxStar: 5, bossMaxStar: 8, unlock: { d: 'J', df: 'high' },
    mobs: [
      { id: 'k_geode', name: 'ジオードもどき',   shape: 'slime', hp: 72,  atk: 39, def: 10, exp: 50, gold: 1 },
      { id: 'k_bat',   name: '水晶コウモリ',     shape: 'bat',   hp: 58,  atk: 52, def: 8,  exp: 51, gold: 1 },
      { id: 'k_dwarf', name: '狂える鉱夫',       shape: 'skull', hp: 98,  atk: 50, def: 15, exp: 58, gold: 1 },
      { id: 'k_golem', name: '結晶ゴーレム',     shape: 'skull', hp: 90,  atk: 51, def: 14, exp: 56, gold: 1 },
      { id: 'k_fairy', name: '輝石の妖精',       shape: 'bat',   hp: 65,  atk: 56, def: 9,  exp: 57, gold: 1 }],
    boss: { id: 'k_boss', name: '鉱脈の巨獣クリスタルベヒモス', shape: 'boss', hp: 345, atk: 64, def: 22, exp: 510, gold: 10 } },
  { id: 'L', name: '亡者の大聖堂', blurb: '堕天の祈りが響き、亡者たちが永遠に彷徨う古びた大聖堂。', pow: [2.0, 2.85, 3.85, 4.9, 6.0], a1: '#26242e', a2: '#16141c', rec: [72, 81, 90, 99, 108], maxStar: 5, bossMaxStar: 8, unlock: { d: 'K', df: 'high' },
    mobs: [
      { id: 'l_wax',     name: '蝋人形の亡者',   shape: 'slime', hp: 80,  atk: 44, def: 12, exp: 58, gold: 1 },
      { id: 'l_choir',   name: '呪いの聖歌隊',   shape: 'bat',   hp: 66,  atk: 58, def: 9,  exp: 60, gold: 1 },
      { id: 'l_monk',    name: '亡者の修道士',   shape: 'skull', hp: 108, atk: 56, def: 17, exp: 67, gold: 1 },
      { id: 'l_templar', name: '堕天の聖騎士',   shape: 'skull', hp: 100, atk: 57, def: 16, exp: 64, gold: 1 },
      { id: 'l_saint',   name: '嘆きの聖女',     shape: 'bat',   hp: 74,  atk: 62, def: 10, exp: 65, gold: 1 }],
    boss: { id: 'l_boss', name: '堕天使長ルシェル', shape: 'boss', hp: 395, atk: 70, def: 25, exp: 595, gold: 10 } },
  { id: 'M', name: '星降る天文台', blurb: '夜空と星環が交わり、月の番人が時を刻む天空の天文台。', pow: [2.1, 2.95, 3.95, 5.0, 6.1], a1: '#121634', a2: '#0a0c22', rec: [78, 87, 96, 105, 114], maxStar: 5, bossMaxStar: 8, unlock: { d: 'L', df: 'high' },
    mobs: [
      { id: 'm_star',   name: '星くずスライム', shape: 'slime', hp: 90,  atk: 50, def: 13, exp: 67, gold: 1 },
      { id: 'm_comet',  name: '流星鳥',         shape: 'bat',   hp: 75,  atk: 65, def: 10, exp: 69, gold: 1 },
      { id: 'm_astro',  name: '天文官の亡霊',   shape: 'skull', hp: 120, atk: 62, def: 20, exp: 77, gold: 1 },
      { id: 'm_moon',   name: '月の番人',       shape: 'skull', hp: 112, atk: 64, def: 18, exp: 74, gold: 1 },
      { id: 'm_zodiac', name: '星座の精',       shape: 'bat',   hp: 82,  atk: 70, def: 12, exp: 75, gold: 1 }],
    boss: { id: 'm_boss', name: '星環の巨竜ミルキア', shape: 'boss', hp: 450, atk: 76, def: 29, exp: 700, gold: 10 } },
  { id: 'N', name: '竜骨の渓谷', blurb: '太古の竜の骨が連なり、熾火と飛竜が舞う灼熱の渓谷。', pow: [2.2, 3.05, 4.05, 5.1, 6.2], a1: '#3a2418', a2: '#24150d', rec: [84, 93, 102, 111, 120], maxStar: 5, bossMaxStar: 8, unlock: { d: 'M', df: 'high' },
    mobs: [
      { id: 'n_egg',    name: '竜卵の魔物',     shape: 'slime', hp: 102, atk: 56, def: 14, exp: 77, gold: 1 },
      { id: 'n_wyvern', name: '飛竜',           shape: 'bat',   hp: 85,  atk: 72, def: 12, exp: 79, gold: 1 },
      { id: 'n_bone',   name: '竜骨兵',         shape: 'skull', hp: 135, atk: 70, def: 22, exp: 88, gold: 1 },
      { id: 'n_slayer', name: '竜狩りの亡霊',   shape: 'skull', hp: 128, atk: 72, def: 21, exp: 84, gold: 1 },
      { id: 'n_shaman', name: '竜巫女',         shape: 'bat',   hp: 94,  atk: 78, def: 13, exp: 86, gold: 1 }],
    boss: { id: 'n_boss', name: '骸竜王ドラグニル', shape: 'boss', hp: 515, atk: 82, def: 32, exp: 815, gold: 10 } },
  { id: 'O', name: '虚空の神殿', blurb: '次元の裂け目の果て、終焉神が待つ世界の最深部。', pow: [2.3, 3.15, 4.15, 5.2, 6.3], a1: '#0e0e1a', a2: '#06060e', rec: [90, 99, 108, 117, 126], maxStar: 5, bossMaxStar: 9, unlock: { d: 'N', df: 'high' },
    mobs: [
      { id: 'o_void',   name: '虚無のスライム', shape: 'slime', hp: 115, atk: 62, def: 16, exp: 88,  gold: 1 },
      { id: 'o_eye',    name: '浮遊する眼',     shape: 'bat',   hp: 96,  atk: 80, def: 13, exp: 90,  gold: 1 },
      { id: 'o_guard',  name: '虚空の神兵',     shape: 'skull', hp: 150, atk: 78, def: 25, exp: 100, gold: 1 },
      { id: 'o_knight', name: '次元の騎士',     shape: 'skull', hp: 142, atk: 80, def: 23, exp: 96,  gold: 1 },
      { id: 'o_oracle', name: '堕ちた神託の巫女', shape: 'bat', hp: 106, atk: 86, def: 14, exp: 98,  gold: 1 }],
    boss: { id: 'o_boss', name: '終焉神ニヒル', shape: 'boss', hp: 580, atk: 88, def: 36, exp: 960, gold: 10, rageId: 'o_boss_rage', rageName: '終焉神ニヒル・真' } }
];
