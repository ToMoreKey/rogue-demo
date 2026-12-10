/* ================= トドメ演出（ボス撃破の前に出る演出）データ =================
   仕様は docs/spec_finisher.md。景品は見た目のみ。キャラごとに5種（N1・R2・SR1・SSR1）＋標準。
   parts: 部品の並び。slash 斬撃 / burst 放射 / rain 降り注ぐ / ring 輪 / pierce 貫き / beam 光柱 / quake 地割れ
   big: SSR。画面を暗くして技名を大きく出す */
// 基本のトドメ演出（全キャラが最初から持っている）。キャラごとに技名が違い、カットインも出る
const FIN_BASIC_NAMES = { ruby: '魔導の一撃', stella: '剣の一閃', silia: '聖なる祈り', chloe: '影の一撃', dain: '渾身の一撃', rio: '必中の一矢' };
const FIN_BASIC_COL = { ruby: '#b8c8ff', stella: '#ffd45a', silia: '#fff3b0', chloe: '#c9a8ff', dain: '#ffb347', rio: '#9fffd0' };
const FIN_STANDARD = { id: '', name: '基本', parts: [{ k: 'burst', col: '#ffffff', glyph: '✦', n: 6 }], ms: 600 };
const finBasic = skin => ({ id: '', skin: skin || '', name: FIN_BASIC_NAMES[skin] || '会心の一撃', parts: [{ k: 'burst', col: FIN_BASIC_COL[skin] || '#ffffff', glyph: '✦', n: 7 }, { k: 'slash', col: '#ffffff', n: 1 }], ms: 620 });
const FINISHERS = [
  // ルビィ（魔法使い）
  { id: 'fin_ruby_1', skin: 'ruby', rar: 0, name: '星屑の一撃', parts: [{ k: 'burst', col: '#ffe27a', glyph: '✦', n: 9 }] },
  { id: 'fin_ruby_2', skin: 'ruby', rar: 1, name: '流星',       parts: [{ k: 'rain', col: '#9fd8ff', glyph: '★', n: 8 }] },
  { id: 'fin_ruby_3', skin: 'ruby', rar: 1, name: '紅炎の魔法陣', parts: [{ k: 'ring', col: '#ff6a3a', glyph: '✹', n: 3 }] },
  { id: 'fin_ruby_4', skin: 'ruby', rar: 2, name: '氷槍',       parts: [{ k: 'pierce', col: '#7fd8ff', glyph: '❄', n: 3 }, { k: 'burst', col: '#c8f0ff', glyph: '❄', n: 6 }] },
  { id: 'fin_ruby_5', skin: 'ruby', rar: 3, name: '星空崩落',   big: 1, parts: [{ k: 'rain', col: '#b8c8ff', glyph: '★', n: 14 }, { k: 'ring', col: '#ffe27a', glyph: '✦', n: 3 }] },
  // ステラ（剣士）
  { id: 'fin_stella_1', skin: 'stella', rar: 0, name: '一閃',       parts: [{ k: 'slash', col: '#ffffff', n: 1 }] },
  { id: 'fin_stella_2', skin: 'stella', rar: 1, name: '十字斬り',   parts: [{ k: 'slash', col: '#ffd45a', n: 2 }] },
  { id: 'fin_stella_3', skin: 'stella', rar: 1, name: '烈風斬',     parts: [{ k: 'beam', col: '#9fffd0', dir: 'h' }, { k: 'slash', col: '#ffffff', n: 1 }] },
  { id: 'fin_stella_4', skin: 'stella', rar: 2, name: '竜牙突き',   parts: [{ k: 'pierce', col: '#ff9a5a', glyph: '✹', n: 1 }, { k: 'burst', col: '#ffcf8a', glyph: '✦', n: 7 }] },
  { id: 'fin_stella_5', skin: 'stella', rar: 3, name: '竜騎士の終撃', big: 1, parts: [{ k: 'slash', col: '#ffd45a', n: 3 }, { k: 'burst', col: '#ff9a5a', glyph: '✹', n: 10 }] },
  // シリア（聖職者）
  { id: 'fin_silia_1', skin: 'silia', rar: 0, name: '祈りの光',   parts: [{ k: 'burst', col: '#fff3b0', glyph: '✧', n: 8 }] },
  { id: 'fin_silia_2', skin: 'silia', rar: 1, name: '聖なる雨',   parts: [{ k: 'rain', col: '#fff3b0', glyph: '✧', n: 12 }] },
  { id: 'fin_silia_3', skin: 'silia', rar: 1, name: '浄化の輪',   parts: [{ k: 'ring', col: '#aef0ff', glyph: '✚', n: 3 }] },
  { id: 'fin_silia_4', skin: 'silia', rar: 2, name: '天の裁き',   parts: [{ k: 'beam', col: '#fff3b0', dir: 'v' }, { k: 'burst', col: '#ffffff', glyph: '✧', n: 6 }] },
  { id: 'fin_silia_5', skin: 'silia', rar: 3, name: '福音の鐘',   big: 1, parts: [{ k: 'ring', col: '#ffe27a', glyph: '🔔', n: 4 }, { k: 'beam', col: '#fff3b0', dir: 'v' }] },
  // クロエ（盗賊）
  { id: 'fin_chloe_1', skin: 'chloe', rar: 0, name: '影斬り',     parts: [{ k: 'slash', col: '#c9a8ff', n: 1 }] },
  { id: 'fin_chloe_2', skin: 'chloe', rar: 1, name: '連影',       parts: [{ k: 'slash', col: '#c9a8ff', n: 4 }] },
  { id: 'fin_chloe_3', skin: 'chloe', rar: 1, name: '煙玉',       parts: [{ k: 'burst', col: '#9aa7b4', glyph: '●', n: 8 }] },
  { id: 'fin_chloe_4', skin: 'chloe', rar: 2, name: '瞬獄殺',     parts: [{ k: 'slash', col: '#ff5a6a', n: 5 }, { k: 'pierce', col: '#ff5a6a', glyph: '✦', n: 1 }] },
  { id: 'fin_chloe_5', skin: 'chloe', rar: 3, name: '影の暗殺者', big: 1, parts: [{ k: 'slash', col: '#c9a8ff', n: 8 }, { k: 'burst', col: '#ff5a6a', glyph: '✦', n: 10 }] },
  // ダイン（重戦士）
  { id: 'fin_dain_1', skin: 'dain', rar: 0, name: '大振り',     parts: [{ k: 'slash', col: '#e0e6ee', n: 1 }, { k: 'quake', col: '#c9a97a' }] },
  { id: 'fin_dain_2', skin: 'dain', rar: 1, name: '大地割り',   parts: [{ k: 'quake', col: '#c9a97a' }, { k: 'burst', col: '#c9a97a', glyph: '◆', n: 8 }] },
  { id: 'fin_dain_3', skin: 'dain', rar: 1, name: '盾砕き',     parts: [{ k: 'burst', col: '#9fd8ff', glyph: '◆', n: 10 }] },
  { id: 'fin_dain_4', skin: 'dain', rar: 2, name: '鉄槌',       parts: [{ k: 'quake', col: '#ffb347' }, { k: 'ring', col: '#ffb347', glyph: '✹', n: 2 }] },
  { id: 'fin_dain_5', skin: 'dain', rar: 3, name: '竜鱗の守護', big: 1, parts: [{ k: 'quake', col: '#ffd45a' }, { k: 'ring', col: '#ffd45a', glyph: '◆', n: 4 }, { k: 'burst', col: '#ffffff', glyph: '✦', n: 8 }] },
  // リオ（弓使い）
  { id: 'fin_rio_1', skin: 'rio', rar: 0, name: '速射',       parts: [{ k: 'pierce', col: '#9fffd0', glyph: '➶', n: 1 }] },
  { id: 'fin_rio_2', skin: 'rio', rar: 1, name: '矢の雨',     parts: [{ k: 'rain', col: '#9fffd0', glyph: '➶', n: 12 }] },
  { id: 'fin_rio_3', skin: 'rio', rar: 1, name: '風の矢',     parts: [{ k: 'beam', col: '#9fffd0', dir: 'h' }, { k: 'burst', col: '#e0fff0', glyph: '✧', n: 6 }] },
  { id: 'fin_rio_4', skin: 'rio', rar: 2, name: '連弓',       parts: [{ k: 'pierce', col: '#9fffd0', glyph: '➶', n: 4 }] },
  { id: 'fin_rio_5', skin: 'rio', rar: 3, name: '風の狩猟王', big: 1, parts: [{ k: 'rain', col: '#9fffd0', glyph: '➶', n: 16 }, { k: 'ring', col: '#e0fff0', glyph: '✧', n: 3 }] }
];
FINISHERS.forEach(f => GACHA_POOL.fin[f.rar].push({ type: 'fin', id: f.id, name: `${(CHAR_SKINS.find(s => s.id === f.skin) || {}).name || ''}「${f.name}」` }));
const finById = id => FINISHERS.find(f => f.id === id) || null;
