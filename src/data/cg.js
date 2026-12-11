/* ================= CGギャラリー（図鑑・実績の「CG」タブ） =================
   1枚の定義: { id, cat, title, sub(): 名前, src(): 画像のdata URI, seen(p): 解放済みか, line(): 見返しで出す一言（任意）, hint: 未解放のヒント }
   新しいCGを足すときは、この配列に足して、画像を CG_IMG（src/assets/cg_images.js）に登録するだけ。 */
const CG_CHARS = ['ruby', 'stella', 'silia', 'chloe', 'dain', 'rio'];
const CG_MALE = { dain: 1, rio: 1 };
const cgName = cid => (CHAR_CLASS_META[cid] || {}).name || cid;
const cgOwn = (p, cid, tiers) => { const o = (p && p.gacha && p.gacha.owned) || {}; return tiers.some(t => o['outfit:o_' + cid + '_' + t]); };
const CG_LIST = [
  ...CG_CHARS.map(cid => ({
    id: 'inn_' + cid, cat: '宿屋の朝', title: '宿屋の朝', sub: () => cgName(cid),
    src: () => (typeof INN_WAKE !== 'undefined' && INN_WAKE[cid]) || '',
    seen: p => storySeen(p, 'INN_WAKE_' + cid),
    line: () => storyLineText(STORY.INN_WAKE.lines[0], cid),
    hint: cgName(cid) + 'で初めて宿屋に泊まる'
  })),
  ...CG_CHARS.map(cid => ({
    id: 'clear_' + cid, cat: '本編クリア', title: '鐘の前で', sub: () => cgName(cid),
    src: () => CG_IMG['clear_' + cid] || '',
    seen: p => !!(p && p.charClear && p.charClear[cid] && p.charClear[cid].ending),
    hint: cgName(cid) + 'で虚空の神殿（極級）をクリア'
  })),
  { id: 'village_all', cat: '里のみんな', title: '福音の里のみんな', sub: () => 'ルル・ミレイ・トト・ガンド・ノア',
    src: () => CG_IMG.village_all || '', seen: p => storySeen(p, 'EPI'), hint: '物語「終」（虚空の神殿 極級クリア後の後日談）を見る' },
  ...CG_CHARS.map(cid => ({
    id: 'epi_' + cid, story: 'EPI_' + cid, hero: cid, cat: '後日談', title: (STORY['EPI_' + cid] || {}).title || '後日談', sub: () => cgName(cid),
    src: () => CG_IMG['epi_' + cid] || '',
    line: () => { const l = (STORY['EPI_' + cid].lines.find(x => x.cg) || {}); return l.t ? storyLineText(l, cid) : ''; },
    seen: p => storySeen(p, 'EPI_' + cid),
    hint: cgName(cid) + 'の後日談を見る（そのキャラで極級クリア）'
  })),
  ...CG_CHARS.map(cid => ({
    id: 'sea_' + cid, story: 'CG_SEA', hero: cid,
    line: () => { const l = (STORY.CG_SEA.lines.find(x => x.cg) || {}); return l.t ? storyLineText(l, cid) : ''; }, cat: '海辺の衣装', title: '海辺', sub: () => cgName(cid),
    src: () => CG_IMG['sea_' + cid] || '',
    seen: p => cgOwn(p, cid, ['swim', 'paleo']), hint: cgName(cid) + (CG_MALE[cid] ? 'の水着' : 'の水着かパレオ水着') + 'を入手（福音のくじ）'
  })),
  ...CG_CHARS.map(cid => ({
    id: 'fest_' + cid, story: 'CG_FEST', hero: cid,
    line: () => { const l = (STORY.CG_FEST.lines.find(x => x.cg) || {}); return l.t ? storyLineText(l, cid) : ''; }, cat: '夏祭りの衣装', title: '夏祭り', sub: () => cgName(cid),
    src: () => CG_IMG['fest_' + cid] || '',
    seen: p => cgOwn(p, cid, CG_MALE[cid] ? ['jinbei'] : ['yukata']), hint: cgName(cid) + 'の' + (CG_MALE[cid] ? '甚平' : '浴衣') + 'を入手（福音のくじ）'
  })),
  ...CG_CHARS.map(cid => ({
    id: 'school_' + cid, story: 'CG_SCHOOL', hero: cid,
    line: () => { const l = (STORY.CG_SCHOOL.lines.find(x => x.cg) || {}); return l.t ? storyLineText(l, cid) : ''; }, cat: '放課後の衣装', title: '放課後', sub: () => cgName(cid),
    src: () => CG_IMG['school_' + cid] || '',
    seen: p => cgOwn(p, cid, CG_MALE[cid] ? ['gakuran'] : ['sailor', 'blazer']), hint: cgName(cid) + 'の' + (CG_MALE[cid] ? '学ラン' : 'セーラー服かブレザー') + 'を入手（福音のくじ）'
  }))
];

// TEST版のみ：デバッグ用「CG全開放」（G.cgAll が true のあいだ、全CGを解放済みとして扱う。セーブには保存しない）
CG_LIST.forEach(c => { const orig = c.seen; c.seen = p => (IS_DEV_BUILD && typeof G !== 'undefined' && G.cgAll) || orig(p); });
