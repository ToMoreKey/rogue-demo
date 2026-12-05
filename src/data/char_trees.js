// ============ R1a: キャラごとのスキルツリー＆説明データ ============
// 各キャラは 主ツリー(30SP)・第2ツリー(30SP, 主10で解放)・奥義ツリー(30SP, 主20かつ第2が20で解放) の3つを持つ。
// R1b: 各キャラ専用の新規スキル・奥義・クロエ専用ツリーに本設計済み（数値は初期案。R1cでBOT調整）。

const CHAR_IDS = ['stella', 'ruby', 'silia', 'chloe', 'dain', 'rio'];

const CHAR_CLASS_META = {
  stella: {
    id: 'stella',
    name: 'ステラ',
    job: '剣士',
    role: '物理アタッカー',
    blurb: '攻撃力が自慢の物理アタッカー。自己強化で一撃を重くしていく。初めてでも扱いやすい。回復は少ないので、HPの管理に注意。',
    strengths: '自己強化バフ、高倍率の単発/多段剣技、攻撃力パッシブ',
    weakness: '回復が最小限（応急手当・薬、撤退の判断が大事）',
    tutHint: '強撃を習得。敵を早く倒せるよ'
  },
  ruby: {
    id: 'ruby',
    name: 'ルビィ',
    job: '魔法使い',
    role: '魔法アタッカー',
    blurb: '高威力の魔法で敵を一掃するアタッカー。MPを使い切る戦い方が得意。HPは低めなので、バリアや撤退の判断が大事。',
    strengths: '高倍率魔法・多段/凍結魔法、MP最大値＆MP消費軽減パッシブ',
    weakness: 'HPが低め（マジックシールドや、撤退の判断が大事）',
    tutHint: 'ファイアボールを習得。魔法で大ダメージ'
  },
  silia: {
    id: 'silia',
    name: 'シリア',
    job: '聖職者',
    role: '回復・耐久',
    blurb: '回復とバリアで長く戦える耐久型。聖なる光で攻撃もできる。じっくり進めたい人向け。',
    strengths: '高い回復量、リジェネ、ダメージ無効バリア、回復効果強化パッシブ',
    weakness: '序盤〜中盤の火力は控えめ',
    tutHint: 'ヒールを習得。戦闘中にHPを回復できるよ'
  },
  chloe: {
    id: 'chloe',
    name: 'クロエ',
    job: '盗賊',
    role: '手数・技巧型',
    blurb: '手数とクリティカルで攻める技巧型。低コストの連続攻撃が得意。1発は軽いので、数で押そう。',
    strengths: '低CT・低MPの素早い連続攻撃、手数で押す戦闘スタイル',
    weakness: '1発あたりの倍率が低め',
    tutHint: 'ダブルスタブで2回攻撃'
  }
};
CHAR_CLASS_META.dain = {
  id: 'dain',
  name: 'ダイン',
  job: '重戦士',
  role: '耐久・盾役',
  blurb: '大盾で攻撃を受け止める耐久型。高い防御とバリアで粘り、鉄槌の反撃で押し返す。攻撃の手数は少なめ。',
  strengths: '最大HPと防御、バリア、受けてから返す鉄槌',
  weakness: '攻撃の手数が少なく、倒すのに時間がかかる',
  tutHint: '盾打ちで先制。まずは基本の攻撃を覚えよう'
};
CHAR_CLASS_META.rio = {
  id: 'rio',
  name: 'リオ',
  job: '弓使い',
  role: '遠距離・手数型',
  blurb: '矢の連射とクリティカルで攻める遠距離型。狙い撃ちから多段射撃まで手数が豊富。防御は低いので、被ダメージ軽減を活用しよう。',
  strengths: '多段の連射、クリティカル、一撃の狙撃',
  weakness: '防御が低く、攻撃を受けるとHPの減りが早い',
  tutHint: '狙い撃ちで先手を取ろう'
};


function getCharSkillPts(p, charId) {
  const cid = charId || (p && p.skin) || 'ruby';
  if (p && p.chars && p.chars[cid] && p.chars[cid].skillPts) return p.chars[cid].skillPts;
  return (p && p.skillPts) || {};
}


// ルート式: 1つのツリーの合計SP（共通枠 + 選んだルート）
function treeTotal(p, cid, base) {
  const s = getCharSkillPts(p, cid);
  return (s[base] || 0) + (s[base + '_a'] || 0) + (s[base + '_b'] || 0) + (s[base + '_c'] || 0);
}

