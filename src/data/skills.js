const SK = {
  strike: { id: 'strike', name: '強撃',     mp: 6,  ct: 2, type: 'atk',  hits: 1, mult: 2.0, desc: '2倍のダメージを与える' },
  heal:   { id: 'heal',   name: 'ヒール',   mp: 10, ct: 3, type: 'heal', pct: 0.35,           desc: '最大HPの35%を回復する' },
  guard:  { id: 'guard',  name: '鉄壁',     mp: 8,  ct: 4, type: 'buff', turns: 3,            desc: '3回の被攻撃のあいだ防御力2倍' },
  multi:  { id: 'multi',  name: '連続斬り', mp: 14, ct: 3, type: 'atk',  hits: 3, mult: 0.8, desc: '0.8倍の斬撃を3回放つ' },
  ult:    { id: 'ult',    name: '必殺剣',   mp: 26, ct: 5, type: 'atk',  hits: 1, mult: 4.0, desc: '4倍の渾身の一撃' },
  // 魔法枠スキル
  fireball:  { id: 'fireball',  name: 'ファイアボール', mp: 8, ct: 2, type: 'atk',  hits: 1, mult: 2.0, desc: '炎の魔力で2倍のダメージ' },
  magicshield: { id: 'magicshield', name: 'マジックシールド', mp: 10, ct: 5, type: 'buff', turns: 5, desc: '5ターン防御力1.5倍' },
  thunder:   { id: 'thunder',   name: 'サンダー',       mp: 14, ct: 3, type: 'atk',  hits: 2, mult: 1.2, desc: '雷撃を2回放つ（各1.2倍）' },
  meteor:    { id: 'meteor',    name: 'メテオ',          mp: 30, ct: 6, type: 'atk',  hits: 1, mult: 5.0, desc: '5倍の超高威力魔法攻撃' },
  // 生命枠スキル
  regen:     { id: 'regen',     name: 'リジェネ',       mp: 8,  ct: 4, type: 'heal', pct: 0.15, desc: '毎ターン最大HPの15%を回復（3ターン）', regen: 3 },
  barrier:   { id: 'barrier',   name: 'バリア',         mp: 12, ct: 5, type: 'buff', turns: 3, desc: 'ダメージを3回無効化するバリアを張る', barrier: 3 },
  fullheal:  { id: 'fullheal',  name: 'フルヒール',     mp: 24, ct: 6, type: 'heal', pct: 0.7,  desc: '最大HPの70%を回復する' },
  // 進化枠（戦士）スキル
  berserk:   { id: 'berserk',   name: 'バーサーク',     mp: 20, ct: 6, type: 'buff', turns: 4, desc: '4ターン攻撃力3倍・防御力半減', berserk: true },
  // 進化枠（魔術師）スキル
  blizzard:  { id: 'blizzard',  name: 'ブリザード',     mp: 22, ct: 5, type: 'atk',  hits: 1, mult: 4.5, desc: '4.5倍の氷結魔法で敵を凍らせる' },
  // 進化枠（詠唱）スキル
  resurrection: { id: 'resurrection', name: 'リザレクション', mp: 40, ct: 8, type: 'heal', pct: 1.0, desc: '全回復＋次の致死ダメージを1で耐える', revive: true },
  // 進化枠（英雄）スキル
  heroic:    { id: 'heroic',    name: '英雄の奇跡',     mp: 50, ct: 7, type: 'atk',  hits: 3, mult: 3.0, allMult: 2, desc: '全ステータス2倍で3回攻撃（各3倍）' },
  // 進化枠 第2段階（SP15〜20）スキル
  shura:      { id: 'shura',      name: '修羅の構え',     mp: 32, ct: 7, type: 'buff', turns: 4, shura: true,  desc: '4ターン攻撃力4倍・被ダメ1.2倍' },
  hagun:      { id: 'hagun',      name: '破軍の剣',       mp: 60, ct: 8, type: 'atk',  hits: 1, mult: 12.0,  desc: '12倍の渾身の一撃' },
  iceAge:     { id: 'iceAge',     name: 'アイスエイジ',   mp: 36, ct: 6, type: 'atk',  hits: 1, mult: 6.0, freeze: true, desc: '6倍の氷結魔法で敵を凍らせる' },
  cosmicNova: { id: 'cosmicNova', name: 'コズミックノヴァ', mp: 65, ct: 9, type: 'atk', hits: 1, mult: 14.0, desc: '14倍の星辰爆発魔法' },
  holyLight:  { id: 'holyLight',  name: 'ホーリーライト', mp: 35, ct: 6, type: 'heal', pct: 1.0, defTurns: 3, desc: '最大HP全回復＋3ターン防御1.5倍' },
  requiem:    { id: 'requiem',    name: 'レクイエム',     mp: 50, ct: 9, type: 'heal', pct: 1.0, mpFull: true, desc: 'HP・MPを全回復する' },
  heroAwaken: { id: 'heroAwaken', name: '英雄の覚醒',     mp: 45, ct: 8, type: 'buff', turns: 5, awaken: true, desc: '5ターン全ステータス2.5倍' },
  starSword:  { id: 'starSword',  name: '星剣の極意',     mp: 70, ct: 9, type: 'atk',  hits: 5, mult: 3.0,   desc: '5回攻撃（各3倍）' },
  // 拡張（SP23〜30）スキル
  flameSlash:     { id: 'flameSlash',     name: '烈火斬',               mp: 20, ct: 4, type: 'atk',  hits: 2, mult: 1.6, desc: '炎の斬撃を2回放つ（各1.6倍）' },
  warGod:         { id: 'warGod',         name: '鬼神の構え',           mp: 22, ct: 6, type: 'buff', turns: 4,            desc: '4ターン攻撃力1.8倍（防御は下がらない）' },
  skySlash:       { id: 'skySlash',       name: '天翔斬',               mp: 40, ct: 7, type: 'atk',  hits: 1, mult: 7.0, desc: '7倍の秘剣の一撃' },
  blaze:          { id: 'blaze',          name: 'ブレイズ',             mp: 18, ct: 3, type: 'atk',  hits: 1, mult: 2.6, desc: '業火で2.6倍のダメージ' },
  lightningStorm: { id: 'lightningStorm', name: 'ライトニングストーム', mp: 34, ct: 5, type: 'atk',  hits: 4, mult: 1.0, desc: '雷撃を4回放つ（各1.0倍）' },
  ultima:         { id: 'ultima',         name: 'アルテマ',             mp: 55, ct: 8, type: 'atk',  hits: 1, mult: 9.0, desc: '9倍の究極魔法攻撃' },
  highRegen:      { id: 'highRegen',      name: 'ハイリジェネ',         mp: 14, ct: 4, type: 'heal', pct: 0.25,           desc: '毎ターン最大HPの25%回復（3ターン）', regen: 3 },
  holyBarrier:    { id: 'holyBarrier',    name: 'ホーリーバリア',       mp: 18, ct: 6, type: 'buff', turns: 5,            desc: 'ダメージを5回無効化するバリアを張り、5ターン攻撃力1.35倍', barrier: 5, gen: { turns: 5, atkMult: 1.35 } },
  saintPrayer:    { id: 'saintPrayer',    name: '聖女の祈り',           mp: 45, ct: 8, type: 'heal', pct: 1.0,            desc: '最大HPを全回復する' },
  // 進化枠 第3段階（本編クリア後解放）
  tenma:          { id: 'tenma',          name: '天魔滅殺斬',           mp: 80, ct: 8, type: 'atk',  hits: 1, mult: 18.0, desc: '18倍の極限の一撃' },
  kishin:         { id: 'kishin',         name: '鬼神降臨',             mp: 65, ct: 8, type: 'buff', turns: 5, kishin: true, desc: '5ターン攻撃力5倍・被ダメ1.1倍' },
  zeroAbs:        { id: 'zeroAbs',        name: '絶対零度',             mp: 70, ct: 7, type: 'atk',  hits: 1, mult: 9.0, freeze: 2, desc: '9倍の氷結魔法で敵を2ターン凍らせる' },
  meteorNova:     { id: 'meteorNova',     name: 'メテオノヴァ',         mp: 90, ct: 9, type: 'atk',  hits: 1, mult: 22.0, desc: '22倍の究極星辰魔法' },
  goddess:        { id: 'goddess',        name: '女神の奇跡',           mp: 65, ct: 7, type: 'heal', pct: 1.0, mpFull: true, defTurns: 4, defMult: 2.0, desc: 'HP・MP全回復＋4ターン防御2倍' },
  eternal:        { id: 'eternal',        name: '永劫の祈り',           mp: 75, ct: 9, type: 'heal', pct: 1.0, regen: 5, regenPct: 0.35, barrier: 3, desc: 'HP全回復＋5ターン35%再生＋3回バリア' },
  heroAdvent:     { id: 'heroAdvent',     name: '勇者の光臨',           mp: 70, ct: 8, type: 'buff', turns: 6, advent: true, desc: '6ターン全ステータス3.5倍' },
  skyStar:        { id: 'skyStar',        name: '蒼穹星剣',             mp: 85, ct: 8, type: 'atk',  hits: 6, mult: 4.0, desc: '6回攻撃（各4倍）' },
  genesisRay:     { id: 'genesisRay',     name: '創世の光',             mp: 95, ct: 9, type: 'atk',  hits: 1, mult: 24.0, desc: '24倍の創世の一閃' },
  // R1a 追加スキル（非ヒーラー自己回復・クロエ初期スキル）
  firstAid:       { id: 'firstAid',       name: '応急手当',             mp: 12, ct: 5, type: 'heal', pct: 0.20, desc: '最大HPの20%を回復する' },
  doubleStab:     { id: 'doubleStab',     name: 'ダブルスタブ',         mp: 7,  ct: 2, type: 'atk',  hits: 2, mult: 1.1, desc: '1.1倍の素早い2回攻撃' },
  // R1b 追加スキル（キャラ専用: クロエ15・ステラ1・ルビィ4・シリア7）
  shadowStep: { id: 'shadowStep', name: '影走り', mp: 8, ct: 4, type: 'buff', turns: 3, gen: { turns: 3, defMult: 2 }, desc: '3ターン防御力2倍' },
  rush: { id: 'rush', name: 'ラッシュ', mp: 15, ct: 3, type: 'atk', hits: 4, mult: 0.7, desc: '0.7倍の連撃を4回放つ' },
  bladeDance: { id: 'bladeDance', name: '連刃乱舞', mp: 28, ct: 5, type: 'atk', hits: 6, mult: 0.7, desc: '0.7倍の連撃を6回放つ' },
  phantomSlash: { id: 'phantomSlash', name: '幻影斬', mp: 20, ct: 4, type: 'atk', hits: 3, mult: 1.2, desc: '幻影の斬撃を3回放つ（各1.2倍）' },
  swiftStance: { id: 'swiftStance', name: '疾風の構え', mp: 22, ct: 6, type: 'buff', turns: 4, gen: { turns: 4, atkMult: 1.8 }, desc: '4ターン攻撃力1.8倍' },
  shadowPierce: { id: 'shadowPierce', name: '影縫い', mp: 40, ct: 7, type: 'atk', hits: 1, mult: 7.0, desc: '7倍の影縫いの一撃' },
  frenzyEdge: { id: 'frenzyEdge', name: '狂乱の刃', mp: 20, ct: 6, type: 'buff', turns: 4, gen: { turns: 4, atkMult: 3, defMult: 0.5 }, desc: '4ターン攻撃力3倍・防御力半減' },
  mirageStance: { id: 'mirageStance', name: '幻惑の構え', mp: 32, ct: 7, type: 'buff', turns: 4, gen: { turns: 4, atkMult: 4, takenMult: 1.2 }, desc: '4ターン攻撃力4倍・被ダメ1.2倍' },
  thousandCuts: { id: 'thousandCuts', name: '千刃', mp: 60, ct: 8, type: 'atk', hits: 8, mult: 1.5, desc: '1.5倍の千の刃を8回放つ' },
  nightParade: { id: 'nightParade', name: '百鬼夜行', mp: 80, ct: 8, type: 'atk', hits: 12, mult: 1.5, desc: '1.5倍の百鬼夜行を12回放つ' },
  phantomAdvent: { id: 'phantomAdvent', name: '怪盗降臨', mp: 65, ct: 8, type: 'buff', turns: 5, gen: { turns: 5, atkMult: 5, takenMult: 1.1 }, desc: '5ターン攻撃力5倍・被ダメ1.1倍' },
  grandHeist: { id: 'grandHeist', name: '大怪盗の妙技', mp: 50, ct: 7, type: 'atk', hits: 6, mult: 1.5, desc: '1.5倍の妙技を6回放つ' },
  trumpCard: { id: 'trumpCard', name: '切り札', mp: 70, ct: 9, type: 'atk', hits: 10, mult: 1.5, desc: '1.5倍の切り札を10回放つ' },
  thousandMask: { id: 'thousandMask', name: '千変万化', mp: 85, ct: 8, type: 'atk', hits: 8, mult: 3.0, desc: '8回攻撃（各3倍）' },
  nightSky: { id: 'nightSky', name: '夜天の大強盗', mp: 95, ct: 9, type: 'atk', hits: 12, mult: 2.0, desc: '12回攻撃（各2倍）' },
  swordGod: { id: 'swordGod', name: '剣神の一閃', mp: 95, ct: 9, type: 'atk', hits: 1, mult: 24.0, desc: '24倍の剣神の一閃' },
  arcaneMiracle: { id: 'arcaneMiracle', name: '大魔導の奇跡', mp: 50, ct: 7, type: 'atk', hits: 3, mult: 3.0, desc: '3回攻撃（各3倍）の大魔法' },
  starDust: { id: 'starDust', name: '星屑の極意', mp: 70, ct: 9, type: 'atk', hits: 5, mult: 3.0, desc: '5回攻撃（各3倍）の星屑魔法' },
  skyMeteorite: { id: 'skyMeteorite', name: '蒼穹の流星群', mp: 85, ct: 8, type: 'atk', hits: 6, mult: 4.0, desc: '6回攻撃（各4倍）の流星魔法' },
  endMagic: { id: 'endMagic', name: '終焉の大魔法', mp: 95, ct: 9, type: 'atk', hits: 1, mult: 24.0, desc: '24倍の終焉の大魔法' },
  holyBolt: { id: 'holyBolt', name: '聖光弾', mp: 10, ct: 3, type: 'atk', hits: 1, mult: 2.2, desc: '聖なる光弾で2.2倍のダメージ' },
  judgment: { id: 'judgment', name: '聖裁', mp: 18, ct: 3, type: 'atk', hits: 2, mult: 1.8, desc: '聖なる裁きを2回放つ（各1.8倍）' },
  holyNova: { id: 'holyNova', name: '聖なる爆光', mp: 30, ct: 5, type: 'atk', hits: 1, mult: 6.5, desc: '6.5倍の聖なる爆光' },
  divineWrath: { id: 'divineWrath', name: '神罰', mp: 55, ct: 7, type: 'atk', hits: 1, mult: 12.0, desc: '12倍の神罰の一撃' },
  angelMiracle: { id: 'angelMiracle', name: '天使の奇跡', mp: 50, ct: 7, type: 'atk', hits: 3, mult: 3.0, desc: '3回攻撃（各3倍）の聖なる光' },
  celestialLance: { id: 'celestialLance', name: '聖槍の極意', mp: 70, ct: 9, type: 'atk', hits: 5, mult: 3.0, desc: '5回攻撃（各3倍）の聖槍' },
  heavenStars: { id: 'heavenStars', name: '蒼穹の聖星', mp: 85, ct: 8, type: 'atk', hits: 6, mult: 4.0, desc: '6回攻撃（各4倍）の聖星' },
  // ルート式で追加（各ツリーの分岐先「もう一方のルート」専用）
  shuraSlash: { id: 'shuraSlash', name: '修羅連斬', mp: 55, ct: 7, type: 'atk', hits: 4, mult: 3.0, desc: '修羅の連斬を4回放つ（各3倍）' },
  thunderGod: { id: 'thunderGod', name: '雷神の怒り', mp: 50, ct: 8, type: 'atk', hits: 5, mult: 1.8, desc: '雷神の怒りを5回放つ（各1.8倍）' },
  holyBarrage: { id: 'holyBarrage', name: '聖光連弾', mp: 36, ct: 5, type: 'atk', hits: 4, mult: 1.6, desc: '聖なる光弾を4回放つ（各1.6倍）' },
  heavenLight: { id: 'heavenLight', name: '天光の裁き', mp: 60, ct: 8, type: 'atk', hits: 1, mult: 10.0, desc: '10倍の天光の一撃' },
  smite: { id: 'smite', name: '断罪', mp: 70, ct: 8, type: 'atk', hits: 3, mult: 4.0, desc: '断罪の光を3回放つ（各4倍）' },
  assassinate: { id: 'assassinate', name: '急所突き', mp: 32, ct: 6, type: 'atk', hits: 2, mult: 4.5, desc: '急所を突く一撃を2回放つ（各4.5倍）' },
  nightFall: { id: 'nightFall', name: '宵闇の一撃', mp: 60, ct: 8, type: 'atk', hits: 1, mult: 11.0, desc: '11倍の宵闇の一撃' },
  counterBlade: { id: 'counterBlade', name: '返し刃', mp: 40, ct: 6, type: 'atk', hits: 3, mult: 2.5, desc: '返し刃を3回放つ（各2.5倍）' },
  mirageBlade: { id: 'mirageBlade', name: '幻惑の連刃', mp: 55, ct: 7, type: 'atk', hits: 5, mult: 3.0, desc: '幻惑の刃を5回放つ（各3倍）' }
};
// M1: 男キャラ（ダイン=重戦士・リオ=弓使い）専用スキル
Object.assign(SK, {
  shieldBash: { id: 'shieldBash', name: '盾打ち', mp: 6, ct: 2, type: 'atk', hits: 1, mult: 1.8, desc: '1.8倍の盾打ちで攻撃する' },
  ironSmash: { id: 'ironSmash', name: '鉄槌', mp: 14, ct: 3, type: 'atk', hits: 1, mult: 3.0, desc: '3倍の鉄槌を振り下ろす' },
  ironWall: { id: 'ironWall', name: '鉄壁の陣', mp: 18, ct: 6, type: 'buff', turns: 4, gen: { turns: 4, defMult: 3 }, desc: '4ターン防御力3倍' },
  counterSmash: { id: 'counterSmash', name: '反撃の鉄槌', mp: 22, ct: 4, type: 'atk', hits: 2, mult: 2.0, desc: '反撃の鉄槌を2回放つ（各2倍）' },
  bulwark: { id: 'bulwark', name: '不動の盾', mp: 22, ct: 7, type: 'buff', turns: 4, barrier: 4, desc: 'ダメージを4回無効化するバリアを張る' },
  crushBlow: { id: 'crushBlow', name: '粉砕', mp: 28, ct: 5, type: 'atk', hits: 1, mult: 5.0, desc: '5倍の粉砕の一撃' },
  earthBreaker: { id: 'earthBreaker', name: '大地砕き', mp: 40, ct: 7, type: 'atk', hits: 1, mult: 7.5, desc: '7.5倍の大地砕きの一撃' },
  fortress: { id: 'fortress', name: '要塞の構え', mp: 20, ct: 6, type: 'buff', turns: 4, gen: { turns: 4, atkMult: 2, defMult: 2 }, desc: '4ターン攻撃力2倍・防御力2倍' },
  titanGuard: { id: 'titanGuard', name: '巨人の守り', mp: 28, ct: 7, type: 'buff', turns: 5, gen: { turns: 5, defMult: 4, takenMult: 0.8 }, desc: '5ターン防御力4倍・被ダメ0.8倍' },
  bastion: { id: 'bastion', name: '大要塞', mp: 36, ct: 8, type: 'buff', turns: 8, barrier: 8, desc: 'ダメージを8回無効化するバリアを張る' },
  unbreakable: { id: 'unbreakable', name: '不滅の盾', mp: 60, ct: 9, type: 'heal', pct: 0.6, regen: 5, regenPct: 0.2, barrier: 6, desc: 'HP60%回復＋5ターン20%再生＋6回バリア' },
  giantCrush: { id: 'giantCrush', name: '巨人の鉄槌', mp: 45, ct: 7, type: 'atk', hits: 1, mult: 12.0, desc: '12倍の巨人の一撃' },
  guardianAdvent: { id: 'guardianAdvent', name: '守護神降臨', mp: 65, ct: 8, type: 'buff', turns: 5, gen: { turns: 5, atkMult: 3, defMult: 5, takenMult: 0.8 }, desc: '5ターン攻撃力3倍・防御力5倍・被ダメ0.8倍' },
  guardianMiracle: { id: 'guardianMiracle', name: '守護の奇跡', mp: 45, ct: 7, type: 'atk', hits: 3, mult: 2.5, desc: '守護の奇跡を3回放つ（各2.5倍）' },
  shieldStorm: { id: 'shieldStorm', name: '盾星乱舞', mp: 70, ct: 9, type: 'atk', hits: 4, mult: 3.0, desc: '盾星の乱舞を4回放つ（各3倍）' },
  titanFall: { id: 'titanFall', name: '巨神の鉄槌', mp: 85, ct: 8, type: 'atk', hits: 6, mult: 2.5, desc: '6回攻撃（各2.5倍）' },
  guardianGod: { id: 'guardianGod', name: '守護神の一撃', mp: 95, ct: 9, type: 'atk', hits: 1, mult: 22.0, desc: '22倍の守護神の一撃' },
  aimShot: { id: 'aimShot', name: '狙い撃ち', mp: 6, ct: 2, type: 'atk', hits: 1, mult: 2.0, desc: '2倍の狙い撃ち' },
  windVeil: { id: 'windVeil', name: '風の帳', mp: 8, ct: 4, type: 'buff', turns: 3, gen: { turns: 3, takenMult: 0.7 }, desc: '3ターン被ダメ0.7倍' },
  tripleShot: { id: 'tripleShot', name: '三連射', mp: 14, ct: 3, type: 'atk', hits: 3, mult: 0.9, desc: '0.9倍の矢を3回放つ' },
  rapidFire: { id: 'rapidFire', name: '速射', mp: 22, ct: 4, type: 'atk', hits: 5, mult: 0.8, desc: '0.8倍の矢を5回放つ' },
  rainArrows: { id: 'rainArrows', name: '矢の雨', mp: 28, ct: 5, type: 'atk', hits: 4, mult: 1.3, desc: '矢の雨を4回放つ（各1.3倍）' },
  hawkEye: { id: 'hawkEye', name: '鷹の目', mp: 22, ct: 6, type: 'buff', turns: 4, gen: { turns: 4, atkMult: 1.8 }, desc: '4ターン攻撃力1.8倍' },
  piercingShot: { id: 'piercingShot', name: '貫通の矢', mp: 26, ct: 5, type: 'atk', hits: 2, mult: 3.0, desc: '貫通の矢を2回放つ（各3倍）' },
  sniperShot: { id: 'sniperShot', name: '狙撃', mp: 38, ct: 7, type: 'atk', hits: 1, mult: 8.0, desc: '8倍の狙撃の一撃' },
  windArrow: { id: 'windArrow', name: '天穹の一矢', mp: 60, ct: 8, type: 'atk', hits: 1, mult: 11.0, desc: '11倍の天穹の一矢' },
  huntersMark: { id: 'huntersMark', name: '狩人の印', mp: 20, ct: 6, type: 'buff', turns: 4, gen: { turns: 4, atkMult: 3, defMult: 0.5 }, desc: '4ターン攻撃力3倍・防御力半減' },
  predatorStance: { id: 'predatorStance', name: '狩人の構え', mp: 30, ct: 7, type: 'buff', turns: 4, gen: { turns: 4, atkMult: 3.5, takenMult: 1.2 }, desc: '4ターン攻撃力3.5倍・被ダメ1.2倍' },
  barrage: { id: 'barrage', name: '一斉掃射', mp: 60, ct: 8, type: 'atk', hits: 10, mult: 1.2, desc: '1.2倍の矢を10回放つ' },
  stormOfArrows: { id: 'stormOfArrows', name: '矢の嵐', mp: 80, ct: 8, type: 'atk', hits: 14, mult: 1.2, desc: '1.2倍の矢を14回放つ' },
  phantomVolley: { id: 'phantomVolley', name: '幻影の連射', mp: 55, ct: 7, type: 'atk', hits: 6, mult: 2.5, desc: '幻影の矢を6回放つ（各2.5倍）' },
  archerAdvent: { id: 'archerAdvent', name: '神射手降臨', mp: 65, ct: 8, type: 'buff', turns: 5, gen: { turns: 5, atkMult: 5, takenMult: 1.1 }, desc: '5ターン攻撃力5倍・被ダメ1.1倍' },
  arrowMiracle: { id: 'arrowMiracle', name: '矢の奇跡', mp: 50, ct: 7, type: 'atk', hits: 6, mult: 1.5, desc: '1.5倍の奇跡の矢を6回放つ' },
  meteorArrow: { id: 'meteorArrow', name: '流星の矢', mp: 70, ct: 9, type: 'atk', hits: 10, mult: 1.5, desc: '1.5倍の流星の矢を10回放つ' },
  starShower: { id: 'starShower', name: '星降る矢', mp: 85, ct: 8, type: 'atk', hits: 8, mult: 3.0, desc: '8回攻撃（各3倍）' },
  skyArrow: { id: 'skyArrow', name: '天穹の千矢', mp: 95, ct: 9, type: 'atk', hits: 12, mult: 2.0, desc: '12回攻撃（各2倍）' }
});
// ---- M2: ダインの新ルート（捨て身=HPを払って火力 / 不屈=受けるほど強くなる） ----
Object.assign(SK, {
  sacrificeStrike: { id: 'sacrificeStrike', name: '捨て身の一撃', mp: 16, ct: 4, type: 'atk', hits: 1, mult: 6.5, hpCost: 0.20, desc: 'HPの20%を払い、6.5倍の一撃を放つ' },
  bloodOath: { id: 'bloodOath', name: '血の誓い', mp: 12, ct: 6, type: 'buff', turns: 4, hpCost: 0.15, gen: { turns: 4, atkMult: 2.5 }, desc: 'HPの15%を払い、4ターン攻撃力2.5倍' },
  lastStandHammer: { id: 'lastStandHammer', name: '背水の槌', mp: 36, ct: 7, type: 'atk', hits: 1, mult: 4.0, lowHp: { base: 4, max: 12 }, desc: 'HPが低いほど強い一撃（4倍〜12倍）' },
  counterStance: { id: 'counterStance', name: '反撃の構え', mp: 16, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, stackAtk: { per: 0.15, max: 8 } }, desc: '5ターン、攻撃を受けるたび攻撃力+15%（最大8回）' },
  steelSpirit: { id: 'steelSpirit', name: '鋼の闘気', mp: 18, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, defToAtk: 0.5 }, desc: '5ターン、防御力の50%を攻撃力に加算' },
  unyieldingHammer: { id: 'unyieldingHammer', name: '不屈の槌', mp: 40, ct: 7, type: 'atk', hits: 1, mult: 6.0, stackMult: { base: 6, per: 1 }, desc: '6倍の一撃。攻撃を受けた層1つにつき+1倍（最大14倍・層は使い切る）' },
  // ---- ダイン 追加ルート（D1）: 砕甲／鉄誓／再生（盾技側）・破城／反転／不朽（守護側）。ignoreDef＝敵の防御を無視する割合（ボスには半減） ----
  armorBreakStance: { id: 'armorBreakStance', name: '破甲の構え', mp: 16, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, atkMult: 1.5, ignoreDef: 0.3 }, desc: '5ターン攻撃力1.5倍・敵の防御を30%無視' },
  crushArmor: { id: 'crushArmor', name: '砕きの一撃', mp: 22, ct: 4, type: 'atk', hits: 1, mult: 5.5, ignoreDef: 0.5, desc: '敵の防御を50%無視する5.5倍の一撃' },
  castleSmasher: { id: 'castleSmasher', name: '城砕きの鉄槌', mp: 38, ct: 7, type: 'atk', hits: 1, mult: 9.0, ignoreDef: 0.6, desc: '敵の防御を60%無視する9倍の一撃' },
  ironPledge: { id: 'ironPledge', name: '鉄の誓い', mp: 16, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, defMult: 2.5, takenMult: 0.85 }, desc: '5ターン防御力2.5倍・被ダメ0.85倍' },
  shieldRipple: { id: 'shieldRipple', name: '盾打ち連撃', mp: 24, ct: 4, type: 'atk', hits: 3, mult: 1.8, desc: '盾打ちを3回放つ（各1.8倍）' },
  bastionBreaker: { id: 'bastionBreaker', name: '守護の大槌', mp: 40, ct: 7, type: 'atk', hits: 1, mult: 8.5, desc: '8.5倍の大槌の一撃' },
  counterShield: { id: 'counterShield', name: '反撃の盾', mp: 18, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, takenMult: 0.85, counterDef: 0.8 }, desc: '5ターン被ダメ0.85倍。攻撃を受けるたび防御力の80%の反撃' },
  riposteFlurry: { id: 'riposteFlurry', name: '返し刃の連打', mp: 24, ct: 4, type: 'atk', hits: 2, mult: 2.4, defAdd: 0.5, desc: '2回攻撃（各2.4倍）。防御力の50%を攻撃力に加算' },
  retaliationHammer: { id: 'retaliationHammer', name: '報復の大槌', mp: 40, ct: 7, type: 'atk', hits: 1, mult: 8.0, defAdd: 1.0, desc: '8倍の一撃。防御力の100%を攻撃力に加算' },
  indestructibleVow: { id: 'indestructibleVow', name: '不壊の誓い', mp: 30, ct: 7, type: 'buff', turns: 5, barrier: 5, gen: { turns: 5, defMult: 4 }, desc: '5ターン防御力4倍＋ダメージを5回無効化するバリア' },
  fortressRetort: { id: 'fortressRetort', name: '要塞反撃', mp: 38, ct: 7, type: 'buff', turns: 6, gen: { turns: 6, takenMult: 0.7, counterDef: 1.2 }, desc: '6ターン被ダメ0.7倍。攻撃を受けるたび防御力の120%の反撃' },
  eternalGuardian: { id: 'eternalGuardian', name: '永劫の守護巨神', mp: 66, ct: 9, type: 'atk', hits: 1, mult: 14.0, defAdd: 1.5, desc: '14倍の巨神の一撃。防御力の150%を攻撃力に加算' },
  // ---- ステラ 追加ルート（D2）: 連剣・重ね構え・剣気／剛連・剛重ね・剣神 ----
  swordAuraCycle: { id: 'swordAuraCycle', name: '剣気循環', mp: 18, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, hitsAdd: 1 }, desc: '5ターン、攻撃スキルの回数+1' },
  midnightSlash: { id: 'midnightSlash', name: '乱れ斬り', mp: 26, ct: 4, type: 'atk', hits: 4, mult: 1.4, desc: '乱れ斬りを4回放つ（各1.4倍）' },
  thousandBlades: { id: 'thousandBlades', name: '千剣の舞', mp: 40, ct: 7, type: 'atk', hits: 8, mult: 1.1, desc: '千剣の舞を8回放つ（各1.1倍）' },
  stackStance: { id: 'stackStance', name: '重ね構え', mp: 16, ct: 4, type: 'buff', turns: 5, gen: { turns: 5, atkMult: 1.25, recast: { per: 0.25, max: 4 } }, desc: '5ターン攻撃力1.25倍。効果中に撃ち直すと攻撃+25%ずつ重なる（最大4回）' },
  swordChain: { id: 'swordChain', name: '剣気の連鎖', mp: 22, ct: 4, type: 'buff', turns: 5, gen: { turns: 5, atkMult: 1.3, recast: { per: 0, taken: 0.05, max: 6 } }, desc: '5ターン攻撃力1.3倍。効果中に撃ち直すたび被ダメ-5%（最大6回）' },
  swordSaint: { id: 'swordSaint', name: '剣聖の極み', mp: 40, ct: 7, type: 'atk', hits: 1, mult: 2.5, recastMult: { per: 2.5, max: 10 }, desc: '重なり数×2.5倍の一撃（最大10倍・重なりは使い切る）' },
  auraAwaken: { id: 'auraAwaken', name: '剣気の目覚め', mp: 16, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, stackAtk: { per: 0.12, max: 8, on: 'cast' } }, desc: '5ターン、攻撃スキルを使うたび攻撃力+12%（最大8回）' },
  auraSlash: { id: 'auraSlash', name: '剣気斬', mp: 24, ct: 4, type: 'atk', hits: 1, mult: 3.0, stackMult: { base: 3, per: 0.8 }, desc: '3倍の一撃。剣気の層1つにつき+0.8倍（層は使い切る）' },
  swordAuraBurst: { id: 'swordAuraBurst', name: '剣気解放', mp: 40, ct: 7, type: 'atk', hits: 1, mult: 6.0, stackMult: { base: 6, per: 1.0 }, desc: '6倍の一撃。剣気の層1つにつき+1倍（層は使い切る）' },
  assaultStance: { id: 'assaultStance', name: '連撃の構え', mp: 26, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, atkMult: 1.8, hitsAdd: 2 }, desc: '5ターン攻撃力1.8倍・攻撃スキルの回数+2' },
  shuraFlurry: { id: 'shuraFlurry', name: '修羅連斬', mp: 40, ct: 6, type: 'atk', hits: 5, mult: 2.2, desc: '修羅連斬を5回放つ（各2.2倍）' },
  manySwords: { id: 'manySwords', name: '万剣修羅', mp: 64, ct: 9, type: 'atk', hits: 10, mult: 1.6, desc: '万剣修羅を10回放つ（各1.6倍）' },
  mightStance: { id: 'mightStance', name: '剛力の構え', mp: 24, ct: 5, type: 'buff', turns: 5, gen: { turns: 5, atkMult: 1.4, recast: { per: 0.4, max: 3 } }, desc: '5ターン攻撃力1.4倍。効果中に撃ち直すと攻撃+40%ずつ重なる（最大3回）' },
  mightRoar: { id: 'mightRoar', name: '剛重ねの咆哮', mp: 38, ct: 5, type: 'buff', turns: 6, gen: { turns: 6, atkMult: 2.5, recast: { per: 0, hits: 1, max: 4 } }, desc: '6ターン攻撃力2.5倍。効果中に撃ち直すたび攻撃スキルの回数+1（最大4回）' },
  warGodPeak: { id: 'warGodPeak', name: '戦神の極み', mp: 66, ct: 9, type: 'atk', hits: 1, mult: 4.0, recastMult: { per: 4, max: 16 }, desc: '重なり数×4倍の一撃（最大16倍・重なりは使い切る）' },
  swordGodAura: { id: 'swordGodAura', name: '剣神の気', mp: 26, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, stackAtk: { per: 0.18, max: 10, on: 'cast' } }, desc: '5ターン、攻撃スキルを使うたび攻撃力+18%（最大10回）' },
  swordGodSlash: { id: 'swordGodSlash', name: '剣神斬', mp: 42, ct: 6, type: 'atk', hits: 1, mult: 5.0, stackMult: { base: 5, per: 1.2 }, desc: '5倍の一撃。剣気の層1つにつき+1.2倍（層は使い切る）' },
  heavenSwordBurst: { id: 'heavenSwordBurst', name: '天剣解放', mp: 66, ct: 9, type: 'atk', hits: 1, mult: 9.0, stackMult: { base: 9, per: 1.1 }, desc: '9倍の一撃。剣気の層1つにつき+1.1倍（層は使い切る）' },
  // ---- クロエ 追加ルート（D2）: 会心連鎖・影の回避・毒の刃／神速連鎖・無影・麻痺毒 ----
  sharpenFocus: { id: 'sharpenFocus', name: '研ぎ澄まし', mp: 16, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, critChain: { per: 0.15, max: 4 } }, desc: '5ターン、会心するたび次の会心率+15%（最大+60%。外れると戻る）' },
  chainBlade: { id: 'chainBlade', name: '連鎖の刃', mp: 22, ct: 3, type: 'atk', hits: 4, mult: 1.4, desc: '連鎖の刃を4回放つ（各1.4倍）' },
  critStorm: { id: 'critStorm', name: '会心の嵐', mp: 38, ct: 7, type: 'atk', hits: 8, mult: 1.1, desc: '会心の嵐を8回放つ（各1.1倍）' },
  shadowDodge: { id: 'shadowDodge', name: '影歩き', mp: 16, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, dodge: 0.3 }, desc: '5ターン、回避率30%' },
  afterimageSlash: { id: 'afterimageSlash', name: '残像斬り', mp: 24, ct: 4, type: 'atk', hits: 2, mult: 2.6, dodgeAdd: { v: 0.15, t: 3 }, desc: '2回攻撃（各2.6倍）。3ターン回避率+15%' },
  phantomDance: { id: 'phantomDance', name: '幻影の連舞', mp: 40, ct: 7, type: 'atk', hits: 5, mult: 1.6, dodgeAdd: { v: 0.4, t: 5 }, desc: '5回攻撃（各1.6倍）。5ターン回避率+40%' },
  poisonCoat: { id: 'poisonCoat', name: '毒塗りの刃', mp: 16, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, poison: { pct: 0.12, turns: 3 } }, desc: '5ターン、攻撃に毒（攻撃力の12%/ターン×3ターン）' },
  venomSlash: { id: 'venomSlash', name: '猛毒の一閃', mp: 24, ct: 4, type: 'atk', hits: 1, mult: 4.0, poison: { pct: 0.18, turns: 4 }, desc: '4倍の一撃＋毒（攻撃力の18%/ターン×4ターン）' },
  deathVenom: { id: 'deathVenom', name: '死毒の宴', mp: 40, ct: 7, type: 'atk', hits: 1, mult: 8.0, poison: { pct: 0.25, turns: 5 }, desc: '8倍の一撃＋毒（攻撃力の25%/ターン×5ターン）' },
  swiftChainStance: { id: 'swiftChainStance', name: '神速の構え', mp: 24, ct: 7, type: 'buff', turns: 6, gen: { turns: 6, critAdd: 0.2, critChain: { per: 0.2, max: 4 } }, desc: '6ターン会心率+20%。会心するたび次の会心率+20%（最大+80%）' },
  assassinFlurry: { id: 'assassinFlurry', name: '暗殺連撃', mp: 40, ct: 6, type: 'atk', hits: 6, mult: 2.0, desc: '暗殺連撃を6回放つ（各2倍）' },
  shadowThousand: { id: 'shadowThousand', name: '絶影の千刃', mp: 64, ct: 9, type: 'atk', hits: 12, mult: 1.2, desc: '千刃を12回放つ（各1.2倍）' },
  voidStance: { id: 'voidStance', name: '無影の構え', mp: 26, ct: 7, type: 'buff', turns: 6, gen: { turns: 6, atkMult: 2.5, dodge: 0.4 }, desc: '6ターン攻撃力2.5倍・回避率40%' },
  shadowClone: { id: 'shadowClone', name: '影分身', mp: 44, ct: 6, type: 'atk', hits: 4, mult: 3.0, dodgeAdd: { v: 0.2, t: 5 }, desc: '4回攻撃（各3倍）。5ターン回避率+20%' },
  voidBlade: { id: 'voidBlade', name: '虚空の刃', mp: 62, ct: 8, type: 'atk', hits: 1, mult: 18.0, dodgeAdd: { v: 0.5, t: 5 }, desc: '18倍の一撃。5ターン回避率+50%' },
  numbingVenom: { id: 'numbingVenom', name: '痺れ毒', mp: 26, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, stun: 0.2 }, desc: '5ターン、攻撃にスタン20%（敵の行動を1回飛ばす。ボスは半減）' },
  paralysisSlash: { id: 'paralysisSlash', name: '麻痺の一閃', mp: 42, ct: 6, type: 'atk', hits: 1, mult: 8.0, stun: 0.4, poison: { pct: 0.15, turns: 3 }, desc: '8倍の一撃。スタン40%＋毒（15%/ターン×3）' },
  shadowBind: { id: 'shadowBind', name: '影縫いの終撃', mp: 64, ct: 9, type: 'atk', hits: 1, mult: 15.0, stun: 0.6, desc: '15倍の一撃。スタン60%' },
  // ---- リオ 追加ルート（D2）: 弱点射抜き・初撃狙撃・矢の切り替え／弱点殲滅・初撃必殺・属性矢の極み ----
  aimWeak: { id: 'aimWeak', arrow: true, name: '狙い澄まし', mp: 16, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, weak: { thr: 0.5, add: 0.4 } }, desc: '5ターン、敵HP50%以下で攻撃力+40%' },
  vitalArrow: { id: 'vitalArrow', arrow: true, name: '急所の矢', mp: 24, ct: 4, type: 'atk', hits: 1, mult: 5.0, weak: { hp: 0.3, mult: 1.6 }, desc: '5倍の矢。敵HP30%以下なら×1.6' },
  piercingTruth: { id: 'piercingTruth', arrow: true, name: '貫く一矢', mp: 38, ct: 7, type: 'atk', hits: 1, mult: 9.0, weak: { hp: 0.3, mult: 1.8, full: 0.8 }, desc: '9倍の矢。敵HP30%以下なら×1.8（HP満タンなら×0.8）' },
  hideStance: { id: 'hideStance', arrow: true, name: '隠れ身の構え', mp: 16, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, firstHit: { add: 1.0 } }, desc: '5ターン、敵への最初の一射の威力が2倍' },
  preemptArrow: { id: 'preemptArrow', arrow: true, name: '先制の矢', mp: 24, ct: 4, type: 'atk', hits: 1, mult: 4.5, firstHit: { mult: 2.5 }, desc: '4.5倍の矢。敵への最初の一射なら×2.5' },
  sureFirst: { id: 'sureFirst', arrow: true, name: '必中の初矢', mp: 38, ct: 7, type: 'atk', hits: 1, mult: 8.0, firstHit: { mult: 3.5 }, desc: '8倍の矢。敵への最初の一射なら×3.5' },
  elementalArrows: { id: 'elementalArrows', arrow: true, name: '属性矢の構え', mp: 18, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, arrow: { fire: 0.10, ice: 0.2, thunder: 0.2 } }, desc: '5ターン、攻撃スキルのたび矢が火→氷→雷と切り替わる（火=毒、氷=敵の攻撃-20%、雷=スタン20%）' },
  tricolorVolley: { id: 'tricolorVolley', arrow: true, name: '三色連射', mp: 26, ct: 4, type: 'atk', hits: 3, mult: 1.6, desc: '三色の矢を3回放つ（各1.6倍）' },
  rainbowBow: { id: 'rainbowBow', arrow: true, name: '虹の大弓', mp: 40, ct: 7, type: 'atk', hits: 1, mult: 8.0, rainbow: 1.5, desc: '8倍の矢。三色が揃っていれば×1.5' },
  hunterEye: { id: 'hunterEye', arrow: true, name: '狩人の目', mp: 24, ct: 6, type: 'buff', turns: 6, gen: { turns: 6, weak: { thr: 0.5, add: 0.6 } }, desc: '6ターン、敵HP50%以下で攻撃力+60%' },
  executionArrow: { id: 'executionArrow', arrow: true, name: '処刑の矢', mp: 42, ct: 6, type: 'atk', hits: 1, mult: 11.0, weak: { hp: 0.3, mult: 1.7 }, desc: '11倍の矢。敵HP30%以下なら×1.7' },
  judgmentShot: { id: 'judgmentShot', arrow: true, name: '断罪の一矢', mp: 64, ct: 8, type: 'atk', hits: 1, mult: 16.0, weak: { hp: 0.3, mult: 2.0, full: 0.7 }, desc: '16倍の矢。敵HP30%以下なら×2（満タンなら×0.7）' },
  huntAmbushStance: { id: 'huntAmbushStance', arrow: true, name: '伏兵の構え', mp: 26, ct: 7, type: 'buff', turns: 6, gen: { turns: 6, firstHit: { add: 1.5 } }, desc: '6ターン、敵への最初の一射の威力が2.5倍' },
  surpriseShot: { id: 'surpriseShot', arrow: true, name: '奇襲の一矢', mp: 42, ct: 6, type: 'atk', hits: 1, mult: 10.0, firstHit: { mult: 2.8 }, desc: '10倍の矢。敵への最初の一射なら×2.8' },
  oneShotKill: { id: 'oneShotKill', arrow: true, name: '一矢必殺', mp: 64, ct: 8, type: 'atk', hits: 1, mult: 15.0, firstHit: { mult: 4 }, desc: '15倍の矢。敵への最初の一射なら×4' },
  triElementStance: { id: 'triElementStance', arrow: true, name: '三属性の構え', mp: 28, ct: 7, type: 'buff', turns: 6, gen: { turns: 6, arrow: { fire: 0.15, ice: 0.3, thunder: 0.3 } }, desc: '6ターン、矢が火→氷→雷と切り替わる（火=毒15%、氷=敵の攻撃-30%、雷=スタン30%）' },
  tricolorStorm: { id: 'tricolorStorm', arrow: true, name: '三色の嵐', mp: 46, ct: 6, type: 'atk', hits: 4, mult: 2.2, desc: '三色の嵐を4回放つ（各2.2倍）' },
  rainbowFinale: { id: 'rainbowFinale', arrow: true, name: '虹の終焉矢', mp: 66, ct: 9, type: 'atk', hits: 1, mult: 15.0, rainbow: 1.6, desc: '15倍の矢。三色が揃っていれば×1.6' },
  siegeStance: { id: 'siegeStance', name: '城壊しの構え', mp: 26, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, atkMult: 2.5, ignoreDef: 0.4 }, desc: '5ターン攻撃力2.5倍・敵の防御を40%無視' },
  siegeHammer: { id: 'siegeHammer', name: '破城槌', mp: 42, ct: 6, type: 'atk', hits: 1, mult: 10.0, ignoreDef: 0.6, desc: '敵の防御を60%無視する10倍の一撃' },
  skyCollapse: { id: 'skyCollapse', name: '天崩し', mp: 62, ct: 8, type: 'atk', hits: 1, mult: 14.0, ignoreDef: 0.8, desc: '敵の防御を80%無視する14倍の一撃' },
  steelResolve: { id: 'steelResolve', name: '鋼鉄の覚悟', mp: 26, ct: 7, type: 'buff', turns: 5, gen: { turns: 5, defMult: 3, takenMult: 0.7 }, desc: '5ターン防御力3倍・被ダメ0.7倍' },
  reverseHammer: { id: 'reverseHammer', name: '反転の鉄槌', mp: 44, ct: 6, type: 'atk', hits: 3, mult: 4.5, desc: '鉄槌を3回放つ（各4.5倍）' },
  absoluteRampart: { id: 'absoluteRampart', name: '絶対防壁', mp: 58, ct: 8, type: 'buff', turns: 6, gen: { turns: 6, atkMult: 2.2, defMult: 5, takenMult: 0.6 }, desc: '6ターン攻撃力2.2倍・防御力5倍・被ダメ0.6倍' },
  bloodArmor: { id: 'bloodArmor', name: '血の鎧', mp: 24, ct: 7, type: 'buff', turns: 4, hpCost: 0.20, gen: { turns: 4, atkMult: 3.5, defMult: 0.7 }, desc: 'HPの20%を払い、4ターン攻撃力3.5倍・防御力0.7倍' },
  martyrBlow: { id: 'martyrBlow', name: '殉教の一閃', mp: 40, ct: 7, type: 'atk', hits: 1, mult: 15.0, hpCost: 0.25, desc: 'HPの25%を払い、15倍の一撃を放つ' },
  martyrGod: { id: 'martyrGod', name: '守護神の殉教', mp: 65, ct: 8, type: 'buff', turns: 5, hpCost: 0.40, gen: { turns: 5, atkMult: 5, takenMult: 1.2 }, desc: 'HPの40%を払い、5ターン攻撃力5倍・被ダメ1.2倍' },
  unyieldingWill: { id: 'unyieldingWill', name: '不屈の意志', mp: 22, ct: 7, type: 'buff', turns: 5, gen: { turns: 5, takenMult: 0.8, stackAtk: { per: 0.2, max: 10 } }, desc: '5ターン、被ダメ0.8倍。攻撃を受けるたび攻撃力+20%（最大10回）' },
  steelGiant: { id: 'steelGiant', name: '鋼の巨人', mp: 30, ct: 7, type: 'buff', turns: 5, gen: { turns: 5, defMult: 3, defToAtk: 1.0 }, desc: '5ターン、防御力3倍＋防御力の100%を攻撃力に加算' },
  unyieldingGiant: { id: 'unyieldingGiant', name: '不屈の巨人', mp: 65, ct: 8, type: 'buff', turns: 6, gen: { turns: 6, atkMult: 3, takenMult: 0.7, defToAtk: 0.8, stackAtk: { per: 0.4, max: 10 } }, desc: '6ターン攻撃力3倍・被ダメ0.7倍・防御力の80%を攻撃に加算。攻撃を受けるたび攻撃力+40%（最大10回）' }
});

