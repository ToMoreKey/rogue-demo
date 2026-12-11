/* ================= トドメ演出（ボス撃破の前に出る演出）=================
   仕様: docs/spec_finisher.md ／ データ: data/finishers.js
   playFinisher(def) → 演出の長さ(ms)。出さない場合は 0。 */
// いま戦っているキャラの装備中トドメ演出（未装備＝標準）
function currentFinisher() {
  const p = G.p; if (!p) return FIN_STANDARD;
  const sk = p.skin || 'ruby', g = ensureGacha(p), f = finById(g.fin && g.fin[sk]);
  return f || finBasic(sk);
}
// 戦闘速度が上がるほど短く（x1=100% / x2=75% / x4=55%）
function finScale() { const sp = (G.opts && G.opts.speed) || 1; return sp >= 4 ? 0.55 : sp >= 2 ? 0.75 : 1; }
function finMs(def) { return Math.round((def.big ? 1150 : (def.ms || 720)) * finScale()); }
// host: 演出を重ねる要素（既定は戦闘画面 #arena）。tx,ty: 敵の位置（%）
// カットイン（ペルソナ風）の長さ(秒)。標準にはなし
const FIN_CUT_S = 0.8;
// 今の衣装のキー（★の装いは t3/t4/t5、特別衣装はそのキー、基本は 'base'）。衣装別の専用絵を引くのに使う
function finOutfitKey(sk) { const v = skinSel(sk); return typeof v === 'number' ? (v ? 't' + v : 'base') : String(v); }
function finCutHtml(def) {
  const sk = CHAR_SKINS.find(s => s.id === def.skin); if (!sk) return '';
  const col = (def.parts && def.parts[0] && def.parts[0].col) || '#fff', no = Number(String(def.id).split('_').pop()) || 1;
  const dir = def.cut || ['l', 'r', 'l', 'r', 'd'][(no - 1) % 5], art = typeof FIN_ART === 'object' && (FIN_ART[def.id + '__' + finOutfitKey(sk)] || FIN_ART[def.id]);
  let img = '';
  if (art) img = `<div class="fc-art" style="background-image:url('${art}')"></div>`;
  else { const fr = skinFrames(sk), u = fr.atk || fr.img; img = `<div class="fc-face" style="background-image:url('${u}')"></div>`; }
  return `<div class="fin-cut fc-${dir}${art ? ' fc-hasart' : ''}" style="--c:${col}"><div class="fc-rays"></div>${img}<div class="fc-txt"><small>${esc(sk.name)}</small><b>${esc(def.name)}</b></div></div>`;
}
function playFinisher(def, host, tx, ty) {
  if (!def) return 0;
  const a = host || $('#arena'); if (!a) return 0;
  const cut = !!def.skin, off = cut ? FIN_CUT_S : 0;
  const fk = finScale(), ms = finMs(def) + Math.round(off * 1000 * finScale()), X = tx == null ? 70 : tx, Y = ty == null ? 38 : ty;
  a.querySelectorAll('.fin-layer').forEach(n => n.remove());
  const L = document.createElement('div'); L.className = 'fin-layer' + (def.big ? ' fin-big' : ''); L.style.setProperty('--fk', fk);
  const add = (cls, st, txt, delay) => {
    const e = document.createElement('div'); e.className = cls; if (txt != null) e.textContent = txt;
    Object.keys(st || {}).forEach(k => k.startsWith('--') ? e.style.setProperty(k, st[k]) : (e.style[k] = st[k]));
    e.style.animationDelay = ((delay || 0) * fk + off * fk).toFixed(3) + 's';
    L.appendChild(e); return e;
  };
  if (cut) { const h = document.createElement('div'); h.innerHTML = finCutHtml(def); if (h.firstChild) L.appendChild(h.firstChild); }
  if (def.big) { const e = add('fin-dim', {}); e.style.animationDelay = '0s'; e.style.animationDuration = ((def.big ? 1.15 : 0.8) * fk + off * fk).toFixed(2) + 's'; }
  add('fin-flash', {});
  (def.parts || []).forEach((pt, pi) => {
    const col = pt.col || '#fff', n = pt.n || 1, gl = pt.glyph || '✦', base = pi * 0.12;
    if (pt.k === 'slash') {
      for (let i = 0; i < n; i++) {
        const ang = (i % 2 ? 1 : -1) * (28 + (i * 17) % 22) + (n === 1 ? -20 : 0);
        add('fin-slash', { left: X - 22 + '%', top: Y + (i - (n - 1) / 2) * 3 + '%', '--a': ang + 'deg', '--c': col }, null, base + i * 0.08);
      }
    } else if (pt.k === 'burst') {
      for (let i = 0; i < n; i++) {
        const th = (i / n) * Math.PI * 2 + pi, r = 70 + (i % 3) * 22;
        add('fin-burst', { left: X + '%', top: Y + '%', '--dx': Math.cos(th) * r + 'px', '--dy': Math.sin(th) * r * 0.8 + 'px', '--c': col, fontSize: 16 + (i % 3) * 6 + 'px' }, gl, base + 0.05);
      }
    } else if (pt.k === 'rain') {
      for (let i = 0; i < n; i++) {
        add('fin-rain', { left: X - 24 + ((i * 37) % 48) + '%', top: '-6%', '--ty': (Y + 8 + (i % 4) * 4) + '%', '--c': col, fontSize: 16 + (i % 3) * 5 + 'px' }, gl, base + i * (0.5 / n));
      }
    } else if (pt.k === 'ring') {
      for (let i = 0; i < n; i++) add('fin-ring', { left: X + '%', top: Y + '%', '--c': col }, i === 0 ? gl : '', base + i * 0.14);
    } else if (pt.k === 'pierce') {
      for (let i = 0; i < n; i++) add('fin-pierce', { left: '22%', top: Y + (i - (n - 1) / 2) * 7 + '%', '--c': col, '--len': X - 22 + '%' }, gl, base + i * 0.07);
    } else if (pt.k === 'beam') {
      if (pt.dir === 'v') add('fin-beam fin-beam-v', { left: X - 6 + '%', '--c': col }, null, base);
      else add('fin-beam fin-beam-h', { top: Y - 6 + '%', '--c': col }, null, base);
    } else if (pt.k === 'quake') {
      add('fin-crack', { left: X - 18 + '%', top: Y + 22 + '%', '--c': col }, null, base);
      setTimeout(() => { a.classList.remove('rumble'); void a.offsetWidth; a.classList.add('rumble'); setTimeout(() => a.classList.remove('rumble'), 700 * fk); }, Math.round(off * 1000 * fk));
    }
  });
  if (def.name && !cut && def.id) add('fin-name', {}, def.name, 0.05);
  a.appendChild(L);
  setTimeout(() => L.remove(), ms + 150);
  return ms;
}
// くじ画面の試し見用: 渡した要素の中に1回流す
function previewFinisher(def, host, skin) {
  if (!host || G.headless || isReducedMotion()) return 0;
  return playFinisher(def || finBasic(skin), host, 62, 46);
}