const CHAR_TREES = {
  // -------- ステラ（剣士）: 剣枠・戦士枠・英雄枠 --------
  stella: [
    {
      id: 'sword',
      name: '剣枠',
      icon: '⚔️',
      maxSp: 30,
      color: '#e88b5a',
      desc: '剣技を極める。攻撃特化スキルと応急手当を習得。',
      unlockWhen: () => true,
      milestones: [
        { sp: 3,  id: 'strike',     name: '強撃',       desc: '2倍のダメージを与える' },
        { sp: 6,  id: 'guard',      name: '鉄壁',       desc: '3回の被攻撃のあいだ防御力2倍' },
        { sp: 10, id: 'multi',      name: '連続斬り',   desc: '0.8倍の斬撃を3回放つ' },
        { sp: 12, id: 'firstAid',   name: '応急手当',   desc: '最大HPの20%を回復する' },
        { sp: 15, id: null,         name: '攻撃力+15%', desc: 'パッシブ：攻撃力が15%上昇する', passive: 'sword15' },
        { sp: 20, id: 'ult',        name: '必殺剣',     desc: '4倍の渾身の一撃' },
        { sp: 23, id: 'flameSlash', name: '烈火斬',     desc: '炎の斬撃を2回放つ（各1.6倍）' },
        { sp: 26, id: 'warGod',     name: '鬼神の構え', desc: '4ターン攻撃力1.8倍（防御は下がらない）' },
        { sp: 30, id: 'skySlash',   name: '天翔斬',     desc: '7倍の秘剣の一撃' }
      ]
    },
    {
      id: 'warrior',
      name: '戦士枠',
      icon: '🗡️',
      maxSp: 30,
      color: '#e85a5a',
      desc: '剣枠10以上で解放。超攻撃特化の戦士スキル。',
      unlockWhen: (p) => treeTotal(p, 'stella', 'sword') >= 10,
      stage2When: (p) => treeTotal(p, 'stella', 'sword') >= 30,
      stage2Desc: '剣枠30で第2段階（SP11〜20）解放',
      stage3When: (p) => !!(p && p.ending),
      stage3Desc: '本編クリアで第3段階（SP21〜30）解放',
      milestones: [
        { sp: 5,  id: 'berserk', name: 'バーサーク', desc: '4ターン攻撃力3倍・防御力半減' },
        { sp: 10, id: null,      name: '攻撃力+30%', desc: 'パッシブ：攻撃力がさらに30%上昇', passive: 'warrior10' },
        { sp: 15, id: 'shura',   name: '修羅の構え', desc: '4ターン攻撃力4倍・被ダメ1.2倍' },
        { sp: 20, id: 'hagun',   name: '破軍の剣',   desc: '12倍の渾身の一撃' },
        { sp: 25, id: 'tenma',   name: '天魔滅殺斬', desc: '18倍の極限の一撃' },
        { sp: 30, id: 'kishin',  name: '鬼神降臨',   desc: '5ターン攻撃力5倍・被ダメ1.1倍' }
      ]
    },
    {
      id: 'hero',
      name: '英雄枠',
      icon: '👑',
      maxSp: 30,
      color: '#e8dc9b',
      desc: '剣枠20かつ戦士枠20以上で解放。唯一無二の英雄スキル。',
      unlockWhen: (p) => treeTotal(p, 'stella', 'sword') >= 20 && treeTotal(p, 'stella', 'warrior') >= 20,
      stage2When: (p) => treeTotal(p, 'stella', 'sword') >= 30 && treeTotal(p, 'stella', 'warrior') >= 20,
      stage2Desc: '剣枠30かつ戦士枠20で第2段階（SP11〜20）解放',
      stage3When: (p) => !!(p && p.ending),
      stage3Desc: '本編クリアで第3段階（SP21〜30）解放',
      milestones: [
        { sp: 5,  id: 'heroic',     name: '英雄の奇跡', desc: '全ステータス2倍で3回攻撃（各3倍）' },
        { sp: 10, id: null,         name: '全能力+25%', desc: 'パッシブ：攻撃・最大HP・最大MPが25%上昇', passive: 'hero10' },
        { sp: 15, id: 'heroAwaken', name: '英雄の覚醒', desc: '5ターン全ステータス2.5倍' },
        { sp: 20, id: 'starSword',  name: '星剣の極意', desc: '5回攻撃（各3倍）' },
        { sp: 22, id: 'heroAdvent', name: '勇者の光臨', desc: '6ターン全ステータス3.5倍' },
        { sp: 26, id: 'skyStar',    name: '蒼穹星剣',   desc: '6回攻撃（各4倍）' },
        { sp: 30, id: 'swordGod',   name: '剣神の一閃', desc: '24倍の剣神の一閃' }
      ]
    }
  ],

  // -------- ルビィ（魔法使い）: 魔法枠・魔術師枠・大魔導枠 --------
  ruby: [
    {
      id: 'magic',
      name: '魔法枠',
      icon: '✨',
      maxSp: 30,
      color: '#7a9ff5',
      desc: '魔法を極める。高威力の魔法スキルと応急手当を習得。',
      unlockWhen: () => true,
      milestones: [
        { sp: 3,  id: 'fireball',       name: 'ファイアボール',       desc: '炎の魔力で2倍のダメージ' },
        { sp: 6,  id: 'magicshield',    name: 'マジックシールド',     desc: '5ターン防御力1.5倍' },
        { sp: 10, id: 'thunder',        name: 'サンダー',             desc: '雷撃を2回放つ（各1.2倍）' },
        { sp: 12, id: 'firstAid',       name: '応急手当',             desc: '最大HPの20%を回復する' },
        { sp: 15, id: null,             name: 'MP最大値+20%',         desc: 'パッシブ：最大MPが20%上昇する', passive: 'magic15' },
        { sp: 20, id: 'meteor',         name: 'メテオ',               desc: '5倍の超高威力魔法攻撃' },
        { sp: 23, id: 'blaze',          name: 'ブレイズ',             desc: '業火で2.6倍のダメージ' },
        { sp: 26, id: 'lightningStorm', name: 'ライトニングストーム', desc: '雷撃を4回放つ（各1.0倍）' },
        { sp: 30, id: 'ultima',         name: 'アルテマ',             desc: '9倍の究極魔法攻撃' }
      ]
    },
    {
      id: 'mage',
      name: '魔術師枠',
      icon: '🔮',
      maxSp: 30,
      color: '#a07af5',
      desc: '魔法枠10以上で解放。超強力な魔術師スキル。',
      unlockWhen: (p) => treeTotal(p, 'ruby', 'magic') >= 10,
      stage2When: (p) => treeTotal(p, 'ruby', 'magic') >= 30,
      stage2Desc: '魔法枠30で第2段階（SP11〜20）解放',
      stage3When: (p) => !!(p && p.ending),
      stage3Desc: '本編クリアで第3段階（SP21〜30）解放',
      milestones: [
        { sp: 5,  id: 'blizzard',   name: 'ブリザード',       desc: '4.5倍の氷結魔法で敵を凍らせる' },
        { sp: 10, id: null,         name: 'MP消費-20%・攻撃+15%', desc: 'パッシブ：全スキルのMP消費が20%減少し、攻撃力が15%上昇する', passive: 'mage10' },
        { sp: 15, id: 'iceAge',     name: 'アイスエイジ',     desc: '6倍の氷結魔法で敵を凍らせる' },
        { sp: 20, id: 'cosmicNova', name: 'コズミックノヴァ', desc: '14倍の星辰爆発魔法' },
        { sp: 25, id: 'zeroAbs',    name: '絶対零度',         desc: '9倍の氷結魔法で敵を2ターン凍らせる' },
        { sp: 30, id: 'meteorNova', name: 'メテオノヴァ',     desc: '22倍の究極星辰魔法' }
      ]
    },
    {
      id: 'hero',
      name: '英雄枠',
      icon: '👑',
      maxSp: 30,
      color: '#e8dc9b',
      desc: '魔法枠20かつ魔術師枠20以上で解放。大魔導の奥義スキル。',
      unlockWhen: (p) => treeTotal(p, 'ruby', 'magic') >= 20 && treeTotal(p, 'ruby', 'mage') >= 20,
      stage2When: (p) => treeTotal(p, 'ruby', 'magic') >= 30 && treeTotal(p, 'ruby', 'mage') >= 20,
      stage2Desc: '魔法枠30かつ魔術師枠20で第2段階（SP11〜20）解放',
      stage3When: (p) => !!(p && p.ending),
      stage3Desc: '本編クリアで第3段階（SP21〜30）解放',
      milestones: [
        { sp: 5,  id: 'arcaneMiracle', name: '大魔導の奇跡', desc: '3回攻撃（各3倍）の大魔法' },
        { sp: 10, id: null,         name: '全能力+25%', desc: 'パッシブ：攻撃・最大HP・最大MPが25%上昇', passive: 'hero10' },
        { sp: 15, id: 'heroAwaken', name: '英雄の覚醒', desc: '5ターン全ステータス2.5倍' },
        { sp: 20, id: 'starDust',   name: '星屑の極意', desc: '5回攻撃（各3倍）の星屑魔法' },
        { sp: 22, id: 'heroAdvent', name: '勇者の光臨', desc: '6ターン全ステータス3.5倍' },
        { sp: 26, id: 'skyMeteorite', name: '蒼穹の流星群', desc: '6回攻撃（各4倍）の流星魔法' },
        { sp: 30, id: 'endMagic',   name: '終焉の大魔法', desc: '24倍の終焉の大魔法' }
      ]
    }
  ],

  // -------- シリア（聖職者）: 生命枠・詠唱枠・聖女枠 --------
  silia: [
    {
      id: 'life',
      name: '生命枠',
      icon: '💚',
      maxSp: 30,
      color: '#58c98a',
      desc: '生命力を極める。本格的な回復・バリアスキルを習得。',
      unlockWhen: () => true,
      milestones: [
        { sp: 3,  id: 'heal',        name: 'ヒール',         desc: '最大HPの35%を回復する' },
        { sp: 5,  id: 'holyBolt',    name: '聖光弾',         desc: '聖なる光弾で2.2倍のダメージ' },
        { sp: 6,  id: 'regen',       name: 'リジェネ',       desc: '3ターン間毎ターン最大HPの15%回復' },
        { sp: 10, id: 'barrier',     name: 'バリア',         desc: 'ダメージを3回無効化するバリアを張る' },
        { sp: 13, id: 'judgment',    name: '聖裁',           desc: '聖なる裁きを2回放つ（各1.8倍）' },
        { sp: 15, id: null,          name: 'HP最大値+20%',   desc: 'パッシブ：最大HPが20%上昇する', passive: 'life15' },
        { sp: 20, id: 'fullheal',    name: 'フルヒール',     desc: '最大HPの70%を回復する' },
        { sp: 23, id: 'highRegen',   name: 'ハイリジェネ',   desc: '3ターン間毎ターン最大HPの25%回復' },
        { sp: 26, id: 'holyBarrier', name: 'ホーリーバリア', desc: 'ダメージを5回無効化するバリアを張り、5ターン攻撃力1.35倍' },
        { sp: 28, id: 'holyNova',    name: '聖なる爆光',     desc: '6.5倍の聖なる爆光' },
        { sp: 30, id: 'saintPrayer', name: '聖女の祈り',     desc: '最大HPを全回復する' }
      ]
    },
    {
      id: 'cleric',
      name: '詠唱枠',
      icon: '🌿',
      maxSp: 30,
      color: '#5ac9a0',
      desc: '生命枠10以上で解放。究極の回復術士スキル。',
      unlockWhen: (p) => treeTotal(p, 'silia', 'life') >= 10,
      stage2When: (p) => treeTotal(p, 'silia', 'life') >= 30,
      stage2Desc: '生命枠30で第2段階（SP11〜20）解放',
      stage3When: (p) => !!(p && p.ending),
      stage3Desc: '本編クリアで第3段階（SP21〜30）解放',
      milestones: [
        { sp: 5,  id: 'resurrection', name: 'リザレクション', desc: '全回復＋次の致死ダメージを1で耐える' },
        { sp: 10, id: null,           name: 'HP/MP回復+50%', desc: 'パッシブ：全回復系の効果が50%上昇', passive: 'cleric10' },
        { sp: 15, id: 'holyLight',    name: 'ホーリーライト', desc: '最大HP全回復＋3ターン防御1.5倍' },
        { sp: 20, id: 'requiem',      name: 'レクイエム',     desc: 'HP・MPを全回復する' },
        { sp: 22, id: 'divineWrath',  name: '神罰',           desc: '12倍の神罰の一撃' },
        { sp: 25, id: 'goddess',      name: '女神の奇跡',     desc: 'HP・MP全回復＋4ターン防御2倍' },
        { sp: 30, id: 'eternal',      name: '永劫の祈り',     desc: 'HP全回復＋5ターン35%再生＋3回バリア' }
      ]
    },
    {
      id: 'hero',
      name: '英雄枠',
      icon: '👑',
      maxSp: 30,
      color: '#e8dc9b',
      desc: '生命枠20かつ詠唱枠20以上で解放。聖女の奥義スキル。',
      unlockWhen: (p) => treeTotal(p, 'silia', 'life') >= 20 && treeTotal(p, 'silia', 'cleric') >= 20,
      stage2When: (p) => treeTotal(p, 'silia', 'life') >= 30 && treeTotal(p, 'silia', 'cleric') >= 20,
      stage2Desc: '生命枠30かつ詠唱枠20で第2段階（SP11〜20）解放',
      stage3When: (p) => !!(p && p.ending),
      stage3Desc: '本編クリアで第3段階（SP21〜30）解放',
      milestones: [
        { sp: 5,  id: 'angelMiracle', name: '天使の奇跡', desc: '3回攻撃（各3倍）の聖なる光' },
        { sp: 10, id: null,         name: '全能力+25%', desc: 'パッシブ：攻撃・最大HP・最大MPが25%上昇', passive: 'hero10' },
        { sp: 15, id: 'heroAwaken', name: '英雄の覚醒', desc: '5ターン全ステータス2.5倍' },
        { sp: 20, id: 'celestialLance', name: '聖槍の極意', desc: '5回攻撃（各3倍）の聖槍' },
        { sp: 22, id: 'heroAdvent', name: '勇者の光臨', desc: '6ターン全ステータス3.5倍' },
        { sp: 26, id: 'heavenStars', name: '蒼穹の聖星', desc: '6回攻撃（各4倍）の聖星' },
        { sp: 30, id: 'genesisRay', name: '創世の光',   desc: '24倍の創世の一閃' }
      ]
    }
  ],

  // -------- クロエ（盗賊）: 盗技枠・怪盗枠・大怪盗枠（全て新規） --------
  chloe: [
    {
      id: 'sword',
      name: '盗技枠',
      icon: '🗡️',
      maxSp: 30,
      color: '#57d5ee',
      desc: '盗賊の技を極める。手数と連撃のスキルと応急手当を習得。',
      unlockWhen: () => true,
      milestones: [
        { sp: 3,  id: 'doubleStab',   name: 'ダブルスタブ', desc: '1.1倍の素早い2回攻撃' },
        { sp: 6,  id: 'shadowStep',   name: '影走り',       desc: '3ターン防御力2倍' },
        { sp: 10, id: 'rush',         name: 'ラッシュ',     desc: '0.7倍の連撃を4回放つ' },
        { sp: 12, id: 'firstAid',     name: '応急手当',     desc: '最大HPの20%を回復する' },
        { sp: 15, id: null,           name: 'クリティカル率+20%', desc: 'パッシブ：クリティカル率が20%上昇する（急所狙い）', passive: 'crit20' },
        { sp: 20, id: 'bladeDance',   name: '連刃乱舞',     desc: '0.7倍の連撃を6回放つ' },
        { sp: 23, id: 'phantomSlash', name: '幻影斬',       desc: '幻影の斬撃を3回放つ（各1.2倍）' },
        { sp: 26, id: 'swiftStance',  name: '疾風の構え',   desc: '4ターン攻撃力1.8倍' },
        { sp: 30, id: 'shadowPierce', name: '影縫い',       desc: '7倍の影縫いの一撃' }
      ]
    },
    {
      id: 'warrior',
      name: '怪盗枠',
      icon: '🌙',
      maxSp: 30,
      color: '#b98af7',
      desc: '盗技枠10以上で解放。怪盗の奥の手スキル。',
      unlockWhen: (p) => treeTotal(p, 'chloe', 'sword') >= 10,
      stage2When: (p) => treeTotal(p, 'chloe', 'sword') >= 30,
      stage2Desc: '盗技枠30で第2段階（SP11〜20）解放',
      stage3When: (p) => !!(p && p.ending),
      stage3Desc: '本編クリアで第3段階（SP21〜30）解放',
      milestones: [
        { sp: 5,  id: 'frenzyEdge',    name: '狂乱の刃',   desc: '4ターン攻撃力3倍・防御力半減' },
        { sp: 10, id: null,            name: '全スキルCT-1', desc: 'パッシブ：全スキルのCTが1短縮（最低1）（疾風）', passive: 'swift10' },
        { sp: 15, id: 'mirageStance',  name: '幻惑の構え', desc: '4ターン攻撃力4倍・被ダメ1.2倍' },
        { sp: 20, id: 'thousandCuts',  name: '千刃',       desc: '1.5倍の千の刃を8回放つ' },
        { sp: 25, id: 'nightParade',   name: '百鬼夜行',   desc: '1.5倍の百鬼夜行を12回放つ' },
        { sp: 30, id: 'phantomAdvent', name: '怪盗降臨',   desc: '5ターン攻撃力5倍・被ダメ1.1倍' }
      ]
    },
    {
      id: 'hero',
      name: '英雄枠',
      icon: '👑',
      maxSp: 30,
      color: '#e8dc9b',
      desc: '盗技枠20かつ怪盗枠20以上で解放。大怪盗の奥義スキル。',
      unlockWhen: (p) => treeTotal(p, 'chloe', 'sword') >= 20 && treeTotal(p, 'chloe', 'warrior') >= 20,
      stage2When: (p) => treeTotal(p, 'chloe', 'sword') >= 30 && treeTotal(p, 'chloe', 'warrior') >= 20,
      stage2Desc: '盗技枠30かつ怪盗枠20で第2段階（SP11〜20）解放',
      stage3When: (p) => !!(p && p.ending),
      stage3Desc: '本編クリアで第3段階（SP21〜30）解放',
      milestones: [
        { sp: 5,  id: 'grandHeist',   name: '大怪盗の妙技', desc: '1.5倍の妙技を6回放つ' },
        { sp: 10, id: null,           name: '全能力+25%',   desc: 'パッシブ：攻撃・最大HP・最大MPが25%上昇', passive: 'hero10' },
        { sp: 15, id: 'heroAwaken',   name: '英雄の覚醒',   desc: '5ターン全ステータス2.5倍' },
        { sp: 20, id: 'trumpCard',    name: '切り札',       desc: '1.5倍の切り札を10回放つ' },
        { sp: 22, id: 'heroAdvent',   name: '勇者の光臨',   desc: '6ターン全ステータス3.5倍' },
        { sp: 26, id: 'thousandMask', name: '千変万化',     desc: '8回攻撃（各3倍）' },
        { sp: 30, id: 'nightSky',     name: '夜天の大強盗', desc: '12回攻撃（各2倍）' }
      ]
    }
  ]
};

