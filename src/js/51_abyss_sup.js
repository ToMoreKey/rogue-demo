/* ================= 深淵の援護枠 =================
 * 深淵の中だけ、スキル枠が1つ増える。ほかの5人が今の育成で覚えているスキルから1つを選んでセットできる。
 * 強さ・消費MPは今のキャラで計算する（案1）。CT は援護枠の分を別に数え、深淵の呪い（詠唱遅延）もかかる。
 * 選んだスキルはキャラごとに p.chars[キャラ].abyssSup に保存。今のキャラ自身が覚えられるスキルは選べない。 */
function charLearnedSkills(p, cid) {
  const c = p && p.chars && p.chars[cid]; if (!c) return [];
  const out = [];
  for (const t of getCharTrees(cid)) {
    const pts = Number(c.skillPts && c.skillPts[t.id]) || 0;
    for (const ms of t.milestones) if (ms.id && SK[ms.id] && pts >= ms.sp && !out.includes(ms.id)) out.push(ms.id);
  }
  return out;
}
// 援護枠で選べるスキルの一覧 [{ id, from }]
function abyssSupOptions(p) {
  const cur = p.skin, own = new Set();
  for (const t of getCharTrees(cur)) for (const ms of t.milestones) if (ms.id) own.add(ms.id);
  const res = [];
  for (const cid of CHAR_IDS) {
    if (cid === cur) continue;
    for (const id of charLearnedSkills(p, cid)) if (!own.has(id) && !res.some(r => r.id === id)) res.push({ id, from: cid });
  }
  return res;
}
// 今のキャラの援護スキル（選べなくなっていたら null）
function abyssSupOf(p) {
  const c = p && p.chars && p.chars[p.skin], id = c && c.abyssSup;
  if (!id) return null;
  return abyssSupOptions(p).find(x => x.id === id) || null;
}
function charNameOf(cid) { return (CHAR_CLASS_META[cid] && CHAR_CLASS_META[cid].name) || cid; }
// 深淵の挑戦中に使える援護スキルのID
function runSupId(run) { return (run && run.abyss && run.abyss.sup && SK[run.abyss.sup]) ? run.abyss.sup : null; }
// 援護スキルを選ぶ画面
function openAbyssSupPicker() {
  const p = G.p, opts = abyssSupOptions(p), cur = abyssSupOf(p);
  const TYPE = { atk: '⚔️', heal: '💚', buff: '✨' };
  const groups = CHAR_IDS.filter(cid => cid !== p.skin).map(cid => {
    const L = opts.filter(o => o.from === cid);
    const body = L.length ? L.map(o => { const s = SK[o.id];
      return `<button class="btn small ${cur && cur.id === o.id ? 'on' : ''}" style="display:block;width:100%;text-align:left;margin:4px 0" data-act="abyssSupSet" data-id="${o.id}">${TYPE[s.type] || ''} <b>${esc(s.name)}</b> <span class="sub" style="font-size:11px">MP${skillMpCost(p, s)}・CT${s.ct || 0}</span><br><span class="sub" style="font-size:11px">${esc(s.desc || '')}</span></button>`; }).join('')
      : '<p class="sub" style="margin:4px 0;font-size:12px">まだ覚えているスキルがありません</p>';
    return `<div style="margin:8px 0"><div style="font-weight:700">${esc(charNameOf(cid))}（Lv${(p.chars[cid] && p.chars[cid].lv) || 1}）</div>${body}</div>`;
  }).join('');
  $('#m-sheet').innerHTML = `
    <h2 id="m-title">援護スキルを選ぶ</h2>
    <p class="sub" style="margin:0 0 6px">深淵の中だけ、ほかのキャラが覚えているスキルを1つ使えます。強さと消費MPは${esc(charNameOf(p.skin))}で計算します。</p>
    <div style="max-height:60vh;overflow:auto">${groups}</div>
    <div class="act" style="gap:8px;margin-top:8px">${cur ? '<button class="btn" data-act="abyssSupSet" data-id="">外す</button>' : ''}<button class="btn primary" data-act="abyssSupClose">閉じる</button></div>`;
  $('#modal').hidden = false; G.modalOpen = true;
}
Object.assign(ACTS, {
  abyssSupPick() { openAbyssSupPicker(); },
  abyssSupSet(d) {
    const p = G.p, c = p.chars && p.chars[p.skin]; if (!c) return;
    const id = d && d.id;
    if (id && !abyssSupOptions(p).some(o => o.id === id)) return;
    if (id) c.abyssSup = id; else delete c.abyssSup;
    save(); closeModal(); if (typeof renderDungeonSelect === 'function') renderDungeonSelect();
    toast(id ? `援護スキルに「${SK[id].name}」をセットしました` : '援護スキルを外しました');
  },
  abyssSupClose() { closeModal(); }
});