// ---- M2: リオの狩猟ルート（矢が当たるたび「狩りの印」が積み上がる） ----
Object.assign(SK, {
  tailwindMark: { id: 'tailwindMark', arrow: true, name: '追い風の印', mp: 18, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, stackAtk: { per: 0.10, max: 10, on: 'hit' } }, desc: '5ターン、矢が当たるたび攻撃力+10%（最大10層）' },
  huntSignal: { id: 'huntSignal', arrow: true, name: '狩りの号砲', mp: 24, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, atkMult: 1.8, stackAtk: { per: 0.08, max: 10, on: 'hit' } }, desc: '5ターン攻撃力1.8倍。矢が当たるたび攻撃力+8%（最大10層）' },
  finishingArrow: { id: 'finishingArrow', name: '仕留めの矢', mp: 50, ct: 7, type: 'atk', hits: 1, mult: 7, stackMult: { base: 7, per: 0.6 }, desc: '7倍の一矢。印1層につき+0.6倍（最大13倍・層は使い切る）' },
  preyTracking: { id: 'preyTracking', arrow: true, name: '獲物の追跡', mp: 22, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, atkMult: 1.8, stackAtk: { per: 0.07, max: 12, on: 'hit' } }, desc: '5ターン攻撃力1.8倍。矢が当たるたび攻撃力+7%（最大12層）' },
  huntKingOath: { id: 'huntKingOath', arrow: true, name: '狩猟王の誓い', mp: 40, ct: 7, type: 'buff', turns: 5, gen: { turns: 5, atkMult: 2.4, takenMult: 1.1, stackAtk: { per: 0.08, max: 12, on: 'hit' } }, desc: '5ターン攻撃力2.4倍・被ダメ1.1倍。矢が当たるたび攻撃力+8%（最大12層）' },
  curtainArrow: { id: 'curtainArrow', name: '終幕の矢', mp: 80, ct: 8, type: 'atk', hits: 1, mult: 10, stackMult: { base: 10, per: 0.9 }, desc: '10倍の一矢。印1層につき+0.9倍（最大20倍・層は使い切る）' }
});