// ============ ルート式スキルツリー ============
// 各キャラの「主ツリー」と「第2ツリー」は、途中（at SP）から2つのルートに分かれ、どちらか一方しか進められない。
// 共通枠(id)を at まで進めると、ルートA(id_a)・B(id_b)・C(id_c)のうち1つが選べる（もう一方は取れない）。
// リセットで共通枠・ルートを戻せば選び直せる。SPの合計は従来と同じ（共通at + ルート(30-at)）。

// -------- M1: ダイン（重戦士）: 盾技枠・守護枠・英雄枠 --------
CHAR_TREES.dain = [
  { id: 'sword', name: '盾技枠', icon: '🛡️', maxSp: 30, color: '#7fa8c9', desc: '盾と鉄槌の技を極める。受けて返すスキルと応急手当を習得。', unlockWhen: () => true,
    milestones: [
      { sp: 3,  id: 'shieldBash',   name: '盾打ち',     desc: '1.8倍の盾打ちで攻撃する' },
      { sp: 6,  id: 'guard',        name: '鉄壁',       desc: '3回の被攻撃のあいだ防御力2倍' },
      { sp: 10, id: 'ironSmash',    name: '鉄槌',       desc: '3倍の鉄槌を振り下ろす' },
      { sp: 12, id: 'firstAid',     name: '応急手当',   desc: '最大HPの20%を回復する' },
      { sp: 15, id: null,           name: '最大HP+20%', desc: 'パッシブ：最大HPが20%上昇する（頑強）', passive: 'life15' },
      { sp: 20, id: 'ironWall',     name: '鉄壁の陣',   desc: '4ターン防御力3倍' },
      { sp: 23, id: 'counterSmash', name: '反撃の鉄槌', desc: '反撃の鉄槌を2回放つ（各2倍）' },
      { sp: 26, id: 'bulwark',      name: '不動の盾',   desc: 'ダメージを4回無効化するバリアを張る' },
      { sp: 30, id: 'earthBreaker', name: '大地砕き',   desc: '7.5倍の大地砕きの一撃' }
    ] },
  { id: 'warrior', name: '守護枠', icon: '🏰', maxSp: 30, color: '#6f8fa8', desc: '盾技枠10以上で解放。鉄壁の守りの奥の手スキル。',
    unlockWhen: (p) => treeTotal(p, 'dain', 'sword') >= 10,
    stage2When: (p) => treeTotal(p, 'dain', 'sword') >= 30, stage2Desc: '盾技枠30で第2段階（SP11〜20）解放',
    stage3When: (p) => !!(p && p.ending), stage3Desc: '本編クリアで第3段階（SP21〜30）解放',
    milestones: [
      { sp: 5,  id: 'fortress',     name: '要塞の構え',   desc: '4ターン攻撃力2倍・防御力2倍' },
      { sp: 10, id: null,           name: '回復量+50%',   desc: 'パッシブ：回復の量が50%増える（不屈）', passive: 'cleric10' },
      { sp: 15, id: 'titanGuard',   name: '巨人の守り',   desc: '5ターン防御力4倍・被ダメ0.8倍' },
      { sp: 20, id: 'giantCrush',   name: '巨人の鉄槌',   desc: '12倍の巨人の一撃' },
      { sp: 25, id: 'bastion',      name: '大要塞',       desc: 'ダメージを8回無効化するバリアを張る' },
      { sp: 30, id: 'guardianAdvent', name: '守護神降臨', desc: '5ターン攻撃力3倍・防御力5倍・被ダメ0.8倍' }
    ] },
  { id: 'hero', name: '英雄枠', icon: '👑', maxSp: 30, color: '#e8dc9b', desc: '盾技枠20かつ守護枠20以上で解放。大盾の英雄の奥義スキル。',
    unlockWhen: (p) => treeTotal(p, 'dain', 'sword') >= 20 && treeTotal(p, 'dain', 'warrior') >= 20,
    stage2When: (p) => treeTotal(p, 'dain', 'sword') >= 30 && treeTotal(p, 'dain', 'warrior') >= 20, stage2Desc: '盾技枠30かつ守護枠20で第2段階（SP11〜20）解放',
    stage3When: (p) => !!(p && p.ending), stage3Desc: '本編クリアで第3段階（SP21〜30）解放',
    milestones: [
      { sp: 5,  id: 'guardianMiracle', name: '守護の奇跡', desc: '守護の奇跡を3回放つ（各2.5倍）' },
      { sp: 10, id: null,              name: '全能力+25%', desc: 'パッシブ：攻撃・最大HP・最大MPが25%上昇', passive: 'hero10' },
      { sp: 15, id: 'heroAwaken',      name: '英雄の覚醒', desc: '5ターン全ステータス2.5倍' },
      { sp: 20, id: 'shieldStorm',     name: '盾星乱舞',   desc: '盾星の乱舞を4回放つ（各3倍）' },
      { sp: 22, id: 'heroAdvent',      name: '勇者の光臨', desc: '6ターン全ステータス3.5倍' },
      { sp: 26, id: 'titanFall',       name: '巨神の鉄槌', desc: '6回攻撃（各2.5倍）' },
      { sp: 30, id: 'guardianGod',     name: '守護神の一撃', desc: '22倍の守護神の一撃' }
    ] }
];
// -------- M1: リオ（弓使い）: 弓技枠・狩猟枠・英雄枠 --------
CHAR_TREES.rio = [
  { id: 'sword', name: '弓技枠', icon: '🏹', maxSp: 30, color: '#7fcf86', desc: '弓の技を極める。連射と狙撃のスキルと応急手当を習得。', unlockWhen: () => true,
    milestones: [
      { sp: 3,  id: 'aimShot',      name: '狙い撃ち',   desc: '2倍の狙い撃ち' },
      { sp: 6,  id: 'windVeil',     name: '風の帳',     desc: '3ターン被ダメ0.7倍' },
      { sp: 10, id: 'tripleShot',   name: '三連射',     desc: '0.9倍の矢を3回放つ' },
      { sp: 12, id: 'firstAid',     name: '応急手当',   desc: '最大HPの20%を回復する' },
      { sp: 15, id: null,           name: 'クリティカル率+20%', desc: 'パッシブ：クリティカル率が20%上昇する（急所狙い）', passive: 'crit20' },
      { sp: 20, id: 'rapidFire',    name: '速射',       desc: '0.8倍の矢を5回放つ' },
      { sp: 23, id: 'rainArrows',   name: '矢の雨',     desc: '矢の雨を4回放つ（各1.3倍）' },
      { sp: 26, id: 'hawkEye',      name: '鷹の目',     desc: '4ターン攻撃力1.8倍' },
      { sp: 30, id: 'piercingShot', name: '貫通の矢',   desc: '貫通の矢を2回放つ（各3倍）' }
    ] },
  { id: 'warrior', name: '狩猟枠', icon: '🦅', maxSp: 30, color: '#4fa86a', desc: '弓技枠10以上で解放。狩人の奥の手スキル。',
    unlockWhen: (p) => treeTotal(p, 'rio', 'sword') >= 10,
    stage2When: (p) => treeTotal(p, 'rio', 'sword') >= 30, stage2Desc: '弓技枠30で第2段階（SP11〜20）解放',
    stage3When: (p) => !!(p && p.ending), stage3Desc: '本編クリアで第3段階（SP21〜30）解放',
    milestones: [
      { sp: 5,  id: 'huntersMark',    name: '狩人の印',     desc: '4ターン攻撃力3倍・防御力半減' },
      { sp: 10, id: null,             name: '全スキルCT-1', desc: 'パッシブ：全スキルのCTが1短縮（最低1）（疾風）', passive: 'swift10' },
      { sp: 15, id: 'predatorStance', name: '狩人の構え',   desc: '4ターン攻撃力3.5倍・被ダメ1.2倍' },
      { sp: 20, id: 'barrage',        name: '一斉掃射',     desc: '1.2倍の矢を10回放つ' },
      { sp: 25, id: 'stormOfArrows',  name: '矢の嵐',       desc: '1.2倍の矢を14回放つ' },
      { sp: 30, id: 'archerAdvent',   name: '神射手降臨',   desc: '5ターン攻撃力5倍・被ダメ1.1倍' }
    ] },
  { id: 'hero', name: '英雄枠', icon: '👑', maxSp: 30, color: '#e8dc9b', desc: '弓技枠20かつ狩猟枠20以上で解放。大弓使いの奥義スキル。',
    unlockWhen: (p) => treeTotal(p, 'rio', 'sword') >= 20 && treeTotal(p, 'rio', 'warrior') >= 20,
    stage2When: (p) => treeTotal(p, 'rio', 'sword') >= 30 && treeTotal(p, 'rio', 'warrior') >= 20, stage2Desc: '弓技枠30かつ狩猟枠20で第2段階（SP11〜20）解放',
    stage3When: (p) => !!(p && p.ending), stage3Desc: '本編クリアで第3段階（SP21〜30）解放',
    milestones: [
      { sp: 5,  id: 'arrowMiracle', name: '矢の奇跡',   desc: '1.5倍の奇跡の矢を6回放つ' },
      { sp: 10, id: null,           name: '全能力+25%', desc: 'パッシブ：攻撃・最大HP・最大MPが25%上昇', passive: 'hero10' },
      { sp: 15, id: 'heroAwaken',   name: '英雄の覚醒', desc: '5ターン全ステータス2.5倍' },
      { sp: 20, id: 'meteorArrow',  name: '流星の矢',   desc: '1.5倍の流星の矢を10回放つ' },
      { sp: 22, id: 'heroAdvent',   name: '勇者の光臨', desc: '6ターン全ステータス3.5倍' },
      { sp: 26, id: 'starShower',   name: '星降る矢',   desc: '8回攻撃（各3倍）' },
      { sp: 30, id: 'skyArrow',     name: '天穹の千矢', desc: '12回攻撃（各2倍）' }
    ] }
];

