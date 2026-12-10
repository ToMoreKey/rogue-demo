/* ================= 鐘のしずく・ガチャ「福音のくじ」・ログインボーナス ================= */
function todayStr() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function ensureGacha(p) {
  if (!p.gacha || typeof p.gacha !== 'object') p.gacha = {};
  const g = p.gacha;
  g.drops = Math.max(0, Math.floor(Number(g.drops) || 0)); g.pity = Math.max(0, Math.floor(Number(g.pity) || 0)); g.total = Math.max(0, Math.floor(Number(g.total) || 0));
  if (!g.pities || typeof g.pities !== 'object') g.pities = {};
  for (const gr of GACHA_GENRES) g.pities[gr.k] = Math.max(0, Math.floor(Number(g.pities[gr.k]) || 0));
  if (!g.owned || typeof g.owned !== 'object') g.owned = {};
  if (!g.eq || typeof g.eq !== 'object') g.eq = {};
  for (const s of COS_SLOTS) if (typeof g.eq[s.k] !== 'string') g.eq[s.k] = null;
  if (typeof g.frame !== 'string') g.frame = null;
  if (!g.outfit || typeof g.outfit !== 'object') g.outfit = {};
  for (const sk of CHAR_SKINS) g.outfit[sk.id] = ([3, 4, 5].includes(g.outfit[sk.id]) || outfitValid(sk.id, g.outfit[sk.id])) ? g.outfit[sk.id] : 0;
  if (!g.fin || typeof g.fin !== 'object') g.fin = {};
  for (const sk of CHAR_SKINS) { const f = finById(g.fin[sk.id]); g.fin[sk.id] = f && f.skin === sk.id && g.owned['fin:' + f.id] ? f.id : null; }
  if (!p.login || typeof p.login !== 'object') p.login = { last: '', claims: 0 };
  p.login.claims = Math.max(0, Math.floor(Number(p.login.claims) || 0)); if (typeof p.login.last !== 'string') p.login.last = '';
  return g;
}
function addDrops(n, why) {
  const p = G.p; if (!p || !(n > 0)) return;
  ensureGacha(p).drops += n;
  if (!G.headless) setTimeout(() => toast(`💧 鐘のしずく +${n}${why ? '（' + why + '）' : ''}`), 1800);
}
// 実績・初踏破・目標達成の報酬（初回のみ呼ばれる）
function rewardDropsAch(a) { addDrops(Math.max(2, Math.round((a.coins || 0) / 3)), '実績'); }
function cosById(id) { return COSMETICS.find(c => c.id === id) || null; }

// ---------- 抽選 ----------
const gachaGenreOf = k => GACHA_GENRES.find(x => x.k === k) || GACHA_GENRES[0];
const gachaRates = k => gachaGenreOf(k).rates || GACHA_CFG.rates;
const gachaPity = k => gachaGenreOf(k).pity || GACHA_CFG.pity;
function gachaRollRarity(genre, forceMin) {
  const g = ensureGacha(G.p), rates = gachaRates(genre);
  if (g.pities[genre] + 1 >= gachaPity(genre)) return 3;
  let r = rng() * 100, k = 0;
  for (; k < 3; k++) { r -= rates[k]; if (r < 0) break; }
  return Math.max(k, forceMin || 0);
}
// 景品を選ぶ。天井（pity=true）のときは、未所持の景品があればその中から選ぶ（ダブりで天井を無駄にしない）
function gachaPick(genre, rar, pity) {
  let pool = GACHA_POOL[genre][rar];
  if (pity) { const g = ensureGacha(G.p), un = pool.filter(it => !g.owned[it.type + ':' + it.id]); if (un.length) pool = un; }
  return pool[Math.floor(rng() * pool.length) % pool.length];
}
function gachaPull(n, genre) {
  const p = G.p; if (!p || G.run) return null;
  if (!GACHA_GENRES.some(x => x.k === genre)) genre = 'cos';
  const g = ensureGacha(p), cost = n === 10 ? GACHA_CFG.costTen : GACHA_CFG.costSingle;
  if (g.drops < cost) { toast('鐘のしずくが足りません'); return null; }
  g.drops -= cost;
  const out = [];
  for (let i = 0; i < n; i++) {
    const hit = g.pities[genre] + 1 >= gachaPity(genre), rar = gachaRollRarity(genre, n === 10 && i === 9 ? 2 : 0), it = gachaPick(genre, rar, hit && rar === 3);
    g.total++; g.pities[genre] = rar === 3 ? 0 : g.pities[genre] + 1;
    const key = it.type + ':' + it.id, had = !!g.owned[key];
    g.owned[key] = (g.owned[key] || 0) + 1;
    let refund = 0;
    if (had) { refund = GACHA_CFG.refund[rar]; g.drops += refund; }
    else if (it.type === 'title') { p.tower = p.tower || { best: 0, coins: 0, totalCoins: 0, title: null, titles: [] }; p.tower.titles = p.tower.titles || []; if (!p.tower.titles.includes(it.id)) p.tower.titles.push(it.id); }
    out.push({ rar, it, isNew: !had, refund });
  }
  try { save(); } catch (e) {}
  return out;
}