// ---- M3: 4キャラの3本目ルート（闘気／魔力循環／加護／奇襲） ----
Object.assign(SK, {
  spiritStance: { id: 'spiritStance', name: '気迫の構え', mp: 20, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, stackAtk: { per: 0.10, max: 10, on: 'hit' } }, desc: '5ターン、攻撃が当たるたび攻撃力+10%（最大10層）' },
  auraRelease: { id: 'auraRelease', name: '闘気解放', mp: 28, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, atkMult: 1.8, stackAtk: { per: 0.08, max: 10, on: 'hit' } }, desc: '5ターン攻撃力1.8倍。攻撃が当たるたび攻撃力+8%（最大10層）' },
  fightSlash: { id: 'fightSlash', name: '闘気斬', mp: 45, ct: 7, type: 'atk', hits: 1, mult: 7, stackMult: { base: 7, per: 0.8 }, desc: '7倍の斬撃。闘気1層につき+0.8倍（最大15倍・層は使い切る）' },
  relentless: { id: 'relentless', name: '不退転', mp: 24, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, atkMult: 2.2, stackAtk: { per: 0.08, max: 12, on: 'hit' } }, desc: '5ターン攻撃力2.2倍。攻撃が当たるたび攻撃力+8%（最大12層）' },
  conquerorStance: { id: 'conquerorStance', name: '覇王の構え', mp: 40, ct: 7, type: 'buff', turns: 5, gen: { turns: 5, atkMult: 2.8, takenMult: 1.1, stackAtk: { per: 0.10, max: 12, on: 'hit' } }, desc: '5ターン攻撃力2.8倍・被ダメ1.1倍。攻撃が当たるたび攻撃力+10%（最大12層）' },
  conquerorSlash: { id: 'conquerorSlash', name: '覇王断', mp: 80, ct: 8, type: 'atk', hits: 1, mult: 10, stackMult: { base: 10, per: 1.0 }, desc: '10倍の斬撃。闘気1層につき+1.0倍（最大22倍・層は使い切る）' },
  manaSpring: { id: 'manaSpring', name: '魔力の泉', mp: 20, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, mpRegen: 0.06 }, desc: '5ターン、毎ターンMPが最大の6%回復' },
  manaResonance: { id: 'manaResonance', name: '魔力共鳴', mp: 30, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, atkMult: 1.8, mpRegen: 0.05 }, desc: '5ターン攻撃力1.8倍。毎ターンMPが最大の5%回復' },
  overflowMana: { id: 'overflowMana', name: '溢れる魔力', mp: 35, ct: 7, type: 'atk', hits: 1, mult: 4, mpScale: { base: 4, max: 12 }, desc: '4〜12倍の魔法（使う前の残りMPが多いほど強い）' },
  manaCritical: { id: 'manaCritical', name: '魔力臨界', mp: 28, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, atkMult: 2.4, mpRegen: 0.06 }, desc: '5ターン攻撃力2.4倍。毎ターンMPが最大の6%回復' },
  manaRunaway: { id: 'manaRunaway', name: '魔力暴走', mp: 45, ct: 7, type: 'buff', turns: 5, gen: { turns: 5, atkMult: 3, takenMult: 1.1, mpRegen: 0.05 }, desc: '5ターン攻撃力3倍・被ダメ1.1倍。毎ターンMPが最大の5%回復' },
  mageSummit: { id: 'mageSummit', name: '魔導の頂', mp: 70, ct: 8, type: 'atk', hits: 1, mult: 6, mpScale: { base: 6, max: 18 }, desc: '6〜18倍の魔法（使う前の残りMPが多いほど強い）' },
  prayerGrace: { id: 'prayerGrace', name: '祈りの加護', mp: 18, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, stackAtk: { per: 0.12, max: 8, on: 'heal' } }, desc: '5ターン、回復するたび攻撃力+12%（最大8層）' },
  graceRing: { id: 'graceRing', name: '加護の輪', mp: 26, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, takenMult: 0.85, stackAtk: { per: 0.10, max: 8, on: 'heal' } }, desc: '5ターン被ダメ0.85倍。回復するたび攻撃力+10%（最大8層）' },
  graceJudgment: { id: 'graceJudgment', name: '加護の裁き', mp: 45, ct: 7, type: 'atk', hits: 1, mult: 8, stackMult: { base: 8, per: 1.25 }, desc: '8倍の裁き。加護1層につき+1.25倍（最大18倍・層は使い切る）' },
  loveOath: { id: 'loveOath', name: '慈愛の誓い', mp: 24, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, atkMult: 2, stackAtk: { per: 0.10, max: 10, on: 'heal' } }, desc: '5ターン攻撃力2倍。回復するたび攻撃力+10%（最大10層）' },
  sanctuaryPrayer: { id: 'sanctuaryPrayer', name: '聖域の祈り', mp: 40, ct: 7, type: 'buff', turns: 5, gen: { turns: 5, atkMult: 2.5, takenMult: 0.8, stackAtk: { per: 0.10, max: 10, on: 'heal' } }, desc: '5ターン攻撃力2.5倍・被ダメ0.8倍。回復するたび攻撃力+10%（最大10層）' },
  heavenFavor: { id: 'heavenFavor', name: '天恵の裁き', mp: 75, ct: 8, type: 'atk', hits: 1, mult: 12, stackMult: { base: 12, per: 1.5 }, desc: '12倍の裁き。加護1層につき+1.5倍（最大27倍・層は使い切る）' },
  creepingShadow: { id: 'creepingShadow', name: '忍び寄る影', mp: 18, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, critAdd: 0.3 }, desc: '5ターン、会心率+30%' },
  sneakAttack: { id: 'sneakAttack', name: '不意打ち', mp: 28, ct: 5, type: 'atk', hits: 1, mult: 3, opener: { full: 8, other: 3, thr: 0.9 }, desc: '敵のHPが90%以上なら8倍、それ以外は3倍' },
  assassinFlash: { id: 'assassinFlash', name: '暗殺の一閃', mp: 45, ct: 7, type: 'atk', hits: 1, mult: 5, opener: { full: 14, other: 5, thr: 0.9 }, desc: '敵のHPが90%以上なら14倍、それ以外は5倍' },
  shadowWalk: { id: 'shadowWalk', name: '影渡り', mp: 26, ct: 6, type: 'buff', turns: 5, gen: { turns: 5, atkMult: 2, critAdd: 0.3 }, desc: '5ターン攻撃力2倍・会心率+30%' },
  ambushStance: { id: 'ambushStance', name: '奇襲の構え', mp: 40, ct: 7, type: 'buff', turns: 5, gen: { turns: 5, atkMult: 3, takenMult: 1.1, critAdd: 0.4 }, desc: '5ターン攻撃力3倍・被ダメ1.1倍・会心率+40%' },
  absoluteShade: { id: 'absoluteShade', name: '絶影', mp: 75, ct: 8, type: 'atk', hits: 1, mult: 7, opener: { full: 20, other: 7, thr: 0.9 }, desc: '敵のHPが90%以上なら20倍、それ以外は7倍' }
});