const ROUTE_DEFS = {
  stella: {
    sword: { at: 15,
      a: { name: '剣豪ルート', icon: '⚔️', color: '#e88b5a', desc: '一撃の火力を磨く剣の道', ms: [[5, 'ult'], [8, 'flameSlash'], [15, 'skySlash']] },
      b: { name: '守護ルート', icon: '🛡️', color: '#7aa8e8', desc: '構えと結界で耐えて、返し刃で反撃する守りの道', ms: [[5, 'warGod'], [8, 'barrier'], [11, 'holyBarrier'], [15, 'counterBlade']] },
      c: { name: '闘気ルート', icon: '🔥', color: '#e8a24a', desc: '攻撃を当てるほど闘気が積み上がり、大技で解き放つ道', ms: [[5, 'spiritStance'], [10, 'auraRelease'], [15, 'fightSlash']] },
      d: { name: '連剣ルート', icon: '🌀', color: '#f0a050', desc: '剣気で攻撃回数を増やし、連撃で押し切る道', ms: [[5, 'swordAuraCycle'], [10, 'midnightSlash'], [15, 'thousandBlades']] },
      e: { name: '重ね構えルート', icon: '📚', color: '#e8c870', desc: '同じ構えを撃ち直して効果を重ね、極みで放つ道', ms: [[5, 'stackStance'], [10, 'swordChain'], [15, 'swordSaint']] },
      f: { name: '剣気ルート', icon: '✨', color: '#f0b860', desc: '攻撃スキルのたび剣気が溜まり、解放で斬り伏せる道', ms: [[5, 'auraAwaken'], [10, 'auraSlash'], [15, 'swordAuraBurst']] } },
    warrior: { at: 10,
      a: { name: '破軍ルート', icon: '💥', color: '#e85a5a', desc: '超高威力の一撃で決める道', ms: [[5, 'shura'], [10, 'hagun'], [15, 'tenma']] },
      b: { name: '鬼神ルート', icon: '👹', color: '#c9487a', desc: '連斬と鬼神の構えで押し切る道', ms: [[5, 'shura'], [12, 'shuraSlash'], [20, 'kishin']] },
      c: { name: '覇気ルート', icon: '👑', color: '#d8863a', desc: '当てるほど膨れ上がる闘気で押し切る道', ms: [[5, 'relentless'], [12, 'conquerorStance'], [20, 'conquerorSlash']] },
      d: { name: '剛連ルート', icon: '💫', color: '#e8603a', desc: '連撃の構えで回数を増やし、万剣で圧倒する道', ms: [[5, 'assaultStance'], [12, 'shuraFlurry'], [20, 'manySwords']] },
      e: { name: '剛重ねルート', icon: '🏔️', color: '#d8784a', desc: '剛力を重ねがけし、戦神の極みで決める道', ms: [[5, 'mightStance'], [12, 'mightRoar'], [20, 'warGodPeak']] },
      f: { name: '剣神ルート', icon: '🗡️', color: '#f0d060', desc: '剣神の気を溜めて、天剣として解放する道', ms: [[5, 'swordGodAura'], [12, 'swordGodSlash'], [20, 'heavenSwordBurst']] } }
  },
  ruby: {
    magic: { at: 15,
      a: { name: '爆炎ルート', icon: '🔥', color: '#f0804a', desc: '高威力の炎魔法を極める道', ms: [[5, 'meteor'], [8, 'blaze'], [15, 'ultima']] },
      b: { name: '結界ルート', icon: '⚡', color: '#7a9ff5', desc: '雷と結界で安定して戦う道', ms: [[5, 'lightningStorm'], [8, 'barrier'], [11, 'holyBarrier'], [15, 'thunderGod']] },
      c: { name: '魔力循環ルート', icon: '🌀', color: '#6fa0ff', desc: '魔力を巡らせ、満ちた魔力で放つ道', ms: [[5, 'manaSpring'], [10, 'manaResonance'], [15, 'overflowMana']] },
      d: { name: 'MP障壁ルート', icon: '🛡️', color: '#80a8ff', desc: 'MPを盾にして耐え、魔導砲で撃つ道', ms: [[5, 'manaBarrier'], [10, 'manaCannon'], [15, 'azureBarrier']] },
      e: { name: '全放出ルート', icon: '💥', color: '#9a88f0', desc: 'MPを全て注ぎ込み、一撃に懸ける道', ms: [[5, 'manaFocus'], [10, 'manaRelease'], [15, 'starSea']] },
      f: { name: '吸収ルート', icon: '🧲', color: '#70b8ff', desc: '当てるほど魔力が戻り、逆流で撃ち抜く道', ms: [[5, 'manaAbsorb'], [10, 'drainArrow'], [15, 'manaBackflow']] } },
    mage: { at: 10,
      a: { name: '氷結ルート', icon: '❄️', color: '#6fd0f0', desc: '敵を凍らせて封じる道', ms: [[5, 'iceAge'], [15, 'zeroAbs']] },
      b: { name: '星辰ルート', icon: '🌠', color: '#b48cff', desc: '星の爆発で一気に決める道', ms: [[10, 'cosmicNova'], [20, 'meteorNova']] },
      c: { name: '魔導ルート', icon: '🔮', color: '#9a7af0', desc: '魔力を回しながら高威力を放つ道', ms: [[5, 'manaCritical'], [12, 'manaRunaway'], [20, 'mageSummit']] },
      d: { name: '大障壁ルート', icon: '🏛️', color: '#7088f0', desc: '深い魔力の障壁を何重にも張って立つ道', ms: [[5, 'abyssBarrier'], [12, 'magicDefense'], [20, 'absoluteWard']] },
      e: { name: '極限放出ルート', icon: '🌋', color: '#a070f0', desc: '昂りから、全開放の魔導砲で決める道', ms: [[5, 'mageSurge'], [12, 'mageFullBurst'], [20, 'endMagicCannon']] },
      f: { name: '逆流ルート', icon: '🌊', color: '#58a8f0', desc: '魔力を循環させ、大逆流で押し流す道', ms: [[5, 'manaReflux'], [12, 'drainBarrage'], [20, 'manaTide']] } }
  },
  silia: {
    life: { at: 15,
      a: { name: '癒しルート', icon: '💚', color: '#58c98a', desc: '回復と結界で仲間を守る道', ms: [[5, 'fullheal'], [8, 'highRegen'], [11, 'holyBarrier'], [15, 'saintPrayer']] },
      b: { name: '聖光ルート', icon: '☀️', color: '#f0d060', desc: '聖なる光で攻める道', ms: [[5, 'holyNova'], [10, 'holyBarrage'], [15, 'heavenLight']] },
      c: { name: '加護ルート', icon: '🙏', color: '#e8c860', desc: '回復するたびに加護が積み上がり、裁きに変わる道', ms: [[5, 'prayerGrace'], [10, 'graceRing'], [15, 'graceJudgment']] },
      d: { name: '鏡の守りルート', icon: '🪞', color: '#e8d0ff', desc: '受けた痛みを鏡のように返す道', ms: [[5, 'reflectBless'], [10, 'mirrorStrike'], [15, 'holyMirrorJudgment']] },
      e: { name: '加護の盾ルート', icon: '🔰', color: '#fff0b0', desc: '回復や攻撃のたび盾が増え、堅く守る道', ms: [[5, 'guardPrayer'], [10, 'blessChain'], [15, 'holyShieldGuard']] },
      f: { name: '破盾の裁きルート', icon: '⚖️', color: '#ffe080', desc: '溜めた盾を砕いて、一撃の力に変える道', ms: [[5, 'shieldBurst'], [10, 'judgmentShield'], [15, 'sanctuaryHammer']] } },
    cleric: { at: 10,
      a: { name: '蘇生ルート', icon: '🕊️', color: '#9bd0e8', desc: '全回復と奇跡で立て直す道', ms: [[5, 'holyLight'], [10, 'requiem'], [15, 'goddess'], [20, 'eternal']] },
      b: { name: '神罰ルート', icon: '⚖️', color: '#d8a0f0', desc: '神の裁きで敵を討つ道', ms: [[5, 'holyLight'], [12, 'divineWrath'], [20, 'smite']] },
      c: { name: '慈愛ルート', icon: '💞', color: '#f0a0c0', desc: '癒しを力に変え、聖域から裁く道', ms: [[5, 'loveOath'], [12, 'sanctuaryPrayer'], [20, 'heavenFavor']] },
      d: { name: '聖鏡ルート', icon: '🔮', color: '#e0ccff', desc: '神の鏡で、受けた痛みを倍にして返す道', ms: [[5, 'holyReflection'], [12, 'mirrorSanctuary'], [20, 'divineMirrorRetribution']] },
      e: { name: '聖盾ルート', icon: '🛡️', color: '#ffeaa0', desc: '天の盾を何重にも張り、奇跡で包む道', ms: [[5, 'holyShieldPrayer'], [12, 'heavenShieldRing'], [20, 'godShieldMiracle']] },
      f: { name: '裁きの盾砕きルート', icon: '🔨', color: '#ffd860', desc: '張った盾を砕いて、天罰を下す道', ms: [[5, 'shieldBreakLight'], [12, 'heavenPenaltyShield'], [20, 'holyVerdictHammer']] } }
  },
  chloe: {
    sword: { at: 15,
      a: { name: '連撃ルート', icon: '🌀', color: '#e88b5a', desc: '手数と素早さで攻める道', ms: [[5, 'bladeDance'], [10, 'phantomSlash'], [15, 'swiftStance']] },
      b: { name: '暗殺ルート', icon: '🗡️', color: '#8a7ad8', desc: '急所を狙う一撃必殺の道', ms: [[5, 'shadowPierce'], [10, 'assassinate'], [15, 'nightFall']] },
      c: { name: '奇襲ルート', icon: '🌑', color: '#6a5ac0', desc: '先手を取って仕留める、短期決戦の道', ms: [[5, 'creepingShadow'], [10, 'sneakAttack'], [15, 'assassinFlash']] },
      d: { name: '会心連鎖ルート', icon: '⛓️', color: '#b898f0', desc: '会心を重ねて会心率を伸ばし、連撃で畳みかける道', ms: [[5, 'sharpenFocus'], [10, 'chainBlade'], [15, 'critStorm']] },
      e: { name: '影の回避ルート', icon: '👥', color: '#8a78c8', desc: '攻撃をかわしながら、残像の連舞で削る道', ms: [[5, 'shadowDodge'], [10, 'afterimageSlash'], [15, 'phantomDance']] },
      f: { name: '毒の刃ルート', icon: '☠️', color: '#6ab060', desc: '毒を盛って、時間で削り殺す道', ms: [[5, 'poisonCoat'], [10, 'venomSlash'], [15, 'deathVenom']] } },
    warrior: { at: 10,
      a: { name: '千刃ルート', icon: '🌪️', color: '#e85a5a', desc: '無数の刃で圧倒する道', ms: [[5, 'mirageStance'], [10, 'thousandCuts'], [15, 'nightParade']] },
      b: { name: '変幻ルート', icon: '🎭', color: '#c9487a', desc: '幻惑の連刃と降臨で戦う道', ms: [[5, 'mirageStance'], [12, 'mirageBlade'], [20, 'phantomAdvent']] },
      c: { name: '影渡りルート', icon: '👤', color: '#7a4a9a', desc: '影に紛れて会心で畳みかける道', ms: [[5, 'shadowWalk'], [12, 'ambushStance'], [20, 'absoluteShade']] },
      d: { name: '神速連鎖ルート', icon: '⚡', color: '#d0b0ff', desc: '神速の会心連鎖から、千刃で切り刻む道', ms: [[5, 'swiftChainStance'], [12, 'assassinFlurry'], [20, 'shadowThousand']] },
      e: { name: '無影ルート', icon: '🌫️', color: '#9a88d8', desc: '影に溶けて避け続け、虚空の刃で貫く道', ms: [[5, 'voidStance'], [12, 'shadowClone'], [20, 'voidBlade']] },
      f: { name: '麻痺毒ルート', icon: '🕸️', color: '#c8b840', desc: '痺れ毒で敵の動きを封じ、終撃で仕留める道', ms: [[5, 'numbingVenom'], [12, 'paralysisSlash'], [20, 'shadowBind']] } }
  }
};

