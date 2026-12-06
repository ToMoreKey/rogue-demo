/* ================= CGギャラリー（図鑑・実績の「CG」タブ） =================
   1枚の定義: { id, title, sub, src(): 画像のdata URI, seen(p): 解放済みか, line(heroId): 見返しで出す一言（任意） }
   新しいCGを足すときは、この配列に1つ足すだけ（画像は src/assets/ に置く）。 */
const CG_CHARS = ['ruby', 'stella', 'silia', 'chloe', 'dain', 'rio'];
const CG_LIST = [
  ...CG_CHARS.map(cid => ({
    id: 'inn_' + cid, cat: '宿屋の朝', char: cid,
    title: '宿屋の朝', sub: () => (CHAR_CLASS_META[cid] || {}).name || cid,
    src: () => (typeof INN_WAKE !== 'undefined' && INN_WAKE[cid]) || '',
    seen: p => storySeen(p, 'INN_WAKE_' + cid),
    line: () => storyLineText(STORY.INN_WAKE.lines[0], cid)
  }))
];