const SK_ORDER = ['strike', 'doubleStab', 'heal', 'firstAid', 'guard', 'multi', 'ult', 'flameSlash', 'warGod', 'skySlash', 'fireball', 'magicshield', 'thunder', 'meteor', 'blaze', 'lightningStorm', 'ultima', 'regen', 'barrier', 'fullheal', 'highRegen', 'holyBarrier', 'saintPrayer', 'berserk', 'shura', 'hagun', 'tenma', 'kishin', 'blizzard', 'iceAge', 'cosmicNova', 'zeroAbs', 'meteorNova', 'resurrection', 'holyLight', 'requiem', 'goddess', 'eternal', 'heroic', 'heroAwaken', 'starSword', 'heroAdvent', 'skyStar', 'genesisRay',
  // R1b 追加（キャラ専用）
  'shadowStep', 'rush', 'bladeDance', 'phantomSlash', 'swiftStance', 'shadowPierce', 'frenzyEdge', 'mirageStance', 'thousandCuts', 'nightParade', 'phantomAdvent', 'grandHeist', 'trumpCard', 'thousandMask', 'nightSky', 'swordGod', 'arcaneMiracle', 'starDust', 'skyMeteorite', 'endMagic', 'holyBolt', 'judgment', 'holyNova', 'divineWrath', 'angelMiracle', 'celestialLance', 'heavenStars', 'shuraSlash', 'thunderGod', 'holyBarrage', 'heavenLight', 'smite', 'assassinate', 'nightFall', 'mirageBlade', 'counterBlade',
  // M1 男キャラ
  'shieldBash', 'ironSmash', 'ironWall', 'counterSmash', 'bulwark', 'crushBlow', 'earthBreaker', 'fortress', 'titanGuard', 'bastion', 'unbreakable', 'giantCrush', 'guardianAdvent', 'guardianMiracle', 'shieldStorm', 'titanFall', 'guardianGod', 'aimShot', 'windVeil', 'tripleShot', 'rapidFire', 'rainArrows', 'hawkEye', 'piercingShot', 'sniperShot', 'windArrow', 'huntersMark', 'predatorStance', 'barrage', 'stormOfArrows', 'phantomVolley', 'archerAdvent', 'arrowMiracle', 'meteorArrow', 'starShower', 'skyArrow',
  'spiritStance', 'auraRelease', 'fightSlash', 'relentless', 'conquerorStance', 'conquerorSlash', 'manaSpring', 'manaResonance', 'overflowMana', 'manaCritical', 'manaRunaway', 'mageSummit', 'prayerGrace', 'graceRing', 'graceJudgment', 'loveOath', 'sanctuaryPrayer', 'heavenFavor', 'creepingShadow', 'sneakAttack', 'assassinFlash', 'shadowWalk', 'ambushStance', 'absoluteShade', 'tailwindMark', 'huntSignal', 'finishingArrow', 'preyTracking', 'huntKingOath', 'curtainArrow', 'sacrificeStrike', 'bloodOath', 'lastStandHammer', 'counterStance', 'steelSpirit', 'unyieldingHammer', 'bloodArmor', 'martyrBlow', 'martyrGod', 'unyieldingWill', 'steelGiant', 'unyieldingGiant',
  // D1 ダイン追加ルート
  'armorBreakStance', 'crushArmor', 'castleSmasher', 'ironPledge', 'shieldRipple', 'bastionBreaker', 'counterShield', 'riposteFlurry', 'retaliationHammer', 'siegeStance', 'siegeHammer', 'skyCollapse', 'steelResolve', 'reverseHammer', 'absoluteRampart', 'indestructibleVow', 'fortressRetort', 'eternalGuardian',
  // D2 ステラ追加ルート
  'swordAuraCycle', 'midnightSlash', 'thousandBlades', 'stackStance', 'swordChain', 'swordSaint', 'auraAwaken', 'auraSlash', 'swordAuraBurst', 'assaultStance', 'shuraFlurry', 'manySwords', 'mightStance', 'mightRoar', 'warGodPeak', 'swordGodAura', 'swordGodSlash', 'heavenSwordBurst',
  // D2 クロエ追加ルート
  'sharpenFocus', 'chainBlade', 'critStorm', 'shadowDodge', 'afterimageSlash', 'phantomDance', 'poisonCoat', 'venomSlash', 'deathVenom', 'swiftChainStance', 'assassinFlurry', 'shadowThousand', 'voidStance', 'shadowClone', 'voidBlade', 'numbingVenom', 'paralysisSlash', 'shadowBind',
  // D2 リオ追加ルート
  'aimWeak', 'vitalArrow', 'piercingTruth', 'hideStance', 'preemptArrow', 'sureFirst', 'elementalArrows', 'tricolorVolley', 'rainbowBow', 'hunterEye', 'executionArrow', 'judgmentShot', 'huntAmbushStance', 'surpriseShot', 'oneShotKill', 'triElementStance', 'tricolorStorm', 'rainbowFinale'
];