// ---------- 見た目への反映 ----------
// 翼: 付け根(右端)から3枚の羽根が扇状に広がる。奥→手前で明るくなる層構造
const WING_FEATHERS = ['M100 38 C78 6 34 0 2 12 C26 22 50 30 100 44 Z', 'M100 44 C74 28 34 32 4 50 C32 54 62 54 100 52 Z', 'M100 50 C78 46 42 58 16 80 C48 74 76 66 100 58 Z'];
const BAT_FEATHERS = ['M100 30 L70 4 L52 18 L30 2 L16 22 L2 20 L18 40 C50 40 80 36 100 34 Z', 'M100 36 L60 40 L40 56 L26 48 L18 66 C50 62 80 50 100 42 Z'];
const BAT_RIBS = 'M100 32 L52 18 M100 34 L30 2 M100 35 L16 22 M100 40 L40 56 M100 41 L26 48';
const BELL_PATH = 'M50 6 C 44 6 42 10 42 14 C 30 18 26 30 26 44 L 18 56 L 82 56 L 74 44 C 74 30 70 18 58 14 C 58 10 56 6 50 6 Z M 42 60 A 8 8 0 0 0 58 60 Z';
const COS_STAR_PATH = 'M50 4 L61 38 L96 38 L67 58 L78 92 L50 71 L22 92 L33 58 L4 38 L39 38 Z';
const COS_AURA_KIND = { c_aura_fire: 'fire', c_aura_ice: 'ice', c_aura_thunder: 'thunder', c_aura_wind: 'wind', c_aura_moon: 'moon', c_aura_stardust: 'star', c_aura_rainbow: 'rainbow', c_aura_snow: 'snow', c_aura_fly: 'fly', c_aura_petal: 'petal' };
function cosWingHtml(back, side) {
  const col = back.col, bat = !!back.bat, F = bat ? BAT_FEATHERS : WING_FEATHERS, n = F.length;
  const shades = ['color-mix(in srgb,' + col + ' 62%,#000)', 'color-mix(in srgb,' + col + ' 86%,#000)', col];
  const paths = F.map((d, i) => `<path d="${d}" fill="${shades[Math.min(i + (3 - n), 2)]}" stroke="rgba(20,20,40,.5)" stroke-width="1.2" stroke-linejoin="round"/>`).join('');
  const hi = bat ? `<path d="${BAT_RIBS}" stroke="rgba(0,0,0,.45)" stroke-width="1.4" fill="none"/>` : `<path d="M96 39 C74 14 38 6 8 14" stroke="rgba(255,255,255,.55)" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  return `<div class="cos-wing ${side}${back.glow ? ' glow' : ''}" style="--wc:${col};--ws:${back.size || 1};--fl:${side === 'l' ? 1 : -1}"><svg viewBox="0 0 100 84">${paths}${hi}</svg></div>`;
}
function cosAuraDots(kind, n, cols) {
  let dots = '';
  for (let i = 0; i < n; i++) {
    const sz = 3 + (i * 5) % 4, x = 6 + (i * 83) % 86, d = 1.8 + (i * 7) % 5 / 2, w = -(i * 0.43), sw = ((i * 37) % 9) - 4;
    dots += `<b style="--x:${x}%;--d:${d.toFixed(2)}s;--w:${w.toFixed(2)}s;--c:${cols[i % cols.length]};--s:${sz}px;--sw:${sw * 5}px;--r:${(i * 47) % 360}deg;--ty:${8 + (i * 29) % 70}%"></b>`;
  }
  return `<div class="cos-dots k-${kind}">${dots}</div>`;
}
function cosOverlayHtml(p) {
  p = p || G.p; if (!p || !p.gacha) return '';
  const eq = p.gacha.eq || {}, parts = [];
  const back = cosById(eq.back), floor = cosById(eq.floor), aura = cosById(eq.aura);
  if (back) {
    const col = back.col;
    if (back.fx === 'wing') {
      parts.push(`<div class="cos-back">${cosWingHtml(back, 'l')}${cosWingHtml(back, 'r')}</div>`);
      if (back.glow) parts.push(cosAuraDots('ember', 7, [col, '#fff2b0']));
    } else if (back.fx === 'halo') parts.push(`<i class="cos-halo" style="--hc:${col}"></i>`);
    else if (back.fx === 'bell') parts.push(`<div class="cos-bell${back.big ? ' big' : ''}" style="--bc:${col}"><i class="cos-rays"></i><svg viewBox="0 0 100 70"><path d="${BELL_PATH}" fill="${col}" opacity=".9" stroke="rgba(60,30,0,.5)" stroke-width="1.5"/><path d="M36 22 C30 30 30 40 32 50" stroke="rgba(255,255,255,.6)" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg></div>`);
  }
  if (floor) {
    if (floor.fx === 'ring') parts.push(`<i class="cos-ring" style="--fc:${floor.col}"></i>`);
    else if (floor.fx === 'circle') {
      const big = !!floor.big;
      const tri = (r, rot) => { const pts = [0, 1, 2].map(k => { const a = (rot + k * 120) * Math.PI / 180; return (50 + r * Math.cos(a)).toFixed(1) + ',' + (50 + r * Math.sin(a)).toFixed(1); }).join(' '); return `<polygon points="${pts}"/>`; };
      const ticks = Array.from({ length: big ? 24 : 16 }, (_, k) => { const a = k * (big ? 15 : 22.5) * Math.PI / 180, r1 = 46, r2 = k % 2 ? 48.5 : 50; return `<line x1="${(50 + r1 * Math.cos(a)).toFixed(1)}" y1="${(50 + r1 * Math.sin(a)).toFixed(1)}" x2="${(50 + r2 * Math.cos(a)).toFixed(1)}" y2="${(50 + r2 * Math.sin(a)).toFixed(1)}"/>`; }).join('');
      parts.push(`<div class="cos-circle${big ? ' big' : ''}" style="--fc:${floor.col}"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="1.1"><g class="o"><circle cx="50" cy="50" r="48"/><circle cx="50" cy="50" r="43" stroke-dasharray="3 2.4"/>${ticks}</g><g class="i">${tri(36, -90)}${tri(36, -30)}<circle cx="50" cy="50" r="14"/>${big ? `<circle cx="50" cy="50" r="24" stroke-dasharray="1.5 2.5"/>` : ''}</g></svg></div>`);
    }
  }
  if (aura) {
    const kind = COS_AURA_KIND[aura.id] || (aura.fx === 'rainbow' ? 'rainbow' : 'dots');
    const n = aura.many ? 16 : 9, cols = aura.fx === 'rainbow' ? ['#ff6a7a', '#ffb347', '#ffe27a', '#8be05a', '#6ac0ff', '#b48cff'] : [aura.dots || aura.col];
    if (aura.fx === 'glow') parts.push(`<i class="cos-glow k-${kind}" style="--gc:${aura.col}"></i>`);
    if (aura.fx === 'rainbow') parts.push('<i class="cos-glow rainbow"></i>');
    if (kind === 'thunder') parts.push(`<svg class="cos-bolt a" viewBox="0 0 30 80"><path d="M20 2 L6 36 L16 36 L8 78 L26 28 L16 28 Z" fill="${aura.dots}"/></svg><svg class="cos-bolt b" viewBox="0 0 30 80"><path d="M20 2 L6 36 L16 36 L8 78 L26 28 L16 28 Z" fill="${aura.dots}"/></svg>`);
    if (kind === 'moon') parts.push('<i class="cos-veil"></i>');
    parts.push(cosAuraDots(kind, n, cols));
  }
  return parts.length ? `<div class="cos-ov" aria-hidden="true">${parts.join('')}</div>` : '';
}
function cosKey(p) { const g = p && p.gacha; return g && g.eq ? COS_SLOTS.map(s => g.eq[s.k] || '').join('|') : ''; }
// 立ち絵 + おまけ装備の見た目（街・ステータス用）
function heroWithCos(sk, style) { return `<div class="cos-stage">${skinArt(sk, style)}${cosOverlayHtml()}</div>`; }

// ---------- 画面 ----------
function gachaRatesHtml(genre) {
  const r = gachaRates(genre);
  const rows = GACHA_RARITY.map((q, i) => `<tr><td style="color:${q.color};font-weight:700">${q.name}</td><td>${r[i]}%</td><td>${GACHA_POOL[genre][i].length}種</td><td>ダブり → しずく${GACHA_CFG.refund[i]}</td></tr>`).join('');
  return `<table class="gc-rates"><tr><th>ランク</th><th>提供割合</th><th>景品数</th><th>ダブり</th></tr>${rows}</table>
    <p class="sub" style="margin:6px 0 0">・10連の最後の1枠はSR以上が確定。<br>・SSRが出ないまま${gachaPity(genre)}回引くと、次の1回はSSR確定（天井）。天井の回数はくじのジャンルごとに数えます。<br>・景品はすべて見た目だけで、強さには影響しません。「鐘のしずく」はゲーム内で入手でき、お金では買えません。</p>`;
}

function renderGachaFacility(p) {
  const g = ensureGacha(p), sk = CHAR_SKINS.find(s => s.id === (p.skin || 'ruby'));
  const gk = GACHA_GENRES.some(x => x.k === G.gcGenre) ? G.gcGenre : 'cos', gr = GACHA_GENRES.find(x => x.k === gk);
  const left = gachaPity(gk) - g.pities[gk];
  const total = Object.keys(g.owned).length, all = COSMETICS.length + DEX_FRAMES.length + GACHA_TITLES.length + OUTFITS.length + FINISHERS.length;
  const poolN = GACHA_POOL[gk].reduce((s, l) => s + l.length, 0), ownN = Object.keys(g.owned).filter(k => k.startsWith(gk + ':')).length;
  const tabs = GACHA_GENRES.map(x => `<button class="seg-b ${x.k === gk ? 'on' : ''}" aria-pressed="${x.k === gk}" data-act="gachaGenre" data-g="${x.k}">${x.icon} ${x.name}<small>${Object.keys(g.owned).filter(k => k.startsWith(x.k + ':')).length}/${GACHA_POOL[x.k].reduce((s, l) => s + l.length, 0)}</small></button>`).join('');
  return `
    <h2>福音のくじ</h2>
    <p class="sub" style="margin:0 0 8px">ジャンルを選んで引く、見た目だけのくじ引き。ジャンルごとに景品と天井が別です。</p>
    <div class="seg gc-genres" role="tablist" aria-label="くじのジャンル">${tabs}</div>
    <div class="gc-top"><div class="gc-stage">${heroWithCos(sk, 'width:110px;height:110px')}</div>
      <div class="gc-bal"><div class="gc-drops">💧 <b>${fmt(g.drops)}</b><small> 鐘のしずく</small></div>
        <small class="sub"><b>${gr.name}くじ</b>（${ownN}/${poolN}種）<br>天井まであと ${left} 回／累計 ${g.total} 回</small></div></div>
    <p class="sub" style="margin:0 0 8px">${gr.desc}</p>
    <div class="act" style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn primary" style="flex:1;min-width:120px" data-act="gachaPull" data-n="1" ${g.drops >= GACHA_CFG.costSingle ? '' : 'disabled'}>1回（💧${GACHA_CFG.costSingle}）</button>
      <button class="btn primary" style="flex:1;min-width:120px" data-act="gachaPull" data-n="10" ${g.drops >= GACHA_CFG.costTen ? '' : 'disabled'}>10連（💧${GACHA_CFG.costTen}）</button></div>
    ${adButtonHtml('drops')}
    ${IS_DEV_BUILD && monetAdsOn() ? '<button class="btn small wide" data-act="debugAdReset">テスト用：広告の回数をリセット</button>' : ''}
    ${IS_DEV_BUILD ? '<button class="btn small wide" data-act="debugDrops">テスト用：鐘のしずく +100</button>' : ''}
    <button class="btn wide gc-coll" data-act="gachaCollection">📖 景品一覧・着せ替え<small>集めた景品 ${total} / ${all}</small></button>
    <details class="gc-det"><summary>${gr.name}くじの提供割合・天井</summary>${gachaRatesHtml(gk)}</details>
    <p class="sub" style="margin:10px 0 0"><b>しずくの集め方</b>：ログインボーナス／実績の初達成／ダンジョンの初踏破／はじめの目標／日替わりダンジョン</p>`;
}

// ---------- 景品一覧・着せ替え（試着つき） ----------
function gcState() {
  const g = ensureGacha(G.p);
  if (!G._gc) G._gc = { tab: 'cos', eq: Object.assign({}, g.eq), frame: g.frame || null, outfit: Object.assign({}, g.outfit), fin: Object.assign({}, g.fin), view: (G.p && G.p.skin) || 'ruby', atk: true };
  return G._gc;
}
// 指定の装備で立ち絵を描く（実際の装備は書き換えない）
function heroPreviewHtml(sk, style, eq, outfit) {
  const g = ensureGacha(G.p), keep = g.eq, keepO = g.outfit;
  g.eq = eq; if (outfit) g.outfit = outfit;
  try { return heroWithCos(sk, style); } finally { g.eq = keep; g.outfit = keepO; }
}
// 試着中の立ち絵・攻撃絵（髪染め込み）。攻撃絵が無ければ [立ち絵, null]
function heroPreviewFrames(sk, eq, outfit) {
  const g = ensureGacha(G.p), keep = g.eq, keepO = g.outfit;
  g.eq = eq; if (outfit) g.outfit = outfit;
  try {
    const fr = skinFrames(sk), hc = cosHair(G.p);
    const r = [fr.img, fr.atk].map(x => x && (hc ? hairSrc(x, sk.id, hc) : x));
    if (fr.atk && !hairCached(fr.atk, sk.id, hc)) r[1] = null;   // 染め済みの攻撃絵ができるまでは出さない
    return r;
  } finally { g.eq = keep; g.outfit = keepO; }
}
// 立ち絵 ⇄ 攻撃絵 を交互に表示（モーダルを閉じたら止まる）
function gcStartLoop(a0, a1) {
  clearInterval(G._gcT);
  if (!a1 || !a0 || G.headless) return;
  let on = false;
  G._gcT = setInterval(() => {
    const st = $('.gc-stage.big'), im = st && st.querySelector('img.sprite-img');
    if (!im || !G.modalOpen || $('#modal').hidden) { clearInterval(G._gcT); return; }
    on = !on; im.src = on ? a1 : a0; st.classList.toggle('atk', on);
  }, 520);
}
function gcItemCard(kind, id, name, rar, owned, on, act, attrs) {
  const q = GACHA_RARITY[rar];
  return `<button class="gc-card${on ? ' on' : ''}${owned ? '' : ' lock'}" style="--qc:${q.color}" data-act="${act}" ${attrs}><i class="gc-q">${q.name}</i><span class="gc-n">${esc(name)}</span><small>${owned ? '✓ 入手済み' : '未入手'}</small></button>`;
}
// 景品一覧のプレビュー枠で、いま選んでいるキャラのトドメ演出を流す
function gcFinPlay() {
  const st = G._gc, host = $('#m-sheet .gc-stage.big'); if (!st || !host) return;
  host.style.position = 'relative';
  const f = finById(st.fin[st.view]), g = ensureGacha(G.p), keepO = g.outfit;
  g.outfit = Object.assign({}, g.outfit, st.outfit);   // 試着中の衣装で衣装別のカットイン絵を引く（カットインのHTMLはここで同期的に作られる）
  try { previewFinisher(f, host, st.view); } finally { g.outfit = keepO; }
}
function openGachaCollection(tab, keepScroll) {
  const sh0 = $('#m-sheet'), bd0 = sh0.querySelector('.gc-body'), sc0 = keepScroll ? [sh0.scrollTop, bd0 ? bd0.scrollTop : 0] : null;
  const p = G.p, g = ensureGacha(p), st = gcState(), sk = CHAR_SKINS.find(s => s.id === (st.view || p.skin || 'ruby')) || CHAR_SKINS[0];
  if (tab) st.tab = tab;
  const n = (type, list) => Object.keys(g.owned).filter(k => k.startsWith(type + ':')).length + '/' + list.length;
  const tabs = [['cos', 'おまけ装備', n('cos', COSMETICS)], ['outfit', '衣装', n('outfit', OUTFITS)], ['frame', '図鑑の飾り', n('frame', DEX_FRAMES)], ['title', '称号', n('title', GACHA_TITLES)], ['fin', 'トドメ演出', n('fin', FINISHERS)]]
    .map(([k, l, c]) => `<button class="seg-b ${st.tab === k ? 'on' : ''}" aria-pressed="${st.tab === k}" data-act="gcTab" data-tab="${k}">${l}<small>${c}</small></button>`).join('');
  let body = '';
  if (st.tab === 'cos') {
    body = COS_SLOTS.map(s => {
      const cards = COSMETICS.filter(c => c.slot === s.k).map(c => gcItemCard('cos', c.id, c.name, c.rar, !!g.owned['cos:' + c.id], st.eq[s.k] === c.id, 'gcTry', `data-slot="${s.k}" data-id="${c.id}"`)).join('');
      return `<div class="gc-slot"><b>${s.name}</b><div class="gc-grid"><button class="gc-card none${!st.eq[s.k] ? ' on' : ''}" style="--qc:#9aa7b4" data-act="gcTry" data-slot="${s.k}" data-id=""><span class="gc-n">なし</span></button>${cards}</div></div>`;
    }).join('');
  } else if (st.tab === 'outfit') {
    body = CHAR_SKINS.map(h => {
      const cards = OUTFITS.filter(o => o.skin === h.id).map(o => gcItemCard('outfit', o.id, o.label, o.rar, !!g.owned['outfit:' + o.id], st.outfit[h.id] === o.tier, 'gcOutfit', `data-skin="${h.id}" data-tier="${o.tier}"`)).join('');
      return `<div class="gc-slot"><b>${esc(h.name)}（${esc(h.job)}）</b><div class="gc-grid"><button class="gc-card none${!st.outfit[h.id] ? ' on' : ''}" style="--qc:#9aa7b4" data-act="gcOutfit" data-skin="${h.id}" data-tier="0"><span class="gc-n">基本の装い</span></button>${cards}</div></div>`;
    }).join('');
  } else if (st.tab === 'fin') {
    body = '<p class="sub" style="margin:0 0 6px">キャラごとに選べます。タップすると、その場で試し見できます（未入手でも見られます）。</p>' + CHAR_SKINS.map(h => {
      const cards = FINISHERS.filter(f => f.skin === h.id).map(f => gcItemCard('fin', f.id, f.name, f.rar, !!g.owned['fin:' + f.id], st.fin[h.id] === f.id, 'gcFin', `data-skin="${h.id}" data-id="${f.id}"`)).join('');
      return `<div class="gc-slot"><b>${esc(h.name)}（${esc(h.job)}）</b><div class="gc-grid"><button class="gc-card none${!st.fin[h.id] ? ' on' : ''}" style="--qc:#9aa7b4" data-act="gcFin" data-skin="${h.id}" data-id=""><span class="gc-n">基本<br><small>${esc(FIN_BASIC_NAMES[h.id] || '')}</small></span></button>${cards}</div></div>`;
    }).join('');
  } else if (st.tab === 'frame') {
    body = `<div class="gc-slot"><b>図鑑・実績の額縁</b><div class="gc-grid"><button class="gc-card none${!st.frame ? ' on' : ''}" style="--qc:#9aa7b4" data-act="gcFrame" data-id=""><span class="gc-n">なし</span></button>${DEX_FRAMES.map(f => gcItemCard('frame', f.id, f.name, f.rar, !!g.owned['frame:' + f.id], st.frame === f.id, 'gcFrame', `data-id="${f.id}"`)).join('')}</div></div>`;
  } else {
    const tw = (p.tower && p.tower.title) || null;
    body = `<div class="gc-slot"><b>称号（ステータスにも表示されます）</b><div class="gc-grid">${GACHA_TITLES.map(t => gcItemCard('title', t.id, t.name, t.rar, !!g.owned['title:' + t.id], tw === t.id, 'gcTitle', `data-id="${t.id}"`)).join('')}</div></div>`;
  }
  const fr = DEX_FRAMES.find(f => f.id === st.frame);
  const pf = heroPreviewFrames(sk, st.eq, st.outfit), hasAtk = !!pf[1];
  const need = COS_SLOTS.filter(s => st.eq[s.k] && !g.owned['cos:' + st.eq[s.k]]).length + (st.frame && !g.owned['frame:' + st.frame] ? 1 : 0) + CHAR_SKINS.filter(h => st.outfit[h.id] && !g.owned['outfit:o_' + h.id + '_' + st.outfit[h.id]]).length + CHAR_SKINS.filter(h => st.fin[h.id] && !g.owned['fin:' + st.fin[h.id]]).length;
  const dirty = COS_SLOTS.some(s => (st.eq[s.k] || null) !== (g.eq[s.k] || null)) || (st.frame || null) !== (g.frame || null) || CHAR_SKINS.some(h => (st.outfit[h.id] || 0) !== (g.outfit[h.id] || 0)) || CHAR_SKINS.some(h => (st.fin[h.id] || null) !== (g.fin[h.id] || null));
  const sample = fr ? `style="--dxb:${fr.bd};--dxg:${fr.glow};--dxbg:${fr.bg}"` : '';
  $('#m-sheet').innerHTML = `
    <h2 class="win" id="m-title">📖 景品一覧・着せ替え</h2>
    <div class="gc-prev"><div class="gc-stage big">${heroPreviewHtml(sk, 'width:130px;height:130px', st.eq, st.outfit)}</div>
      <div class="gc-prev-r"><div class="gc-frame-sample${fr ? ' on' : ''}" ${sample}>図鑑の額縁</div>
        ${st.tab === 'fin' ? '<button class="btn gc-atk on" data-act="gcFinPlay">▶ トドメ演出をもう一度見る</button>' : ''}
        ${hasAtk ? `<button class="btn gc-atk${st.atk ? ' on' : ''}" data-act="gcAtk" aria-pressed="${!!st.atk}">⚔ 攻撃モーション ${st.atk ? 'ON' : 'OFF'}</button>` : ''}
        ${hairCosSelected(st.eq.tint) && hairUnsupported(sk.id) ? `<small class="sub"><b style="color:#ffb347">⚠ ${esc(sk.name)}は髪染めが効きません（見た目は変わりません）</b></small>` : ''}<small class="sub">タップで試着。${need ? `<b style="color:#ffb347">未入手が ${need} 点含まれています（試着のみ）</b>` : '入手済みの景品は「着る」で反映できます。'}</small></div></div>
    <div class="seg gc-tabs" role="tablist">${tabs}</div>
    <div class="gc-body">${body}</div>
    <div class="act" style="grid-template-columns:1fr 1fr 1fr">
      <button class="btn primary" data-act="gcApply" ${dirty && !need ? '' : 'disabled'}>着る</button>
      <button class="btn" data-act="gcReset" ${dirty ? '' : 'disabled'}>元に戻す</button>
      <button class="btn" data-act="gcClose">閉じる</button></div>`;
  $('#modal').hidden = false; G.modalOpen = true;
  if (st.atk && hasAtk) gcStartLoop(pf[0], pf[1]); else clearInterval(G._gcT);
  if (sc0) { sh0.scrollTop = sc0[0]; const bd1 = sh0.querySelector('.gc-body'); if (bd1) bd1.scrollTop = sc0[1]; }   // 試着のたびにスクロールが戻らないように
}
// ---------- 勇者タブの「見た目の着せ替え」（入手済みのものを選んで付け替える。引くのは福音のくじ） ----------
function lookModalHtml() {
  const p = G.p, g = ensureGacha(p), sk = CHAR_SKINS.find(s => s.id === p.skin) || CHAR_SKINS[0], tab = G._lookTab || 'outfit', cur = skinSel(sk);
  const cnt = {
    outfit: OUTFITS.filter(o => o.skin === sk.id && g.owned['outfit:' + o.id]).length + '/' + OUTFITS.filter(o => o.skin === sk.id).length,
    cos: COSMETICS.filter(c => g.owned['cos:' + c.id]).length + '/' + COSMETICS.length,
    frame: DEX_FRAMES.filter(f => g.owned['frame:' + f.id]).length + '/' + DEX_FRAMES.length,
    fin: (1 + FINISHERS.filter(f => f.skin === sk.id && g.owned['fin:' + f.id]).length) + '/' + (1 + FINISHERS.filter(f => f.skin === sk.id).length)
  };
  const tabs = [['outfit', '衣装'], ['cos', 'おまけ装備'], ['frame', '図鑑の飾り'], ['fin', 'トドメ演出']].map(([k, l]) => `<button class="seg-b ${tab === k ? 'on' : ''}" aria-pressed="${tab === k}" data-act="lmTab" data-tab="${k}">${l}<small>${cnt[k]}</small></button>`).join('');
  const none = (act, attrs, on, label) => `<button class="gc-card none${on ? ' on' : ''}" style="--qc:#9aa7b4" data-act="${act}" ${attrs} aria-pressed="${on}"><span class="gc-n">${label}</span></button>`;
  let body = '', miss = 0;
  if (tab === 'outfit') {
    const outs = OUTFITS.filter(o => o.skin === sk.id), own = outs.filter(o => g.owned['outfit:' + o.id]); miss = outs.length - own.length;
    body = `<div class="gc-slot"><b>衣装（${esc(sk.name)}）</b><div class="gc-grid">${none('lmOutfit', 'data-tier="0"', !cur, '基本の装い')}${own.map(o => gcItemCard('outfit', o.id, o.label, o.rar, true, cur === o.tier, 'lmOutfit', `data-tier="${o.tier}"`)).join('')}</div></div>`;
  } else if (tab === 'cos') {
    miss = COSMETICS.filter(c => !g.owned['cos:' + c.id]).length;
    body = COS_SLOTS.map(sl => `<div class="gc-slot"><b>${sl.name}</b><div class="gc-grid">${none('lmCos', `data-slot="${sl.k}" data-id=""`, !g.eq[sl.k], 'なし')}${COSMETICS.filter(c => c.slot === sl.k && g.owned['cos:' + c.id]).map(c => gcItemCard('cos', c.id, c.name, c.rar, true, g.eq[sl.k] === c.id, 'lmCos', `data-slot="${sl.k}" data-id="${c.id}"`)).join('')}</div></div>`).join('');
  } else if (tab === 'frame') {
    miss = DEX_FRAMES.filter(f => !g.owned['frame:' + f.id]).length;
    body = `<div class="gc-slot"><b>図鑑・実績の額縁</b><div class="gc-grid">${none('lmFrame', 'data-id=""', !g.frame, 'なし')}${DEX_FRAMES.filter(f => g.owned['frame:' + f.id]).map(f => gcItemCard('frame', f.id, f.name, f.rar, true, g.frame === f.id, 'lmFrame', `data-id="${f.id}"`)).join('')}</div></div>`;
  } else {
    const fins = FINISHERS.filter(f => f.skin === sk.id), own = fins.filter(f => g.owned['fin:' + f.id]); miss = fins.length - own.length;
    body = `<div class="gc-slot"><b>${esc(sk.name)}のトドメ演出（ボス撃破の前に出ます）</b><div class="gc-grid">${none('lmFin', 'data-id=""', !g.fin[sk.id], `基本<br><small>${esc(FIN_BASIC_NAMES[sk.id] || '')}</small>`)}${own.map(f => gcItemCard('fin', f.id, f.name, f.rar, true, g.fin[sk.id] === f.id, 'lmFin', `data-id="${f.id}"`)).join('')}</div></div>
      <label class="sub" style="display:flex;gap:8px;align-items:center;margin:8px 0 0"><input type="checkbox" data-act="innFinisher" ${G.opts.finisher !== false ? 'checked' : ''}> ボス撃破の「トドメ演出」を表示する</label>`;
  }
  const fr = DEX_FRAMES.find(f => f.id === g.frame), sample = fr ? `style="--dxb:${fr.bd};--dxg:${fr.glow};--dxbg:${fr.bg}"` : '';
  return `<h2 class="win" id="m-title">🎨 見た目の着せ替え</h2>
    <div class="gc-prev"><div class="gc-stage big">${heroWithCos(sk, 'width:130px;height:130px')}</div>
      <div class="gc-prev-r"><div class="gc-frame-sample${fr ? ' on' : ''}" ${sample}>図鑑の額縁</div>
        <button class="btn gc-atk on" data-act="lmPlay">▶ トドメ演出を見る</button>
        <small class="sub">タップするとすぐに着替わります。見た目は戦闘の強さに関係しません。</small></div></div>
    <div class="seg gc-tabs" role="tablist">${tabs}</div>
    <div class="gc-body">${body}</div>
    <p class="sub" style="margin:8px 0">${miss > 0 ? `未入手が ${miss} 点あります。福音のくじで集められます。` : 'すべて集めています。'}</p>
    <div class="act" style="grid-template-columns:1fr 1fr"><button class="btn" data-act="gachaCollection">📖 試着つき画面</button><button class="btn" data-act="gcClose">閉じる</button></div>`;
}
function openLookModal(tab, keepScroll) {
  const sh = $('#m-sheet'), bd = sh.querySelector('.gc-body'), sc = keepScroll ? [sh.scrollTop, bd ? bd.scrollTop : 0] : null;
  if (tab) G._lookTab = tab;
  sh.innerHTML = lookModalHtml(); G._lookModal = true;
  $('#modal').hidden = false; G.modalOpen = true;
  if (sc) { sh.scrollTop = sc[0]; const b2 = sh.querySelector('.gc-body'); if (b2) b2.scrollTop = sc[1]; }
}
function lmPlay() {
  const p = G.p, host = $('#m-sheet .gc-stage.big'); if (!host) return;
  host.style.position = 'relative';
  previewFinisher(currentFinisher(), host, p.skin || 'ruby');
}
function openHairNoEffectModal(name, act) {
  $('#m-sheet').innerHTML = `
    <h2 id="m-title">髪染めが効きません</h2>
    <p style="margin:10px 0;font-size:14px">${esc(name)}は兜と髪の境目をきれいに染め分けられないため、髪染めの対象外です。装備しても見た目は変わりません。</p>
    <div class="act"><button class="btn primary" data-act="${act || 'gachaCollection'}">わかった</button></div>`;
  $('#modal').hidden = false; G.modalOpen = true;
}
function gcClose() { clearInterval(G._gcT); G._gc = null; closeModal(); renderTown(); }

// ---------- 引く演出 ----------
function gachaRevealSkip() {
  if (G.headless || isReducedMotion()) return true;
  if (/[?&]reveal=1\b/.test(location.search)) return false;
  try { if (navigator.webdriver) return true; } catch (e) {}
  return false;
}
function openGachaResult(res) {
  const best = res.reduce((m, r) => Math.max(m, r.rar), 0), q0 = GACHA_RARITY[best], reveal = !gachaRevealSkip();
  const rows = res.map((r, i) => {
    const q = GACHA_RARITY[r.rar], tp = r.it.type === 'cos' ? 'おまけ装備' : r.it.type === 'title' ? '称号' : r.it.type === 'outfit' ? '衣装' : '図鑑の飾り';
    return `<div class="gc-res r${r.rar}" style="border-color:${q.color};--i:${i}"><b style="color:${q.color}">${q.name}</b><span>${esc(r.it.name)}<small> ${tp}</small></span>${r.isNew ? '<em>NEW</em>' : `<small class="sub">ダブり +💧${r.refund}</small>`}</div>`;
  }).join('');
  const sparks = best >= 2 ? Array.from({ length: best === 3 ? 18 : 10 }, (_, i) => `<b style="--a:${i * (360 / (best === 3 ? 18 : 10))}deg;--d:${(i % 4) * 0.08}s"></b>`).join('') : '';
  const rv = reveal ? `<div class="gc-rv rb${best}" data-act="gcSkip" style="--qc:${q0.color}" role="button" aria-label="演出をスキップ"><div class="gc-rv-bell"><svg viewBox="0 0 100 70"><path d="${BELL_PATH}" fill="currentColor" stroke="rgba(60,30,0,.5)" stroke-width="1.5"/></svg></div><i class="gc-rv-ring"></i><div class="gc-rv-sp">${sparks}</div><p class="gc-rv-t">${best === 3 ? '✨ SSR ✨' : best === 2 ? 'SR' : '…'}</p><small>タップでスキップ</small></div>` : '';
  $('#m-sheet').innerHTML = `<div class="gc-wrap${reveal ? ' reveal' : ''}">${rv}<h2 class="win" id="m-title">🔔 くじの結果</h2><div class="gc-resl">${rows}</div><p class="sub" style="margin:6px 0">残り 💧${fmt(ensureGacha(G.p).drops)}</p><div class="act"><button class="btn primary" data-act="closeTowerModal">閉じる</button></div></div>`;
  $('#modal').hidden = false; G.modalOpen = true;
  if (reveal) {
    try { Sound.play('bell'); } catch (e) {}
    const ms = best === 3 ? 2300 : best === 2 ? 1700 : 1300;
    G._gcRvT = setTimeout(gachaRevealEnd, ms);
    if (best >= 2) setTimeout(() => { try { Sound.play(best === 3 ? 'win' : 'levelup'); } catch (e) {} }, ms - 600);
  }
}
// 衣装CGに対応する衣装を初めて手に入れたら、その場面（短い物語＋1枚絵）を、くじの結果を閉じたあとに再生する
const OUTFIT_CG_STORY = { swim: 'CG_SEA', paleo: 'CG_SEA', yukata: 'CG_FEST', jinbei: 'CG_FEST', sailor: 'CG_SCHOOL', blazer: 'CG_SCHOOL', gakuran: 'CG_SCHOOL' };
function queueOutfitStories(res) {
  const p = G.p; if (!p || storySkip()) return;
  for (const r of res) {
    if (!r.isNew || r.it.type !== 'outfit') continue;
    const o = OUTFITS.find(x => x.id === r.it.id); if (!o) continue;
    const sid = OUTFIT_CG_STORY[o.tier]; if (!sid || !STORY[sid]) continue;
    const key = sid + '@' + o.skin;
    if (storySeen(p, 'CGS_' + sid + '_' + o.skin)) continue;
    G._storyQueue = G._storyQueue || [];
    if (!G._storyQueue.includes(key)) G._storyQueue.push(key);
  }
}
function gachaRevealEnd() {
  clearTimeout(G._gcRvT);
  const w = document.querySelector('.gc-wrap.reveal'); if (!w) return;
  w.classList.remove('reveal'); w.classList.add('shown');
  const el = w.querySelector('.gc-rv'); if (el) { el.classList.add('out'); setTimeout(() => el.remove(), 350); }
}

// ---------- ログインボーナス ----------
function loginClaimed(p) { return ensureGacha(p) && p.login.last === todayStr(); }
function loginBonusSkip() {
  if (G.headless) return true;
  if (/[?&]login=1\b/.test(location.search)) return false;
  try { if (navigator.webdriver) return true; } catch (e) {}
  return false;
}
// ルルの日替わりの一言（7日×3種）。累計ログイン日数のマイルストーンと、今日の日替わりダンジョンの案内つき
const LOGIN_LULU = [
  ['今日もよく来てくれました！', '1日目ですね。鐘の音も嬉しそうです。', '今日はどこへ潜りますか？'],
  ['2日目、いい調子ですね！', '昨日より少し強くなりましたか？', '無理せず、撤退も作戦のうちですよ。'],
  ['3日目！しずく、ちょっと多めです。', 'くじを引く日が楽しみですね！', '装備の見直しもおすすめです。'],
  ['4日目。もう里の人気者ですね。', 'ミレイさんが「顔色いいね」って言ってましたよ。', '今日は新しい場所を覗いてみませんか？'],
  ['5日目、しずくがまた増えますよ！', 'スキルのルート、迷ったら比較を見てみてください。', 'ボスの溜めの合図、見逃さないでくださいね。'],
  ['6日目！明日は大当たりです！', 'あと1日で7日目ですよ、楽しみですね。', '明日のために、今日は塔にも挑戦してみては？'],
  ['今日は7日目、大当たりだよ！', '7日目！いちばん多くもらえる日です！', 'おめでとうございます！とっておきの日ですよ！']
];
function loginLuluLine(p, day) {
  const n = p.login.claims + 1;   // 今日を含めた累計日数
  const lines = LOGIN_LULU[day] || LOGIN_LULU[0];
  let t = day === 6 ? lines[0] : lines[p.login.claims % lines.length];
  if (n === 30 || (n > 30 && n % 30 === 0)) t = `${n}日目！ずっと来てくれて、ありがとうございます。記念のしずく+${LOGIN_MILESTONE_BONUS}です！`;
  else if (n % 10 === 0) t = `${n}日目の記念日です！これからもよろしくお願いします！`;
  let extra = '';
  try { const th = dailyTheme(); if (th && th.name) extra = ` 今日の日替わりダンジョンは「${th.name}」です。`; } catch (e) {}
  return `${t}（累計${n}日目）${extra}`;
}
const LOGIN_MILESTONE_BONUS = 10;
function loginBonusPrompt() {
  const p = G.p; if (!p || loginBonusSkip() || (G.tutorial && !G.tutorial.done) || G._titleUp || G._storyUp || G.run) return;
  if (loginClaimed(p) || G.modalOpen) return;
  const day = p.login.claims % 7;
  const cells = LOGIN_REWARDS.map((n, i) => `<div class="lg-cell${i === LOGIN_REWARDS.length - 1 ? ' last' : ''}${i < day ? ' got' : i === day ? ' today' : ''}"><small>${i === LOGIN_REWARDS.length - 1 ? '✨ 7日目・大当たり ✨' : (i + 1) + '日目'}</small><b>💧${n}</b>${i < day ? '<span>✓</span>' : ''}</div>`).join('');
  const luluEx = day === LOGIN_REWARDS.length - 1 ? 'surprise' : 'joy', luluPng = NPC_PNG.guide[luluEx] || NPC_PNG.guide.normal;
  const lulu = `<div class="lg-lulu"><img class="tut-lulu-img" src="${luluPng}" alt="" draggable="false"><div class="tut-say"><span class="tut-name">ルル</span><div class="tut-text">今日のログインボーナスはこれだよ！<br>${esc(loginLuluLine(p, day))}</div></div></div>`;
  $('#m-sheet').innerHTML = `<h2 class="win" id="m-title">ログインボーナス</h2>${lulu}<p class="sub" style="margin:0 0 8px">毎日起動すると鐘のしずくがもらえます（休んでも途中から続けられます）。</p><div class="lg-grid">${cells}</div><p style="margin:10px 0 0">今日は <b>💧${LOGIN_REWARDS[day]}</b> をプレゼント！</p><div class="act"><button class="btn primary" data-act="loginClaim" id="m-login">受け取る</button></div>`;
  $('#modal').hidden = false; G.modalOpen = true;
  setTimeout(() => { const b = $('#m-login'); if (b) b.focus(); }, 0);
}
function loginClaim() {
  const p = G.p; if (!p || loginClaimed(p)) { closeModal(); return; }
  const total = p.login.claims + 1, mile = (total === 30 || (total > 30 && total % 30 === 0)) ? LOGIN_MILESTONE_BONUS : 0;
  const n = LOGIN_REWARDS[p.login.claims % 7] + mile;
  p.login.last = todayStr(); p.login.claims++; ensureGacha(p).drops += n;
  try { save(); } catch (e) {}
  closeModal(); toast(`💧 鐘のしずく +${n} を受け取りました`);
  if (G.view === 'town') renderTown();
}