ROUTE_DEFS.dain = {
  sword: { at: 15,
    a: { name: '防壁ルート', icon: '🧱', color: '#7fa8c9', desc: '鉄壁とバリアで耐え抜く道', ms: [[5, 'ironWall'], [8, 'counterSmash'], [11, 'bulwark'], [15, 'earthBreaker']] },
    b: { name: '捨て身ルート', icon: '🩸', color: '#d0605a', desc: 'HPを払って火力に変える、背水の道', ms: [[5, 'sacrificeStrike'], [10, 'bloodOath'], [15, 'lastStandHammer']] },
    c: { name: '不屈ルート', icon: '🔥', color: '#d8a04a', desc: '受けるほど強くなる、耐え抜いて返す道', ms: [[5, 'counterStance'], [10, 'steelSpirit'], [15, 'unyieldingHammer']] },
    d: { name: '砕甲ルート', icon: '⛏️', color: '#c98a4a', desc: '敵の防御を砕いて叩き込む道', ms: [[5, 'armorBreakStance'], [10, 'crushArmor'], [15, 'castleSmasher']] },
    e: { name: '鉄誓ルート', icon: '🔰', color: '#8fb0d8', desc: '鉄の誓いで固め、盾打ちと大槌で返す道', ms: [[5, 'ironPledge'], [10, 'shieldRipple'], [15, 'bastionBreaker']] },
    f: { name: '反撃ルート', icon: '⚔️', color: '#d0884a', desc: '受けるたび反撃し、防御を力に変える道', ms: [[5, 'counterShield'], [10, 'riposteFlurry'], [15, 'retaliationHammer']] } },
  warrior: { at: 10,
    a: { name: '不落ルート', icon: '🏯', color: '#6f8fa8', desc: '鉄壁の守りと再生で立ち続ける道', ms: [[5, 'titanGuard'], [10, 'bastion'], [15, 'unbreakable']] },
    b: { name: '殉教ルート', icon: '🩸', color: '#c9484a', desc: '血を捧げて超火力を得る道', ms: [[5, 'bloodArmor'], [12, 'martyrBlow'], [20, 'martyrGod']] },
    c: { name: '巨人ルート', icon: '🗿', color: '#b87a5a', desc: '防御を力に変え、受けるほど膨れ上がる道', ms: [[5, 'unyieldingWill'], [12, 'steelGiant'], [20, 'unyieldingGiant']] },
    d: { name: '破城ルート', icon: '🏰', color: '#b8683a', desc: '防御を貫く城壊しの一撃で決める道', ms: [[5, 'siegeStance'], [12, 'siegeHammer'], [20, 'skyCollapse']] },
    e: { name: '反転ルート', icon: '♻️', color: '#7a98c8', desc: '鋼の覚悟から、反転の連撃と絶対防壁へ', ms: [[5, 'steelResolve'], [12, 'reverseHammer'], [20, 'absoluteRampart']] },
    f: { name: '不壊ルート', icon: '🏯', color: '#8a9ab8', desc: '不壊の守りで反撃し続ける、守護巨神の道', ms: [[5, 'indestructibleVow'], [12, 'fortressRetort'], [20, 'eternalGuardian']] } },
};
ROUTE_DEFS.rio = {
  sword: { at: 15,
    a: { name: '連射ルート', icon: '🌀', color: '#7fcf86', desc: '手数と速さで攻める道', ms: [[5, 'rapidFire'], [8, 'rainArrows'], [11, 'hawkEye']] },
    b: { name: '狙撃ルート', icon: '🎯', color: '#6fb0d8', desc: '急所を狙う一撃の道', ms: [[5, 'piercingShot'], [10, 'sniperShot'], [15, 'windArrow']] },
    c: { name: '狩猟ルート', icon: '🏹', color: '#3f8f5a', desc: '矢を当てて印を溜め、大技で仕留める道', ms: [[5, 'tailwindMark'], [10, 'huntSignal'], [15, 'finishingArrow']] },
    d: { name: '弱点射抜きルート', icon: '🎯', color: '#7ad0a0', desc: '敵の弱った所を見抜いて射抜く道', ms: [[5, 'aimWeak'], [10, 'vitalArrow'], [15, 'piercingTruth']] },
    e: { name: '初撃狙撃ルート', icon: '🌿', color: '#5aa070', desc: '潜んで、最初の一射で決める道', ms: [[5, 'hideStance'], [10, 'preemptArrow'], [15, 'sureFirst']] },
    f: { name: '矢の切り替えルート', icon: '🌈', color: '#c8b050', desc: '火・氷・雷の矢を切り替えて戦う道', ms: [[5, 'elementalArrows'], [10, 'tricolorVolley'], [15, 'rainbowBow']] } },
  warrior: { at: 10,
    a: { name: '掃射ルート', icon: '🌧️', color: '#4fa86a', desc: '無数の矢で圧倒する道', ms: [[5, 'predatorStance'], [10, 'barrage'], [15, 'stormOfArrows']] },
    b: { name: '神弓ルート', icon: '🌠', color: '#7a9ff5', desc: '幻影の連射と降臨で戦う道', ms: [[5, 'predatorStance'], [12, 'phantomVolley'], [20, 'archerAdvent']] } ,
    c: { name: '狩猟ルート', icon: '🏹', color: '#3f8f5a', desc: '矢を当てて印を溜め、大技で仕留める道', ms: [[5, 'preyTracking'], [12, 'huntKingOath'], [20, 'curtainArrow']] },
    d: { name: '弱点殲滅ルート', icon: '🏹', color: '#6ab888', desc: '弱った敵を処刑する道', ms: [[5, 'hunterEye'], [12, 'executionArrow'], [20, 'judgmentShot']] },
    e: { name: '初撃必殺ルート', icon: '🌲', color: '#4a8a60', desc: '伏兵として、一矢で必殺する道', ms: [[5, 'huntAmbushStance'], [12, 'surpriseShot'], [20, 'oneShotKill']] },
    f: { name: '属性矢の極みルート', icon: '🌠', color: '#d0c060', desc: '三属性を極めて虹の矢を放つ道', ms: [[5, 'triElementStance'], [12, 'tricolorStorm'], [20, 'rainbowFinale']] } }
};
(function applyRoutes() {
  for (const cid of Object.keys(ROUTE_DEFS)) {
    const out = [];
    for (const t of CHAR_TREES[cid]) {
      const d = ROUTE_DEFS[cid][t.id];
      if (!d) { out.push(t); continue; }
      const at = d.at, second = !!t.stage2When;           // 第2ツリーは、元の第2・第3段階の条件を各ルートが引き継ぐ
      const common = Object.assign({}, t, { maxSp: at, milestones: t.milestones.filter(m => m.sp <= at) });
      delete common.stage2When; delete common.stage3When; delete common.stage2Desc; delete common.stage3Desc;
      const rkeys = ['a', 'b', 'c', 'd', 'e', 'f'].filter(k => d[k] && d[k].ms);   // ルートは2〜6つ（a〜f）
      common.desc = t.desc + `（${at}SPまでが共通。以降は${rkeys.length}つのルートから1つを選ぶ）`;
      out.push(common);
      for (const k of rkeys) {
        const r = d[k], rid = t.id + '_' + k, oids = rkeys.filter(x => x !== k).map(x => t.id + '_' + x);
        const tr = {
          id: rid, base: t.id, route: k, at, name: `${t.name}：${r.name}`, icon: r.icon, color: r.color, maxSp: 30 - at,
          desc: r.desc,
          milestones: r.ms.map(([sp, id]) => ({ sp, id, name: SK[id].name, desc: SK[id].desc })),
          unlockWhen: (p) => { const s = getCharSkillPts(p, cid); return (s[t.id] || 0) >= at && !oids.some(o => s[o] > 0) && (!second || !t.stage2When || t.stage2When(p)); },
          lockNote: (p) => {
            const s = getCharSkillPts(p, cid);
            if ((s[t.id] || 0) < at) return `${t.name}の共通部分を${at}SPまで進めると選べます`;
            if (oids.some(o => s[o] > 0)) return '別のルートを選んでいるため、このルートは取れません（リセットで選び直せます）';
            return t.stage2Desc ? t.stage2Desc.replace(/で第2段階.*$/, 'で解放') : '条件を満たすと解放されます';
          }
        };
        if (second) { tr.stage2When = (p) => !!(p && p.ending); tr.stage2Desc = '本編クリアで後半（SP11〜）解放'; }
        out.push(tr);
      }
    }
    CHAR_TREES[cid] = out;
  }
})();

function getCharTrees(charId) {
  const cid = (charId && CHAR_TREES[charId]) ? charId : 'stella';
  return CHAR_TREES[cid];
}

// チュートリアル（step 41 / step 5）で習得・装備する対象（現キャラの主ツリーの最初の3SPスキル）をデータから引く
function getCharTutorialTarget(charId) {
  const cid = (charId && CHAR_TREES[charId]) ? charId : 'ruby';
  const mainTree = CHAR_TREES[cid][0];
  const ms = mainTree.milestones.find(m => m.id && m.sp <= 3) || mainTree.milestones.find(m => m.id);
  const sk = ms && SK[ms.id];
  const meta = CHAR_CLASS_META[cid] || CHAR_CLASS_META.stella;
  return {
    charId: cid,
    treeId: mainTree.id,
    treeName: mainTree.name,
    skillId: ms ? ms.id : 'strike',
    skillName: sk ? sk.name : (ms ? ms.name : '強撃'),
    spReq: ms ? ms.sp : 3,
    hint: meta.tutHint || ''
  };
}