// ============ DQ8スタイル スキルツリー定義 ============
const SKILL_TREES = [
  {
    id: 'sword',
    name: '剣枠',
    icon: '⚔️',
    maxSp: 30,
    color: '#e88b5a',
    desc: '剣技を極める。攻撃特化スキルを習得。',
    unlockWhen: () => true,  // 常に解放
    milestones: [
      { sp: 3,  id: 'strike',     name: '強撃',       desc: '2倍のダメージを与える' },
      { sp: 6,  id: 'guard',      name: '鉄壁',       desc: '3回の被攻撃のあいだ防御力2倍' },
      { sp: 10, id: 'multi',      name: '連続斬り',   desc: '0.8倍の斬撃を3回放つ' },
      { sp: 15, id: null,         name: '攻撃力+15%', desc: 'パッシブ：攻撃力が15%上昇する', passive: 'sword15' },
      { sp: 20, id: 'ult',        name: '必殺剣',     desc: '4倍の渾身の一撃' },
      { sp: 23, id: 'flameSlash', name: '烈火斬',     desc: '炎の斬撃を2回放つ（各1.6倍）' },
      { sp: 26, id: 'warGod',     name: '鬼神の構え', desc: '4ターン攻撃力1.8倍（防御は下がらない）' },
      { sp: 30, id: 'skySlash',   name: '天翔斬',     desc: '7倍の秘剣の一撃' }
    ]
  },
  {
    id: 'magic',
    name: '魔法枠',
    icon: '✨',
    maxSp: 30,
    color: '#7a9ff5',
    desc: '魔法を極める。高威力の魔法スキルを習得。',
    unlockWhen: () => true,
    milestones: [
      { sp: 3,  id: 'fireball',       name: 'ファイアボール',       desc: '炎の魔力で2倍のダメージ' },
      { sp: 6,  id: 'magicshield',    name: 'マジックシールド',     desc: '5ターン防御力1.5倍' },
      { sp: 10, id: 'thunder',        name: 'サンダー',             desc: '雷撃を2回放つ（各1.2倍）' },
      { sp: 15, id: null,             name: 'MP最大値+20%',       desc: 'パッシブ：最大MPが20%上昇する', passive: 'magic15' },
      { sp: 20, id: 'meteor',         name: 'メテオ',               desc: '5倍の超高威力魔法攻撃' },
      { sp: 23, id: 'blaze',          name: 'ブレイズ',             desc: '業火で2.6倍のダメージ' },
      { sp: 26, id: 'lightningStorm', name: 'ライトニングストーム', desc: '雷撃を4回放つ（各1.0倍）' },
      { sp: 30, id: 'ultima',         name: 'アルテマ',             desc: '9倍の究極魔法攻撃' }
    ]
  },
  {
    id: 'life',
    name: '生命枠',
    icon: '💚',
    maxSp: 30,
    color: '#58c98a',
    desc: '生命力を極める。回復・防御スキルを習得。',
    unlockWhen: () => true,
    milestones: [
      { sp: 3,  id: 'heal',        name: 'ヒール',         desc: '最大HPの35%を回復する' },
      { sp: 6,  id: 'regen',       name: 'リジェネ',       desc: '3ターン間毎ターン最大HPの15%回復' },
      { sp: 10, id: 'barrier',     name: 'バリア',         desc: 'ダメージを3回無効化するバリアを張る' },
      { sp: 15, id: null,          name: 'HP最大値+20%',   desc: 'パッシブ：最大HPが20%上昇する', passive: 'life15' },
      { sp: 20, id: 'fullheal',    name: 'フルヒール',     desc: '最大HPの70%を回復する' },
      { sp: 23, id: 'highRegen',   name: 'ハイリジェネ',   desc: '3ターン間毎ターン最大HPの25%回復' },
      { sp: 26, id: 'holyBarrier', name: 'ホーリーバリア', desc: 'ダメージを5回無効化するバリアを張る' },
      { sp: 30, id: 'saintPrayer', name: '聖女の祈り',     desc: '最大HPを全回復する' }
    ]
  },
  // 進化枠（解放条件あり）
  {
    id: 'warrior',
    name: '戦士枠',
    icon: '🗡️',
    maxSp: 30,
    color: '#e85a5a',
    desc: '剣枠10以上で解放。超攻撃特化の戦士スキル。',
    unlockWhen: (p) => (p.skillPts && p.skillPts.sword >= 10),
    stage2When: (p) => (p.skillPts && p.skillPts.sword >= 30),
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
    id: 'mage',
    name: '魔術師枠',
    icon: '🔮',
    maxSp: 30,
    color: '#a07af5',
    desc: '魔法枠10以上で解放。超強力な魔術師スキル。',
    unlockWhen: (p) => (p.skillPts && p.skillPts.magic >= 10),
    stage2When: (p) => (p.skillPts && p.skillPts.magic >= 30),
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
    id: 'cleric',
    name: '詠唱枠',
    icon: '🌿',
    maxSp: 30,
    color: '#5ac9a0',
    desc: '生命枠10以上で解放。究極の回復術士スキル。',
    unlockWhen: (p) => (p.skillPts && p.skillPts.life >= 10),
    stage2When: (p) => (p.skillPts && p.skillPts.life >= 30),
    stage2Desc: '生命枠30で第2段階（SP11〜20）解放',
    stage3When: (p) => !!(p && p.ending),
    stage3Desc: '本編クリアで第3段階（SP21〜30）解放',
    milestones: [
      { sp: 5,  id: 'resurrection', name: 'リザレクション', desc: '全回復＋次の致死ダメージを1で耐える' },
      { sp: 10, id: null,           name: 'HP/MP回復+50%', desc: 'パッシブ：全回復系の効果が50%上昇', passive: 'cleric10' },
      { sp: 15, id: 'holyLight',    name: 'ホーリーライト', desc: '最大HP全回復＋3ターン防御1.5倍' },
      { sp: 20, id: 'requiem',      name: 'レクイエム',     desc: 'HP・MPを全回復する' },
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
    desc: '剣・魔法・生命すべて20以上で解放。唯一無二の英雄スキル。',
    unlockWhen: (p) => (p.skillPts && p.skillPts.sword >= 20 && p.skillPts.magic >= 20 && p.skillPts.life >= 20),
    stage2When: (p) => (p.skillPts && p.skillPts.sword >= 30 && p.skillPts.magic >= 30 && p.skillPts.life >= 30),
    stage2Desc: '剣・魔法・生命すべて30で第2段階（SP11〜20）解放',
    stage3When: (p) => !!(p && p.ending),
    stage3Desc: '本編クリアで第3段階（SP21〜30）解放',
    milestones: [
      { sp: 5,  id: 'heroic',     name: '英雄の奇跡', desc: '全ステータス2倍で3回攻撃（各3倍）' },
      { sp: 10, id: null,         name: '全能力+25%', desc: 'パッシブ：攻撃・最大HP・最大MPが25%上昇', passive: 'hero10' },
      { sp: 15, id: 'heroAwaken', name: '英雄の覚醒', desc: '5ターン全ステータス2.5倍' },
      { sp: 20, id: 'starSword',  name: '星剣の極意', desc: '5回攻撃（各3倍）' },
      { sp: 22, id: 'heroAdvent', name: '勇者の光臨', desc: '6ターン全ステータス3.5倍' },
      { sp: 26, id: 'skyStar',    name: '蒼穹星剣',   desc: '6回攻撃（各4倍）' },
      { sp: 30, id: 'genesisRay', name: '創世の光',   desc: '24倍の創世の一閃' }
    ]
  }
];

// 全キャラ共通パッシブ「極意」（本編クリア後解放・各最大ランク10）
const MASTERY_MAX = 10;
const masteryCost = rank => (rank >= 10 ? 2 : 1); // ランク1〜9=1SP、10=2SP（計11SP/項目 × 10項目 = 110SP）
const MASTERY_LIST = [
  { id: 'm_atk',   name: '攻撃の極意', desc: '攻撃力 +1.5% / ランク',     key: 'atkPct',   per: 0.015 },
  { id: 'm_def',   name: '防御の極意', desc: '防御力 +1.5% / ランク',     key: 'defPct',   per: 0.015 },
  { id: 'm_hp',    name: '生命の極意', desc: '最大HP +2.0% / ランク',     key: 'hpPct',    per: 0.020 },
  { id: 'm_mp',    name: '魔力の極意', desc: '最大MP +2.0% / ランク',     key: 'mpPct',    per: 0.020 },
  { id: 'm_crit',  name: '会心の極意', desc: '会心率 +0.8% / ランク',     key: 'critAdd',  per: 0.008 },
  { id: 'm_dmg',   name: '破壊の極意', desc: '与ダメージ +1.5% / ランク', key: 'dmgPct',   per: 0.015 },
  { id: 'm_taken', name: '守護の極意', desc: '被ダメージ -1.0% / ランク', key: 'takenPct', per: -0.010 },
  { id: 'm_heal',  name: '慈愛の極意', desc: '回復効果 +2.0% / ランク',   key: 'healPct',  per: 0.020 },
  { id: 'm_exp',   name: '叡智の極意', desc: '獲得EXP +2.0% / ランク',    key: 'expPct',   per: 0.020 },
  { id: 'm_gold',  name: '黄金の極意', desc: '獲得Gold +2.0% / ランク',   key: 'goldPct',  per: 0.020 }
];