/* ===== 図鑑: 一度見たカットインをもう一度見る =====
   p.dex.cuts['<演出ID or basic_キャラ>|<衣装キー>'] = 1 （ボス撃破で実際に流れたときだけ記録。くじの試し見は記録しない） */
function finRecordSeen(def) {
  const p = G.p; if (!p || !def || !def.skin) return;
  const sk = CHAR_SKINS.find(s => s.id === def.skin); if (!sk) return;
  const k = (def.id || 'basic_' + def.skin) + '|' + finOutfitKey(sk);
  p.dex = p.dex || { enemies: {}, items: {}, rewards: {} }; p.dex.cuts = p.dex.cuts || {};
  if (!p.dex.cuts[k]) { p.dex.cuts[k] = 1; save(); }
}
function finCutEntries(p) {
  const cuts = (p && p.dex && p.dex.cuts) || {}, out = [];
  Object.keys(cuts).forEach(k => {
    const [fid, ok] = k.split('|'), isB = fid.startsWith('basic_');
    const def = isB ? finBasic(fid.slice(6)) : finById(fid); if (!def || !def.skin) return;
    const sk = CHAR_SKINS.find(s => s.id === def.skin); if (!sk) return;
    const val = ok === 'base' ? 0 : /^t\d$/.test(ok) ? Number(ok.slice(1)) : ok;
    const olabel = val === 0 ? '基本の装い' : typeof val === 'number' ? tierName(sk, val) : ((OUTFIT_SPECIAL.find(x => x.key === val) || {}).name || val);
    out.push({ k, def, sk, val, olabel, ci: CHAR_SKINS.indexOf(sk), rar: def.rar || 0 });
  });
  return out.sort((a, b) => a.ci - b.ci || a.rar - b.rar || a.k.localeCompare(b.k));
}
// 図鑑に並べる枠: 各キャラの最高ランク(SSR)の演出 × 着られる衣装。ほかの演出で見たものは、見たぶんだけ後ろに足す
function finCutSlots(p) {
  const cuts = (p && p.dex && p.dex.cuts) || {}, seen = new Map(finCutEntries(p).map(e => [e.k, e])), used = new Set(), out = [];
  CHAR_SKINS.forEach(sk => {
    const def = finById('fin_' + sk.id + '_5'); if (!def) return;
    const keys = ['base'];
    for (const t of [3, 4, 5]) if (sk.tiers && sk.tiers[t]) keys.push('t' + t);
    OUTFIT_SPECIAL.forEach(x => { if (OUTFIT_IMG[x.key + '_' + sk.id]) keys.push(x.key); });
    keys.forEach(ok => {
      const k = def.id + '|' + ok, val = ok === 'base' ? 0 : /^t\d$/.test(ok) ? Number(ok.slice(1)) : ok;
      const olabel = val === 0 ? '基本の装い' : typeof val === 'number' ? tierName(sk, val) : ((OUTFIT_SPECIAL.find(x => x.key === val) || {}).name || val);
      used.add(k); out.push(seen.get(k) || { k, def, sk, val, olabel, ci: CHAR_SKINS.indexOf(sk), locked: true });
    });
  });
  finCutEntries(p).forEach(e => { if (!used.has(e.k)) out.push(e); });
  return out;
}
function finCutSectionHtml(p) {
  const es = finCutSlots(p), n = es.filter(e => !e.locked).length;
  const card = sk => {
    const mine = es.filter(e => e.sk.id === sk.id), got = mine.filter(e => !e.locked), first = got[0], art = first ? finCutArt(first) : '';
    const th = art ? `<img src="${art}" alt="" draggable="false" style="object-fit:cover;object-position:50% 25%">` : first ? `<div class="cg-q">🎬</div>` : `<div class="cg-q">？</div>`;
    return `<button class="cg-card${first ? '' : ' lock'}" ${first ? `data-act="finCharView" data-c="${esc(sk.id)}"` : 'disabled'} aria-label="${esc(sk.name + ' のトドメ演出 ' + got.length + '/' + mine.length)}">${th}<span class="cg-nm">${esc(sk.name)}<br><small>${got.length} / ${mine.length}</small></span></button>`;
  };
  return `<div class="dex-grp"><div class="dex-gh"><b>🎬 トドメ演出（カットイン）</b><span class="sub">${n} / ${es.length}</span></div>
    <p class="sub" style="margin:0 0 6px;font-size:11px">キャラをタップすると、そのキャラの演出を曲選びのように切り替えて見られます。演出を装備した状態で、その衣装を着てボスを倒すと解放されます（演出はトドメ演出くじで入手）。</p><div class="cg-grid">${CHAR_SKINS.filter(sk => es.some(e => e.sk.id === sk.id)).map(card).join('')}</div></div>`;
}
// 記録済みのカットインを大きく見る。「ムービー」＝演出を流す（タップでもう一度）／「静止画」＝カットインの絵そのもの
function finCutArt(e) {
  const key = e.val === 0 ? 'base' : typeof e.val === 'number' ? 't' + e.val : e.val;
  return FIN_ART[e.def.id + '__' + key] || FIN_ART[e.def.id] || '';
}
// 1キャラぶんのカットインを、サウンドテストのように一覧から選んで切り替えて見る（k＝最初に開く演出）
function openFinCutViewer(k) {
  const p = G.p, e0 = finCutSlots(p).find(x => x.k === k); if (!e0) return;
  const list = finCutSlots(p).filter(x => x.sk.id === e0.sk.id), sk = e0.sk;
  let idx = list.findIndex(x => x.k === k), mode = 'movie';
  const old = document.getElementById('cg-viewer'); if (old) old.remove();
  const el = document.createElement('div'); el.id = 'cg-viewer'; el.className = 'fcv'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', sk.name + ' のトドメ演出');
  const bt = (m, t) => `<button class="btn small" data-m="${m}" style="min-width:96px">${t}</button>`;
  const rows = () => list.map((x, i) => x.locked
    ? `<button class="fcv-row lock" disabled><span class="no">${String(i + 1).padStart(2, '0')}</span><span class="nm">？？？</span><small>${esc(x.def.name)}を装備して、${esc(x.olabel)}でボスを倒す</small></button>`
    : `<button class="fcv-row${i === idx ? ' on' : ''}" data-i="${i}"><span class="no">${i === idx ? '▶' : String(i + 1).padStart(2, '0')}</span><span class="nm">${esc(x.def.name)}</span><small>${esc(x.olabel)}</small></button>`).join('');
  el.innerHTML = `<div id="fcv-stage" style="position:relative;width:min(100%,520px);aspect-ratio:16/10;background:#0b0d18;border-radius:10px;overflow:hidden"></div>
    <div class="fcv-tabs" style="display:flex;gap:8px"><button class="btn small" data-nav="-1" aria-label="前の演出">◀ 前へ</button>${bt('movie', '🎬 ムービー')}${bt('still', '🖼️ 静止画')}<button class="btn small" data-nav="1" aria-label="次の演出">次へ ▶</button></div>
    <div class="cg-cap"><b id="fcv-ttl"></b><p id="fcv-sub"></p></div>
    <div class="fcv-list" role="list"></div>
    <button class="btn primary fcv-close" data-close="1" style="width:min(100%,520px)">閉じる</button>`;
  const stage = el.querySelector('#fcv-stage'), sub = el.querySelector('#fcv-sub'), ttl = el.querySelector('#fcv-ttl'), lst = el.querySelector('.fcv-list');
  const cur = () => list[idx], artOf = () => finCutArt(cur());
  const play = () => {
    const e = cur(), g = ensureGacha(G.p), keep = g.outfit;
    g.outfit = Object.assign({}, g.outfit, { [e.sk.id]: e.val });   // そのときの衣装の絵で流す（HTMLは同期的に作られる）
    try { previewFinisher(e.def, stage, e.sk.id); } finally { g.outfit = keep; }
  };
  const show = (m) => {
    mode = m || mode; stage.innerHTML = ''; const e = cur(), art = artOf();
    if (mode === 'still' && !art) mode = 'movie';
    el.querySelectorAll('.fcv-tabs [data-m]').forEach(b => { b.classList.toggle('primary', b.dataset.m === mode); b.disabled = b.dataset.m === 'still' && !art; });
    ttl.textContent = `${sk.name}・${e.def.name}（${idx + 1} / ${list.length}）`;
    lst.innerHTML = rows();
    const on = lst.querySelector('.on'); if (on && on.scrollIntoView) { try { on.scrollIntoView({ block: 'nearest' }); } catch (x) {} }
    if (mode === 'still') { stage.style.background = `#0b0d18 url('${art}') center/contain no-repeat`; sub.textContent = e.olabel + '　／　カットインの静止画'; }
    else { stage.style.background = '#0b0d18'; sub.textContent = e.olabel + '　／　ステージをタップでもう一度'; play(); }
  };
  const go = d => { for (let n = 1; n <= list.length; n++) { const j = (idx + d * n + list.length * n) % list.length; if (!list[j].locked) { idx = j; show(); return; } } };
  const close = () => { el.remove(); document.removeEventListener('keydown', onKey, true); };
  const onKey = ev => {
    if (ev.key === 'Escape') { ev.stopPropagation(); close(); }
    else if (ev.key === 'ArrowLeft') go(-1); else if (ev.key === 'ArrowRight') go(1);
  };
  el.addEventListener('click', ev => {
    const t = ev.target, nb = t.closest && t.closest('[data-nav]'), mb = t.closest && t.closest('.fcv-tabs [data-m]'), rb = t.closest && t.closest('.fcv-row[data-i]');
    if (t.closest && t.closest('[data-close]')) { ev.stopPropagation(); close(); }
    else if (nb) { ev.stopPropagation(); go(Number(nb.dataset.nav)); }
    else if (mb) { ev.stopPropagation(); if (!mb.disabled) show(mb.dataset.m); }
    else if (rb) { ev.stopPropagation(); idx = Number(rb.dataset.i); show('movie'); }
    else if (t === el) close();
    else if (stage.contains(t) && mode === 'movie') play();
  });
  document.addEventListener('keydown', onKey, true);
  document.body.appendChild(el); show('movie');
}
