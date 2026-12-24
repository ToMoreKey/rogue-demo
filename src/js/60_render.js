/* ================= render: HUD ================= */
// 戦力が変わる操作（装備・鍛冶・スキル・極意）。操作直後のHUD更新で「戦力 A → B ▲」を表示する
const POWER_ACTS = { unequipAcc: 1, equip: 1, equipBest: 1, autoEquipNow: 1, smithUpgrade: 1, smithReforge: 1, smithRerollQuality: 1, spAlloc: 1, spAllocReset: 1, resetAllTrees: 1, switchBuild: 1, masteryUp: 1, masteryReset: 1, mEquip: 1 };
function showPowerChange(a, b) {
  const d = b - a, el = $('#h-pw');
  if (!el || d === 0) return;
  Sound.play(d > 0 ? 'equipUp' : 'equipDown');
  el.classList.remove('pw-up', 'pw-down'); void el.offsetWidth; el.classList.add(d > 0 ? 'pw-up' : 'pw-down');
  const fl = document.createElement('span'); fl.className = 'pw-float ' + (d > 0 ? 'up' : 'down');
  fl.textContent = (d > 0 ? '▲ +' : '▼ −') + fmt(Math.abs(d));
  el.appendChild(fl); setTimeout(() => fl.remove(), 1600);
  toast(`戦闘力 ${fmt(a)} → ${fmt(b)}（${d > 0 ? '+' : '−'}${fmt(Math.abs(d))}）${d > 0 ? '▲ 強くなった！' : '▼'}`);
  powerAfterimage(a, b);
}
// 戦闘力が上がると「大きくなる残像」、下がると「小さくなる残像」を画面中央に出す
function powerAfterimage(a, b) {
  if (G.headless || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  const up = b > a, rk = powerRank(b);
  const old = document.getElementById('pw-ghosts'); if (old) old.remove();
  const box = document.createElement('div'); box.id = 'pw-ghosts'; box.className = 'pw-ghosts ' + (up ? 'up' : 'down'); box.style.setProperty('--rc', up ? rk.color : '#7fa8ff'); // 下降は青系で区別
  let h = '';
  for (let i = 0; i < 4; i++) h += `<span class="pw-gh g${i}">${fmt(b)}</span>`;
  box.innerHTML = `<div class="pw-lab">戦闘力 ${rk.name}</div>${h}<span class="pw-gh main">${fmt(b)}</span><div class="pw-dl">${up ? '▲ +' : '▼ −'}${fmt(Math.abs(b - a))}</div>`;
  document.body.appendChild(box); setTimeout(() => box.remove(), 1900);
}
function renderHUD() {
  document.body.dataset.run = G.run ? '1' : '';   // 探索中は下のタブを隠す（CSS）
  lowHpWarn();
  const p = G.p, mh = maxHp(p), mm = maxMp(p), need = expNeed(p.lv);
  { const pw = playerPower(p); const pe = $('#h-pwv'); if (pe) pe.textContent = fmt(pw);
    const pc = $('#h-pw'); if (pc) { const rk = powerRank(pw); pc.style.setProperty('--rc', rk.color); pc.title = `戦闘力（攻撃＋防御＋HP/8＋MP/20）ランク：${rk.name}`; }
    if (G._pwPrev != null && pw !== G._pwPrev && G._pwArm && Date.now() - G._pwArm < 900 && !G.run && !G.headless) showPowerChange(G._pwPrev, pw);
    G._pwPrev = pw; }
  $('#h-lv').textContent = p.lv;
  $('#h-exp').textContent = p.lv >= lvCapOf(p) ? 'MAX' : `${fmt(p.exp)} / ${fmt(need)}`;
  $('#h-expbar').style.width = (p.lv >= lvCapOf(p) ? 100 : clamp(p.exp / need * 100, 0, 100)) + '%';
  $('#h-hp').textContent = `${fmt(p.hp)} / ${fmt(mh)}`;
  $('#h-hpbar').style.width = clamp(p.hp / mh * 100, 0, 100) + '%';
  $('#h-hpg').classList.toggle('low', p.hp / mh < 0.3);
  $('#h-mp').textContent = `${fmt(p.mp)} / ${fmt(mm)}`;
  $('#h-mpbar').style.width = clamp(p.mp / mm * 100, 0, 100) + '%';
  $('#h-gold').textContent = fmt(p.gold); $('#h-bank').textContent = fmt(p.bank); $('#h-sp').textContent = fmt(p.sp);
}

/* ================= render: town ================= */
function renderTown() {
  document.body.dataset.fac = G.townView || 'plaza';   // お店に入っているときだけ G・預金を出す
  if (G.townView === 'plaza') {
    renderPlaza();
  } else {
    renderFacility(G.townView);
  }
}

function viewHero(id, icon, title, sub) {
  return `<div class="view-hero" style="--scene:${sceneUri(id)};--ac:${SCENE_ACCENT[id] || '#9fb'}"><span class="vh-ic">${icon}</span><div class="vh-tx"><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div></div>`;
}

function soundPanelHtml() {
  const vl = ['小', '中', '大'], sv = (G.opts.seVol | 0), bv = (G.opts.bgmVol | 0), seO = G.opts.se !== false, bgO = G.opts.bgm !== false;
  const seg = (act, cur) => vl.map((l, i) => `<button class="btn small ${cur === i ? 'on' : ''}" data-act="${act}" data-v="${i}" aria-pressed="${cur === i}">${l}</button>`).join('');
  return `<div class="row" style="gap:6px;align-items:center;flex-wrap:wrap"><button class="btn small ${seO ? 'on' : ''}" data-act="seToggle" aria-pressed="${seO}">効果音：${seO ? 'ON' : 'OFF'}</button>${seg('seVolSet', sv)}</div>
  <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap;margin-top:6px"><button class="btn small ${bgO ? 'on' : ''}" data-act="bgmToggle" aria-pressed="${bgO}">BGM：${bgO ? 'ON' : 'OFF'}</button>${seg('bgmVolSet', bv)}</div>
  <p class="sub" style="margin:6px 0 0;font-size:11px">効果音・BGMはすべて端末内で合成しています。音量は小・中・大の3段階です（BGMは既定OFF）。</p>`;
}
function renderPlaza() {
  const p = G.p;
  const hpFull = p.hp >= maxHp(p);
  const hpNote = hpFull
    ? `HP ${fmt(p.hp)} / ${fmt(maxHp(p))}（満タン）`
    : `HP ${fmt(p.hp)} / ${fmt(maxHp(p))}　全快まであと約${Math.ceil((maxHp(p) - p.hp) / 2)}秒`;

  const FACILITIES = [
    { v: 'inn',   icon: '🏨', name: '宿屋「満月亭」',   desc: 'アイテム購入・MP回復' },
    { v: 'smith', icon: '🔨', name: '鍛冶屋「鉄の大地」', desc: '武器・防具・アクセサリーの強化' },
    { v: 'gacha', icon: '🔔', name: '福音のくじ',       desc: '鐘のしずくで回す・着せ替え' },
    { v: 'shop',  icon: '💰', name: 'よろず屋「トトの店」', desc: 'アイテム購入・売却・自動売却設定' },
    { v: 'bank',  icon: '🏦', name: '福音銀行',         desc: 'ゴールドの預け入れ・引き出し' },
    { v: 'range', icon: '🎯', name: '演習場',           desc: '木人で最大・平均火力を測る' },
  ];
  if (monetMode() !== 'free') FACILITIES.push({ v: 'premium', icon: '💎', name: 'プレミアム売店', desc: '4倍速・広告スキップ（買い切り）' });

  $('#view-town').innerHTML = `
    ${viewHero('town', '🏘️', '福音の里　広場', `ここにいる間、HPが1秒ごとに <b>+2</b> 回復します。<br><b>${esc(hpNote)}</b>`)}
    <div class="panel plaza-fac"><div class="plaza-grid">
        ${FACILITIES.map(f => `
          <button class="plaza-btn" data-act="townEnter" data-v="${f.v}" aria-label="${esc(f.name)}　${esc(f.desc)}" title="${esc(f.desc)}">
            <span class="plaza-icon">${f.icon}</span>
            <span class="plaza-name">${f.name}</span>
          </button>`).join('')}
      </div></div>
    ${npcHtml('guide')}
    ${(() => { if (!goalsVisible(p)) return ''; const gs = goalState(p), done = gs.filter(x => x.ok).length;
      if (p.goalsHidden) return `<div class="panel goal-card mini"><span>🎯 はじめの目標 <small>${done}/${gs.length}</small></span><button class="btn small" data-act="showGoals" aria-label="はじめの目標を開く">開く ▼</button></div>`;
      return `<div class="panel goal-card"><h2 style="margin:0 0 6px">🎯 はじめの目標 <small>${done}/${gs.length}</small></h2>${gs.map(({ g, ok }) => `<div class="goal-row${ok ? ' ok' : ''}"><span class="goal-ck">${ok ? '✔' : '○'}</span><span class="goal-tx">${esc(g.text)}</span>${ok ? '' : `<button class="btn small" data-act="goalGo" data-g="${g.go}">行く</button>`}</div>`).join('')}<button class="btn small" style="margin-top:6px" data-act="hideGoals">最小化 ▲</button></div>`; })()}
    <div class="plaza-foot"><button class="btn small news-btn" data-act="newsOpen" aria-label="お知らせ${newsUnread() ? '（未読あり）' : ''}">📰 お知らせ${newsUnread() ? '<span class="news-dot"></span>' : ''}</button> <button class="btn small" data-act="toTitle">🏠 タイトルへもどる</button></div>`;
}

// 強化の注意書き（失敗時に★が下がる可能性）
function smithRiskHtml(it) {
  if (!SMITH_RULE.on || it.star >= SMITH_MAX_STAR) return '';
  const c = smithChance(it), down = it.star > tierOf(it) ? Math.round((1 - c.rate) * (1 - c.keep) * 100) : 0;
  return c.rate >= 1 ? '' : `<span class="sub" style="font-size:11px;align-self:center">${c.pity ? `救済+${Math.round(c.pity * 100)}%・` : ''}失敗${Math.round((1 - c.rate) * 100)}%${down > 0 ? `（★ダウン${down}%）` : '（★は下がらない）'}</span>`;
}
// 鍛冶屋のヘルプ（強化のルール説明）
function smithHelpHtml() {
  const R = SMITH_RULE, pc = v => Math.round(v * 100) + '%';
  const rows = [];
  for (let s = 1; s < SMITH_MAX_STAR; s++) {
    const st = STONE_REQ[s] ? STONES.find(x => x.id === STONE_REQ[s]) : null;
    const rate = R.rate[s] != null ? R.rate[s] : 1, keep = s <= 4 ? 1 : (R.keep[s] != null ? R.keep[s] : 0);
    rows.push(`<tr><td>★${s}→${s + 1}</td><td>${st ? esc(st.name) : 'なし'}</td><td><b>${pc(rate)}</b></td><td>${rate >= 1 ? '—' : keep >= 1 ? '維持（下がらない）' : `維持${pc(keep)}／★−1 ${pc(1 - keep)}`}</td></tr>`);
  }
  return `<h2 id="m-title">鍛冶屋のヘルプ</h2>
    <div style="max-height:60vh;overflow:auto">
      <h3 style="font-size:14px;margin:0 0 4px">強化のしくみ</h3>
      <p class="sub" style="margin:0 0 8px">Gold と強化石を使って★を上げます。強化しても装備は別の品に変わらず、名前と見た目は拾ったときのまま、強化した分が「+n」で付き、攻撃力・防御力などの数値だけが上がります。</p>
      <h3 style="font-size:14px;margin:0 0 4px">成功率と失敗</h3>
      <div style="overflow-x:auto"><table class="rng-tb" style="width:100%"><thead><tr><th>強化</th><th>必要な石</th><th>成功率</th><th>失敗したとき</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>
      <p class="sub" style="margin:6px 0 8px">失敗しても、石とGoldは消費されます。★が下がるときも、拾ったときの★（母体）より下にはなりません。</p>
      <h3 style="font-size:14px;margin:0 0 4px">連続失敗の救済</h3>
      <p class="sub" style="margin:0 0 8px">同じ装備で失敗が続くと、1回ごとに成功率が+${pc(R.pityStep)}（最大+${pc(R.pityCap)}）上がります。成功するとリセットされます。</p>
      <h3 style="font-size:14px;margin:0 0 4px">🛡️ 鍛冶の守り札</h3>
      <p class="sub" style="margin:0 0 8px">「守り札を使う」にチェックを入れると、失敗しても★が下がりません。★が下がる場面だけ1枚消費します。L〜Oの極級クリアで${pc(R.charmDropChance)}の確率で手に入るほか、広告でも入手できます。</p>
      <h3 style="font-size:14px;margin:0 0 4px">図鑑と装い</h3>
      <p class="sub" style="margin:0 0 8px">装備図鑑と装い（見た目）は、その★の装備をドロップで手に入れたときに解放されます。強化だけでは解放されません。</p>
      <h3 style="font-size:14px;margin:0 0 4px">特性を振り直す（再鍛造）</h3>
      <p class="sub" style="margin:0 0 8px">武器と防具の特性を付け直します（Goldのみ）。武器は72%、防具は50%で特性が1個付きます（付かないこともあります）。★9神話は特性の数も振り直します。アクセサリーは対象外です。</p>
      <h3 style="font-size:14px;margin:0 0 4px">品質を振り直す</h3>
      <p class="sub" style="margin:0">武器と防具の品質（50〜100%）を振り直します（Goldのみ）。結果はそのまま反映され、下がることもあります。高額なので、1回目は確認表示になり、もう一度押すと実行されます。</p>
    </div>
    <div class="act"><button class="btn primary" data-act="smithHelpClose">閉じる</button></div>`;
}
function renderFacility(fac) {
  const p = G.p;
  let content = '';

  if (fac === 'gacha') {
    content = renderGachaFacility(p);
  } else if (fac === 'range') {
    content = renderRangeFacility(p);
  } else if (fac === 'premium') {
    content = `<h2>💎 プレミアム売店</h2><p class="sub" style="margin:0 0 10px">4倍速・広告スキップ・お得セット（すべて買い切り）。購入済みの内容は、端末を変えても「購入を復元」で戻せます。</p><div class="stack" style="gap:8px">${monetShopHtml(true)}</div>`;
  } else if (fac === 'inn') {
    content = `
      <h2>宿屋「満月亭」</h2>
      <p class="sub">MPを無料で全回復します。</p>
      <button class="btn primary" id="btn-inn" data-act="inn">泊まる（無料）</button>
      <label class="sub" style="display:flex;gap:8px;align-items:center;margin:12px 0 0"><input type="checkbox" id="inn-cg-skip" data-act="innCgSkip" ${G.opts.skipCg ? 'checked' : ''}> 1枚絵の表示スキップ</label>
      <p class="sub" style="margin:4px 0 0;font-size:11.5px">チェックを外しておくと、泊まるたびに起き上がる1枚絵が出ます。チェックを入れても、初めて泊まったときに図鑑のCGには解放されます。</p>`;
  } else if (fac === 'shop') {
    const shopPills = RARITY.slice(0, 4).map((r, i) => {
      const n = p.bag.filter(it => it.rarity === i && !it.locked).length;
      return `<button class="pill r${i} ${G.shopSel[i] ? 'on' : ''}" aria-pressed="${G.shopSel[i]}" data-act="shopToggle" data-i="${i}">${r.name} ${n}個</button>`;
    }).join('');
    const t = p.bag.filter(it => !it.locked && G.shopSel[it.rarity]);
    const total = t.reduce((s, it) => s + sellValue(it), 0);
    const shopSum = t.length ? `売却対象 ${t.length}個　合計 ${fmt(total)}G` : '売却対象はありません（上のボタンで対象のレアリティを切り替えられます）';
    const autoLabels = ['OFF', 'コモン以下', 'レア以下', 'ユニーク以下', '全て'];
    const autoPills = autoLabels.map((lbl, i) => {
      const v = i - 1;
      return `<button class="pill ${G.autoSellRarity === v ? 'on' : ''}" aria-pressed="${G.autoSellRarity === v}" data-act="autoSellRaritySet" data-v="${v}">${lbl}</button>`;
    }).join('');
    const autoNote = G.autoSellRarity === -1
      ? '自動売却は無効です。'
      : `ダンジョンで入手した装備のうち、${autoLabels[G.autoSellRarity + 1]}を自動売却します。`;
    const shopBuyHtml = SHOP_ITEMS.map(it => {
      const owned = it.kind === 'potion' ? (p.potions[it.key] || 0) : (p.stones[it.key] || 0);
      const maxOwned = it.kind === 'potion' ? POTION_CAP : 999;
      const canBuy = p.gold >= it.price && owned < maxOwned;
      return `<div class="smith-item">
        <div class="it-h"><span class="it-name">${esc(it.name)}</span><span class="sub" style="margin-left:auto">所持: <b>${owned}</b>${it.kind === 'potion' ? ` / ${POTION_CAP}` : ''}</span></div>
        <div class="it-meta"><span>${esc(it.desc)}</span><span>価格 <b>${fmt(it.price)}G</b></span></div>
        <button class="btn small${canBuy ? ' primary' : ''}" data-act="buyShop" data-id="${it.id}" ${canBuy ? '' : 'disabled'}>購入 (${fmt(it.price)}G)</button>
      </div>`;
    }).join('');
    content = `
      <h2>ショップ</h2>
      ${hintBox('shop', '不要な装備はここで売ってゴールドに。今の装備より強いものは売らずに、装備タブで切り替えましょう。')}
      <h3 style="font-size:14px;margin:4px 0">購入（薬・強化石）</h3>
      <p class="sub" style="margin:0 0 8px">ダンジョン攻略に使う薬や、鍛冶屋で使う強化石を購入できます。</p>
      <div class="stack" style="gap:8px;margin-bottom:14px">${shopBuyHtml}${(() => {
        const maxed = (p.buildSlots | 0) >= BUILD_MAX - 1, pr = maxed ? 0 : buildBookPrice(p), ok = !maxed && p.gold >= pr;
        return `<div class="smith-item"><div class="it-h"><span class="it-name">📘 ビルドの書</span><span class="sub" style="margin-left:auto">ビルド枠: <b>${buildCount(p)}/${BUILD_MAX}</b></span></div>
        <div class="it-meta"><span>スキルの振り方を別枠で保存できる（全キャラ共通で+1枠）</span>${maxed ? '' : `<span>価格 <b>${fmt(pr)}G</b></span>`}</div>
        <button class="btn small${ok ? ' primary' : ''}" data-act="buyBuildBook" ${ok ? '' : 'disabled'}>${maxed ? '最大です' : `購入 (${fmt(pr)}G)`}</button></div>`;
      })()}</div>
      <hr style="margin:14px 0;border:none;border-top:1px solid var(--bd)">
      <h3 style="font-size:14px;margin:0 0 4px">装備の一括売却</h3>
      <p class="sub">バッグの装備を一括で売却します。装備中とロック中の品は売りません。</p>
      <div class="pill-row" id="shop-pills">${shopPills}</div>
      <p class="sub" id="shop-sum" style="margin:0 0 10px">${shopSum}</p>
      <button class="btn primary" id="btn-sell" data-act="sell" ${!t.length ? 'disabled' : ''}>一括売却</button>
      <hr style="margin:14px 0;border:none;border-top:1px solid var(--bd)">
      <h3 style="font-size:14px;margin:0 0 4px">自動売却フィルター</h3>
      <p class="sub" style="margin:0 0 8px">ダンジョンで拾った装備を自動で売却します。ロック中の品は売りません。</p>
      <div class="pill-row" id="auto-sell-pills">${autoPills}</div>
      <p class="sub" id="auto-sell-note" style="margin:6px 0 0">${autoNote}</p>`;
  } else if (fac === 'smith') {
    const smithCard = it => {
      const maxed = it.star >= SMITH_MAX_STAR;
      const cost = smithCost(it);
      const stoneId = STONE_REQ[it.star];
      const stReq = stoneId ? STONES.find(s => s.id === stoneId) : null;
      const hasStone = stReq ? (p.stones[stReq.id] || 0) >= 1 : true;
      const canAfford = p.gold >= cost;
      const canUpgrade = !maxed && canAfford && hasStone;
      const rfCost = reforgeCost(it);
      const canReforge = it.slot !== 'acc' && p.gold >= rfCost;
      const rqCost = rerollQualityCost(it), canRq = it.slot !== 'acc' && p.gold >= rqCost, rqArm = G._rrArm === String(it.id);
      const loc = it === p.weapon ? '装備中・武器' : it === p.armor ? '装備中・防具' : accList(p).includes(it) ? '装備中・アクセ' : 'カバン';
      const cs = smithChance(it), nx = maxed ? it : Object.assign({}, it, { star: it.star + 1 });
      const down = it.star > tierOf(it) ? Math.round((1 - cs.rate) * (1 - cs.keep) * 100) : 0, ratePct = Math.round(cs.rate * 100);
      const rateCls = cs.rate >= 1 ? 'ok' : down > 0 ? 'bad' : 'mid';
      const effNow = it.slot === 'acc' ? accText(it) : `戦力 <b>${fmt(gearPower(it))}</b>`, effNx = maxed ? '' : it.slot === 'acc' ? accText(nx) : `<b class="sm-up">${fmt(gearPower(nx))}</b>`;
      const why = maxed ? '' : !hasStone ? `${stReq.name}が足りません` : !canAfford ? 'Goldが足りません' : '';
      return `<div class="smith-item">
        <div class="it-h"><span class="it-id">${itemIcon(it)}<span class="it-name">${esc(itemName(it))}</span></span><span class="it-star">${'★'.repeat(it.star)}${maxed ? '' : '☆'.repeat(SMITH_MAX_STAR - it.star)}</span></div>
        <div class="it-meta"><span class="rc r${it.rarity}">${RARITY[it.rarity].name}</span><span>${esc(loc)}</span>${typeof it.roll === 'number' ? `<span>品質 <b>${Math.round(it.roll * 100)}%</b></span>` : ''}${itemProps(it).map(k => `<span class="badge ${k}">${propMeta(it.slot, k)?.name || k}</span>`).join('')}</div>
        ${maxed ? '<p class="sm-max">★MAX まで強化済みです</p>' : `<div class="sm-plan">
          <div class="sm-stars"><span>★${it.star}</span> → <span class="sm-nx">★${it.star + 1}</span><span class="sm-rate ${rateCls}">成功率 ${ratePct}%</span></div>
          <div class="sm-eff">${effNow} → ${effNx}</div>
          <div class="sm-cost">費用 <b class="${canAfford ? '' : 'sm-short'}">${fmt(cost)}G</b>${stReq ? ` ＋ <span style="color:${stReq.color}">${stReq.name} ×1</span><small class="${hasStone ? '' : 'sm-short'}">（所持 ${p.stones[stReq.id] || 0}）</small>` : ''}</div>
          ${down > 0 ? `<div class="sm-warn">⚠ 失敗すると★が下がります（${down}%）${cs.pity ? `　救済+${Math.round(cs.pity * 100)}%` : ''}</div>` : cs.rate < 1 ? `<div class="sm-note">失敗しても★は下がりません${cs.pity ? `（救済+${Math.round(cs.pity * 100)}%）` : ''}</div>` : ''}
          <button class="btn sm-go${canUpgrade ? ' primary' : ''}" data-act="smithUpgrade" data-id="${it.id}" ${canUpgrade ? '' : 'disabled'}>★${it.star + 1}に強化する　${fmt(cost)}G</button>
          ${why ? `<div class="sm-note sm-short">${esc(why)}</div>` : ''}
          ${down > 0 ? `<label class="sm-charm"><input type="checkbox" data-act="toggleCharm" ${G.useCharm ? 'checked' : ''} ${(p.charms || 0) > 0 ? '' : 'disabled'}> 守り札を使う<small>（所持 ${p.charms || 0} 枚・失敗しても★が下がらない）</small></label>` : ''}
        </div>`}
        ${it.slot !== 'acc' ? `<div class="sm-sub"><button class="btn small" data-act="smithReforge" data-id="${it.id}" ${canReforge ? '' : 'disabled'}>特性を振り直す (${fmt(rfCost)}G)</button><button class="btn small${rqArm ? ' danger' : ''}" data-act="smithRerollQuality" data-id="${it.id}" ${canRq ? '' : 'disabled'}>${rqArm ? `⚠ もう一度押すと品質 ${Math.round(it.roll * 100)}% を振り直す` : `品質を振り直す (${fmt(rqCost)}G)`}</button></div>` : ''}
      </div>`;
    };
    const equipped = [p.weapon, p.armor, ...accList(p)].filter(Boolean);
    const bagBy = sl => p.bag.filter(x => x.slot === sl).sort((x, y) => y.star - x.star || y.rarity - x.rarity || gearPower(y) - gearPower(x));
    const tabs = [['weapon', '武器'], ['armor', '防具'], ['acc', 'アクセ']];
    const tab = tabs.some(t => t[0] === G.smithTab) ? G.smithTab : 'weapon';
    const nBag = p.bag.filter(x => ['weapon', 'armor', 'acc'].includes(x.slot)).length;
    const modeTabs = `<div class="seg" style="grid-template-columns:1fr 1fr"><button class="seg-b ${G.smithBag ? '' : 'on'}" aria-pressed="${!G.smithBag}" data-act="smithBagClose">装備中（${equipped.length}）<small style="display:block;font-size:10px;opacity:.8">武器・防具・アクセ</small></button><button class="seg-b ${G.smithBag ? 'on' : ''}" aria-pressed="${!!G.smithBag}" data-act="smithBag">🎒 カバン（${nBag}）<small style="display:block;font-size:10px;opacity:.8">武器${bagBy('weapon').length}・防具${bagBy('armor').length}・アクセ${bagBy('acc').length}</small></button></div>`;
    let smithHTML;
    if (G.smithBag) {
      const list = bagBy(tab);
      smithHTML = `<div class="seg" style="grid-template-columns:repeat(3,1fr)">${tabs.map(t => `<button class="seg-b ${t[0] === tab ? 'on' : ''}" aria-pressed="${t[0] === tab}" data-act="smithTab" data-t="${t[0]}">${t[1]}（${bagBy(t[0]).length}）</button>`).join('')}</div>
        <p class="sub" style="margin:6px 0">カバンの${esc(tabs.find(t => t[0] === tab)[1])}（★が高い順）</p>
        ${list.length ? list.map(smithCard).join('') : '<p class="empty">カバンにこの種類の装備はありません。</p>'}`;
    } else {
      smithHTML = equipped.length ? equipped.map(smithCard).join('') : '<p class="empty">装備中の品がありません。</p>';
    }
    const owned = STONES.filter(x => (p.stones[x.id] || 0) > 0);
    content = `
      <div class="row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">鍛冶屋「鉄の大地」</h2><button class="btn small" data-act="smithHelp" aria-label="強化のヘルプ">❓ ヘルプ</button></div>
      <div class="sm-strip"><span class="chip">G <b>${fmt(p.gold)}</b></span><span class="chip">🛡️ 鍛冶の守り札 <b>${p.charms || 0}</b></span>${owned.length ? owned.map(x => `<span class="chip" style="color:${x.color}">${x.name} <b>${p.stones[x.id]}</b></span>`).join('') : '<span class="chip">強化石 <b>0</b></span>'}</div>
      ${adButtonHtml('charm')}
      ${modeTabs}
      <div id="smith-items" class="stack" style="gap:8px;margin-top:8px">${smithHTML}</div>`;
  } else if (fac === 'bank') {
    content = `
      <h2>福音銀行</h2>
      <p class="sub">預けたお金は、探索に失敗しても半減されません。</p>
      <div class="bank-grid">
        <div class="span"><label for="bank-amt" class="sub" style="display:block;margin-bottom:4px">金額（G）</label><input id="bank-amt" type="number" inputmode="numeric" min="1" step="1" value="100"></div>
        <button class="btn" data-act="dep">預ける</button>
        <button class="btn" data-act="wd">引き出す</button>
        <button class="btn small" data-act="depAll">所持金を全額預ける</button>
        <button class="btn small" data-act="wdAll">預金を全額引き出す</button>
      </div>`;
  }

  const FAC_NAMES = { inn: '宿屋「満月亭」', shop: 'よろず屋「トトの店」', smith: '鍛冶屋「鉄の大地」', bank: '福音銀行', gacha: '福音のくじ', range: '演習場', premium: 'プレミアム売店' };
  $('#view-town').innerHTML = `
    ${viewHero((fac === 'gacha' || fac === 'premium' || fac === 'range') ? 'town' : fac, { inn: '🏨', shop: '💰', smith: '🔨', bank: '🏦', gacha: '🔔', range: '🎯', premium: '💎' }[fac] || '', FAC_NAMES[fac] || '', '')}
    <div class="facility-back-bar">
      <button class="btn small" data-act="townBack">← 広場に戻る</button>
    </div>
    ${npcHtml(fac)}
    <div class="panel">${content}</div>`;
}

/* ================= render: dungeon select ================= */
function dgSection(label, sub) { return `<h3 class="dg-sec"><span>${label}</span><small>${sub}</small></h3>`; }
function dgBanner(id, letter, title, subtitle, spr, badge) {
  return `<div class="dc-banner" style="--scene:${sceneUri(id)};--ac:${SCENE_ACCENT[id] || '#9fb'}">
    ${spr ? `<div class="dc-spr">${spr}</div>` : ''}
    <div class="dc-title"><span class="dc-letter">${letter}</span><div><h2>${title}</h2><span class="dc-sub">${subtitle}</span></div>${badge || ''}</div></div>`;
}
function dgNextGoal(p) {
  for (const d of DUNGEONS) {
    if (!isDungeonUnlocked(p, d)) continue;
    for (const df of DIFFS) {
      if (!isDiffUnlocked(p, d, df)) continue;
      if (!(p.cleared && p.cleared[d.id] && p.cleared[d.id][df.id])) return { d, df };
    }
  }
  return null;
}
function dgBadge(p, d, goal) {
  if (!isDungeonUnlocked(p, d)) return '<span class="dc-badge b-lock">🔒未解放</span>';
  const cm = (p.cleared && p.cleared[d.id]) || {};
  const n = DIFFS.filter(df => cm[df.id]).length;
  const rec = goal && goal.d.id === d.id ? '<span class="dc-badge b-rec">★おすすめ</span>' : '';
  if (n === DIFFS.length) return rec + '<span class="dc-badge b-done">踏破済み</span>';
  if (n === 0) return rec + '<span class="dc-badge b-new">未踏破</span>';
  return rec + `<span class="dc-badge b-part">踏破 ${n}/${DIFFS.length}</span>`;
}
// ---- ダンジョン別ドロップ一覧 ----
function dgDropEntries(d) {
  const sel = [];
  const all = [...new Set(DIFFS.flatMap(df => df.stars.map(a => a[0])))].filter(s => s <= (d.maxStar || MAX_STAR)).sort((a, b) => a - b);
  const stars = [...all]; for (let s = (d.maxStar || MAX_STAR) + 1; s <= (d.bossMaxStar || 0); s++) stars.push(s);
  for (const slot of ['weapon', 'armor', 'acc']) sel.push({ cat: slot, items: stars.map(s => ({ key: slot + '_' + s, slot, star: s, boss: s > (d.maxStar || MAX_STAR) })) });
  const sid = ['D', 'E', 'F'].includes(d.id) ? 'stone_time' : ['H', 'I'].includes(d.id) ? 'stone_core' : d.id === 'O' ? 'stone_genesis' : (STONES.find(x => x.dId === d.id) || {}).id;
  const etc = [];
  if (sid) etc.push({ key: sid, stone: STONES.find(x => x.id === sid) });
  etc.push({ key: 'potion_hp', potion: '生命の薬' }, { key: 'potion_mp', potion: '魔力の薬' });
  sel.push({ cat: 'etc', items: etc });
  return sel;
}
// ---- 装備の詳細（説明）画面 ----
function gearInfoHtml(slot, star, kind) {
  const p = G.p;
  let nm, flavor, ic, tbl = '', how = '', props = '';
  const rows = fn => RARITY.map((r, i) => `<tr><td class="r${i}"><b class="gi-rar">${r.name}</b></td><td>${fn(i)}</td></tr>`).join('');
  if (slot === 'weapon') {
    nm = gearBaseName('weapon', star, p.skin); flavor = gearDesc('weapon', star, p.skin); ic = itemIcon({ slot, star });
    tbl = rows(i => `攻撃力 +${Math.round(WEAPON_BASE[star] * RARITY[i].mult)}（品質100%）`);
    how = '攻撃力 ＝ ★ごとの基礎値 × レア度の倍率 × 品質（50〜100%）。実際の攻撃は「基本ATK（8＋Lv×2）＋武器の攻撃力」にスキル・極意の倍率が掛かります。同じ★でもレア度と品質で強さが変わります。';
    props = Object.values(PROPS).map(x => `<div><span class="badge">${x.name}</span> <span class="it-desc">${x.desc}</span></div>`).join('') + '<p class="sub" style="margin:4px 0 0">特性は武器のみ。ドロップ時に30%の確率で1つ付きます（★9神話は再鍛造で複数付くことも）。</p>';
  } else if (slot === 'armor') {
    nm = gearBaseName('armor', star, p.skin);
    flavor = gearDesc('armor', star, p.skin); ic = itemIcon({ slot, star });
    tbl = rows(i => `防御力 +${Math.round(ARMOR_BASE[star] * RARITY[i].mult)}（品質100%）`);
    how = '防御力 ＝ ★ごとの基礎値 × レア度の倍率 × 品質（50〜100%）。実際の防御は「基本DEF（2＋Lv）＋防具の防御力」に極意の倍率が掛かります。受けるダメージは、防御が高いほど減ります。';
    props = Object.values(ARMOR_PROPS).map(x => `<div><span class="badge">${x.name}</span> <span class="it-desc">${x.desc}</span></div>`).join('') + '<p class="sub" style="margin:4px 0 0">防具の特性は★9神話のドロップ品にだけ付きます。</p>';
  } else if (kind === 'all') {
    nm = ACC_MATS[star] + 'アクセサリー'; flavor = '宝箱から出る補助装備。種類ごとに効果が違い、2枠まで同時に装備できます。'; ic = itemIcon({ slot: 'acc', kind: 'hp', star });
    how = '効果 ＝ ★ごとの基礎値 × レア度の倍率 × 品質（50〜100%）。装備中のアクセサリーの効果は足し算になり、種類ごとに合計の上限があります。';
    tbl = Object.entries(ACC_KINDS).map(([kk, k]) => `<tr><td>${esc(k.name)}</td><td>${k.short} +${Math.round(k.base[star - 1] * 10) / 10}%〜+${Math.round(k.base[star - 1] * ACC_RMULT[4] * 10) / 10}%（上限 ${Math.round(k.cap * 100)}%）<br><span class="it-desc">${esc(ACC_DESC[kk])}</span></td></tr>`).join('');
    props = Object.values(ACC_PROPS).map(x => `<div><span class="badge">${x.name}</span> <span class="it-desc">${x.desc}</span></div>`).join('') + '<p class="sub" style="margin:4px 0 0">特性はドロップ時に25%の確率で1つ付きます。</p>';
  } else {
    const k = ACC_KINDS[kind] || ACC_KINDS.hp;
    nm = ACC_MATS[star] + k.name; flavor = ACC_DESC[kind] || ACC_DESC.hp; ic = itemIcon({ slot: 'acc', kind, star });
    tbl = rows(i => `${k.short} +${Math.round(k.base[star - 1] * ACC_RMULT[i] * 10) / 10}%（品質100%）`);
    how = `効果 ＝ ★ごとの基礎値 × レア度の倍率 × 品質（50〜100%）。装備中のアクセサリーの効果は足し算になり、${k.short}の合計は最大 +${Math.round(k.cap * 100)}% までです。2枠とも同じ種類でも構いません。`;
    props = Object.values(ACC_PROPS).map(x => `<div><span class="badge">${x.name}</span> <span class="it-desc">${x.desc}</span></div>`).join('') + '<p class="sub" style="margin:4px 0 0">特性はドロップ時に25%の確率で1つ付きます。</p>';
  }
  return `<div class="gi-head"><span class="gi-ic">${ic}</span><div><b>${esc(nm)}</b><div class="it-star">${'★'.repeat(star)}</div></div></div>
    <p class="gi-flavor">${esc(flavor)}</p>
    <p class="slot-t">効果のしくみ</p><p class="sub" style="margin:0">${how}</p>
    <p class="slot-t">${kind === 'all' ? '種類ごとの効果（コモン〜神話）' : 'レア度ごとの数値'}</p><table class="gi-tbl">${tbl}</table>
    <p class="slot-t">つく特性</p>${props}`;
}
function openGearInfo(slot, star, kind, back) {
  G._infoBack = back || null;
  $('#m-sheet').innerHTML = `<h2 id="m-title">📖 装備の説明</h2><div class="stack" style="gap:8px">${gearInfoHtml(slot, Number(star), kind)}</div><div class="act"><button class="btn primary" data-act="gearInfoClose">${back ? '戻る' : '閉じる'}</button></div>`;
  $('#modal').hidden = false; G.modalOpen = true;
}
// ---- 敵の詳細（図鑑から。説明文とモーション再生） ----
function openEnemyInfo(id) {
  const p = G.p, grp = dexEnemyGroups().find(g => g.list.some(e => e.id === id));
  const e = grp && grp.list.find(x => x.id === id);
  if (!e) return;
  const rec = (p.dex && p.dex.enemies && p.dex.enemies[id]) || {}, im = ENEMY_IMG[id];
  G._eiId = id;
  $('#m-sheet').innerHTML = `<h2 id="m-title">👾 ${esc(e.name)}</h2><div class="stack" style="gap:8px">
    <div class="ei-stage"><div class="ei-spr" id="ei-spr" style="--sz:${im ? im.sz : 1}">${enemyArt(e, e.dId)}</div></div>
    <p class="sub" style="margin:0;text-align:center">${esc(grp.title)}　／　撃破 ${rec.kills || 0}</p>
    <p class="it-desc" style="margin:0" id="ei-desc">${esc(MONSTER_DESC[id] || '（説明文はまだありません）')}</p>
    <p class="slot-t" style="margin:4px 0 0">モーション</p>
    <div class="row" id="ei-motions">
      <button class="btn small" data-act="enemyMotion" data-m="idle">待機</button>
      <button class="btn small" data-act="enemyMotion" data-m="atk">攻撃</button>
      <button class="btn small" data-act="enemyMotion" data-m="hit">被弾</button>
      <button class="btn small" data-act="enemyMotion" data-m="dead">撃破</button>
      <button class="btn small primary" data-act="enemyMotion" data-m="all">全部</button>
    </div></div>
    <div class="act"><button class="btn primary" data-act="enemyInfoClose">戻る</button></div>`;
  $('#modal').hidden = false; G.modalOpen = true;
}
// 立ち絵 → 攻撃絵（ENEMY_IMG[id].atk があればその絵、無ければ CSS の突進演出）→ 立ち絵
function enemyMotion(m) {
  const box = $('#ei-spr'), id = G._eiId;
  if (!box || !id) return;
  clearTimeout(G._eiTimer); (G._eiTimers || []).forEach(clearTimeout); G._eiTimers = [];
  const img = box.querySelector('img'), im = ENEMY_IMG[id];
  const base = img ? img.getAttribute('src') : null;
  const reset = () => { box.className = 'ei-spr'; if (img && base) img.src = base; };
  const play = (name, ms) => {
    reset(); void box.offsetWidth; box.classList.add('m-' + name);
    if (name === 'atk' && img && im && im.atk) img.src = im.atk;
    return ms;
  };
  const seq = m === 'all' ? [['idle', 700], ['atk', 650], ['hit', 550], ['dead', 900]] : [[m, m === 'idle' ? 1200 : m === 'dead' ? 900 : 650]];
  let t = 0;
  seq.forEach(([name, ms], i) => { G._eiTimers.push(setTimeout(() => play(name, ms), t)); t += ms; });
  G._eiTimers.push(setTimeout(reset, t));
}
function dgDropCell(p, d, e) {
  const got = !!((p.dex && p.dex.drops && p.dex.drops[d.id] && p.dex.drops[d.id][e.key]) || (e.slot && p.dex && p.dex.gear && p.dex.gear[e.key]));
  if (!got) return `<div class="dd-cell unk"><span class="dd-q">？？？</span>${e.boss ? '<small>ボス限定</small>' : ''}</div>`;
  let ic, nm;
  if (e.slot === 'acc') { ic = `<span class="it-ico" style="font-size:22px">💍</span>`; nm = `${ACC_MATS[e.star].replace('の', '')}のアクセサリー`; }
  else if (e.slot) { ic = itemIcon({ slot: e.slot, star: e.star }); nm = gearBaseName(e.slot, e.star, p.skin); }
  else if (e.stone) { ic = `<span class="it-ico" style="font-size:22px;color:${e.stone.color}">💎</span>`; nm = e.stone.name; }
  else { ic = `<span class="it-ico" style="font-size:22px">🧪</span>`; nm = e.potion; }
  const tap = e.slot ? ` data-act="gearInfo" data-slot="${e.slot}" data-star="${e.star}" data-kind="${e.slot === 'acc' ? 'all' : 'hp'}" data-back="dg:${d.id}"` : '';
  return `<${e.slot ? 'button type="button"' : 'div'} class="dd-cell${e.slot ? ' tap' : ''}"${tap}>${ic}<span class="dd-nm">${esc(nm)}</span>${e.star ? `<small>★${e.star}${e.boss ? '・ボス' : ''}</small>` : ''}${e.slot ? '<small class="dd-more">タップで説明</small>' : ''}</${e.slot ? 'button' : 'div'}>`;
}
function openDgDrops(id) {
  const d = dungeonOf(id), p = G.p; if (!d) return;
  const T = { weapon: '⚔️ 武器', armor: '🛡️ 防具', acc: '💍 アクセサリー', etc: '🎒 その他' };
  const secs = dgDropEntries(d).map(c => `<div><p class="slot-t">${T[c.cat]}</p><div class="dd-grid">${c.items.map(e => dgDropCell(p, d, e)).join('')}</div></div>`).join('');
  const all = dgDropEntries(d).flatMap(c => c.items), n = all.filter(e => (p.dex && p.dex.drops && p.dex.drops[d.id] && p.dex.drops[d.id][e.key]) || (e.slot && p.dex && p.dex.gear && p.dex.gear[e.key])).length;
  $('#m-sheet').innerHTML = `<h2 id="m-title">📦 ダンジョン${d.id}「${esc(d.name)}」のドロップ</h2><p class="sub" style="margin:0">入手済み <b>${n} / ${all.length}</b>　（まだ手に入れていないものは「？？？」）</p><div class="stack" style="gap:10px;margin-top:8px">${secs}</div><div class="act"><button class="btn primary" data-act="dgDropsClose">閉じる</button></div>`;
  $('#modal').hidden = false; G.modalOpen = true;
}
const PAUSE_SVG = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><rect x="3" y="2" width="3.6" height="12" rx="1" fill="currentColor"/><rect x="9.4" y="2" width="3.6" height="12" rx="1" fill="currentColor"/></svg>';
const PLAY_SVG = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor"/></svg>';
function renderDungeonSelect() {
  const p0 = G.p;
  const learnable = SK_ORDER.filter(id => !p0.skills[id] && p0.sp >= SK[id].sp);
  const hint = learnable.length ? `<button class="panel hint hint-btn" data-act="goLearnSkill" style="width:100%;text-align:left;cursor:pointer"><b>✨ スキルを習得できます！</b><span class="sub" style="margin:0;display:block">SPが${p0.sp}あります。「${SK[learnable[0]].name}」などを覚えると戦闘がぐっと楽に。<b style="color:var(--accent)"> → スキル習得画面へ</b></span></button>` : '';
  const goal = dgNextGoal(p0);
  const goalCard = goal ? `<div class="panel dg-goal"><b>🎯 次の目標</b><span>ダンジョン${goal.d.id}「${esc(goal.d.name)}」${esc(goal.df.name)}をクリア</span><small>目安戦闘力 ${fmt(refPower(goal.d, DIFFS.indexOf(goal.df)))}／あなた ${fmt(playerPower(p0))}　推奨Lv${goal.d.rec[DIFFS.indexOf(goal.df)]}／あなた Lv${p0.lv}</small></div>` : '';
  if (!G.dailyDf) { try { G.dailyDf = localStorage.getItem(DAILY_DF_KEY) || 'normal'; } catch (e) { G.dailyDf = 'normal'; } }
  const normalHtml = DUNGEONS.map(d => {
    const dgUnlocked = isDungeonUnlocked(p0, d);
    let sel = diffOf(G.sel[d.id]) || DIFFS[0];
    if (!isDiffUnlocked(p0, d, sel)) { sel = DIFFS[0]; G.sel[d.id] = sel.id; }
    const stars = sel.stars.filter(([s]) => !d.maxStar || s <= d.maxStar);
    const lo = stars.length ? stars[0][0] : (d.maxStar || 1);
    const hi = stars.length ? stars[stars.length - 1][0] : (d.maxStar || 1);
    const rec = d.rec[DIFFS.indexOf(sel)];
    const clearedMap = (p0.cleared && p0.cleared[d.id]) || {};
    const unlockReqDf = d.unlock ? (diffOf(d.unlock.df)?.name || d.unlock.df) : '';
    const secHead = d.id === 'A' ? dgSection('前編', '魔王城への道') : d.id === 'J' ? dgSection('後編', '真の黒幕との戦い') : '';
    return secHead + `<article class="panel dcard dc-card${dgUnlocked ? '' : ' is-locked'}" style="--a1:${d.a1};--ac:${SCENE_ACCENT[d.id]}">
      ${dgBanner(d.id, d.id, esc(d.name), `ダンジョン${d.id}${dgUnlocked && (p0.cleared && p0.cleared[d.id] && DIFFS.every(df => p0.cleared[d.id][df.id])) ? '　✓全難易度踏破' : ''}`, enemyArt(d.mobs[0], d.id), dgBadge(p0, d, goal))}
      <div class="dc-body">
      <p class="sub dc-blurb">${dgUnlocked ? esc(d.blurb) : `🔒 未解放（${d.unlock.d}の${unlockReqDf}クリアで解放）`}</p>
      <div class="seg" role="group" aria-label="難易度">${DIFFS.map(df => {
        const ok = isDiffUnlocked(p0, d, df);
        const done = !!clearedMap[df.id];
        return `<button class="seg-b ${ok && df.id === sel.id ? 'on' : ''}" aria-pressed="${ok && df.id === sel.id}" data-act="diff" data-d="${d.id}" data-df="${df.id}" ${ok ? '' : 'disabled'}>${ok ? (done ? '✓' : '') + df.name : '🔒' + df.name}<small>${ok ? `${df.floors}階` : '未解放'}</small></button>`;
      }).join('')}</div>
      <p class="dc-info">${dgUnlocked
        ? `全 <b>${sel.floors}階層</b>　ドロップ <b>★${lo}〜★${hi}${d.bossMaxStar && d.bossMaxStar > hi ? `（ボス★${d.bossMaxStar}）` : ''}</b>　推奨 <b>Lv${rec}</b>〜<br>踏破報酬 <b>${fmt(Math.round(sel.clearGold * DUNGEON_REWARD[d.id]))}G</b> ＋ <b>SP${sel.clearSp}</b>${(() => { const ri = DIFFS.findIndex(x => x.id === sel.id), rf = refPower(d, ri), v = powerVerdict(playerPower(p0), rf, p0.lv, rec); return `<br><span class="dc-pw v-${v.k}">目安戦闘力 <b>${fmt(rf)}</b>　あなた <b>${fmt(playerPower(p0))}</b>　<em>${v.label}</em>${v.lvLow ? `<br>推奨Lv${rec}／あなた Lv${p0.lv}（Lv不足）` : ''}</span>`; })()}`
        : `解放条件：ダンジョン${d.unlock.d}（${unlockReqDf}）をクリア`}</p>
      ${dgUnlocked ? `<button class="btn wide" style="margin-bottom:6px" data-act="dgDrops" data-d="${d.id}">📦 ドロップ一覧</button>` : ''}
      <button class="btn primary wide" data-act="go" data-d="${d.id}" ${dgUnlocked ? '' : 'disabled'}>${dgUnlocked ? '挑戦する' : '🔒 未解放'}</button></div></article>`;
  }).join('') + dgSection('エンドコンテンツ', '塔・深淵') + (() => {
    const twUnlocked = !!(p0 && p0.ending);
    const tw = (p0 && p0.tower) || { best: 0, coins: 0 };
    return `<article class="panel dcard dc-card${twUnlocked ? '' : ' is-locked'}" style="--a1:#1a1433;--a2:#0c091a;--ac:${SCENE_ACCENT.T}">
      ${dgBanner('T', '塔', `${twUnlocked ? '' : '🔒 '}天蓋の塔`, 'エンドレス回廊', '')}
      <div class="dc-body">
      <p class="dc-blurb">階層は無限。10階ごとのボスを倒して祝福を選び、限界に挑むエンドレス回廊。階を進むごとに生命の薬が補給される（塔の中だけ）。</p>
      <p class="dc-info">${twUnlocked
        ? `最高到達階 <b>${tw.best || 0}F</b>　所持コイン <b>🪙 ${fmt(tw.coins || 0)}枚</b>${(() => { const g = towerNextGoal(tw.best); return `<br><span class="tw-goal">🎯 ${g.label}：<b>${g.floor}F</b>${g.reward ? `（${esc(g.reward)}）` : ''}</span>`; })()}`
        : '解放条件：魔王城以降の最終ボス（虚空の神殿・極級）をクリア'}</p>
      <div class="act" style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn primary" style="flex:1;min-width:120px" data-act="goTower" ${twUnlocked ? '' : 'disabled'}>${twUnlocked ? '挑戦する' : '🔒 未解放'}</button>
        ${twUnlocked ? '<button class="btn" data-act="towerShop">🪙 交換所</button>' : ''}
        <button class="btn" data-act="towerRanking">🏆 ランキング</button>
      </div></div></article>`;
  })() + (() => {
    const abSt = isAbyssUnlocked(p0);
    const abLv = clamp(G.abyssLv || 1, 1, 10);
    const abDiff = ABYSS_CFG.diffs[abLv];
    const abOk = isAbyssDiffUnlocked(p0, abLv);
    const best = (p0 && p0.abyss && p0.abyss.best) || 0;
    const pills = Array.from({ length: 10 }, (_, i) => i + 1).map(lv => {
      const ok = isAbyssDiffUnlocked(p0, lv);
      const cl = p0 && p0.abyss && p0.abyss.cleared && p0.abyss.cleared[lv];
      return `<button class="pill ${abLv === lv ? 'on' : ''}${cl ? ' clr' : ''}" data-act="abyssSel" data-lv="${lv}" ${ok ? '' : 'disabled'}>${ok ? lv : '🔒' + lv}</button>`;
    }).join('');
    const curses = ABYSS_CURSES.slice(0, abLv).map(c => `<span class="badge">${esc(c.name)}</span>`).join(' ');
    return `<article class="panel dcard dc-card${abSt.ok ? '' : ' is-locked'}" style="--a1:#15081e;--a2:#07020c;--ac:${SCENE_ACCENT.Y}">
      ${dgBanner('Y', '深', `${abSt.ok ? '' : '🔒 '}深淵ダンジョン`, 'エンドダンジョン', '')}
      <div class="dc-body">
      <p class="dc-blurb">全50階固定。難度ごとに呪いが累積し、最奥の深淵の主から★9神話装備が狙えるエンドダンジョン。</p>
      ${abSt.ok ? `<div class="diffs">${pills}</div>
        <p class="dc-info">難度 <b>${abLv}</b>（最高クリア: <b>${best || 'なし'}</b>）　報酬: <b>${fmt(abDiff.clearGold)}G ＋ 🪙${abDiff.coins}枚</b><br>有効な呪い（${abLv}個）: ${curses}</p>
        ${(() => { const sup = abyssSupOf(p0); return `<p class="dc-info ab-sup">援護スキル：${sup ? `<b>${esc(SK[sup.id].name)}</b>（${esc(charNameOf(sup.from))}）` : '<span class="sub">なし（ほかのキャラが覚えたスキルを1つ使えます）</span>'} <button class="btn small" data-act="abyssSupPick">${sup ? '変更' : '選ぶ'}</button></p>`; })()}
        <button class="btn primary wide" data-act="goAbyss" ${abOk ? '' : 'disabled'}>${abOk ? `難度${abLv}に挑戦` : '🔒 未解放'}</button>`
        : `<p class="dc-info">🔒 深淵（全ダンジョンの極級をクリアで解放・残り ${abSt.remaining}か所）</p><button class="btn primary wide" disabled>🔒 未解放</button>`}
    </div></article>`;
  })();
  // タブ: 通常／日替わり／週課／鐘の巡り／目標（開いたタブの中身だけを出す。直前に開いたタブを覚えている）
  const DG_TABS = [['normal', '⚔️通常'], ['daily', '⏳日替わり'], ['weekly', '📅週課'], ['cycle', cycleOpen(p0) ? '🔁巡り' : '🔁巡り🔒'], ['goal', '🎯目標']];
  const dgTab = DG_TABS.some(t => t[0] === G.dgTab) ? G.dgTab : 'normal';
  const tabs = `<div class="seg dg-tabs" role="tablist" aria-label="ダンジョンの種類">${DG_TABS.map(([k, n]) => `<button class="seg-b ${dgTab === k ? 'on' : ''}" role="tab" aria-selected="${dgTab === k}" data-act="dgTab" data-tab="${k}">${n}${k === 'goal' && learnable.length ? '<i class="dg-dot" aria-label="スキルを習得できます"></i>' : ''}</button>`).join('')}</div>`;
  const goalHtml = (hint + goalCard) || '<div class="panel"><p class="sub" style="margin:0">いまの目標はありません。</p></div>';
  $('#dg-list').innerHTML = tabs + (dgTab === 'daily' ? renderDailyCard(p0) : dgTab === 'weekly' ? renderWeeklyCard(p0) : dgTab === 'cycle' ? renderCycleCard(p0) : dgTab === 'goal' ? goalHtml : normalHtml);
}

/* ================= render: battle ================= */
const SKILL_FX_MAP = {
  // 斬撃（剣系 6種）
  strike:         { cat: 'slash', tier: 'T1', rank: 1, durMs: 460, nodes: 4,  span: 88,  sig: 'slash_t1_single_heavy',   color: 'gold' },
  doubleStab:     { cat: 'slash', tier: 'T1', rank: 1, durMs: 380, nodes: 3,  span: 90,  sig: 'slash_t1_double_stab',    color: 'gold' },
  multi:          { cat: 'slash', tier: 'T1', rank: 1, durMs: 420, nodes: 3,  span: 92,  sig: 'slash_t1_triple_rapid',   color: 'gold' },
  flameSlash:     { cat: 'slash', tier: 'T2', rank: 2, durMs: 480, nodes: 5,  span: 102, sig: 'slash_t2_flame_arc',      color: 'fire' },
  ult:            { cat: 'slash', tier: 'T3', rank: 3, durMs: 560, nodes: 6,  span: 116, sig: 'slash_t3_golden_cross',   color: 'gold' },
  skySlash:       { cat: 'slash', tier: 'T3', rank: 3, durMs: 600, nodes: 6,  span: 120, sig: 'slash_t3_ascending_wind', color: 'wind' },
  heroic:         { cat: 'slash', tier: 'T4', rank: 4, durMs: 700, nodes: 8,  span: 136, sig: 'slash_t4_holy_swords',    color: 'gold' },
  // 魔法（攻撃魔法 8種）
  fireball:       { cat: 'magic', tier: 'T1', rank: 1, durMs: 380, nodes: 4,  span: 84,  sig: 'magic_t1_fireball_shot',  elem: 'fire' },
  thunder:        { cat: 'magic', tier: 'T1', rank: 1, durMs: 400, nodes: 4,  span: 88,  sig: 'magic_t1_twin_bolts',     elem: 'thunder' },
  blaze:          { cat: 'magic', tier: 'T2', rank: 2, durMs: 480, nodes: 6,  span: 100, sig: 'magic_t2_flame_pillar',   elem: 'fire' },
  blizzard:       { cat: 'magic', tier: 'T3', rank: 3, durMs: 580, nodes: 7,  span: 114, sig: 'magic_t3_blizzard_gust',  elem: 'ice' },
  lightningStorm: { cat: 'magic', tier: 'T3', rank: 3, durMs: 600, nodes: 7,  span: 118, sig: 'magic_t3_storm_bolts',    elem: 'thunder' },
  meteor:         { cat: 'magic', tier: 'T3', rank: 3, durMs: 640, nodes: 7,  span: 124, sig: 'magic_t3_meteor_fall',    elem: 'fire' },
  iceAge:         { cat: 'magic', tier: 'T4', rank: 4, durMs: 740, nodes: 9,  span: 148, sig: 'magic_t4_glacier_spikes', elem: 'ice' },
  zeroAbs:        { cat: 'magic', tier: 'T5', rank: 5, durMs: 880, nodes: 11, span: 180, sig: 'magic_t5_zero_shatter',   elem: 'ice' },
  // 大技・奥義（8種）
  ultima:         { cat: 'ult',   tier: 'U1', rank: 1, durMs: 720, nodes: 7,  span: 140, sig: 'ult_u1_void_implode',     style: 'dark' },
  hagun:          { cat: 'ult',   tier: 'U1', rank: 1, durMs: 760, nodes: 7,  span: 150, sig: 'ult_u1_crimson_cleave',   style: 'slash' },
  cosmicNova:     { cat: 'ult',   tier: 'U2', rank: 2, durMs: 840, nodes: 9,  span: 164, sig: 'ult_u2_supernova_burst',  style: 'dark' },
  starSword:      { cat: 'ult',   tier: 'U2', rank: 2, durMs: 860, nodes: 9,  span: 168, sig: 'ult_u2_pentagram_slash',  style: 'slash' },
  tenma:          { cat: 'ult',   tier: 'U3', rank: 3, durMs: 940, nodes: 10, span: 184, sig: 'ult_u3_abyss_sigil_rend', style: 'slash' },
  meteorNova:     { cat: 'ult',   tier: 'U3', rank: 3, durMs: 980, nodes: 10, span: 196, sig: 'ult_u3_meteor_swarm',     style: 'fire' },
  skyStar:        { cat: 'ult',   tier: 'U4', rank: 4, durMs: 1080, nodes: 11, span: 210, sig: 'ult_u4_azure_starfall',  style: 'slash' },
  genesisRay:     { cat: 'ult',   tier: 'U4', rank: 4, durMs: 1180, nodes: 12, span: 240, sig: 'ult_u4_genesis_pillar',  style: 'holy' },
  // 回復（11種）
  firstAid:       { cat: 'heal',  tier: 'H1', rank: 1, durMs: 360, nodes: 4,  span: 66,  sig: 'heal_h1_first_aid' },
  regen:          { cat: 'heal',  tier: 'H1', rank: 1, durMs: 380, nodes: 4,  span: 68,  sig: 'heal_h1_gentle_motes' },
  heal:           { cat: 'heal',  tier: 'H1', rank: 1, durMs: 420, nodes: 5,  span: 78,  sig: 'heal_h1_emerald_ring' },
  highRegen:      { cat: 'heal',  tier: 'H2', rank: 2, durMs: 480, nodes: 6,  span: 90,  sig: 'heal_h2_leaf_spiral' },
  fullheal:       { cat: 'heal',  tier: 'H2', rank: 2, durMs: 520, nodes: 6,  span: 98,  sig: 'heal_h2_vital_column' },
  holyLight:      { cat: 'heal',  tier: 'H3', rank: 3, durMs: 600, nodes: 7,  span: 112, sig: 'heal_h3_platinum_ray' },
  resurrection:   { cat: 'heal',  tier: 'H3', rank: 3, durMs: 640, nodes: 8,  span: 118, sig: 'heal_h3_revive_cross' },
  saintPrayer:    { cat: 'heal',  tier: 'H3', rank: 3, durMs: 640, nodes: 8,  span: 118, sig: 'heal_h3_prayer_diamonds' },
  requiem:        { cat: 'heal',  tier: 'H4', rank: 4, durMs: 740, nodes: 9,  span: 134, sig: 'heal_h4_soul_butterflies' },
  goddess:        { cat: 'heal',  tier: 'H4', rank: 4, durMs: 780, nodes: 10, span: 144, sig: 'heal_h4_goddess_halo' },
  eternal:        { cat: 'heal',  tier: 'H5', rank: 5, durMs: 920, nodes: 12, span: 180, sig: 'heal_h5_eternal_helix' },
  // R1b: キャラ専用スキル（R1b-1は共通の手続き型演出。個別演出はR1b-2）
  rush: { cat: 'slash', tier: 'T1', rank: 1, durMs: 400, nodes: 3, span: 90, sig: 'slash_t1_rush', color: 'wind' },
  phantomSlash: { cat: 'slash', tier: 'T2', rank: 2, durMs: 480, nodes: 5, span: 102, sig: 'slash_t2_phantomSlash', color: 'dark' },
  shadowPierce: { cat: 'slash', tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_shadowPierce', color: 'dark' },
  bladeDance: { cat: 'slash', tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_bladeDance', color: 'wind' },
  grandHeist: { cat: 'slash', tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_grandHeist', color: 'gold' },
  holyBolt: { cat: 'magic', tier: 'T1', rank: 1, durMs: 390, nodes: 4, span: 86, sig: 'magic_t1_holyBolt', elem: 'holy' },
  judgment: { cat: 'magic', tier: 'T2', rank: 2, durMs: 480, nodes: 6, span: 100, sig: 'magic_t2_judgment', elem: 'holy' },
  holyNova: { cat: 'magic', tier: 'T3', rank: 3, durMs: 600, nodes: 7, span: 118, sig: 'magic_t3_holyNova', elem: 'holy' },
  arcaneMiracle: { cat: 'magic', tier: 'T4', rank: 4, durMs: 740, nodes: 9, span: 148, sig: 'magic_t4_arcaneMiracle', elem: 'default' },
  angelMiracle: { cat: 'magic', tier: 'T4', rank: 4, durMs: 740, nodes: 9, span: 148, sig: 'magic_t4_angelMiracle', elem: 'holy' },
  divineWrath: { cat: 'magic', tier: 'T5', rank: 5, durMs: 880, nodes: 11, span: 180, sig: 'magic_t5_divineWrath', elem: 'holy' },
  thousandCuts: { cat: 'ult', tier: 'U1', rank: 1, durMs: 740, nodes: 7, span: 145, sig: 'ult_u1_thousandCuts', style: 'slash' },
  starDust: { cat: 'ult', tier: 'U2', rank: 2, durMs: 850, nodes: 9, span: 166, sig: 'ult_u2_starDust', style: 'dark' },
  celestialLance: { cat: 'ult', tier: 'U2', rank: 2, durMs: 850, nodes: 9, span: 166, sig: 'ult_u2_celestialLance', style: 'holy' },
  trumpCard: { cat: 'ult', tier: 'U2', rank: 2, durMs: 850, nodes: 9, span: 166, sig: 'ult_u2_trumpCard', style: 'slash' },
  nightParade: { cat: 'ult', tier: 'U3', rank: 3, durMs: 960, nodes: 10, span: 190, sig: 'ult_u3_nightParade', style: 'slash' },
  thousandMask: { cat: 'ult', tier: 'U4', rank: 4, durMs: 1100, nodes: 11, span: 215, sig: 'ult_u4_thousandMask', style: 'slash' },
  skyMeteorite: { cat: 'ult', tier: 'U4', rank: 4, durMs: 1100, nodes: 11, span: 215, sig: 'ult_u4_skyMeteorite', style: 'fire' },
  heavenStars: { cat: 'ult', tier: 'U4', rank: 4, durMs: 1100, nodes: 11, span: 215, sig: 'ult_u4_heavenStars', style: 'holy' },
  nightSky: { cat: 'ult', tier: 'U4', rank: 4, durMs: 1150, nodes: 12, span: 235, sig: 'ult_u4_nightSky', style: 'dark' },
  swordGod: { cat: 'ult', tier: 'U4', rank: 4, durMs: 1180, nodes: 12, span: 240, sig: 'ult_u4_swordGod', style: 'slash' },
  endMagic: { cat: 'ult', tier: 'U4', rank: 4, durMs: 1180, nodes: 12, span: 240, sig: 'ult_u4_endMagic', style: 'dark' },
  // ルート式で追加したスキル（手続き型の共通演出）
  shuraSlash: { cat: 'slash', proc: true, tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_shuraSlash', color: 'gold' },
  counterBlade: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_counterBlade', color: 'gold' },
  mirageBlade: { cat: 'slash', proc: true, tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_mirageBlade', color: 'dark' },
  assassinate: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_assassinate', color: 'dark' },
  nightFall: { cat: 'slash', proc: true, tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_nightFall', color: 'dark' },
  thunderGod: { cat: 'magic', proc: true, tier: 'T4', rank: 4, durMs: 740, nodes: 9, span: 148, sig: 'magic_t4_thunderGod', elem: 'default' },
  holyBarrage: { cat: 'magic', proc: true, tier: 'T3', rank: 3, durMs: 600, nodes: 7, span: 118, sig: 'magic_t3_holyBarrage', elem: 'holy' },
  heavenLight: { cat: 'magic', proc: true, tier: 'T5', rank: 5, durMs: 880, nodes: 11, span: 180, sig: 'magic_t5_heavenLight', elem: 'holy' },
  smite: { cat: 'magic', proc: true, tier: 'T4', rank: 4, durMs: 740, nodes: 9, span: 148, sig: 'magic_t4_smite', elem: 'holy' },
  // 強化（バフ 10種：変更なし）
  guard:          { cat: 'buff',  tone: 'def' },
  magicshield:    { cat: 'buff',  tone: 'def' },
  barrier:        { cat: 'buff',  tone: 'def' },
  holyBarrier:    { cat: 'buff',  tone: 'def' },
  berserk:        { cat: 'buff',  tone: 'atk' },
  warGod:         { cat: 'buff',  tone: 'atk' },
  shura:          { cat: 'buff',  tone: 'atk' },
  kishin:         { cat: 'buff',  tone: 'atk' },
  heroAwaken:     { cat: 'buff',  tone: 'all' },
  heroAdvent:     { cat: 'buff',  tone: 'all' },
  shadowStep: { cat: 'buff', tone: 'def' },
  swiftStance: { cat: 'buff', tone: 'atk' },
  frenzyEdge: { cat: 'buff', tone: 'atk' },
  mirageStance: { cat: 'buff', tone: 'atk' },
  phantomAdvent: { cat: 'buff', tone: 'atk' },
  // M1: 男キャラ専用（共通の手続き型演出）
  shieldBash: { cat: 'slash', tier: 'T1', rank: 1, durMs: 380, nodes: 3, span: 90, sig: 'slash_t1_shieldBash', color: 'gold' },
  ironSmash: { cat: 'slash', tier: 'T2', rank: 2, durMs: 480, nodes: 5, span: 102, sig: 'slash_t2_ironSmash', color: 'gold' },
  counterSmash: { cat: 'slash', tier: 'T2', rank: 2, durMs: 480, nodes: 5, span: 102, sig: 'slash_t2_counterSmash', color: 'gold' },
  crushBlow: { cat: 'slash', tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_crushBlow', color: 'gold' },
  earthBreaker: { cat: 'slash', tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_earthBreaker', color: 'gold' },
  giantCrush: { cat: 'ult', tier: 'U1', rank: 1, durMs: 740, nodes: 7, span: 145, sig: 'ult_u1_giantCrush', style: 'slash' },
  guardianMiracle: { cat: 'slash', tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_guardianMiracle', color: 'gold' },
  shieldStorm: { cat: 'ult', tier: 'U2', rank: 2, durMs: 850, nodes: 9, span: 166, sig: 'ult_u2_shieldStorm', style: 'slash' },
  titanFall: { cat: 'ult', tier: 'U3', rank: 3, durMs: 940, nodes: 10, span: 184, sig: 'ult_u3_titanFall', style: 'slash' },
  guardianGod: { cat: 'ult', tier: 'U3', rank: 3, durMs: 940, nodes: 10, span: 184, sig: 'ult_u3_guardianGod', style: 'holy' },
  aimShot: { cat: 'slash', tier: 'T1', rank: 1, durMs: 380, nodes: 3, span: 90, sig: 'slash_t1_aimShot', color: 'wind' },
  tripleShot: { cat: 'slash', tier: 'T1', rank: 1, durMs: 380, nodes: 3, span: 90, sig: 'slash_t1_tripleShot', color: 'wind' },
  rapidFire: { cat: 'slash', tier: 'T2', rank: 2, durMs: 480, nodes: 5, span: 102, sig: 'slash_t2_rapidFire', color: 'wind' },
  rainArrows: { cat: 'slash', tier: 'T2', rank: 2, durMs: 480, nodes: 5, span: 102, sig: 'slash_t2_rainArrows', color: 'wind' },
  piercingShot: { cat: 'slash', tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_piercingShot', color: 'wind' },
  sniperShot: { cat: 'slash', tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_sniperShot', color: 'wind' },
  windArrow: { cat: 'ult', tier: 'U1', rank: 1, durMs: 740, nodes: 7, span: 145, sig: 'ult_u1_windArrow', style: 'slash' },
  barrage: { cat: 'ult', tier: 'U1', rank: 1, durMs: 740, nodes: 7, span: 145, sig: 'ult_u1_barrage', style: 'slash' },
  stormOfArrows: { cat: 'ult', tier: 'U2', rank: 2, durMs: 850, nodes: 9, span: 166, sig: 'ult_u2_stormOfArrows', style: 'slash' },
  phantomVolley: { cat: 'slash', tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_phantomVolley', color: 'wind' },
  arrowMiracle: { cat: 'slash', tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_arrowMiracle', color: 'wind' },
  meteorArrow: { cat: 'ult', tier: 'U1', rank: 1, durMs: 740, nodes: 7, span: 145, sig: 'ult_u1_meteorArrow', style: 'slash' },
  starShower: { cat: 'ult', tier: 'U2', rank: 2, durMs: 850, nodes: 9, span: 166, sig: 'ult_u2_starShower', style: 'slash' },
  skyArrow: { cat: 'ult', tier: 'U3', rank: 3, durMs: 940, nodes: 10, span: 184, sig: 'ult_u3_skyArrow', style: 'slash' },
  ironWall: { cat: 'buff', tone: 'def' },
  bulwark: { cat: 'buff', tone: 'def' },
  fortress: { cat: 'buff', tone: 'atk' },
  titanGuard: { cat: 'buff', tone: 'def' },
  bastion: { cat: 'buff', tone: 'def' },
  guardianAdvent: { cat: 'buff', tone: 'all' },
  // M3: 4キャラの3本目ルート
  fightSlash: { cat: 'slash', tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_fightSlash', color: 'gold' },
  overflowMana: { cat: 'slash', tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_overflowMana', color: 'wind' },
  graceJudgment: { cat: 'slash', tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_graceJudgment', color: 'gold' },
  sneakAttack: { cat: 'slash', tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_sneakAttack', color: 'dark' },
  assassinFlash: { cat: 'ult', tier: 'U1', rank: 1, durMs: 740, nodes: 7, span: 145, sig: 'ult_u1_assassinFlash', style: 'slash' },
  conquerorSlash: { cat: 'ult', tier: 'U2', rank: 2, durMs: 850, nodes: 9, span: 166, sig: 'ult_u2_conquerorSlash', style: 'slash' },
  mageSummit: { cat: 'ult', tier: 'U2', rank: 2, durMs: 850, nodes: 9, span: 166, sig: 'ult_u2_mageSummit', style: 'fire' },
  heavenFavor: { cat: 'ult', tier: 'U2', rank: 2, durMs: 850, nodes: 9, span: 166, sig: 'ult_u2_heavenFavor', style: 'holy' },
  absoluteShade: { cat: 'ult', tier: 'U2', rank: 2, durMs: 850, nodes: 9, span: 166, sig: 'ult_u2_absoluteShade', style: 'dark' },
  spiritStance: { cat: 'buff', tone: 'atk' },
  auraRelease: { cat: 'buff', tone: 'atk' },
  relentless: { cat: 'buff', tone: 'atk' },
  conquerorStance: { cat: 'buff', tone: 'all' },
  manaSpring: { cat: 'buff', tone: 'atk' },
  manaResonance: { cat: 'buff', tone: 'atk' },
  manaCritical: { cat: 'buff', tone: 'atk' },
  manaRunaway: { cat: 'buff', tone: 'all' },
  prayerGrace: { cat: 'buff', tone: 'def' },
  graceRing: { cat: 'buff', tone: 'def' },
  loveOath: { cat: 'buff', tone: 'atk' },
  sanctuaryPrayer: { cat: 'buff', tone: 'def' },
  creepingShadow: { cat: 'buff', tone: 'atk' },
  shadowWalk: { cat: 'buff', tone: 'atk' },
  ambushStance: { cat: 'buff', tone: 'all' },
  tailwindMark: { cat: 'buff', tone: 'atk' },
  huntSignal: { cat: 'buff', tone: 'atk' },
  preyTracking: { cat: 'buff', tone: 'atk' },
  huntKingOath: { cat: 'buff', tone: 'all' },
  finishingArrow: { cat: 'slash', tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_finishingArrow', color: 'wind' },
  curtainArrow: { cat: 'ult', tier: 'U2', rank: 2, durMs: 850, nodes: 9, span: 166, sig: 'ult_u2_curtainArrow', style: 'slash' },
  // M2: ダイン新ルート
  sacrificeStrike: { cat: 'slash', tier: 'T2', rank: 2, durMs: 480, nodes: 5, span: 102, sig: 'slash_t2_sacrificeStrike', color: 'gold' },
  lastStandHammer: { cat: 'slash', tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_lastStandHammer', color: 'gold' },
  unyieldingHammer: { cat: 'slash', tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_unyieldingHammer', color: 'gold' },
  martyrBlow: { cat: 'ult', tier: 'U1', rank: 1, durMs: 740, nodes: 7, span: 145, sig: 'ult_u1_martyrBlow', style: 'slash' },
  bloodOath: { cat: 'buff', tone: 'atk' },
  bloodArmor: { cat: 'buff', tone: 'atk' },
  martyrGod: { cat: 'buff', tone: 'atk' },
  // D1 ダイン追加ルート
  armorBreakStance: { cat: 'buff', tone: 'atk' },
  crushArmor: { cat: 'slash', proc: true, tier: 'T2', rank: 2, durMs: 480, nodes: 5, span: 102, sig: 'slash_t2_crushArmor', color: 'gold' },
  castleSmasher: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_castleSmasher', color: 'gold' },
  ironPledge: { cat: 'buff', tone: 'def' },
  shieldRipple: { cat: 'slash', proc: true, tier: 'T2', rank: 2, durMs: 480, nodes: 5, span: 102, sig: 'slash_t2_shieldRipple', color: 'gold' },
  bastionBreaker: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_bastionBreaker', color: 'gold' },
  counterShield: { cat: 'buff', tone: 'def' },
  riposteFlurry: { cat: 'slash', proc: true, tier: 'T2', rank: 2, durMs: 480, nodes: 5, span: 102, sig: 'slash_t2_riposteFlurry', color: 'gold' },
  retaliationHammer: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_retaliationHammer', color: 'gold' },
  indestructibleVow: { cat: 'buff', tone: 'def' },
  fortressRetort: { cat: 'buff', tone: 'def' },
  eternalGuardian: { cat: 'slash', proc: true, tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_eternalGuardian', color: 'gold' },
  // D2 ステラ追加ルート
  swordAuraCycle: { cat: 'buff', tone: 'atk' },
  stackStance: { cat: 'buff', tone: 'atk' },
  swordChain: { cat: 'buff', tone: 'atk' },
  auraAwaken: { cat: 'buff', tone: 'atk' },
  assaultStance: { cat: 'buff', tone: 'atk' },
  mightStance: { cat: 'buff', tone: 'atk' },
  mightRoar: { cat: 'buff', tone: 'atk' },
  swordGodAura: { cat: 'buff', tone: 'atk' },
  midnightSlash: { cat: 'slash', proc: true, tier: 'T2', rank: 2, durMs: 480, nodes: 5, span: 102, sig: 'slash_t2_midnightSlash', color: 'gold' },
  thousandBlades: { cat: 'slash', proc: true, tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_thousandBlades', color: 'gold' },
  swordSaint: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_swordSaint', color: 'gold' },
  auraSlash: { cat: 'slash', proc: true, tier: 'T2', rank: 2, durMs: 480, nodes: 5, span: 102, sig: 'slash_t2_auraSlash', color: 'gold' },
  swordAuraBurst: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_swordAuraBurst', color: 'gold' },
  shuraFlurry: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_shuraFlurry', color: 'gold' },
  manySwords: { cat: 'slash', proc: true, tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_manySwords', color: 'gold' },
  warGodPeak: { cat: 'slash', proc: true, tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_warGodPeak', color: 'gold' },
  swordGodSlash: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_swordGodSlash', color: 'gold' },
  heavenSwordBurst: { cat: 'slash', proc: true, tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_heavenSwordBurst', color: 'gold' },
  // D2 クロエ追加ルート
  sharpenFocus: { cat: 'buff', tone: 'atk' },
  shadowDodge: { cat: 'buff', tone: 'atk' },
  poisonCoat: { cat: 'buff', tone: 'atk' },
  swiftChainStance: { cat: 'buff', tone: 'atk' },
  voidStance: { cat: 'buff', tone: 'atk' },
  numbingVenom: { cat: 'buff', tone: 'atk' },
  chainBlade: { cat: 'slash', proc: true, tier: 'T2', rank: 2, durMs: 480, nodes: 5, span: 102, sig: 'slash_t2_chainBlade', color: 'dark' },
  critStorm: { cat: 'slash', proc: true, tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_critStorm', color: 'dark' },
  afterimageSlash: { cat: 'slash', proc: true, tier: 'T2', rank: 2, durMs: 480, nodes: 5, span: 102, sig: 'slash_t2_afterimageSlash', color: 'dark' },
  phantomDance: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_phantomDance', color: 'dark' },
  venomSlash: { cat: 'slash', proc: true, tier: 'T2', rank: 2, durMs: 480, nodes: 5, span: 102, sig: 'slash_t2_venomSlash', color: 'dark' },
  deathVenom: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_deathVenom', color: 'dark' },
  assassinFlurry: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_assassinFlurry', color: 'dark' },
  shadowThousand: { cat: 'slash', proc: true, tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_shadowThousand', color: 'dark' },
  shadowClone: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_shadowClone', color: 'dark' },
  voidBlade: { cat: 'slash', proc: true, tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_voidBlade', color: 'dark' },
  paralysisSlash: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_paralysisSlash', color: 'dark' },
  shadowBind: { cat: 'slash', proc: true, tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_shadowBind', color: 'dark' },
  // D2 リオ追加ルート
  aimWeak: { cat: 'buff', tone: 'atk' },
  hideStance: { cat: 'buff', tone: 'atk' },
  elementalArrows: { cat: 'buff', tone: 'atk' },
  hunterEye: { cat: 'buff', tone: 'atk' },
  huntAmbushStance: { cat: 'buff', tone: 'atk' },
  triElementStance: { cat: 'buff', tone: 'atk' },
  vitalArrow: { cat: 'slash', proc: true, tier: 'T2', rank: 2, durMs: 480, nodes: 5, span: 102, sig: 'slash_t2_vitalArrow', color: 'wind' },
  piercingTruth: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_piercingTruth', color: 'wind' },
  preemptArrow: { cat: 'slash', proc: true, tier: 'T2', rank: 2, durMs: 480, nodes: 5, span: 102, sig: 'slash_t2_preemptArrow', color: 'wind' },
  sureFirst: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_sureFirst', color: 'wind' },
  tricolorVolley: { cat: 'slash', proc: true, tier: 'T2', rank: 2, durMs: 480, nodes: 5, span: 102, sig: 'slash_t2_tricolorVolley', color: 'wind' },
  rainbowBow: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_rainbowBow', color: 'wind' },
  executionArrow: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_executionArrow', color: 'wind' },
  judgmentShot: { cat: 'slash', proc: true, tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_judgmentShot', color: 'wind' },
  surpriseShot: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_surpriseShot', color: 'wind' },
  oneShotKill: { cat: 'slash', proc: true, tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_oneShotKill', color: 'wind' },
  tricolorStorm: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_tricolorStorm', color: 'wind' },
  rainbowFinale: { cat: 'slash', proc: true, tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_rainbowFinale', color: 'wind' },
  // D2 ルビィ追加ルート
  manaBarrier: { cat: 'buff', tone: 'def' },
  azureBarrier: { cat: 'buff', tone: 'def' },
  manaFocus: { cat: 'buff', tone: 'atk' },
  manaAbsorb: { cat: 'buff', tone: 'atk' },
  abyssBarrier: { cat: 'buff', tone: 'def' },
  magicDefense: { cat: 'buff', tone: 'def' },
  absoluteWard: { cat: 'buff', tone: 'def' },
  mageSurge: { cat: 'buff', tone: 'atk' },
  manaReflux: { cat: 'buff', tone: 'atk' },
  manaCannon: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_manaCannon', color: 'dark' },
  manaRelease: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_manaRelease', color: 'dark' },
  starSea: { cat: 'slash', proc: true, tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_starSea', color: 'dark' },
  drainArrow: { cat: 'slash', proc: true, tier: 'T2', rank: 2, durMs: 480, nodes: 5, span: 102, sig: 'slash_t2_drainArrow', color: 'dark' },
  manaBackflow: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_manaBackflow', color: 'dark' },
  mageFullBurst: { cat: 'slash', proc: true, tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_mageFullBurst', color: 'dark' },
  endMagicCannon: { cat: 'slash', proc: true, tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_endMagicCannon', color: 'dark' },
  drainBarrage: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_drainBarrage', color: 'dark' },
  manaTide: { cat: 'slash', proc: true, tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_manaTide', color: 'dark' },
  // D2 シリア追加ルート
  reflectBless: { cat: 'buff', tone: 'def' },
  guardPrayer: { cat: 'buff', tone: 'def' },
  holyShieldGuard: { cat: 'buff', tone: 'def' },
  holyReflection: { cat: 'buff', tone: 'def' },
  mirrorSanctuary: { cat: 'buff', tone: 'def' },
  divineMirrorRetribution: { cat: 'buff', tone: 'def' },
  holyShieldPrayer: { cat: 'buff', tone: 'def' },
  blessChain: { cat: 'buff', tone: 'atk' },
  heavenShieldRing: { cat: 'buff', tone: 'atk' },
  mirrorStrike: { cat: 'slash', proc: true, tier: 'T2', rank: 2, durMs: 480, nodes: 5, span: 102, sig: 'slash_t2_mirrorStrike', color: 'gold' },
  holyMirrorJudgment: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_holyMirrorJudgment', color: 'gold' },
  shieldBurst: { cat: 'slash', proc: true, tier: 'T2', rank: 2, durMs: 480, nodes: 5, span: 102, sig: 'slash_t2_shieldBurst', color: 'gold' },
  judgmentShield: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_judgmentShield', color: 'gold' },
  sanctuaryHammer: { cat: 'slash', proc: true, tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_sanctuaryHammer', color: 'gold' },
  shieldBreakLight: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_shieldBreakLight', color: 'gold' },
  heavenPenaltyShield: { cat: 'slash', proc: true, tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_heavenPenaltyShield', color: 'gold' },
  holyVerdictHammer: { cat: 'slash', proc: true, tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_holyVerdictHammer', color: 'gold' },
  godShieldMiracle: { cat: 'heal', tier: 'H3', rank: 3, durMs: 600, nodes: 7, span: 112, sig: 'heal_h3_divine_shield' },
  siegeStance: { cat: 'buff', tone: 'atk' },
  siegeHammer: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_siegeHammer', color: 'gold' },
  skyCollapse: { cat: 'slash', proc: true, tier: 'T4', rank: 4, durMs: 700, nodes: 8, span: 136, sig: 'slash_t4_skyCollapse', color: 'gold' },
  steelResolve: { cat: 'buff', tone: 'def' },
  reverseHammer: { cat: 'slash', proc: true, tier: 'T3', rank: 3, durMs: 580, nodes: 6, span: 118, sig: 'slash_t3_reverseHammer', color: 'gold' },
  absoluteRampart: { cat: 'buff', tone: 'def' },
  counterStance: { cat: 'buff', tone: 'atk' },
  steelSpirit: { cat: 'buff', tone: 'def' },
  unyieldingWill: { cat: 'buff', tone: 'def' },
  steelGiant: { cat: 'buff', tone: 'def' },
  unyieldingGiant: { cat: 'buff', tone: 'all' },
  windVeil: { cat: 'buff', tone: 'def' },
  hawkEye: { cat: 'buff', tone: 'atk' },
  huntersMark: { cat: 'buff', tone: 'atk' },
  predatorStance: { cat: 'buff', tone: 'atk' },
  archerAdvent: { cat: 'buff', tone: 'atk' },
  unbreakable: { cat: 'heal', tier: 'H3', rank: 3, durMs: 600, nodes: 7, span: 112, sig: 'heal_h3_unbreakable' }
};
const FX_MAX_NODES = 12;
const _battleFxCtx = { cleanupTimer: null, rageBurstTimer: null };
const _fxDbgState = { speed: 1, raged: false, buff: 'none', enemy: 'mob', cleanupTimer: null, rageBurstTimer: null, pchar: null, pout: null, pose: 'idle', poseTimers: [] };

function isFxEnabled() {
  return !(G && G.opts && G.opts.fx === false);
}
// 戦闘エフェクトの軽量版（入れ替え前の軽い演出を使う）
function isFxLite() { return !!(G && G.opts && G.opts.fxLite === true); }
function fxModeOf() { return !isFxEnabled() ? 'off' : isFxLite() ? 'lite' : 'full'; }
function isReducedMotion() {
  try {
    if (G && G._forceReducedMotion) return true;
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (e) { return false; }
}
function getSkillFxSpec(id) {
  if (id && SKILL_FX_MAP[id]) return SKILL_FX_MAP[id];
  const s = id && SK[id];
  if (s) {
    if (s.type === 'heal') return { cat: 'heal' };
    if (s.type === 'buff') return { cat: 'buff', tone: (s.awaken || s.advent) ? 'all' : (s.barrier || id === 'guard' || id === 'magicshield') ? 'def' : 'atk' };
  }
  return { cat: 'generic' };
}
function resolveFxTarget(target) {
  if (target && target.isDebug) return target;
  return {
    isDebug: false,
    arena: $('#arena'),
    layer: $('#fx-layer'),
    fp: $('#f-player'),
    fe: $('#f-enemy'),
    nm: $('#b-ename'),
    timerHost: _battleFxCtx,
    speed: Math.max(1, (G.opts && G.opts.speed) || 1),
    forceFx: false
  };
}
function fxDebugTarget() {
  return {
    isDebug: true,
    arena: $('#fxd-arena'),
    layer: $('#fxd-layer'),
    fp: $('#fxd-player'),
    fe: $('#fxd-enemy'),
    nm: $('#fxd-ename'),
    timerHost: _fxDbgState,
    speed: Math.max(1, _fxDbgState.speed || 1),
    forceFx: true,
    buffTone: _fxDbgState.buff
  };
}
function clearSkillFxLayer(target) {
  try {
    const t = resolveFxTarget(target);
    if (t.timerHost && t.timerHost.cleanupTimer) { clearTimeout(t.timerHost.cleanupTimer); t.timerHost.cleanupTimer = null; }
    if (t.layer && typeof fx2Stop === 'function') fx2Stop(t.layer);
    if (t.layer && typeof fx3Stop === 'function') fx3Stop(t.layer);
    if (t.layer && typeof fxAllStop === 'function') fxAllStop(t.layer);
    if (typeof fxSeClear === 'function' && !t.isDebug) fxSeClear();
    if (t.layer) t.layer.innerHTML = '';
    if (t.fe) t.fe.classList.remove('fx-hit-white', 'fx-shake-sm', 'fx-shake-big');
  } catch (e) {}
}
function clearRageFx(target) {
  try {
    const t = resolveFxTarget(target);
    if (t.timerHost && t.timerHost.rageBurstTimer) { clearTimeout(t.timerHost.rageBurstTimer); t.timerHost.rageBurstTimer = null; }
    if (t.arena) t.arena.classList.remove('rage-active', 'rage-burst', 'rage-reduced');
    if (t.fe) t.fe.classList.remove('rage-aura', 'rage-burst', 'rage-reduced');
    if (t.nm) t.nm.classList.remove('rage-name');
  } catch (e) {}
}
function clearAllBattleFx(target) {
  clearSkillFxLayer(target);
  clearRageFx(target);
  if (target && target.isDebug && target.fp) {
    target.fp.classList.remove('buff-aura-atk', 'buff-aura-def', 'buff-aura-all');
  }
}
function syncBuffAura(target) {
  try {
    const t = resolveFxTarget(target);
    const fp = t.fp;
    if (!fp) return;
    fp.classList.remove('buff-aura-atk', 'buff-aura-def', 'buff-aura-all');
    if (t.isDebug) {
      const tone = t.buffTone || _fxDbgState.buff;
      if (tone === 'atk' || tone === 'def' || tone === 'all') fp.classList.add('buff-aura-' + tone);
      return;
    }
    const run = G.run;
    if (!run || !isFxEnabled()) return;
    const gb = (run.gen && run.gen.turns > 0) ? run.gen : null;
    if ((run.awaken || 0) > 0 || (run.advent || 0) > 0 || (gb && gb.allMult > 1)) {
      fp.classList.add('buff-aura-all');
    } else if ((run.berserk || 0) > 0 || (run.warGod || 0) > 0 || (run.shura || 0) > 0 || (run.kishin || 0) > 0 || (gb && gb.atkMult > 1)) {
      fp.classList.add('buff-aura-atk');
    } else if ((run.guard || 0) > 0 || (run.magicShield || 0) > 0 || (run.barrier || 0) > 0 || (run.defBuff || 0) > 0 || (gb && gb.defMult > 1)) {
      fp.classList.add('buff-aura-def');
    }
  } catch (e) {}
}
// ボスの予兆（力を溜める）: on=溜め開始（赤い発光と警告表示）、off=強攻撃（揺れ）
function teleFx(on) {
  try {
    if (G.headless) return;
    const t = resolveFxTarget(), fe = t.fe;
    if (!fe) return;
    fe.classList.toggle('tele-on', !!on);
    if (!on) {
      if (t.forceFx || isFxEnabled()) { fe.classList.remove('tele-hit'); void fe.offsetWidth; fe.classList.add('tele-hit'); setTimeout(() => fe.classList.remove('tele-hit'), 600); }
      const w = fe.querySelector('.tele-warn'); if (w) w.remove();
      return;
    }
    if (!fe.querySelector('.tele-warn')) { const w = document.createElement('div'); w.className = 'tele-warn'; w.textContent = '⚠ 強攻撃！'; fe.appendChild(w); }
  } catch (e) {}
}
function triggerRageFx(target) {
  try {
    if (G.headless) return;
    const t = resolveFxTarget(target);
    const arena = t.arena, fe = t.fe, nm = t.nm;
    if (nm) nm.classList.add('rage-name');
    if (!t.forceFx && !isFxEnabled()) return;
    const red = isReducedMotion();
    if (arena) arena.classList.add('rage-active');
    if (fe) fe.classList.add('rage-aura');
    if (red) {
      if (arena) arena.classList.add('rage-reduced');
      if (fe) fe.classList.add('rage-reduced');
      return;
    }
    if (arena) { arena.classList.remove('rage-burst'); void arena.offsetWidth; arena.classList.add('rage-burst'); }
    if (fe) { fe.classList.remove('rage-burst'); void fe.offsetWidth; fe.classList.add('rage-burst'); }
    if (t.timerHost && t.timerHost.rageBurstTimer) clearTimeout(t.timerHost.rageBurstTimer);
    if (t.timerHost) {
      t.timerHost.rageBurstTimer = setTimeout(() => {
        t.timerHost.rageBurstTimer = null;
        if (arena) arena.classList.remove('rage-burst');
        if (fe) fe.classList.remove('rage-burst');
      }, 340);
    }
  } catch (e) {}
}
function playSkillFx(id, hitCount, target) {
  try {
    const t = resolveFxTarget(target);
    if (G.headless || (!t.forceFx && !isFxEnabled())) return;
    const layer = t.layer;
    if (!layer) return;
    clearSkillFxLayer(t);
    const spec = getSkillFxSpec(id);
    const cat = spec.cat || 'generic';
    const sig = spec.sig || '';
    const spd = Math.max(1, t.speed || 1);
    const baseMs = spec.durMs || (cat === 'ult' ? 760 : cat === 'magic' ? 480 : cat === 'slash' ? 420 : cat === 'heal' ? 460 : cat === 'buff' ? 460 : 320);
    const maxCap = spec.durMs ? 1200 : (cat === 'ult' ? 900 : 600);
    const dur = clamp(Math.round(baseMs / spd), 150, maxCap);
    const red = isReducedMotion();
    layer.style.setProperty('--fx-dur', dur + 'ms');
    layer.dataset.sig = sig || cat;
    layer.dataset.tier = spec.tier || '';
    layer.dataset.span = String(spec.span || (cat === 'buff' ? 76 : 80));

    const addNode = (cls, html, styleStr) => {
      if (layer.children.length >= FX_MAX_NODES) return null;
      const el = document.createElement('div');
      el.className = 'fx-item ' + cls + (red ? ' fx-reduced' : '');
      if (styleStr) el.style.cssText = styleStr;
      if (html) el.innerHTML = html;
      layer.appendChild(el);
      return el;
    };
    const box = (sz, extra) => `width:${sz}px;height:${sz}px;${extra || ''}`;
    const hitEnemy = (mode) => {
      const fe = t.fe;
      if (!fe) return;
      fe.classList.remove('fx-hit-white', 'fx-shake-sm', 'fx-shake-big');
      void fe.offsetWidth;
      fe.classList.add('fx-hit-white');
      if (mode === 'sm') fe.classList.add('fx-shake-sm');
      else if (mode === 'big') fe.classList.add('fx-shake-big');
    };

    // 新しい演出（型方式・61_fx_all.js）。減らす設定のときと、旧演出の確認用フラグ G._fxLegacy のときは従来どおり
    if (!red && !G._fxLegacy && !isFxLite() && typeof fxAllPlay === 'function' && fxAllPlay(t, id, hitCount)) {
      if (cat === 'buff') { if (t.isDebug) { _fxDbgState.buff = spec.tone || 'all'; renderFxDebugControls(); } syncBuffAura(t); }
      return;
    }
    if (red) {
      // prefers-reduced-motion: 閃光・ぶれ・拡大を出さず、短いフェードの色表示のみ
      const side = (cat === 'heal' || cat === 'buff') ? 'fx-side-player' : 'fx-side-enemy';
      const toneCls = cat === 'magic' ? ('fx-elem-' + (spec.elem || 'default'))
                    : cat === 'buff' ? ('fx-tone-' + (spec.tone || 'all'))
                    : ('fx-cat-' + cat);
      addNode(`fx-fade-only ${side} ${toneCls}`, '');
    } else if (cat === 'buff') {
      // 強化（バフ）: 既存の2重リング＋スキル固有モチーフ（FX_BUFF）。常時オーラ(syncBuffAura)は従来どおり
      const tone = spec.tone || 'all';
      addNode(`fx-buff-ring fx-side-player fx-tone-${tone}`, '');
      addNode(`fx-buff-ring fx-buff-ring2 fx-side-player fx-tone-${tone}`, '');
      if (FX_BUFF[id]) FX_BUFF[id]({ id, add: addNode, box, dur, spec });
      if (t.isDebug) { _fxDbgState.buff = tone; renderFxDebugControls(); }
      syncBuffAura(t);
    } else if (sig === 'slash_t1_single_heavy') {
      // 強撃 (T1, 3 nodes, 88px): 1本の太い斜め斬撃（白金）と小さな火花2個
      // v2: 三日月の軌跡＋閃光・衝撃の輪・火花・ヒットストップ（61_fx_slash2.js）。片付けは fx2 側で行う
      if (!isFxLite() && typeof fx2Play === 'function' && fx2Play(t, 'strike')) return;
      addNode('fx-slash fx-side-enemy sig-strike', `<svg viewBox="0 0 100 100" class="fx-svg"><line x1="12" y1="88" x2="88" y2="12" class="fx-slash-line heavy"/></svg>`, box(88, '--fx-rot:-22deg'));
      addNode('fx-magic-orb fx-side-enemy fx-elem-holy', '', '--dx:-26px;--dy:-18px');
      addNode('fx-magic-orb fx-side-enemy fx-elem-holy', '', '--dx:28px;--dy:16px');
      hitEnemy('');
    } else if (sig === 'slash_t1_double_stab') {
      // ダブルスタブ (T1, 3 nodes, 90px): 素早い2連の突き閃光＋火花1個
      addNode('fx-slash fx-side-enemy sig-doubleStab', `<svg viewBox="0 0 100 100" class="fx-svg"><line x1="8" y1="62" x2="92" y2="38" class="fx-slash-line wind"/></svg>`, box(90, '--fx-rot:-8deg;--fx-off:-6px'));
      addNode('fx-slash fx-side-enemy sig-doubleStab', `<svg viewBox="0 0 100 100" class="fx-svg"><line x1="8" y1="38" x2="92" y2="62" class="fx-slash-line wind"/></svg>`, box(90, `--fx-rot:8deg;--fx-off:6px;animation-delay:${Math.round(dur * 0.25)}ms`));
      addNode('fx-magic-orb fx-side-enemy fx-elem-ice', '', '--dx:26px;--dy:0px');
      hitEnemy('');
    } else if (sig === 'slash_t1_triple_rapid') {
      // 連続斬り (T1, 3 nodes, 92px): 角度の違う細い斬撃3本が時間差で連続
      const rots = [-34, 26, -6], offs = [-10, 10, 0];
      for (let i = 0; i < 3; i++) {
        const d = Math.round(dur * 0.22 * i);
        addNode('fx-slash fx-side-enemy sig-multi', `<svg viewBox="0 0 100 100" class="fx-svg"><line x1="10" y1="90" x2="90" y2="10" class="fx-slash-line thin"/></svg>`, box(92, `--fx-rot:${rots[i]}deg;--fx-off:${offs[i]}px;animation-delay:${d}ms`));
      }
      hitEnemy('');
    } else if (sig === 'slash_t2_flame_arc') {
      // 烈火斬 (T2, 5 nodes, 102px): 炎をまとった円弧の斬撃2段＋火の粉3個
      addNode('fx-a-pop fx-side-enemy sig-flameSlash', `<svg viewBox="0 0 100 100" class="fx-svg"><path d="M12,76 Q50,12 88,32" fill="none" class="fx-slash-line fire"/></svg>`, box(102, '--rot:-10deg'));
      addNode('fx-a-pop fx-side-enemy sig-flameSlash', `<svg viewBox="0 0 100 100" class="fx-svg"><path d="M14,28 Q52,88 88,68" fill="none" class="fx-slash-line fire"/></svg>`, box(102, `--rot:12deg;animation-delay:${Math.round(dur * 0.22)}ms`));
      const sparks = [[-32, -24], [34, -18], [0, -36]];
      for (let i = 0; i < 3; i++) {
        addNode('fx-magic-orb fx-side-enemy fx-elem-fire', '', `--dx:${sparks[i][0]}px;--dy:${sparks[i][1]}px`);
      }
      hitEnemy('sm');
    } else if (sig === 'slash_t3_golden_cross') {
      // 必殺剣 (T3, 6 nodes, 116px): 大きな金の十字（×）斬り2本＋衝撃リング＋短い画面フラッシュ＋火花2＋敵のぶれ
      addNode('fx-ult-bg sig-ult-flash', '');
      addNode('fx-slash fx-side-enemy sig-ult', `<svg viewBox="0 0 100 100" class="fx-svg"><line x1="8" y1="92" x2="92" y2="8" class="fx-slash-line heavy"/></svg>`, box(116, '--fx-rot:0deg'));
      addNode('fx-slash fx-side-enemy sig-ult', `<svg viewBox="0 0 100 100" class="fx-svg"><line x1="8" y1="8" x2="92" y2="92" class="fx-slash-line heavy"/></svg>`, box(116, `--fx-rot:0deg;animation-delay:${Math.round(dur * 0.14)}ms`));
      addNode('fx-a-ring fx-side-enemy', '', box(116, 'border-radius:50%;border:3px solid #ffd45a;box-shadow:0 0 14px #ffd45a'));
      addNode('fx-ult-spark fx-side-enemy', '', '--dx:-42px;--dy:-28px');
      addNode('fx-ult-spark fx-side-enemy', '', '--dx:42px;--dy:28px');
      hitEnemy('sm');
    } else if (sig === 'slash_t3_ascending_wind') {
      // 天翔斬 (T3, 6 nodes, 120px): 下から上へ駆け上がる縦の青白い風刃＋羽根状の衝撃波が左右へ走る
      addNode('fx-a-rise fx-side-enemy sig-skySlash', `<svg viewBox="0 0 100 120" class="fx-svg"><path d="M50,114 Q36,58 50,6 Q64,58 50,114 Z" fill="#e6fbff" filter="drop-shadow(0 0 10px #5ce1ff)"/></svg>`, box(120, '--sx:0px;--sy:24px;--ex:0px;--ey:-26px'));
      addNode('fx-a-pop fx-side-enemy', `<svg viewBox="0 0 100 100" class="fx-svg"><path d="M48,50 Q18,26 6,10 Q24,48 44,64" fill="none" class="fx-slash-line wind"/></svg>`, box(116, '--ox:-18px;--oy:0px'));
      addNode('fx-a-pop fx-side-enemy', `<svg viewBox="0 0 100 100" class="fx-svg"><path d="M52,50 Q82,26 94,10 Q76,48 56,64" fill="none" class="fx-slash-line wind"/></svg>`, box(116, '--ox:18px;--oy:0px'));
      addNode('fx-a-ring fx-side-enemy fx-elem-ice', '', box(112, 'border-radius:50%;border:2.5px solid #88f0ff;box-shadow:0 0 12px #5ce1ff'));
      addNode('fx-magic-orb fx-side-enemy fx-elem-ice', '', '--dx:-44px;--dy:-22px');
      addNode('fx-magic-orb fx-side-enemy fx-elem-ice', '', '--dx:44px;--dy:-22px');
      hitEnemy('sm');
    } else if (sig === 'slash_t4_holy_swords') {
      // 英雄の奇跡 (T4, 8 nodes, 136px): 金色の聖剣3本が上から降り注ぎ敵を貫く＋金の光柱＋衝撃輪＋白金の粒3
      addNode('fx-a-pillar fx-side-enemy sig-heroic', '', 'width:68px;height:136px;background:linear-gradient(180deg,rgba(255,248,200,.15),rgba(255,220,110,.7),rgba(255,250,220,.15));border-radius:34px;filter:drop-shadow(0 0 14px #ffd45a)');
      const sxs = [-26, 0, 26], rots = [12, 0, -12];
      const swordSvg = `<svg viewBox="0 0 40 100" class="fx-svg"><polygon points="20,92 13,34 20,16 27,34" fill="#fffbe0" stroke="#ffd45a" stroke-width="2"/><rect x="8" y="28" width="24" height="5" rx="2" fill="#ffbf3d"/><rect x="17" y="10" width="6" height="18" fill="#ffd45a"/></svg>`;
      for (let i = 0; i < 3; i++) {
        const d = Math.round(dur * 0.14 * i);
        addNode('fx-a-drop fx-side-enemy', swordSvg, `width:44px;height:112px;--sx:${sxs[i]}px;--sy:-58px;--ex:${sxs[i]}px;--ey:6px;--rot:${rots[i]}deg;animation-delay:${d}ms`);
      }
      addNode('fx-a-ring fx-side-enemy', '', box(132, 'border-radius:50%;border:3px solid #fff3b8;box-shadow:0 0 16px #ffd45a'));
      const pts = [[-46, -24], [46, -24], [0, 38]];
      for (let i = 0; i < 3; i++) addNode('fx-ult-spark fx-side-enemy', '', `--dx:${pts[i][0]}px;--dy:${pts[i][1]}px`);
      hitEnemy('big');
    } else if (sig === 'magic_t1_fireball_shot') {
      // ファイアボール (T1, 4 nodes, 84px): 火球が飛んで着弾＋小爆発リング＋火の粉2
      addNode('fx-a-drop fx-side-enemy sig-fireball', '', 'width:26px;height:26px;border-radius:50%;background:radial-gradient(circle,#fff6c0,#ff7b2e 60%,#c82800);box-shadow:0 0 14px #ff6a1a;--sx:-72px;--sy:-18px;--ex:0px;--ey:0px');
      addNode('fx-magic-ring fx-side-enemy fx-elem-fire', '', box(84));
      addNode('fx-magic-orb fx-side-enemy fx-elem-fire', '', '--dx:-28px;--dy:-22px');
      addNode('fx-magic-orb fx-side-enemy fx-elem-fire', '', '--dx:30px;--dy:20px');
      hitEnemy('');
    } else if (sig === 'magic_t1_twin_bolts') {
      // サンダー (T1, 4 nodes, 88px): 稲妻が2本ジグザグに落ちる＋電撃スパーク2
      const boltSvg = `<svg viewBox="0 0 60 110" class="fx-svg"><polyline points="34,4 16,44 36,48 14,104" fill="none" stroke="#fffbe0" stroke-width="5" stroke-linejoin="round" filter="drop-shadow(0 0 8px #ffe14a)"/></svg>`;
      addNode('fx-a-pop fx-side-enemy sig-thunder', boltSvg, 'width:56px;height:96px;--ox:-14px;--oy:-6px');
      addNode('fx-a-pop fx-side-enemy sig-thunder', boltSvg, `width:56px;height:96px;--ox:16px;--oy:-4px;animation-delay:${Math.round(dur * 0.2)}ms`);
      addNode('fx-magic-orb fx-side-enemy fx-elem-thunder', '', '--dx:-28px;--dy:16px');
      addNode('fx-magic-orb fx-side-enemy fx-elem-thunder', '', '--dx:28px;--dy:-16px');
      hitEnemy('');
    } else if (sig === 'magic_t2_flame_pillar') {
      // ブレイズ (T2, 6 nodes, 100px): 敵の足元から炎柱が立ち上る＋熱波リング＋火の粉4
      addNode('fx-a-pillar fx-side-enemy sig-blaze', `<svg viewBox="0 0 70 120" class="fx-svg"><path d="M15,116 Q8,56 35,8 Q62,56 55,116 Z" fill="rgba(255,120,30,.85)" filter="drop-shadow(0 0 12px #ff4500)"/><path d="M25,116 Q22,68 35,26 Q48,68 45,116 Z" fill="#fff2b8"/></svg>`, 'width:68px;height:108px');
      addNode('fx-magic-ring fx-side-enemy fx-elem-fire', '', box(100));
      const emb = [[-32, -32], [32, -30], [-24, 14], [26, 16]];
      for (let i = 0; i < 4; i++) addNode('fx-magic-orb fx-side-enemy fx-elem-fire', '', `--dx:${emb[i][0]}px;--dy:${emb[i][1]}px`);
      hitEnemy('sm');
    } else if (sig === 'magic_t3_blizzard_gust') {
      // ブリザード (T3, 7 nodes, 114px): 氷の結晶・氷片が横殴りに降り注ぐ＋凍結リング
      addNode('fx-magic-ring fx-side-enemy fx-elem-ice sig-blizzard', '', box(114));
      const shardSvg = `<svg viewBox="0 0 40 40" class="fx-svg"><polygon points="20,4 32,20 20,36 8,20" fill="#e0faff" stroke="#5ce1ff" stroke-width="2" filter="drop-shadow(0 0 6px #5ce1ff)"/></svg>`;
      const coords = [[-44, -36, 16, 12], [-34, -18, 28, 22], [-50, 0, 10, 30], [-26, -42, 34, 4], [-38, 12, 22, 34], [-18, -28, 38, 16]];
      for (let i = 0; i < 6; i++) {
        const c = coords[i], d = Math.round(dur * 0.08 * i);
        addNode('fx-a-drop fx-side-enemy', shardSvg, `width:28px;height:28px;--sx:${c[0]}px;--sy:${c[1]}px;--ex:${c[2]}px;--ey:${c[3]}px;--rot:35deg;animation-delay:${d}ms`);
      }
      hitEnemy('sm');
    } else if (sig === 'magic_t3_storm_bolts') {
      // ライトニングストーム (T3, 7 nodes, 118px): 画面上部から4本の稲妻が連続落下＋帯電リング＋帯電スパーク2
      const boltSvg = `<svg viewBox="0 0 50 120" class="fx-svg"><polyline points="28,2 12,42 32,48 10,84 28,88 14,118" fill="none" stroke="#fffef0" stroke-width="5" stroke-linejoin="round" filter="drop-shadow(0 0 10px #ffe14a)"/></svg>`;
      const xs = [-32, -10, 12, 34];
      for (let i = 0; i < 4; i++) {
        const d = Math.round(dur * 0.13 * i);
        addNode('fx-a-pop fx-side-enemy sig-lightningStorm', boltSvg, `width:48px;height:118px;--ox:${xs[i]}px;--oy:-6px;animation-delay:${d}ms`);
      }
      addNode('fx-magic-ring fx-side-enemy fx-elem-thunder', '', box(118));
      addNode('fx-magic-orb fx-side-enemy fx-elem-thunder', '', '--dx:-44px;--dy:0px');
      addNode('fx-magic-orb fx-side-enemy fx-elem-thunder', '', '--dx:44px;--dy:0px');
      hitEnemy('sm');
    } else if (sig === 'magic_t3_meteor_fall') {
      // メテオ (T3, 7 nodes, 124px): 上空から巨大隕石が落下着弾＋爆発クレーターリング2重＋破片4
      const metSvg = `<svg viewBox="0 0 80 80" class="fx-svg"><circle cx="40" cy="44" r="22" fill="#ff551a" stroke="#fff0b8" stroke-width="3" filter="drop-shadow(0 0 12px #ff3300)"/><path d="M22,30 L8,6 L34,20 Z" fill="#ffae42"/></svg>`;
      addNode('fx-a-drop fx-side-enemy sig-meteor', metSvg, 'width:76px;height:76px;--sx:-42px;--sy:-64px;--ex:0px;--ey:4px');
      addNode('fx-magic-ring fx-side-enemy fx-elem-fire', '', box(124));
      addNode('fx-a-ring fx-side-enemy', '', `width:116px;height:44px;border-radius:50%;border:3px solid #ff9a2e;box-shadow:0 0 14px #ff5500;--oy:22px`);
      const frags = [[-44, -26], [44, -26], [-38, 24], [38, 24]];
      for (let i = 0; i < 4; i++) addNode('fx-magic-orb fx-side-enemy fx-elem-fire', '', `--dx:${frags[i][0]}px;--dy:${frags[i][1]}px`);
      hitEnemy('sm');
    } else if (sig === 'magic_t4_glacier_spikes') {
      // アイスエイジ (T4, 9 nodes, 148px): 画面全体が霜で青白く染まり、地面から大きな氷柱が5本生える＋冷気粒3
      addNode('fx-ult-bg fx-ult-ice sig-iceAge', '');
      const spikeSvg = `<svg viewBox="0 0 44 110" class="fx-svg"><polygon points="22,6 38,104 6,104" fill="rgba(190,248,255,.88)" stroke="#fff" stroke-width="2" filter="drop-shadow(0 0 10px #5ce1ff)"/></svg>`;
      const spx = [-44, -22, 0, 22, 44], sph = [86, 104, 122, 104, 86];
      for (let i = 0; i < 5; i++) {
        const d = Math.round(dur * 0.08 * Math.abs(i - 2));
        addNode('fx-a-pillar fx-side-enemy', spikeSvg, `width:38px;height:${sph[i]}px;--ox:${spx[i]}px;animation-delay:${d}ms`);
      }
      const frost = [[-52, -32], [52, -32], [0, -48]];
      for (let i = 0; i < 3; i++) addNode('fx-magic-orb fx-side-enemy fx-elem-ice', '', `--dx:${frost[i][0]}px;--dy:${frost[i][1]}px`);
      hitEnemy('big');
    } else if (sig === 'magic_t5_zero_shatter') {
      // 絶対零度 (T5, 11 nodes, 180px): 青白い閃光＋暗転→敵が巨大氷塊に閉じ込められ亀裂が入って粉砕（破片7＋衝撃波）
      addNode('fx-ult-bg fx-ult-ice sig-zeroAbs', '');
      const coffinSvg = `<svg viewBox="0 0 120 140" class="fx-svg"><polygon points="60,6 108,36 108,104 60,134 12,104 12,36" fill="rgba(165,242,255,.45)" stroke="#fff" stroke-width="3.5" filter="drop-shadow(0 0 16px #5ce1ff)"/><polyline points="60,14 48,64 74,78 52,126" fill="none" stroke="#fff" stroke-width="3"/><polyline points="22,52 60,66 98,48" fill="none" stroke="#fff" stroke-width="2.5"/></svg>`;
      addNode('fx-a-pop fx-side-enemy', coffinSvg, 'width:128px;height:142px');
      addNode('fx-a-ring fx-side-enemy', '', box(160, 'border-radius:50%;border:3.5px solid #e6fcff;box-shadow:0 0 20px #5ce1ff'));
      addNode('fx-a-ring fx-side-enemy', '', box(120, 'border-radius:50%;border:2px dashed #88f0ff'));
      const sh = [0, 52, 104, 156, 208, 260, 312];
      for (let i = 0; i < 7; i++) {
        const rad = sh[i] * Math.PI / 180;
        const dx = Math.round(Math.cos(rad) * 58), dy = Math.round(Math.sin(rad) * 58);
        addNode('fx-magic-orb fx-side-enemy fx-elem-ice', '', `--dx:${dx}px;--dy:${dy}px`);
      }
      hitEnemy('big');
    } else if (sig === 'ult_u1_void_implode') {
      // アルテマ (U1, 7 nodes, 140px): 暗い球体が収束→紫白の爆発（暗転＋重力球コア＋収束球4＋爆発リング）
      addNode('fx-ult-bg fx-ult-dark sig-ultima', '');
      addNode('fx-a-pop fx-side-enemy', '', box(96, 'border-radius:50%;background:radial-gradient(circle,#fff,#9b30ff 45%,#120024 75%);box-shadow:0 0 22px #b56bff'));
      addNode('fx-a-ring fx-side-enemy', '', box(140, 'border-radius:50%;border:3.5px solid #e2b8ff;box-shadow:0 0 18px #b56bff'));
      const conv = [[-54, -42], [54, -42], [-54, 42], [54, 42]];
      for (let i = 0; i < 4; i++) {
        addNode('fx-a-conv fx-side-enemy', '', `width:14px;height:14px;border-radius:50%;background:#e2b8ff;box-shadow:0 0 10px #b56bff;--sx:${conv[i][0]}px;--sy:${conv[i][1]}px`);
      }
      hitEnemy('big');
    } else if (sig === 'ult_u1_crimson_cleave') {
      // 破軍の剣 (U1, 7 nodes, 150px): 巨大な赤い一閃が画面を横断＋暗転＋衝撃リング＋紅閃スパーク4
      addNode('fx-ult-bg fx-ult-crimson sig-hagun', '');
      const cleaveSvg = `<svg viewBox="0 0 220 90" class="fx-svg"><path d="M6,68 Q110,24 214,32 Q110,48 6,68 Z" fill="#fff0f3" stroke="#ff1a4b" stroke-width="3" filter="drop-shadow(0 0 16px #ff1a4b)"/></svg>`;
      addNode('fx-a-sweep fx-full', cleaveSvg, 'top:18%;height:64%');
      addNode('fx-a-ring fx-side-enemy', '', box(136, 'border-radius:50%;border:3px solid #ff4d6d;box-shadow:0 0 16px #ff1a4b'));
      const sp = [[-52, -24], [52, -24], [-42, 28], [42, 28]];
      for (let i = 0; i < 4; i++) addNode('fx-ult-spark fx-side-enemy', '', `--dx:${sp[i][0]}px;--dy:${sp[i][1]}px`);
      hitEnemy('big');
    } else if (sig === 'ult_u2_supernova_burst') {
      // コズミックノヴァ (U2, 9 nodes, 164px): 小さな星々が敵に収束→超新星の爆発（白〜青紫）＋画面フラッシュ
      addNode('fx-ult-bg fx-ult-dark sig-cosmicNova', '');
      const starSvg = `<svg viewBox="0 0 120 120" class="fx-svg"><circle cx="60" cy="60" r="40" fill="none" stroke="#d8b8ff" stroke-width="3"/><polygon points="60,6 70,48 114,60 70,72 60,114 50,72 6,60 50,48" fill="#fff" filter="drop-shadow(0 0 14px #9b7aff)"/></svg>`;
      addNode('fx-ult-core fx-side-enemy', starSvg, box(132));
      addNode('fx-a-ring fx-side-enemy', '', box(164, 'border-radius:50%;border:3px solid #b8d8ff;box-shadow:0 0 20px #8a7aff'));
      for (let i = 0; i < 6; i++) {
        const rad = (i * 60) * Math.PI / 180;
        const sx = Math.round(Math.cos(rad) * 64), sy = Math.round(Math.sin(rad) * 64);
        addNode('fx-a-conv fx-side-enemy', '', `width:12px;height:12px;border-radius:50%;background:#fff;box-shadow:0 0 12px #7ad0ff;--sx:${sx}px;--sy:${sy}px`);
      }
      hitEnemy('big');
    } else if (sig === 'ult_u2_pentagram_slash') {
      // 星剣の極意 (U2, 9 nodes, 168px): 星形（五芒星）の軌跡を5連の斬撃でなぞる（金）＋外周リング＋頂点光2
      addNode('fx-ult-bg sig-starSword', '');
      const starLines = [
        [50, 8, 82, 90], [82, 90, 10, 38], [10, 38, 90, 38], [90, 38, 18, 90], [18, 90, 50, 8]
      ];
      for (let i = 0; i < 5; i++) {
        const L = starLines[i], d = Math.round(dur * 0.1 * i);
        addNode('fx-a-pop fx-side-enemy', `<svg viewBox="0 0 100 100" class="fx-svg"><line x1="${L[0]}" y1="${L[1]}" x2="${L[2]}" y2="${L[3]}" class="fx-slash-line"/></svg>`, box(136, `animation-delay:${d}ms`));
      }
      addNode('fx-a-ring fx-side-enemy', '', box(168, 'border-radius:50%;border:3px solid #ffd45a;box-shadow:0 0 18px #ffbf3d'));
      addNode('fx-ult-spark fx-side-enemy', '', '--dx:0px;--dy:-58px');
      addNode('fx-ult-spark fx-side-enemy', '', '--dx:0px;--dy:58px');
      hitEnemy('big');
    } else if (sig === 'ult_u3_abyss_sigil_rend') {
      // 天魔滅殺斬 (U3, 10 nodes, 184px): 紫黒の回転魔法陣が足元に出て、4連の魔剣斬撃が連鎖＋衝撃波＋闇スパーク3
      addNode('fx-ult-bg fx-ult-dark sig-tenma', '');
      const sigilSvg = `<svg viewBox="0 0 120 120" class="fx-svg"><circle cx="60" cy="60" r="52" fill="none" stroke="#c56bff" stroke-width="3" stroke-dasharray="10 6"/><polygon points="60,12 102,84 18,84" fill="none" stroke="#ff66b2" stroke-width="2.5"/><polygon points="60,108 102,36 18,36" fill="none" stroke="#c56bff" stroke-width="2.5"/></svg>`;
      addNode('fx-a-spin fx-side-enemy', sigilSvg, box(148, '--rot:220deg'));
      const rots = [-40, 40, -15, 75];
      for (let i = 0; i < 4; i++) {
        const d = Math.round(dur * 0.11 * i);
        addNode('fx-slash fx-side-enemy', `<svg viewBox="0 0 100 100" class="fx-svg"><line x1="6" y1="94" x2="94" y2="6" class="fx-slash-line dark heavy"/></svg>`, box(138, `--fx-rot:${rots[i]}deg;animation-delay:${d}ms`));
      }
      addNode('fx-a-ring fx-side-enemy', '', box(184, 'border-radius:50%;border:3.5px solid #c56bff;box-shadow:0 0 22px #9b30ff'));
      const dsp = [[-58, -36], [58, -36], [0, 56]];
      for (let i = 0; i < 3; i++) addNode('fx-magic-orb fx-side-enemy fx-elem-dark', '', `--dx:${dsp[i][0]}px;--dy:${dsp[i][1]}px`);
      hitEnemy('big');
    } else if (sig === 'ult_u3_meteor_swarm') {
      // メテオノヴァ (U3, 10 nodes, 196px): 複数の隕石(4個)が降り注ぎ、巨大な炎の爆発ドームが画面の半分を覆う
      addNode('fx-ult-bg fx-ult-fire sig-meteorNova', '');
      addNode('fx-a-pop fx-half-enemy', '', 'background:radial-gradient(circle at 55% 50%,rgba(255,235,150,.85),rgba(255,90,20,.65) 55%,transparent 78%)');
      const mSvg = `<svg viewBox="0 0 60 60" class="fx-svg"><circle cx="30" cy="34" r="16" fill="#ff4500" stroke="#fff2b8" stroke-width="2.5" filter="drop-shadow(0 0 10px #ff3300)"/><path d="M16,22 L4,4 L26,14 Z" fill="#ffae42"/></svg>`;
      const mCoords = [[-48, -68, -22, -10], [-18, -74, 8, 6], [12, -66, 28, -4], [-32, -56, -6, 18]];
      for (let i = 0; i < 4; i++) {
        const c = mCoords[i], d = Math.round(dur * 0.1 * i);
        addNode('fx-a-drop fx-side-enemy', mSvg, `width:58px;height:58px;--sx:${c[0]}px;--sy:${c[1]}px;--ex:${c[2]}px;--ey:${c[3]}px;animation-delay:${d}ms`);
      }
      addNode('fx-a-ring fx-side-enemy', '', box(196, 'border-radius:50%;border:4px solid #ffae42;box-shadow:0 0 24px #ff4500'));
      const fsp = [[-64, -34], [64, -34], [0, -64]];
      for (let i = 0; i < 3; i++) addNode('fx-ult-spark fx-side-enemy', '', `--dx:${fsp[i][0]}px;--dy:${fsp[i][1]}px`);
      hitEnemy('big');
    } else if (sig === 'ult_u4_azure_starfall') {
      // 蒼穹星剣 (U4, 11 nodes, 210px): 青い星剣6本が空から降り注ぎ、着弾ごとに星の輝き＋空色の閃光
      addNode('fx-ult-bg fx-ult-sky sig-skyStar', '');
      const azSword = `<svg viewBox="0 0 36 100" class="fx-svg"><polygon points="18,94 11,30 18,10 25,30" fill="#e6fcff" stroke="#4ad8ff" stroke-width="2" filter="drop-shadow(0 0 10px #38b6ff)"/><rect x="7" y="26" width="22" height="5" rx="2" fill="#88f0ff"/></svg>`;
      const xs = [-45, -27, -9, 9, 27, 45];
      for (let i = 0; i < 6; i++) {
        const d = Math.round(dur * 0.08 * i);
        addNode('fx-a-drop fx-side-enemy', azSword, `width:38px;height:112px;--sx:${xs[i]}px;--sy:-68px;--ex:${xs[i]}px;--ey:8px;animation-delay:${d}ms`);
      }
      addNode('fx-a-ring fx-side-enemy', '', box(210, 'border-radius:50%;border:4px solid #88f0ff;box-shadow:0 0 24px #38b6ff'));
      const bsp = [[-66, -24], [66, -24], [0, 62]];
      for (let i = 0; i < 3; i++) addNode('fx-magic-orb fx-side-enemy fx-elem-ice', '', `--dx:${bsp[i][0]}px;--dy:${bsp[i][1]}px`);
      hitEnemy('big');
    } else if (sig === 'ult_u4_genesis_pillar') {
      // 創世の光 (U4, 12 nodes, 240px): 天から巨大な白金の光柱＋全画面に広がる光の波紋3重＋創世の星紋＋白金光粒6（最上位）
      addNode('fx-ult-bg fx-ult-holy sig-genesisRay', '');
      addNode('fx-a-pillar fx-side-enemy', '', 'width:118px;height:220px;background:linear-gradient(180deg,#fff,rgba(255,248,200,.92) 50%,rgba(255,215,100,.3));border-radius:56px;box-shadow:0 0 32px 10px #fff6c8');
      const crestSvg = `<svg viewBox="0 0 140 140" class="fx-svg"><circle cx="70" cy="70" r="56" fill="none" stroke="#fff" stroke-width="3.5"/><polygon points="70,4 82,56 136,70 82,84 70,136 58,84 4,70 58,56" fill="#fffef2" filter="drop-shadow(0 0 16px #ffd45a)"/></svg>`;
      addNode('fx-a-spin fx-side-enemy', crestSvg, box(160, '--rot:180deg'));
      addNode('fx-a-ring fx-side-enemy', '', box(240, 'border-radius:50%;border:4px solid #fff;box-shadow:0 0 28px #ffd45a'));
      addNode('fx-a-ring fx-side-enemy', '', box(180, `border-radius:50%;border:3px solid #ffe699;animation-delay:${Math.round(dur * 0.12)}ms`));
      addNode('fx-a-ring fx-side-enemy', '', box(130, `border-radius:50%;border:2.5px solid #fff;animation-delay:${Math.round(dur * 0.24)}ms`));
      for (let i = 0; i < 6; i++) {
        const rad = (i * 60) * Math.PI / 180;
        const dx = Math.round(Math.cos(rad) * 76), dy = Math.round(Math.sin(rad) * 76);
        addNode('fx-ult-spark fx-side-enemy', '', `--dx:${dx}px;--dy:${dy}px`);
      }
      hitEnemy('big');
    } else if (sig === 'heal_h1_first_aid') {
      // 応急手当 (H1, 4 nodes, 66px): 小さな緑十字＋回復粒3個
      const crossSvg = `<svg viewBox="0 0 32 32" class="fx-svg"><rect x="13" y="5" width="6" height="22" rx="1.5" fill="#98ffd0"/><rect x="5" y="13" width="22" height="6" rx="1.5" fill="#98ffd0"/></svg>`;
      addNode('fx-a-pop fx-side-player sig-firstAid', crossSvg, box(44));
      const xs = [-14, 0, 14];
      for (let i = 0; i < 3; i++) addNode('fx-heal-mote fx-side-player', '', `--hx:${xs[i]}px;animation-delay:${i * 25}ms`);
    } else if (sig === 'heal_h1_gentle_motes') {
      // リジェネ (H1, 4 nodes, 68px): 小さな緑の光の粒4個がゆっくり上昇（控えめ）
      const xs = [-16, -5, 6, 17];
      for (let i = 0; i < 4; i++) {
        addNode('fx-heal-mote fx-side-player sig-regen', '', `--hx:${xs[i]}px;animation-delay:${i * 35}ms`);
      }
    } else if (sig === 'heal_h1_emerald_ring') {
      // ヒール (H1, 5 nodes, 78px): 緑の光輪＋粒4
      addNode('fx-heal-glow fx-side-player sig-heal', '', box(78));
      const xs = [-18, -6, 6, 18];
      for (let i = 0; i < 4; i++) {
        addNode('fx-heal-mote fx-side-player', '', `--hx:${xs[i]}px;animation-delay:${i * 25}ms`);
      }
    } else if (sig === 'heal_h2_leaf_spiral') {
      // ハイリジェネ (H2, 6 nodes, 90px): 若葉形の光4枚が昇り、リングが2重に脈動
      addNode('fx-a-ring fx-side-player sig-highRegen', '', box(90, 'border-radius:50%;border:2.5px solid #58c98a;box-shadow:0 0 12px #58c98a'));
      addNode('fx-a-ring fx-side-player', '', box(66, `border-radius:50%;border:2px solid #a8ffce;animation-delay:${Math.round(dur * 0.16)}ms`));
      const leafSvg = `<svg viewBox="0 0 24 24" class="fx-svg"><path d="M4,20 Q4,4 20,4 Q20,20 4,20 Z" fill="#88f5b6" filter="drop-shadow(0 0 6px #58c98a)"/></svg>`;
      const lxs = [-22, -8, 8, 22];
      for (let i = 0; i < 4; i++) {
        addNode('fx-a-rise fx-side-player', leafSvg, `width:18px;height:18px;--sx:${lxs[i]}px;--sy:20px;--ex:${-lxs[i]}px;--ey:-34px;animation-delay:${i * 30}ms`);
      }
    } else if (sig === 'heal_h3_divine_shield') {
      // 神盾の奇跡 (H3, 7 nodes, 112px): 二重の光の盾輪と、舞い上がる光
      addNode('fx-a-ring fx-side-player sig-godShieldMiracle', '', box(112, 'border-radius:50%;border:3px solid #cfe0ff;box-shadow:0 0 16px #8fb0ff'));
      addNode('fx-a-ring fx-side-player', '', box(80, `border-radius:50%;border:3px solid #fff3b8;animation-delay:${Math.round(dur * 0.15)}ms`));
      addNode('fx-heal-glow fx-side-player', '', box(60));
      const xs = [-26, -9, 9, 26];
      for (let i = 0; i < 4; i++) addNode('fx-heal-mote fx-side-player', '', `--hx:${xs[i]}px;animation-delay:${i * 24}ms`);
    } else if (sig === 'heal_h2_vital_column') {
      // フルヒール (H2, 6 nodes, 98px): 縦の大きな緑の光柱が勇者を包む＋光輪＋粒4
      addNode('fx-a-pillar fx-side-player sig-fullheal', '', 'width:56px;height:112px;background:linear-gradient(180deg,rgba(120,255,180,.15),rgba(88,201,138,.72),rgba(180,255,210,.2));border-radius:28px;box-shadow:0 0 16px #58c98a');
      addNode('fx-heal-glow fx-side-player', '', box(98));
      const xs = [-24, -8, 8, 24];
      for (let i = 0; i < 4; i++) addNode('fx-heal-mote fx-side-player', '', `--hx:${xs[i]}px;animation-delay:${i * 22}ms`);
    } else if (sig === 'heal_h3_platinum_ray') {
      // ホーリーライト (H3, 7 nodes, 112px): 天から白金の光柱が差し込む＋聖光リング＋きらめき5
      addNode('fx-a-pillar fx-side-player sig-holyLight', '', 'width:66px;height:124px;background:linear-gradient(180deg,rgba(255,252,220,.9),rgba(255,230,150,.55),transparent);border-radius:32px;box-shadow:0 0 20px #fff3b8');
      addNode('fx-a-ring fx-side-player', '', box(112, 'border-radius:50%;border:3px solid #fff3b8;box-shadow:0 0 14px #ffd45a'));
      const sp = [[-28, -28], [28, -28], [-34, 6], [34, 6], [0, -42]];
      for (let i = 0; i < 5; i++) addNode('fx-ult-spark fx-side-player', '', `--dx:${sp[i][0]}px;--dy:${sp[i][1]}px`);
    } else if (sig === 'heal_h3_revive_cross') {
      // リザレクション (H3, 8 nodes, 118px): 足元に魔法陣＋黄金の十字架＋舞い上がる羽根6枚
      const crossSvg = `<svg viewBox="0 0 80 80" class="fx-svg"><rect x="33" y="10" width="14" height="60" rx="3" fill="#fffbe0" filter="drop-shadow(0 0 10px #ffd45a)"/><rect x="16" y="26" width="48" height="14" rx="3" fill="#fffbe0" filter="drop-shadow(0 0 10px #ffd45a)"/></svg>`;
      addNode('fx-a-pop fx-side-player sig-resurrection', crossSvg, box(84));
      addNode('fx-a-ring fx-side-player', '', 'width:118px;height:44px;border-radius:50%;border:3px solid #ffd45a;box-shadow:0 0 16px #ffd45a;--oy:24px');
      const featherSvg = `<svg viewBox="0 0 24 24" class="fx-svg"><path d="M4,18 Q10,4 22,6 Q14,16 4,18 Z" fill="#fff" filter="drop-shadow(0 0 5px #ffd45a)"/></svg>`;
      const fxs = [-32, -18, -6, 8, 20, 32];
      for (let i = 0; i < 6; i++) {
        addNode('fx-a-rise fx-side-player', featherSvg, `width:18px;height:18px;--sx:${fxs[i]}px;--sy:24px;--ex:${fxs[i]}px;--ey:-38px;animation-delay:${i * 22}ms`);
      }
    } else if (sig === 'heal_h3_prayer_diamonds') {
      // 聖女の祈り (H3, 8 nodes, 118px): 祈りの輪2重とひし形の光6個が周りを回りながら上昇
      addNode('fx-a-ring fx-side-player sig-saintPrayer', '', box(118, 'border-radius:50%;border:3px solid #98ffd0;box-shadow:0 0 16px #58c98a'));
      addNode('fx-a-ring fx-side-player', '', box(84, 'border-radius:50%;border:2px dashed #fff'));
      const diaSvg = `<svg viewBox="0 0 24 24" class="fx-svg"><polygon points="12,2 22,12 12,22 2,12" fill="#e0fff0" stroke="#58c98a" stroke-width="1.5"/></svg>`;
      const dxs = [-34, -20, -7, 7, 20, 34];
      for (let i = 0; i < 6; i++) {
        addNode('fx-a-rise fx-side-player', diaSvg, `width:20px;height:20px;--sx:${dxs[i]}px;--sy:22px;--ex:${-dxs[i]}px;--ey:-36px;animation-delay:${i * 24}ms`);
      }
    } else if (sig === 'heal_h4_soul_butterflies') {
      // レクイエム (H4, 9 nodes, 134px): 青白い鎮魂の光輪2重＋舞う蝶3頭＋花びら4枚
      addNode('fx-a-pop fx-side-player sig-requiem', '', box(134, 'border-radius:50%;background:radial-gradient(circle,rgba(140,235,255,.45),rgba(120,160,255,.2) 60%,transparent 75%)'));
      addNode('fx-a-ring fx-side-player', '', box(130, 'border-radius:50%;border:3px solid #88f0ff;box-shadow:0 0 18px #5ce1ff'));
      const bflySvg = `<svg viewBox="0 0 32 32" class="fx-svg"><path d="M16,16 Q4,4 4,14 Q4,24 16,18 Q28,24 28,14 Q28,4 16,16 Z" fill="#c8f8ff" filter="drop-shadow(0 0 6px #5ce1ff)"/></svg>`;
      const bxs = [-26, 0, 26];
      for (let i = 0; i < 3; i++) {
        addNode('fx-a-rise fx-side-player', bflySvg, `width:26px;height:26px;--sx:${bxs[i]}px;--sy:24px;--ex:${-bxs[i]}px;--ey:-42px;animation-delay:${i * 30}ms`);
      }
      const pxs = [[-38, -28], [38, -28], [-32, 18], [32, 18]];
      for (let i = 0; i < 4; i++) addNode('fx-magic-orb fx-side-player fx-elem-ice', '', `--dx:${pxs[i][0]}px;--dy:${pxs[i][1]}px`);
    } else if (sig === 'heal_h4_goddess_halo') {
      // 女神の奇跡 (H4, 10 nodes, 144px): 女神の光輪（ハロー）＋白金の光柱＋羽根6枚が舞い降りる＋聖光リング2
      const haloSvg = `<svg viewBox="0 0 100 50" class="fx-svg"><ellipse cx="50" cy="25" rx="42" ry="14" fill="none" stroke="#fff6c8" stroke-width="5" filter="drop-shadow(0 0 12px #ffd45a)"/></svg>`;
      addNode('fx-a-pop fx-side-player sig-goddess', haloSvg, 'width:104px;height:52px;--oy:-38px');
      addNode('fx-a-pillar fx-side-player', '', 'width:82px;height:144px;background:linear-gradient(180deg,rgba(255,250,210,.78),rgba(255,220,130,.35),transparent);border-radius:40px');
      addNode('fx-a-ring fx-side-player', '', box(144, 'border-radius:50%;border:3.5px solid #fff3b8;box-shadow:0 0 20px #ffd45a'));
      addNode('fx-a-ring fx-side-player', '', box(106, 'border-radius:50%;border:2px solid #ffd45a'));
      const featherSvg = `<svg viewBox="0 0 24 24" class="fx-svg"><path d="M4,18 Q10,4 22,6 Q14,16 4,18 Z" fill="#fffef2" filter="drop-shadow(0 0 6px #ffd45a)"/></svg>`;
      const fxs = [-36, -22, -8, 8, 22, 36];
      for (let i = 0; i < 6; i++) {
        addNode('fx-a-drop fx-side-player', featherSvg, `width:20px;height:20px;--sx:${fxs[i]}px;--sy:-46px;--ex:${-fxs[i] * 0.5}px;--ey:24px;animation-delay:${i * 22}ms`);
      }
    } else if (sig === 'heal_h3_unbreakable') {
      // 不滅の盾 (H3, 7 nodes, 112px): 盾と光、再生の粒（M1 ダイン）
      addNode('fx-heal-glow fx-side-player sig-unbreakable', '');
      addNode('fx-a-pop fx-side-player', `<svg viewBox="0 0 60 70" class="fx-svg"><path d="M30,3 L56,13 Q56,48 30,67 Q4,48 4,13 Z" fill="rgba(150,255,200,.5)" stroke="#d8ffe8" stroke-width="3" filter="drop-shadow(0 0 8px #58c98a)"/></svg>`, 'width:56px;height:66px;--ox:0px;--oy:0px;--rot:0deg');
      addNode('fx-a-ring fx-side-player', '', box(92, 'border-radius:50%;border:3px solid #98ffd0;box-shadow:0 0 14px #58c98a'));
      addNode('fx-a-ring fx-side-player', '', box(124, `border-radius:50%;border:2.5px solid #d8ffe8;animation-delay:${Math.round(dur * 0.15)}ms`));
      for (const x of [-22, 0, 22]) addNode('fx-heal-mote fx-side-player', '', `--hx:${x}px`);
    } else if (sig === 'heal_h5_eternal_helix') {
      // 永劫の祈り (H5, 12 nodes, 180px): 永遠の二重螺旋と巨大な光輪、勇者側の画面全体を包む（回復の最上位）
      addNode('fx-ult-bg fx-ult-heal sig-eternal', '');
      const helixSvg = `<svg viewBox="0 0 100 140" class="fx-svg"><path d="M22,132 C78,102 22,68 78,38 C40,18 28,8 50,4" fill="none" stroke="#98ffd0" stroke-width="4.5" filter="drop-shadow(0 0 10px #58c98a)"/><path d="M78,132 C22,102 78,68 22,38 C60,18 72,8 50,4" fill="none" stroke="#fff6c8" stroke-width="4.5" filter="drop-shadow(0 0 10px #ffd45a)"/></svg>`;
      addNode('fx-a-pop fx-side-player', helixSvg, 'width:116px;height:152px');
      const wheelSvg = `<svg viewBox="0 0 140 140" class="fx-svg"><circle cx="70" cy="70" r="60" fill="none" stroke="#fff6c8" stroke-width="3" stroke-dasharray="12 6"/><polygon points="70,8 84,56 132,70 84,84 70,132 56,84 8,70 56,56" fill="none" stroke="#98ffd0" stroke-width="2.5"/></svg>`;
      addNode('fx-a-spin fx-side-player', wheelSvg, box(164, '--rot:180deg'));
      addNode('fx-a-ring fx-side-player', '', box(180, 'border-radius:50%;border:4px solid #fff6c8;box-shadow:0 0 24px #58c98a'));
      addNode('fx-a-ring fx-side-player', '', box(136, `border-radius:50%;border:3px solid #98ffd0;animation-delay:${Math.round(dur * 0.12)}ms`));
      addNode('fx-a-ring fx-side-player', '', box(96, `border-radius:50%;border:2px solid #fff;animation-delay:${Math.round(dur * 0.24)}ms`));
      for (let i = 0; i < 6; i++) {
        const rad = (i * 60) * Math.PI / 180;
        const dx = Math.round(Math.cos(rad) * 64), dy = Math.round(Math.sin(rad) * 64);
        addNode('fx-ult-spark fx-side-player', '', `--dx:${dx}px;--dy:${dy}px`);
      }
    } else if (FX_CUSTOM[id] && (cat === 'slash' || cat === 'magic' || cat === 'ult')) {
      // R1b-2: キャラ専用スキルの個別演出（61_fx_custom.js）
      FX_CUSTOM[id]({ id, add: addNode, box, dur, spec });
      hitEnemy(cat === 'ult' || (spec.rank || 1) >= 4 ? 'big' : (spec.rank || 1) >= 2 ? 'sm' : '');
    } else if (spec.proc && (cat === 'slash' || cat === 'magic' || cat === 'ult')) {
      // R1b-1: 手続き型の共通演出（R1b-2で各スキルの個別演出に差し替える）。ノード数＝spec.nodes、DOMは sig-<id> クラスでスキルごとに異なる
      const n = spec.nodes, rank = spec.rank || 1, sc = 'sig-' + id;
      if (cat === 'slash') {
        const lc = spec.color === 'fire' ? 'fire' : spec.color === 'wind' ? 'wind' : spec.color === 'dark' ? 'dark' : 'heavy';
        for (let i = 0; i < n; i++) {
          const rot = ((i * 47) % 80) - 40, off = ((i * 13) % 24) - 12, d = Math.round(dur * 0.5 / n * i);
          addNode(`fx-slash fx-side-enemy ${sc}`, `<svg viewBox="0 0 100 100" class="fx-svg"><line x1="12" y1="88" x2="88" y2="12" class="fx-slash-line ${lc}"/></svg>`, box(spec.span, `--fx-rot:${rot}deg;--fx-off:${off}px;animation-delay:${d}ms`));
        }
        hitEnemy(rank >= 3 ? 'big' : 'sm');
      } else if (cat === 'magic') {
        const el = spec.elem || 'default';
        addNode(`fx-a-ring fx-side-enemy fx-elem-${el} ${sc}`, '', box(spec.span, 'border-radius:50%;border:3px solid #fff;box-shadow:0 0 18px currentColor'));
        const r = Math.round(spec.span * 0.34);
        for (let i = 0; i < n - 1; i++) {
          const a = (i / Math.max(1, n - 1)) * Math.PI * 2;
          addNode(`fx-magic-orb fx-side-enemy fx-elem-${el}`, '', `--dx:${Math.round(Math.cos(a) * r)}px;--dy:${Math.round(Math.sin(a) * r)}px`);
        }
        hitEnemy(rank >= 4 ? 'big' : 'sm');
      } else {
        const st = spec.style === 'slash' ? 'crimson' : (spec.style || 'dark');
        addNode(`fx-ult-bg fx-ult-${st} ${sc}`, '');
        const r = Math.round(spec.span * 0.36);
        for (let i = 0; i < n - 1; i++) {
          const a = (i / Math.max(1, n - 1)) * Math.PI * 2;
          if (spec.style === 'slash' && i % 2 === 0) {
            addNode('fx-slash fx-side-enemy', `<svg viewBox="0 0 100 100" class="fx-svg"><line x1="12" y1="88" x2="88" y2="12" class="fx-slash-line crimson"/></svg>`, box(Math.round(spec.span * 0.6), `--fx-rot:${((i * 53) % 90) - 45}deg;--fx-off:${((i * 17) % 30) - 15}px;animation-delay:${Math.round(dur * 0.05 * i)}ms`));
          } else {
            addNode('fx-ult-spark fx-side-enemy', '', `--dx:${Math.round(Math.cos(a) * r)}px;--dy:${Math.round(Math.sin(a) * r)}px`);
          }
        }
        hitEnemy('big');
      }
    } else if (cat === 'heal') {
      // 未登録healの汎用フォールバック
      addNode('fx-heal-glow fx-side-player', '');
      const xs = [-18, 0, 18];
      for (let i = 0; i < xs.length; i++) addNode('fx-heal-mote fx-side-player', '', `--hx:${xs[i]}px`);
    } else {
      // 未登録スキルの汎用フォールバック
      addNode('fx-generic-flash fx-side-enemy', '');
    }

    if (t.timerHost) {
      t.timerHost.cleanupTimer = setTimeout(() => {
        t.timerHost.cleanupTimer = null;
        clearSkillFxLayer(t);
      }, dur + 30);
    }
  } catch (e) {}
}

let lastEnemyShape = '';
function renderEnemy(fresh) {
  const run = G.run; if (G.headless || !run || !run.enemy) return;
  { const fe = $('#f-enemy'); if (fe && fresh) fe.classList.remove('die', 'die-boss'); }
  if (fresh && !run.enemy.boss && isFxEnabled() && !isReducedMotion()) { const fe = $('#f-enemy'); if (fe) { fe.classList.remove('enter'); void fe.offsetWidth; fe.classList.add('enter'); clearTimeout(fe._en); fe._en = setTimeout(() => fe.classList.remove('enter'), 450); } }
  const en = run.enemy;
  if (fresh || lastEnemyShape !== en.id) {
    $('#spr-enemy').innerHTML = enemyArt(en, run.d.id);
    const eim = ENEMY_IMG[en.id]; $('#spr-enemy').style.setProperty('--sz', eim ? eim.sz : 1); // 枠は固定、絵の大きさだけ敵ごとに変える
    lastEnemyShape = en.id;
  }
  $('#f-enemy').classList.remove('dead');
}
function renderBattle() {
  const run = G.run, p = G.p;
  if (!run) return;
  $('#arena').style.setProperty('--a1', run.d.a1); $('#arena').style.setProperty('--a2', run.d.a2);
  $('#arena').style.setProperty('--scene', sceneUri(run.tower ? 'T' : run.abyss ? 'Y' : run.d.id));
  const enNow = run.enemy;
  const isRaged = !!(enNow && enNow.raged && enNow.hp > 0);
  const fxOn = isFxEnabled();
  $('#arena').classList.toggle('rage-active', isRaged && fxOn);
  $('#f-enemy').classList.toggle('rage-aura', isRaged && fxOn);
  $('#b-ename').classList.toggle('rage-name', isRaged);
  syncBuffAura();
  if (run.tower) {
    $('#b-title').textContent = `天蓋の塔　${Math.max(run.floor, 1)}F`;
  } else {
    $('#b-title').textContent = run.daily ? `🔔 鐘の試練「${run.daily.theme.name}」　${Math.min(Math.max(run.floor, 1), run.floors)} / ${run.floors}F` : `${run.d.id} ${run.d.name}（${run.df.name}）　${Math.min(Math.max(run.floor, 1), run.floors)} / ${run.floors}F`;
  }
  $('#b-lv').textContent = p.lv;
  $('#b-php').style.width = clamp(p.hp / maxHp(p) * 100, 0, 100) + '%';
  $('#b-pg').classList.toggle('low', p.hp / maxHp(p) < 0.3);
  $('#b-phpn').textContent = `HP ${fmt(p.hp)} / ${fmt(maxHp(p))}`;
  { const mm = maxMp(p), need = expNeed(p.lv), pw = playerPower(p);
    $('#b-pmp').style.width = clamp(p.mp / mm * 100, 0, 100) + '%';
    $('#b-pmpn').textContent = `${fmt(p.mp)}/${fmt(mm)}`;
    $('#b-pxp').style.width = (p.lv >= lvCapOf(p) ? 100 : clamp(p.exp / need * 100, 0, 100)) + '%';
    $('#b-pxpn').textContent = p.lv >= lvCapOf(p) ? 'MAX' : `${fmt(p.exp)}/${fmt(need)}`;
    $('#b-pwv').textContent = fmt(pw); $('#b-pw').style.setProperty('--rc', powerRank(pw).color);
  }
  const en = run.enemy;
  if (en) {
    $('#b-ename').textContent = en.name;
    $('#b-ehp').style.width = clamp(en.hp / en.maxHp * 100, 0, 100) + '%';
    $('#b-ehpn').textContent = `HP ${fmt(en.hp)} / ${fmt(en.maxHp)}`;
    $('#f-enemy').classList.toggle('dead', en.hp <= 0);
  } else {
    $('#b-ename').textContent = '探索中…'; $('#b-ehp').style.width = '0%'; $('#b-ehpn').textContent = '';
    $('#spr-enemy').innerHTML = ''; lastEnemyShape = '';
  }
  { const box = $('#spr-player'), k = ((G.p && G.p.skin) || 'ruby') + ':' + ((G.p && G.p.armor && G.p.armor.star) || 1) + ':' + cosKey(G.p) + ':' + outfitKey(G.p);
    if (!box.innerHTML || box.dataset.k !== k) { box.innerHTML = getPlayerSVG() + cosOverlayHtml(); box.dataset.k = k; }
    poseSync(); }
  const stTxt = run.queued ? `予約：${SK[run.queued].name}` : '';
  { const br = $('#buff-row'); if (br) { const h = buffChipsHtml(run, en); if (br.dataset.k !== h) { br.dataset.k = h; br.innerHTML = h; } } }
  $('#b-status').innerHTML = (run.tower
    ? `${esc(stTxt)} <button class="btn small" data-act="towerBlessList">✨祝福(${run.tower.blessings.length})</button>`
    : esc(stTxt));
  document.querySelectorAll('.speed .btn').forEach(b => { const v = Number(b.dataset.v), lk = speedLocked(v); b.classList.toggle('on', v === G.opts.speed); b.classList.toggle('locked', lk); b.textContent = (lk ? '🔒' : '') + '×' + v; });
  const pb = $('#btn-pause'); if (pb) { pb.innerHTML = G.paused ? PLAY_SVG : PAUSE_SVG; pb.classList.toggle('on', !!G.paused); pb.setAttribute('aria-pressed', String(!!G.paused)); pb.setAttribute('aria-label', G.paused ? '再開' : '一時停止'); }
  const as = $('#btn-autoskill'); as.innerHTML = `スキル自動<small>${{ on: 'ON', boss: 'ボスのみ', off: 'OFF' }[G.opts.skillMode] || 'ON'}</small>`; as.classList.toggle('on', G.opts.skillMode !== 'off');
  const bh = $('#btn-pot-hp'), bm = $('#btn-pot-mp');
  bh.textContent = `生命の薬 ×${potCount('hp')}`; bh.disabled = potCount('hp') <= 0;
  bm.textContent = `魔力の薬 ×${potCount('mp')}`; bm.disabled = potCount('mp') <= 0;
  const supId = runSupId(run);
  const slots = (p.equippedSkills || [null, null, null]).concat(supId ? [supId] : []);
  const ctMap = run.skillCt || {};
  const key = slots.map(id => id + (id ? (ctMap[id] || 0) : 0) + (id && SK[id] && p.mp >= skillMpCost(p, SK[id]) ? 1 : 0) + (id && genBlocked(run, id) ? 'b' : '')).join(',') + '|' + (p.passiveSkills && p.passiveSkills.mage10 ? 1 : 0);
  if (key !== run.skKey) {
    run.skKey = key;
    { const sr = $('#skill-row'); if (sr) sr.classList.toggle('sup4', !!supId); }
    const hasAny = slots.some(id => !!id);
    if (!hasAny) {
      $('#skill-row').innerHTML = '<span class="empty">ステータス画面の「スキル」タブで、スロットにスキルを装備しましょう。</span>';
    } else {
      $('#skill-row').innerHTML = slots.map((id, i) => {
        if (!id || !SK[id]) return `<span class="skill" style="opacity:.35;cursor:default">─ S${i+1}<small>空き</small></span>`;
        const s = SK[id]; const ct = ctMap[id] || 0; const mpCost = skillMpCost(p, s);
        const blocked = genBlocked(run, id), usable = ct === 0 && p.mp >= mpCost && !blocked;
        return `<span class="skill ${usable ? '' : 'disabled'}${i === 3 ? ' sup' : ''}" style="opacity:${usable ? 1 : 0.5};cursor:default">
          ${i === 3 ? '<b class="sup-tag">援</b>' : ''}${s.name}<small>${ct > 0 ? `CT:${ct}` : blocked ? '効果中' : `MP:${mpCost}`}</small>
        </span>`;
      }).join('');
    }
  }
}
function addLog(msg, cls = 'l-hit') {
  if (G.headless) return;
  const el = $('#log'); if (!el) return;
  const d = document.createElement('div'); d.className = cls; d.textContent = msg; el.appendChild(d);
  while (el.childNodes.length > 80) el.removeChild(el.firstChild);
  el.scrollTop = el.scrollHeight;
}
function popDamage(who, text, cls) {
  if (who === 'enemy') { if (cls === 'crit' || !(Date.now() < (G._fxSeUntil || 0))) Sound.play(cls === 'crit' ? 'crit' : 'atk'); } else Sound.play(cls === 'heal' ? 'heal' : 'hit');
  if (G.headless) return;
  const f = $(who === 'player' ? '#f-player' : '#f-enemy'); if (!f) return;
  let tier = '';
  if (who === 'enemy' && G.run && G.run.enemy && /^\d+$/.test(text)) { const rt = Number(text) / Math.max(1, G.run.enemy.maxHp); tier = rt >= 0.2 ? ' huge' : rt >= 0.08 ? ' big' : ''; }
  // ダメージ数字はキャラ画像（.spr）の上に重ねて出す。大ダメージは赤＋ラベルで一目で分かるように
  const host = f.querySelector('.spr') || f;
  const s = document.createElement('span'); s.className = 'pop ' + cls + (isFxEnabled() ? tier : '');
  s.textContent = !isFxEnabled() ? text : cls === 'crit' ? 'CRITICAL!\n' + text : text; host.appendChild(s);
  if (who === 'enemy' && (cls === 'crit' || tier === ' huge') && isFxEnabled()) { f.classList.add('hit-b'); clearTimeout(f._hb); f._hb = setTimeout(() => f.classList.remove('hit-b'), 500); }
  if (cls === 'crit' || tier === ' huge') battleImpact('big'); else if (who === 'player' && cls === 'bad') battleImpact('hit');
  setTimeout(() => s.remove(), 900);
  const pops = host.querySelectorAll('.pop'); if (pops.length > 6) pops[0].remove();
}
// ヒットストップ(約80ms停止)と画面の微振動。演出OFF・reduced-motion・ヘッドレスでは何もしない
function battleImpact(kind) {
  if (G.headless || !isFxEnabled() || isReducedMotion()) return;
  const a = $('#arena'); if (!a) return;
  const cls = kind === 'big' ? 'shake-b' : 'shake-s';
  a.classList.remove('shake-b', 'shake-s'); void a.offsetWidth; a.classList.add(cls, 'hitstop');
  clearTimeout(a._hs); a._hs = setTimeout(() => a.classList.remove('hitstop'), 80);
  clearTimeout(a._sk); a._sk = setTimeout(() => a.classList.remove('shake-b', 'shake-s'), 260);
  if (kind === 'big') { a.classList.remove('crit-flash'); void a.offsetWidth; a.classList.add('crit-flash'); clearTimeout(a._cf); a._cf = setTimeout(() => a.classList.remove('crit-flash'), 260); }
}
/* ボス登場演出: WARNING×3 → ゴゴゴゴ（揺れ＋ボスせり上がり）→ 名前バナー。戻り値＝戦闘開始までの待ち(ms)。演出OFF/headless/動きを減らす設定は 0 */
const BOSS_INTRO_MS = 3300;
function bossBanner(name) {
  if (G.headless || !isFxEnabled() || isReducedMotion()) return 0;
  const a = $('#arena'); if (!a) return 0;
  (a._bt || []).forEach(clearTimeout); a._bt = [];
  a.querySelectorAll('.boss-banner,.warn-txt,.warn-flash,.goro-txt').forEach(n => n.remove());
  const fe = $('#f-enemy'); if (fe) { fe.classList.remove('boss-rise'); fe.classList.add('boss-hide'); }
  const at = (ms, fn) => a._bt.push(setTimeout(fn, ms));
  const add = (cls, text) => { const n = document.createElement('div'); n.className = cls; if (text) n.textContent = text; a.appendChild(n); return n; };
  [0, 750, 1500].forEach(ms => at(ms, () => { Sound.play('warn'); add('warn-flash'); add('warn-txt', '⚠ WARNING ⚠'); at(ms + 650, () => a.querySelectorAll('.warn-txt,.warn-flash').forEach(n => n.remove())); }));
  at(2250, () => {
    Sound.play('rumble'); a.classList.add('rumble'); add('goro-txt', 'ゴゴゴゴゴゴ…');
    const f = $('#f-enemy'); if (f) { f.classList.remove('boss-hide'); f.classList.add('boss-rise'); }
    at(1050, () => { a.classList.remove('rumble'); a.querySelectorAll('.goro-txt').forEach(n => n.remove()); const f2 = $('#f-enemy'); if (f2) f2.classList.remove('boss-rise'); });
  });
  at(BOSS_INTRO_MS, () => { const bn = add('boss-banner', '⚠ ' + name); setTimeout(() => bn.remove(), 1100); });
  return BOSS_INTRO_MS;
}
function levelBand(lv) {
  if (G.headless || !isFxEnabled() || isReducedMotion()) return;
  const a = $('#arena'); if (!a) return;
  a.querySelectorAll('.lv-band').forEach(n => n.remove());
  const b = document.createElement('div'); b.className = 'lv-band'; b.textContent = `LEVEL UP!  Lv${lv}`; a.appendChild(b);
  setTimeout(() => b.remove(), 1300);
  // キャラが喜ぶモーション: 2回ジャンプ＋きらめき
  const f = $('#f-player');
  if (f) {
    f.classList.remove('lv-joy'); void f.offsetWidth; f.classList.add('lv-joy');
    f.querySelectorAll('.lv-spark').forEach(n => n.remove());
    ['✦', '✧', '✦', '✧'].forEach((c, i) => { const sp = document.createElement('span'); sp.className = 'lv-spark'; sp.textContent = c; sp.style.setProperty('--sx', (i - 1.5) * 22 + 'px'); sp.style.animationDelay = (i * 0.12) + 's'; f.appendChild(sp); });
    clearTimeout(f._lj); f._lj = setTimeout(() => { f.classList.remove('lv-joy'); f.querySelectorAll('.lv-spark').forEach(n => n.remove()); }, 1300);
  }
}
/* 戻り値＝演出の長さ(ms)。ボス撃破はこの間リザルト/次の階へ進まない */
function killFx(boss, finisherOk) {
  if (G.headless || !isFxEnabled() || isReducedMotion()) return 0;
  // トドメ演出 → 既存の撃破演出（ボスと10階ごとのボスのみ）
  if (finisherOk && G.opts.finisher !== false) {
    const fin = currentFinisher(), ms = playFinisher(fin);
    if (ms) finRecordSeen(fin);
    if (ms) { setTimeout(() => { if (G.run) killFxBase(boss); }, ms); return ms + (boss ? 1700 : 0); }
  }
  return killFxBase(boss);
}
function killFxBase(boss) {
  if (G.headless || !isFxEnabled() || isReducedMotion()) return 0;
  const f = $('#f-enemy'); if (!f) return 0;
  f.classList.remove('die', 'die-boss'); void f.offsetWidth; f.classList.add(boss ? 'die-boss' : 'die');
  if (boss) {
    const a = $('#arena'); if (!a) return 0;
    a.classList.remove('boss-glow'); void a.offsetWidth; a.classList.add('boss-glow'); setTimeout(() => a.classList.remove('boss-glow'), 900);
    // ボス撃破: 白フラッシュ → 連続爆発 → 揺れ → 崩れて消える
    a.querySelectorAll('.boss-burst,.boss-white').forEach(n => n.remove());
    const w = document.createElement('div'); w.className = 'boss-white'; a.appendChild(w); setTimeout(() => w.remove(), 700);
    for (let i = 0; i < 7; i++) {
      const b = document.createElement('div'); b.className = 'boss-burst'; b.textContent = i % 2 ? '✸' : '✹';
      b.style.left = (52 + Math.random() * 36) + '%'; b.style.top = (14 + Math.random() * 46) + '%';
      b.style.fontSize = (22 + Math.random() * 26) + 'px'; b.style.animationDelay = (i * 0.11) + 's';
      a.appendChild(b); setTimeout(() => b.remove(), 1300);
    }
    a.classList.remove('rumble'); void a.offsetWidth; a.classList.add('rumble'); setTimeout(() => a.classList.remove('rumble'), 900);
    return 1700;
  }
  return 0;
}
function lowHpWarn() {
  const on = !!(G.run && !G.headless && isFxEnabled() && G.p.hp > 0 && G.p.hp <= maxHp(G.p) * 0.25);
  document.body.classList.toggle('lowhp', on);
}
function playAttackMotion() {
  // ①立ち絵 → ②攻撃絵(skin.atk があれば) → ③立ち絵に戻る
  if (G.headless) return;
  const f = $('#f-player'), box = $('#spr-player'); if (!f || !box) return;
  const ms = clamp(Math.round(TICK_MS / G.opts.speed * 0.45), 90, 320);
  f.style.setProperty('--atk-ms', ms + 'ms');
  f.classList.remove('atk'); void f.offsetWidth; f.classList.add('atk');
  setTimeout(() => f.classList.remove('atk'), ms + 40);
  const skin = CHAR_SKINS.find(s => s.id === ((G.p && G.p.skin) || 'ruby'));
  const img = box.querySelector('img.sprite-img');
  const fr = skin && skinFrames(skin);
  const gm = skin && GIF_MOTION[gifKey(skin)], frG = gm ? Object.assign({}, fr, { atk: gm.atk }) : fr;   // GIF 由来の攻撃絵があれば使う（基本衣装・衣装とも）
  if (frG && frG.atk && img && hairCached(frG.atk, skin.id, cosHair(G.p))) {
    const hc = cosHair(G.p), a0 = hc ? hairSrc(frG.atk, skin.id, hc) : frG.atk, b0 = poseIdle(img, skin) || (hc ? hairSrc(fr.img, skin.id, hc) : fr.img);
    const w0 = extraFrame(skin, 'wind'), f0 = extraFrame(skin, 'follow');   // 構え → 攻撃 → 余韻 → 立ち絵（絵が無ければ飛ばす）
    clearTimeout(img._atkT); img._poseT = 1;
    const seq = [];
    if (w0) seq.push([w0, Math.round(ms * 0.35)]);
    seq.push([a0, ms]);
    if (f0) seq.push([f0, Math.round(ms * 0.6)]);
    // GIF 由来で複数コマ（seq）があれば、それを順に再生する（髪染め済みの絵が全部そろっているときだけ。TEST版では G.gif3 で3枚版に戻せる）
    if (gm && gm.seq && !(IS_DEV_BUILD && G.gif3) && gm.seq.every(q => hairCached(q[0], skin.id, hc))) { seq.length = 0; gm.seq.forEach(q => seq.push([hc ? hairSrc(q[0], skin.id, hc) : q[0], Math.round(ms * q[1])])); }
    let i = 0;
    const step = () => { if (i < seq.length) { img.src = seq[i][0]; img._atkT = setTimeout(step, seq[i++][1]); } else { img._poseT = 0; img.src = poseIdle(img, skin) || b0; } };
    step();
  }
}
// 立ち絵（ピンチのときはピンチ絵）。差し替え後に戻す先を返す
function poseIdle(img, skin) {
  if (!img || !skin) return null;
  if (!img.dataset.idle) img.dataset.idle = img.getAttribute('src');
  const low = !!(G.run && G.p.hp > 0 && G.p.hp <= maxHp(G.p) * 0.3);
  return (low && extraFrame(skin, 'pinch')) || img.dataset.idle;
}
// 被弾・勝利などの一時的な絵
function poseFlash(name, ms) {
  if (G.headless) return;
  const box = $('#spr-player'), img = box && box.querySelector('img.sprite-img'), skin = CHAR_SKINS.find(s => s.id === ((G.p && G.p.skin) || 'ruby'));
  const s = skin && extraFrame(skin, name); if (!img || !s || img._poseT) return;
  poseIdle(img, skin); img.src = s; clearTimeout(img._atkT); img._until = ms ? Date.now() + ms : Infinity;
  if (ms) img._atkT = setTimeout(() => { img.src = poseIdle(img, skin); }, ms);
}
// 探索中の毎回の描画で、ピンチ絵と立ち絵を切り替える
function poseSync() {
  const box = $('#spr-player'), img = box && box.querySelector('img.sprite-img'), skin = CHAR_SKINS.find(s => s.id === ((G.p && G.p.skin) || 'ruby'));
  if (!img || !skin || img._poseT || Date.now() < (img._until || 0)) return;
  const t = poseIdle(img, skin); if (img._gifIdle && t === img.dataset.idle) return;   // GIFの待機モーション中は、コマを回すタイマー側に任せる
  if (t && img.getAttribute('src') !== t) img.src = t;
}
// 戦闘中の待機: GIF由来の待機コマ（GIF_MOTION[..].idle）があれば、立ち絵の代わりに順に回す（ピンチ・被弾・攻撃中は止める）
function gifIdleTick() {
  if (G.headless || (IS_DEV_BUILD && G.gifIdleOff)) return;
  const skin = CHAR_SKINS.find(s => s.id === ((G.p && G.p.skin) || 'ruby')), gm = skin && GIF_MOTION[gifKey(skin)];
  const hc = cosHair(G.p);
  // 戦闘画面（攻撃・被弾などの一時絵の間は止める）
  const box = $('#spr-player'), img = box && box.querySelector('img.sprite-img');
  if (img) {
    if (!gm || !gm.idle || img._poseT || Date.now() < (img._until || 0)) img._gifIdle = false;
    else {
      const t0 = poseIdle(img, skin);
      if (t0 !== img.dataset.idle) img._gifIdle = false;   // ピンチ絵のときは動かさない
      else gifIdleStep(img, skin, gm, hc);
    }
  }
  // 戦闘以外（射撃練習・着せ替えの上の立ち絵）: いま立ち絵（か待機コマ）を出しているときだけ回す
  if (!gm || !gm.idle) return;
  ['#rng-spr-player', '.gc-top .gc-stage:not(.big)'].forEach(sel => {
    const el = $(sel), im = el && el.querySelector('img.sprite-img'); if (!im) return;
    const cur = im.getAttribute('src'), std = skinFrames(skin).img, stdS = hc ? hairSrc(std, skin.id, hc) : std;
    if (cur === stdS || gm.idle.some(x => (hc ? hairSrc(x, skin.id, hc) : x) === cur)) gifIdleStep(im, skin, gm, hc);
  });
}
function gifIdleStep(img, skin, gm, hc) {
  if (hc && !gm.idle.every(s => hairCached(s, skin.id, hc))) { gm.idle.forEach(s => hairSrc(s, skin.id, hc)); img._gifIdle = false; return; }
  img._gi = ((img._gi || 0) + 1) % gm.idle.length; img._gifIdle = true;
  const s = gm.idle[img._gi]; img.src = hc ? hairSrc(s, skin.id, hc) : s;
}
if (typeof setInterval === 'function') setInterval(gifIdleTick, 220);
function hitFlash(who) {
  if (G.headless) return;
  const f = $(who === 'player' ? '#f-player' : '#f-enemy'); if (!f) return;
  f.classList.remove('hit'); void f.offsetWidth; f.classList.add('hit');
  if (who === 'player') poseFlash('hit', 380);
}

/* ================= render: status ================= */
// 装備タブ用：切り替え前→後の比較カード（攻撃/防御・戦闘力の変化を並べて見せる）
function statDeltaHtml(d) {
  if (!d) return '';
  return `<span class="it-dl ${d > 0 ? 'up' : 'down'}">${d > 0 ? '▲+' : '▼−'}${fmt(Math.abs(d))}</span>`;
}
// アクセサリーを付ける枠（空き枠優先、なければ弱い方）
function accTargetSlot(p, it) {
  p.accs = Array.isArray(p.accs) ? p.accs : [null, null];
  for (let i = 0; i < ACC_SLOTS; i++) if (!p.accs[i]) return i;
  return gearScore(p.accs[0]) <= gearScore(p.accs[1]) ? 0 : 1;
}
function swapPower(it) {
  const p = G.p;
  if (it.slot === 'acc') { const si = accTargetSlot(p, it), old = p.accs[si]; p.accs[si] = it; try { return { pw: playerPower(p), atk: playerAtk(p), def: playerDef(p), hp: maxHp(p), mp: maxMp(p) }; } finally { p.accs[si] = old; } }
  const old = p[it.slot]; p[it.slot] = it;
  try { return { pw: playerPower(p), atk: playerAtk(p), def: playerDef(p) }; } finally { p[it.slot] = old; }
}
function swapStatDelta(it) { const p = G.p, a = swapPower(it); if (it.slot === 'acc') return 0; const isW = it.slot === 'weapon'; return (isW ? a.atk - playerAtk(p) : a.def - playerDef(p)); }
function accCmpHtml(it) {
  const p = G.p, si = accTargetSlot(p, it), cur = p.accs[si], a = swapPower(it), b0 = playerPower(p);
  const dp = a.pw - b0, k = dp > 0 ? 'up' : dp < 0 ? 'down' : 'same', ar = dp > 0 ? '▲' : dp < 0 ? '▼' : '＝';
  return `<div class="swp ${k}">
    <div class="swp-h"><span>枠${si + 1}と入れ替え</span><span>戦闘力</span></div>
    <div class="swp-row"><span class="swp-l">今</span><span class="swp-c">${cur ? esc(itemName(cur)) + '（' + accText(cur) + '）' : 'なし'}</span><b>${fmt(b0)}</b></div>
    <div class="swp-row to"><span class="swp-l">後</span><span class="swp-c">${esc(itemName(it))}（${accText(it)}）</span><b>${fmt(a.pw)}</b></div>
    <div class="swp-slots">いま付けている能力：${[0, 1].map(i => `枠${i + 1} ${p.accs && p.accs[i] ? esc(accText(p.accs[i])) : 'なし'}`).join('　／　')}</div>
    <div class="swp-v">${ar} ${dp > 0 ? '強くなる' : dp < 0 ? '弱くなる' : '変化なし（HP・MP以外の効果は戦闘力に出ません）'}${dp ? `（戦闘力 ${dp > 0 ? '+' : '−'}${fmt(Math.abs(dp))}）` : ''}</div></div>`;
}
function accEquipBtns(it, cls) {
  const p = G.p;
  // 各枠に今どんな能力が付いているかをボタンに出す（どちらと入れ替えるか選べるように）
  return [0, 1].map(i => { const cur = p.accs && p.accs[i]; return `<button class="btn small primary acc-btn" data-act="${cls === 'm' ? 'mEquip' : 'equip'}" data-id="${it.id}" data-si="${i}">枠${i + 1}${cur ? `「${esc(accText(cur))}」と交換` : '（空き）に装備'}</button>`; }).join('');
}
function swapCmpHtml(it) {
  if (it.slot === 'acc') return accCmpHtml(it);
  const p = G.p, cur = p[it.slot], isW = it.slot === 'weapon', lab = isW ? '攻撃力' : '防御力';
  const b0 = { pw: playerPower(p), v: isW ? playerAtk(p) : playerDef(p) }, a = swapPower(it), v1 = isW ? a.atk : a.def;
  const dp = a.pw - b0.pw, k = dp > 0 ? 'up' : dp < 0 ? 'down' : 'same';
  const ar = dp > 0 ? '▲' : dp < 0 ? '▼' : '＝';
  return `<div class="swp ${k}">
    <div class="swp-h"><span>${lab}</span><span>戦闘力</span></div>
    <div class="swp-row"><span class="swp-l">今</span><span class="swp-c">${cur ? esc(itemName(cur)) : 'なし'}</span><b>${fmt(b0.v)}</b><b>${fmt(b0.pw)}</b></div>
    <div class="swp-row to"><span class="swp-l">後</span><span class="swp-c">${esc(itemName(it))}</span><b>${fmt(v1)}</b><b>${fmt(a.pw)}</b></div>
    <div class="swp-v">${ar} ${dp > 0 ? '強くなる' : dp < 0 ? '弱くなる' : '変化なし'}${dp ? `（戦闘力 ${dp > 0 ? '+' : '−'}${fmt(Math.abs(dp))}）` : ''}</div></div>`;
}
// 見た目（衣装・おまけ装備）。入手済みのものだけをここで切り替える（試着つきの画面は福音のくじ側）
function lookSummary(p) {
  const g = ensureGacha(p), sk = CHAR_SKINS.find(x => x.id === p.skin) || CHAR_SKINS[0];
  const n = COS_SLOTS.filter(c => g.eq[c.k]).length;
  return skinLook(sk) + (n ? ` ＋${n}` : '');
}
function lookPanelHtml(p) {
  const g = ensureGacha(p), sk = CHAR_SKINS.find(x => x.id === p.skin) || CHAR_SKINS[0], cur = skinSel(sk);
  const outs = OUTFITS.filter(o => o.skin === sk.id), ownO = outs.filter(o => g.owned['outfit:' + o.id]);
  const oCards = ownO.map(o => gcItemCard('outfit', o.id, o.label, o.rar, true, cur === o.tier, 'lookOutfit', `data-tier="${o.tier}"`)).join('');
  const base = `<button class="gc-card none${!cur ? ' on' : ''}" style="--qc:#9aa7b4" data-act="lookOutfit" data-tier="0" aria-pressed="${!cur}"><span class="gc-n">基本の装い</span></button>`;
  const cosBody = COS_SLOTS.map(sl => {
    const own = COSMETICS.filter(c => c.slot === sl.k && g.owned['cos:' + c.id]);
    const cards = own.map(c => gcItemCard('cos', c.id, c.name, c.rar, true, g.eq[sl.k] === c.id, 'lookCos', `data-slot="${sl.k}" data-id="${c.id}"`)).join('');
    return `<div class="gc-slot"><b>${sl.name}</b><div class="gc-grid"><button class="gc-card none${!g.eq[sl.k] ? ' on' : ''}" style="--qc:#9aa7b4" data-act="lookCos" data-slot="${sl.k}" data-id="" aria-pressed="${!g.eq[sl.k]}"><span class="gc-n">なし</span></button>${cards}</div></div>`;
  }).join('');
  const missO = outs.length - ownO.length, missC = COSMETICS.filter(c => !g.owned['cos:' + c.id]).length;
  return `<p class="slot-t" style="margin-top:12px">いまの見た目</p>
    <div class="gc-prev"><div class="gc-stage big">${heroWithCos(sk, 'width:130px;height:130px')}</div>
      <div class="gc-prev-r"><small class="sub">衣装：<b>${esc(skinLook(sk))}</b><br>見た目は戦闘の強さに関係しません。</small></div></div>
    <div class="gc-slot"><b>衣装（${esc(sk.name)}）</b><div class="gc-grid">${base}${oCards}</div></div>
    ${cosBody}
    <p class="sub" style="margin:8px 0">${missO + missC > 0 ? `未入手の衣装 ${missO} 点・おまけ装備 ${missC} 点は、福音のくじで集められます。` : 'すべて集めています。'}</p>
    <div class="row"><button class="btn small" data-act="gachaCollection">📖 試着つきの着せ替え画面を開く</button></div>`;
}
function gearSlotPanels(p) {
  const slot = G.gearSlot === 'armor' ? 'armor' : G.gearSlot === 'acc' ? 'acc' : G.gearSlot === 'look' ? 'look' : 'weapon', isW = slot === 'weapon', isA = slot === 'acc';
  p.accs = Array.isArray(p.accs) ? p.accs : [null, null];
  const cur = isA ? null : p[slot];
  // 直前の表示から装備が変わっていたら「いま装備中」カードを光らせる（強化＝緑、弱体化＝赤）
  const seen = G._gearSeen = G._gearSeen || {}, prev = seen[slot], sc = gearScore(cur);
  let fx = '';
  if (prev && prev.id !== (cur ? cur.id : 0)) fx = sc >= prev.score ? ' swap-up' : ' swap-down';
  seen[slot] = { id: cur ? cur.id : 0, score: sc };
  for (const s2 of ['weapon', 'armor']) if (!seen[s2]) seen[s2] = { id: p[s2] ? p[s2].id : 0, score: gearScore(p[s2]) };
  const slotBtn = (s, ic, nm) => { const it = (s === 'acc' || s === 'look') ? null : p[s]; return `<button class="gs-btn${slot === s ? ' on' : ''}" data-act="gearSlot" data-slot="${s}" aria-pressed="${slot === s}"><span class="gs-ic">${ic}</span><span class="gs-nm">${nm}</span><small>${s === 'look' ? esc(lookSummary(p)) : s === 'acc' ? (accList(p).length + ' / ' + ACC_SLOTS + ' 装備中') : it ? esc(itemName(it)) : '装備なし'}</small></button>`; };
  if (slot === 'look') return `<div class="panel"><h2>${esc((CHAR_SKINS.find(x => x.id === p.skin) || {}).name || '勇者')}の装備</h2>
      <div class="gs-row four" role="group" aria-label="装備の種類">${slotBtn('weapon', '⚔️', '武器')}${slotBtn('armor', '🛡️', '防具')}${slotBtn('acc', '💍', 'アクセ')}${slotBtn('look', '👗', '見た目')}</div>${lookPanelHtml(p)}</div>`;
  const cands = p.bag.filter(it => it.slot === slot).sort((a, b) => gearScore(b) - gearScore(a));
  const other = p.bag.filter(it => it.slot !== slot).length, nm0 = isA ? 'アクセサリー' : isW ? '武器' : '防具';
  const eqPanel = `<div class="panel"><h2>${esc((CHAR_SKINS.find(x => x.id === p.skin) || {}).name || '勇者')}の装備</h2>
      <div class="gs-row four" role="group" aria-label="装備の種類">${slotBtn('weapon', '⚔️', '武器')}${slotBtn('armor', '🛡️', '防具')}${slotBtn('acc', '💍', 'アクセ')}${slotBtn('look', '👗', '見た目')}</div>
      ${isA ? `<p class="slot-t" style="margin-top:12px">いま装備中のアクセサリー（${ACC_SLOTS}枠）</p><p class="sub" style="margin:0 0 6px">獲得EXP・ゴールド・ドロップ率は重複せず、<br>効果の高い1個だけ有効（最大+20%）。<br>EXP・ゴールドは極意との合計で最大1.5倍。</p>${(() => { const b = accBonus(p), t = ['hp:最大HP', 'mp:最大MP', 'gold:ゴールド', 'exp:EXP', 'drop:装備ドロップ率'].map(s => s.split(':')).filter(([k]) => b[k] > 0).map(([k, n]) => `${n} +${Math.round(b[k] * 1000) / 10}%`); return `<p class="sub" style="margin:0 0 6px">効果の合計：${t.length ? t.join('／') : 'なし'}</p>`; })()}${[0, 1].map(i => `<div class="cur-eq"><p class="sub" style="margin:6px 0 2px">枠${i + 1}</p>${p.accs[i] ? itemCard(p.accs[i], { showRec: false }) + `<div class="it-act"><button class="btn small" data-act="unequipAcc" data-si="${i}">はずす</button></div>` : '<p class="empty">装備なし</p>'}</div>`).join('')}`
      : `<p class="slot-t" style="margin-top:12px">いま装備中の${isW ? '武器' : '防具'}</p>
      <div class="cur-eq${fx}">${cur ? itemCard(cur, { showRec: false }) : '<p class="empty">装備なし</p>'}</div>`}
      <div class="row" style="margin-top:10px">
        <button class="btn small" data-act="autoEquipNow">⚔ 最強装備</button>
        <button class="btn small" data-act="autoOpen">⚙ 自動設定（回復・薬）</button>
        <button class="btn small ${G.opts.autoEquip ? 'on' : ''}" data-act="autoEquipToggle" aria-pressed="${G.opts.autoEquip}">拾った装備を自動で装備（通常はOFF）：${G.opts.autoEquip ? 'ON' : 'OFF'}</button>
      </div></div>`;
  const bagPanel = `<div class="panel"><h2>バッグ <span class="sub" style="font-size:13px">${p.bag.length} / ${p.bagCap || BAG_CAP}</span></h2>
      <p class="sub" style="margin:0 0 10px">「${nm0}」の切り替え候補です（強い順）。<br>武器・防具はキャラごと、<br>アクセサリーは全キャラ共通です。<br>ロックすると売却・自動売却から除外できます。</p>
      ${(p.bagCap || BAG_CAP) < MAX_BAG_CAP ? `<div class="row" style="margin-bottom:10px"><button class="btn small" data-act="expandBag" ${p.gold >= bagExpandCost(p.bagCap || BAG_CAP) ? '' : 'disabled'}>バッグ拡張 +10枠（${fmt(bagExpandCost(p.bagCap || BAG_CAP))}G）</button></div>` : ''}
      ${cands.length ? `<div class="items">${cands.map(it => `<div class="swap-card">${itemCard(it, { showRec: false, actions: false, statDelta: swapStatDelta(it) })}${swapCmpHtml(it)}<div class="it-act">${isA ? accEquipBtns(it) : `<button class="btn small primary" data-act="equip" data-id="${it.id}">この${isW ? '武器' : '防具'}に切り替える</button>`}<button class="btn small ${it.locked ? 'on' : ''}" data-act="lock" data-id="${it.id}" aria-pressed="${!!it.locked}">${it.locked ? '🔒 ロック中' : 'ロック'}</button></div></div>`).join('')}</div>` : `<p class="empty">切り替えられる${nm0}はバッグにありません。</p>`}
      ${other ? `<p class="sub" style="margin:10px 0 0">ほかの種類の装備が ${other}個 あります。上のボタンで切り替えて確認できます。</p>` : ''}</div>`;
  return eqPanel + bagPanel;
}

function itemCard(it, o = {}) {
  const pw = itemPower(it), isW = it.slot === 'weapon';
  const gp = gearPower(it);
  const better = o.compare && gp > gearPower(G.p[it.slot]);
  const isRec = o.showRec !== false && it.slot !== 'acc' && bestGearItem(G.p, it.slot) === it;
  const ps = itemProps(it);
  if (it.slot === 'acc') return `<div class="item r${it.rarity}">
    <div class="it-h"><span class="it-id">${itemIcon(it)}<span class="it-name">${esc(itemName(it))}</span></span><span class="it-star">${'★'.repeat(it.star)}</span><button type="button" class="gi-btn" data-act="gearInfo" data-slot="${it.slot}" data-star="${it.star}" data-kind="${it.kind || 'hp'}" aria-label="説明を見る">ⓘ</button></div>
    <div class="it-stat">${accText(it)}</div>
    <div class="it-meta"><span class="rc">${RARITY[it.rarity].name}</span><span>品質 ${Math.round(it.roll * 100)}%</span>${o.sell === false ? '' : `<span>売値 ${fmt(sellValue(it))}G</span>`}</div>
    ${ps.length ? `<div>${ps.map(k => { const pm = ACC_PROPS[k]; return pm ? `<div><span class="badge ${k}">${pm.name}</span> <span class="it-desc">${pm.desc}</span></div>` : ''; }).join('')}</div>` : ''}
    ${o.actions ? `<div class="it-act">${accEquipBtns(it)}<button class="btn small ${it.locked ? 'on' : ''}" data-act="lock" data-id="${it.id}" aria-pressed="${it.locked}">${it.locked ? 'ロック中' : 'ロック'}</button></div>` : ''}
  </div>`;
  return `<div class="item r${it.rarity}">
    <div class="it-h"><span class="it-id">${itemIcon(it)}<span class="it-name">${esc(itemName(it))}</span></span><span class="it-star">${'★'.repeat(it.star)}</span><button type="button" class="gi-btn" data-act="gearInfo" data-slot="${it.slot}" data-star="${it.star}" data-kind="${it.kind || 'hp'}" aria-label="説明を見る">ⓘ</button></div>
    <div class="it-stat">${isW ? '攻撃力' : '防御力'} +${pw}${o.statDelta ? statDeltaHtml(o.statDelta) : ''}${gp !== pw ? `<span class="it-desc">（実効 +${gp}）</span>` : ''}　<span class="it-desc">戦力 ${fmt(gp)}</span></div>
    <div class="it-meta"><span class="rc">${RARITY[it.rarity].name}</span><span>品質 ${Math.round(it.roll * 100)}%</span>${o.sell === false ? '' : `<span>売値 ${fmt(sellValue(it))}G</span>`}${isRec ? '<span class="badge rec">おすすめ</span>' : ''}${better ? '<span class="badge up">今の装備より強い</span>' : ''}</div>
    ${ps.length ? `<div>${ps.map(k => { const pm = propMeta(it.slot, k); return pm ? `<div><span class="badge ${k}">${pm.name}</span> <span class="it-desc">${pm.desc}</span></div>` : ''; }).join('')}${ps.includes('madness') ? '<div class="it-desc">※自動装備の対象外（手動で装備）</div>' : ''}</div>` : ''}
    ${o.actions ? `<div class="it-act"><button class="btn small" data-act="equip" data-id="${it.id}">装備する</button><button class="btn small ${it.locked ? 'on' : ''}" data-act="lock" data-id="${it.id}" aria-pressed="${it.locked}">${it.locked ? 'ロック中' : 'ロック'}</button></div>` : ''}
  </div>`;
}
// 分岐スキルの選択（左右で道を見比べて決定。決定は「先頭スキルの習得」まで行う）
function branchPickHtml() {
  const bp = G._brPick; if (!bp) return '';
  const p = G.p, trees = getCharTrees(p.skin), base = trees.find(t => t.id === bp.base);
  const routes = trees.filter(t => t.base === bp.base && t.route);
  if (!base || !routes.length) return '';
  const n = routes.length, i = ((bp.i % n) + n) % n, rt = routes[i];
  const picked = routes.find(r => (p.skillPts[r.id] || 0) > 0);
  const kinds = { atk: '攻撃', buff: '強化', heal: '回復' };
  const short = r => r.name.replace(/^[^：]+：/, '').replace(/ルート$/, '');
  const ms = rt.milestones.map(m => { const sk = SK[m.id]; return `<div class="br-sk"><div><b>${esc(m.name)}</b><span class="br-tag">${sk ? (kinds[sk.type] || '') : 'パッシブ'}</span><span class="br-meta">SP${m.sp}${sk ? ` ・ MP${skillMpCost(p, sk)} ・ CT${sk.ct}` : ''}</span>${sk ? `<button class="btn small br-pv" data-act="skillPreview" data-id="${m.id}">▶見る</button>` : ''}</div><p>${esc(m.desc)}</p></div>`; }).join('');
  const dots = routes.map((r, k) => `<button class="br-dot${k === i ? ' on' : ''}${picked && picked.id === r.id ? ' mine' : ''}" style="--c:${r.color}" data-act="brSel" data-i="${k}" aria-label="${esc(short(r))}の道">${r.icon}</button>`).join('');
  const first = rt.milestones[0];
  let note, btn;
  if (picked) {
    note = `選択中：${esc(short(picked))}の道（見るだけ）。道を変えるにはリセット（ゴールド消費）が必要です。`;
    btn = picked.id === rt.id ? '<button class="btn primary" disabled>選択中の道</button>' : '<button class="btn primary" disabled>この道は選べません</button>';
  } else {
    const open = rt.unlockWhen(p), need = Math.max(0, first.sp - (p.skillPts[rt.id] || 0));
    note = `決定すると「${esc(first.name)}」（SP${first.sp}）を習得します。道を変えるにはリセット（ゴールド消費）が必要です。`;
    if (!open) { note = esc(typeof rt.lockNote === 'function' ? rt.lockNote(p) : '分岐の手前まで進めると選べます') + '。見るだけです。'; btn = '<button class="btn primary" disabled>まだ選べません</button>'; }
    else if (p.sp < need) btn = `<button class="btn primary" disabled>SPがあと${need - p.sp}必要</button>`;
    else btn = '<button class="btn primary" data-act="brGo" data-tree="' + rt.id + '">この道を進む</button>';
  }
  return `<h2 class="win" id="m-title">あなたの選ぶ道を選択してください</h2>
    <div class="br-car" id="br-car" style="--c:${rt.color}">
      <div class="br-slide"><div class="br-hd"><span class="br-ic">${rt.icon}</span><span class="br-nm">${esc(short(rt))}の道</span><span class="br-cnt">${i + 1} / ${n}</span></div>
        <div class="br-desc">${esc(rt.desc)}</div>${ms}</div>
      <button class="br-arr l" data-act="brMove" data-d="-1" aria-label="前の道">◀</button><button class="br-arr r" data-act="brMove" data-d="1" aria-label="次の道">▶</button>
    </div>
    <div class="br-dots">${dots}</div>
    <p class="sub br-note">${note}</p>
    <div class="act"><button class="btn" data-act="closeTowerModal">やめる</button>${btn}</div>`;
}
function renderBranchPick() {
  const h = branchPickHtml(); if (!h) return;
  $('#m-sheet').innerHTML = h; $('#modal').hidden = false; G.modalOpen = true;
  const car = $('#br-car'); if (!car) return;
  let sx = null;
  car.addEventListener('pointerdown', e => { sx = e.clientX; });
  car.addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 40) ACTS.brMove({ d: dx < 0 ? 1 : -1 }); });
  car.addEventListener('pointercancel', () => { sx = null; });
}
function openBranchPick(baseId) {
  const p = G.p, routes = getCharTrees(p.skin).filter(t => t.base === baseId && t.route);
  if (!routes.length) return;
  const k = routes.findIndex(r => (p.skillPts[r.id] || 0) > 0);
  G._brPick = { base: baseId, i: k >= 0 ? k : 0 };
  renderBranchPick();
}

function ngNodeIcon(ms) {
  if (!ms || !ms.id || !SK[ms.id]) return '💡';
  const sk = SK[ms.id], nm = sk.name || '', id = ms.id;
  if (sk.type === 'heal') return '💚';
  if (sk.type === 'buff') return /盾|壁|要塞|守り|結界|不滅|不動/.test(nm) ? '🛡️' : '✨';
  if (/炎|火|ブレイズ|メテオ|バーン|爆/.test(nm)) return '🔥';
  if (/雷|サンダー|電/.test(nm)) return '⚡';
  if (/氷|ブリザード|零度|凍/.test(nm)) return '❄️';
  if (/矢|射|弓|スナイプ|rain|Arrow|Shot|Volley/i.test(nm + id)) return '🏹';
  if (/星|ノヴァ|流星|宇宙|終焉/.test(nm)) return '🌠';
  if (/槌|砕|スマッシュ|クラッシュ/.test(nm)) return '🔨';
  if (/闇|影|暗殺|奇襲/.test(nm)) return '🗡️';
  return '⚔️';
}

function renderSkillTrees(p) {
  const pts = p.skillPts || {};
  const passives = p.passiveSkills || {};
  const charTrees = getCharTrees(p && p.skin);
  const cMeta = CHAR_CLASS_META[(p && p.skin) || 'ruby'] || CHAR_CLASS_META.stella;
  const skinObj = CHAR_SKINS.find(s => s.id === ((p && p.skin) || 'ruby')) || CHAR_SKINS[0];
  const skinImg = skinObj ? skinFrames(skinObj).img : '';

  const baseList = charTrees.filter(t => !t.route);
  const groups = baseList.map(b => ({
    base: b,
    routes: charTrees.filter(t => t.base === b.id && t.route)
  }));

  const tab = (G._ngTab && (G._ngTab === 'all' || baseList.some(b => b.id === G._ngTab))) ? G._ngTab : 'all';
  const showNames = typeof G._ngNames === 'boolean' ? G._ngNames : true;
  const treeCap = (tr) => {
    let cap = tr.maxSp;
    if (tr.stage2When && !tr.stage2When(p)) cap = Math.min(cap, 10);
    else if (tr.stage3When && !tr.stage3When(p)) cap = Math.min(cap, 20);
    return cap;
  };
  const isRouteExcl = (tr) => !!(tr.route && charTrees.some(o => o.base === tr.base && o.route && o.id !== tr.id && (pts[o.id] || 0) > 0));

  // Build graph nodes & edges dynamically from charTrees
  const W = 352;
  const nodes = [];
  const edges = [];
  const labels = [];
  const laneFooters = [];
  const forks = [];
  const activeGroups = tab === 'all' ? groups : groups.filter(g => g.base.id === tab);
  const colXs = tab === 'all' ? [60, 190, 300] : [176];
  const rootPos = { x: W / 2, y: 30 };
  let maxY = 120;

  activeGroups.forEach((g, gi) => {
    const cx = colXs[gi] ?? 176;
    const b = g.base;
    const bCur = pts[b.id] || 0;
    const bOpen = b.unlockWhen(p);
    const bCap = treeCap(b);
    const y0 = 78;
    const dy = tab === 'all' ? 46 : 48;
    let prevId = 'root';
    let bNextFound = false;

    b.milestones.forEach((ms, mi) => {
      const nid = `${b.id}:${mi}`;
      const y = y0 + mi * dy;
      const done = bCur >= ms.sp;
      let state = 'lock';
      if (done) state = 'done';
      else if (bOpen && ms.sp <= bCap && !bNextFound) { state = 'next'; bNextFound = true; }
      nodes.push({ nid, tree: b, ms, mi, x: cx, y, state, icon: ngNodeIcon(ms), big: ms.sp >= 15 || !ms.id });
      edges.push({ from: prevId, to: nid, state });
      prevId = nid;
      if (y > maxY) maxY = y;
    });

    const splitY = y0 + Math.max(0, b.milestones.length - 1) * dy;
    const splitId = b.milestones.length ? `${b.id}:${b.milestones.length - 1}` : 'root';

    if (g.routes.length) {
      // 分岐は「分岐点」1つにまとめる。道は専用モーダル（分岐スキルの選択）で選び、選んだ道だけを下に並べる
      const rt0 = g.routes[0], at = rt0.at || (b.milestones.length ? b.milestones[b.milestones.length - 1].sp : 0);
      const activeRt = g.routes.find(rt => (pts[rt.id] || 0) > 0) || null;
      const ready = bCur >= at && bOpen;
      const forkY = splitY + (tab === 'all' ? 34 : 46);
      const forkId = `${b.id}:fork`;
      forks.push({ id: forkId, base: b, x: cx, y: forkY, rt: activeRt, ready, count: g.routes.length });
      edges.push({ from: splitId, to: forkId, state: activeRt ? 'done' : (ready ? 'next' : 'lock') });
      if (forkY > maxY) maxY = forkY;
      if (activeRt) {
        const rDy = tab === 'all' ? 46 : 48, rY0 = forkY + (tab === 'all' ? 44 : 56);
        const rCur = pts[activeRt.id] || 0, rOpen = activeRt.unlockWhen(p), rCap = treeCap(activeRt);
        let rPrev = forkId, rNextFound = false;
        activeRt.milestones.forEach((ms, mi) => {
          const nid = `${activeRt.id}:${mi}`;
          const y = rY0 + mi * rDy;
          const done = rCur >= ms.sp;
          let state = 'lock';
          if (done) state = 'done';
          else if (rOpen && ms.sp <= rCap && !rNextFound) { state = 'next'; rNextFound = true; }
          nodes.push({ nid, tree: activeRt, ms, mi, x: cx, y, state, icon: ngNodeIcon(ms), big: mi === activeRt.milestones.length - 1 });
          edges.push({ from: rPrev, to: nid, state });
          rPrev = nid;
          if (y > maxY) maxY = y;
        });
      }
    }

    const totalCur = g.routes.length ? treeTotal(p, p.skin, b.id) : bCur;
    const activeRt = g.routes.find(rt => (pts[rt.id] || 0) > 0);
    const subTxt = !bOpen ? '🔒 未開放' : (activeRt ? `${activeRt.name.replace(/^[^：]+：/, '')} ${totalCur}/30` : `${totalCur}/30 SP`);
    laneFooters.push({ x: cx, icon: b.icon, name: b.name, sub: subTxt, open: bOpen });
  });

  const canvasH = maxY + (tab === 'all' ? 54 : 36);
  const posOf = id => id === 'root' ? rootPos : (nodes.find(n => n.nid === id) || forks.find(f => f.id === id) || rootPos);

  // Determine selected node
  const tutOn = !!(G.tutorial && !G.tutorial.done && G.tutorial.step === 41);
  const tutTgt = tutOn ? getCharTutorialTarget(p.skin) : null;
  let selNode = null;
  if (G._ngSel) selNode = nodes.find(n => n.tree.id === G._ngSel.tree && n.mi === G._ngSel.i) || null;
  if (!selNode && tutTgt) selNode = nodes.find(n => n.tree.id === tutTgt.treeId && n.ms.id === tutTgt.skillId) || null;
  if (!selNode) selNode = nodes.find(n => n.state === 'next') || null; // 全習得済みなら詳細カードは出さない（先頭ノードの誤表示を防ぐ）

  const edgeColor = st => st === 'done' ? '#d9f036' : (st === 'next' ? '#78b7ff' : (st === 'excl' ? '#543d44' : '#465066'));
  const svgPaths = edges.map(e => {
    const p1 = posOf(e.from), p2 = posOf(e.to);
    const dash = e.state === 'next' ? ' stroke-dasharray="4 3"' : '';
    const w = e.state === 'done' ? 2.6 : (e.state === 'next' ? 2.1 : 1.5);
    return `<path d="M${p1.x},${p1.y} L${p2.x},${p2.y}" stroke="${edgeColor(e.state)}" stroke-width="${w}" fill="none"${dash}/>`;
  }).join('');

  const nodeHtml = nodes.map(n => {
    const isSel = selNode && selNode.nid === n.nid;
    const sz = tab === 'all' ? (n.big ? 'xs' : 'xxs') : (n.big ? 'lg' : 'sm');
    const cls = ['ng-nd', sz, n.state, isSel ? 'sel' : ''].filter(Boolean).join(' ');
    const lx = (n.x / W * 100).toFixed(2);
    const lbl = (showNames ? `<span class="ng-nl">${esc(n.ms.name)}<small>(SP${n.ms.sp})</small></span>` : '') + (n.state === 'next' ? '<i class="ng-nx">NEXT</i>' : '');
    return `<button class="${cls}" style="left:${lx}%;top:${n.y}px" data-act="stSel" data-tree="${n.tree.id}" data-i="${n.mi}" aria-label="${esc(n.tree.name)} SP${n.ms.sp} ${esc(n.ms.name)}"><span>${n.icon}</span>${lbl}</button>`;
  }).join('');

  const forkHtml = forks.map(f => {
    const rt = f.rt, short = rt ? rt.name.replace(/^[^：]+：/, '').replace(/ルート$/, '') : '';
    const txt = tab === 'all' ? (rt ? `${rt.icon} ${esc(short)}` : '🧭 道を選ぶ') : (rt ? `${rt.icon} 選択中：${esc(short)}の道 ›` : '🧭 分岐スキルの選択');
    const cls = ['ng-fork', rt ? 'chosen' : (f.ready ? 'ready' : 'wait'), tab === 'all' ? 'sm' : 'lg'].join(' ');
    const st = rt ? ` style="left:${(f.x / W * 100).toFixed(2)}%;top:${f.y}px;--fc:${rt.color}"` : ` style="left:${(f.x / W * 100).toFixed(2)}%;top:${f.y}px"`;
    return `<button class="${cls}"${st} data-act="ngBranch" data-tree="${f.base.id}" aria-label="${esc(f.base.name)}の分岐スキルの選択">${txt}</button>`;
  }).join('');
  const lblHtml = labels.map(l => `<span class="ng-rtag ${l.state}" style="left:${(l.x / W * 100).toFixed(2)}%;top:${l.y}px">${esc(l.text)}</span>`).join('');
  const footerHtml = tab === 'all' ? laneFooters.map((lf, idx) => `<div class="ng-lf" style="left:${(colXs[idx] / W * 100).toFixed(2)}%"><b>${lf.icon} ${esc(lf.name)}</b><small>${esc(lf.sub)}</small></div>`).join('') : '';

  // Top mode tabs
  const modeTabs = `<div class="ng-tabs" role="tablist">
    <button class="ng-tab${tab === 'all' ? ' on' : ''}" data-act="ngTab" data-tab="all">🌐 全体</button>
    ${groups.map(g => {
      const b = g.base, cur = g.routes.length ? treeTotal(p, p.skin, b.id) : (pts[b.id] || 0);
      const open = b.unlockWhen(p);
      return `<button class="ng-tab${tab === b.id ? ' on' : ''}" data-act="ngTab" data-tab="${b.id}">${b.icon} ${esc(b.name.replace(/枠$/, ''))} ${open ? cur : '🔒'}</button>`;
    }).join('')}
  </div>`;

  // Detail card for selected node
  let detailHtml = '';
  if (selNode) {
    const tr = selNode.tree, dm = selNode.ms, cur = pts[tr.id] || 0, cap = treeCap(tr);
    const open = tr.unlockWhen(p), excl = isRouteExcl(tr);
    const dSk = dm.id && SK[dm.id];
    const TY = { atk: ['攻撃', 't-atk'], buff: ['強化', 't-buf'], heal: ['回復', 't-heal'], pas: ['パッシブ', 't-pas'] };
    const dty = TY[dSk ? dSk.type : 'pas'] || TY.pas;
    const dLearned = dm.id ? !!p.skills[dm.id] : (dm.passive ? !!passives[dm.passive] : false);
    const need = Math.max(0, dm.sp - cur);

    // Combat power delta preview (without mutating saved state)
    let dpHtml = '';
    if (open && !excl && cur < dm.sp && dm.sp <= cap) {
      const basePw = playerPower(p), keep = pts[tr.id];
      const o = { sk: p.skills, ps: p.passiveSkills, eq: p.equippedSkills.slice() };
      try { pts[tr.id] = dm.sp; syncActiveCharState(p); const dp = playerPower(p) - basePw; if (dp > 0) dpHtml = `<span class="pw-up-chip">戦闘力 ▲+${fmt(dp)}</span>`; }
      finally { pts[tr.id] = keep; p.skills = o.sk; p.passiveSkills = o.ps; for (let i = 0; i < 3; i++) p.equippedSkills[i] = o.eq[i]; }
    }

    let statusHtml = '';
    if (dLearned || cur >= dm.sp) {
      statusHtml = '<span class="st-ok">✓ 習得済み</span>';
    } else if (!open) {
      const lkMsg = typeof tr.lockNote === 'function' ? tr.lockNote(p) : tr.desc;
      statusHtml = `<span class="st-lock-note">🔒 ${esc(lkMsg)}</span>`;
    } else if (dm.sp > cap) {
      const stgMsg = (cap === 10 && tr.stage2Desc) || (cap === 20 && tr.stage3Desc) || '上限の解放が必要';
      statusHtml = `<span class="st-lock-note">🔒 ${esc(stgMsg)}</span>`;
    } else {
      statusHtml = `<span class="st-goal">あと ${need} SP（${cur}/${dm.sp}）</span>`;
    }

    const can1 = open && !excl && cur < cap && p.sp >= 1;
    const canNeed = open && !excl && need > 0 && dm.sp <= cap && p.sp >= need;
    const isTutBtn = tutOn && tutTgt && tr.id === tutTgt.treeId;
    const eqIdx = dm.id ? (p.equippedSkills || []).indexOf(dm.id) : -1;
    const eqBtns = (dLearned && dSk) ? `<div class="ng-eq">セット: ${[0, 1, 2].map(s => `<button class="btn small${eqIdx === s ? ' on' : ''}" data-act="equipSkill" data-id="${dm.id}" data-slot="${s}">S${s + 1}</button>`).join('')}</div>` : '';

    detailHtml = `<div class="st-detail ng-detail">
      <div class="ng-dh">
        <div class="ng-dt"><span class="ng-di">${selNode.icon}</span><b>${esc(dm.name)}</b><span class="tag ${dty[1]}">${dty[0]}</span></div>
        <span class="st-name ng-trname">${esc(tr.name)}</span>
      </div>
      <div class="st-next">${dLearned ? '✓ 習得済み' : `次の習得：<b>SP${dm.sp}</b>「${esc(dm.name)}」`} ${dpHtml}</div>
      <div class="st-dd">${esc(dm.desc)}${dSk ? ` <small>MP${skillMpCost(p, dSk)} / CT${dSk.ct}T</small>` : ''}</div>
      <div class="ng-ds">${statusHtml}${dSk ? `<button class="btn small st-pv" data-act="skillPreview" data-id="${dm.id}" aria-label="${esc(dm.name)}の効果を見る">▶ 効果を見る</button>` : ''}</div>
      <div class="ng-da">
        <button class="btn small" data-act="spAlloc" data-tree="${tr.id}" data-amount="1" ${can1 ? '' : 'disabled'}>+1 SP</button>
        ${need > 1 ? `<button class="btn small primary" data-act="spAlloc" data-tree="${tr.id}" data-amount="${need}" ${canNeed ? '' : 'disabled'}${isTutBtn ? ' data-tut="1"' : ''}>習得まで振る (+${need})</button>` : (isTutBtn ? `<button class="btn small primary" data-act="spAlloc" data-tree="${tr.id}" data-amount="${tutTgt.spReq}" data-tut="1">まとめて振る (+${tutTgt.spReq})</button>` : '')}
        ${groups.some(g => g.base.id === (tr.base || tr.id) && g.routes.length) ? (() => { const bid = tr.base || tr.id, g0 = groups.find(g => g.base.id === bid), done0 = g0.routes.some(rt => (pts[rt.id] || 0) > 0); return `<button class="btn small${!done0 && (pts[bid] || 0) >= (g0.routes[0].at || 0) ? ' primary' : ''}" data-act="ngBranch" data-tree="${bid}">🧭 ${done0 ? '分岐を見る' : '分岐スキルの選択'}</button>`; })() : ''}
      </div>
      ${eqBtns}
    </div>`;
  }

  // Build switcher & reset drawer
  const cc = p.chars[p.skin], nb = buildCount(p), maxB = BUILD_MAX, inRun = !!G.run;
  const buildTabs = Array.from({ length: maxB }, (_, i) => {
    if (i >= nb) return `<button class="bd-tab locked" disabled>🔒<small>未購入</small></button>`;
    const on = i === cc.activeBuild;
    return `<button class="bd-tab${on ? ' on' : ''}" aria-pressed="${on}" data-act="switchBuild" data-i="${i}" ${on || inRun ? 'disabled' : ''}>${esc(cc.builds[i].name)}<small>SP ${spentSp(cc.builds[i].skillPts)}使用</small></button>`;
  }).join('');
  const bdOpen = !!G._bdOpen;
  const buildPanel = `<div class="bd-wrap">
    <button class="bd-head" data-act="bdToggle" aria-expanded="${bdOpen}"><span>🛠 ビルド：<b>${esc(cc.builds[cc.activeBuild].name)}</b></span><span class="mu">${bdOpen ? '▲ 閉じる' : '▼ 切り替え・名前変更'}</span></button>
    ${bdOpen ? `<div class="bd-body"><div class="bd-tabs" role="group" aria-label="ビルド">${buildTabs}</div>
    <div class="bd-edit"><input id="build-name" maxlength="8" value="${esc(cc.builds[cc.activeBuild].name)}" aria-label="ビルド名"><button class="btn small" data-act="renameBuild">名前変更</button></div>
    <p class="sub" style="margin:4px 0 0">${nb < maxB ? 'ビルド枠はショップの「ビルドの書」で増やせます。' : ''}ビルドの切り替えは街でのみ可能で無料です。SPは全ビルド共通プールを使用。${inRun ? '<b>（攻略中は切り替え不可）</b>' : ''}</p></div>` : ''}
  </div>`;

  const selTree = selNode ? selNode.tree : charTrees[0];
  const selCur = pts[selTree.id] || 0;
  const ai = allResetInfo(p), armAll = !!G.resetAllArm, armOne = !!G['resetTree_' + selTree.id];
  const resetDrawer = G._ngResetOpen ? `<div class="ng-rbox">
    <div class="ng-rrow">
      ${selCur > 0 ? `<button class="btn small danger" data-act="spAllocReset" data-tree="${selTree.id}">${armOne ? `⚠️ もう一度押すと「${esc(selTree.name)}」リセット (${fmt(skillResetCost(p))}G)` : `「${esc(selTree.name)}」のみリセット (${fmt(skillResetCost(p))}G)`}</button>` : `<span class="sub">選択中の枠に振られたSPはありません</span>`}
      <button class="btn small danger" data-act="resetAllTrees" ${ai.trees ? '' : 'disabled'}>${armAll ? `⚠️ もう一度押すと全初期化（${fmt(ai.cost)}G／SP+${ai.sp}）` : `全スキルを初期化（${fmt(ai.cost)}G／SP+${ai.sp}）`}</button>
    </div>
  </div>` : '';

  // Route metadata summary for accessibility & route comparison
  const routeNoteHtml = charTrees.filter(t => t.route).map(rt => {
    const excl = isRouteExcl(rt);
    return `<span class="st-name" style="display:none">${esc(rt.name)}</span>${excl ? '<span class="st-lock-note" style="display:none">別のルートを選んでいるため、このルートは取れません</span>' : ''}`;
  }).join('');


  // ===== 一覧式（標準表示）: 枠ごとにスキルを取る順に縦に並べ、「次に取る」行を開いて見せる =====
  const TYL = { atk: ['攻撃', 't-atk'], buff: ['強化', 't-buf'], heal: ['回復', 't-heal'], pas: ['パッシブ', 't-pas'] };
  const shortRt = r => r.name.replace(/^[^：]+：/, '').replace(/ルート$/, '');
  const lanes = groups.map(g => {
    const b = g.base, bCur = pts[b.id] || 0, bOpen = b.unlockWhen(p), bCap = treeCap(b);
    const rows = []; let nextFound = false;
    const addRows = (tr, open, cap, cur) => tr.milestones.forEach((ms, mi) => {
      let state = 'lock';
      if (cur >= ms.sp) state = 'done';
      else if (open && ms.sp <= cap && !nextFound) { state = 'next'; nextFound = true; }
      rows.push({ kind: 'sk', tree: tr, ms, mi, state, icon: ngNodeIcon(ms) });
    });
    addRows(b, bOpen, bCap, bCur);
    const activeRt = g.routes.find(rt => (pts[rt.id] || 0) > 0) || null;
    if (g.routes.length) {
      const at = g.routes[0].at || (b.milestones.length ? b.milestones[b.milestones.length - 1].sp : 0);
      const ready = bCur >= at && bOpen;
      const fstate = activeRt ? 'done' : (ready && !nextFound ? 'next' : 'lock');
      if (fstate === 'next') nextFound = true;
      rows.push({ kind: 'fork', base: b, state: fstate, rt: activeRt, routes: g.routes, ready });
      if (activeRt) addRows(activeRt, activeRt.unlockWhen(p), treeCap(activeRt), pts[activeRt.id] || 0);
    }
    return { b, open: bOpen, rows, next: rows.find(r => r.state === 'next') || null, total: g.routes.length ? treeTotal(p, p.skin, b.id) : bCur };
  });
  const needOf = r => Math.max(0, r.ms.sp - (pts[r.tree.id] || 0));
  let laneId = G._skLane;
  if (!lanes.some(l => l.b.id === laneId)) {
    const tl = tutTgt ? lanes.find(l => l.b.id === tutTgt.treeId || l.rows.some(r => r.tree && r.tree.id === tutTgt.treeId)) : null;
    laneId = (tl || lanes.find(l => l.open && l.next) || lanes[0]).b.id;
  }
  const curLane = lanes.find(l => l.b.id === laneId);
  const laneName = l => l.b.name.replace(/枠$/, '');
  let tutBtnShown = false;

  const skRowHtml = (r, lane) => {
    const tr = r.tree, dm = r.ms, curPts = pts[tr.id] || 0, cap = treeCap(tr), open = tr.unlockWhen(p), excl = isRouteExcl(tr);
    const dSk = dm.id && SK[dm.id];
    const dty = TYL[dSk ? dSk.type : 'pas'] || TYL.pas;
    const learned = dm.id ? !!p.skills[dm.id] : (dm.passive ? !!passives[dm.passive] : false);
    const isDone = learned || curPts >= dm.sp;
    const need = Math.max(0, dm.sp - curPts);
    const sel = G._ngSel && G._ngSel.tree === tr.id && G._ngSel.i === r.mi;
    const exp = r.state === 'next' || !!sel;
    const stCls = isDone ? 'done' : r.state;
    let right;
    if (isDone) right = '<span class="st-ok">✓ 習得済み</span>';
    else if (r.state === 'next') right = p.sp >= need ? `<span class="skl-ok">取得可</span> <small>+${need}SP</small>` : `あと${need}SP`;
    else right = `<small>SP${dm.sp}</small>`;
    let body = '';
    if (exp) {
      let status = '';
      if (!isDone) {
        if (excl) status = '別のルートを選んでいるため、このルートは取れません';
        else if (!open) status = typeof tr.lockNote === 'function' ? tr.lockNote(p) : tr.desc;
        else if (dm.sp > cap) status = (cap === 10 && tr.stage2Desc) || (cap === 20 && tr.stage3Desc) || '上限の解放が必要です';
        else if (r.state === 'lock' && lane.next) status = lane.next.kind === 'fork' ? '先に「道」を選ぶと取れます' : `先に「${lane.next.ms.name}」を習得すると取れます`;
      }
      let dpHtml = '';
      if (!isDone && open && !excl && dm.sp <= cap) {
        const basePw = playerPower(p), keep = pts[tr.id];
        const o = { sk: p.skills, ps: p.passiveSkills, eq: p.equippedSkills.slice() };
        try { pts[tr.id] = dm.sp; syncActiveCharState(p); const dp = playerPower(p) - basePw; if (dp > 0) dpHtml = `<span class="pw-up-chip">戦闘力 ▲+${fmt(dp)}</span>`; }
        finally { pts[tr.id] = keep; p.skills = o.sk; p.passiveSkills = o.ps; for (let i = 0; i < 3; i++) p.equippedSkills[i] = o.eq[i]; }
      }
      const chips = `<div class="skl-chips">${dSk ? `<span>消費MP<b>${skillMpCost(p, dSk)}</b></span><span>CT<b>${dSk.ct}ターン</b></span>` : ''}<span>習得SP<b>${dm.sp}</b></span></div>`;
      const can1 = open && !excl && curPts < cap && p.sp >= 1;
      const canNeed = open && !excl && need > 0 && dm.sp <= cap && p.sp >= need;
      const isTutBtn = tutOn && tutTgt && tr.id === tutTgt.treeId;
      let btns = '';
      if (!isDone && open && !excl) {
        if (isTutBtn) tutBtnShown = true;
        btns = `<button class="btn small" data-act="spAlloc" data-tree="${tr.id}" data-amount="1" ${can1 ? '' : 'disabled'}>+1 SP</button>` +
          (need > 1 ? `<button class="btn small primary" data-act="spAlloc" data-tree="${tr.id}" data-amount="${need}" ${canNeed ? '' : 'disabled'}${isTutBtn ? ' data-tut="1"' : ''}>習得する (+${need})</button>` : (isTutBtn ? `<button class="btn small primary" data-act="spAlloc" data-tree="${tr.id}" data-amount="${tutTgt.spReq}" data-tut="1">まとめて振る (+${tutTgt.spReq})</button>` : ''));
      }
      const eqIdx = dm.id ? (p.equippedSkills || []).indexOf(dm.id) : -1;
      const eqBtns = (learned && dSk) ? `<div class="ng-eq">セット: ${[0, 1, 2].map(s => `<button class="btn small${eqIdx === s ? ' on' : ''}" data-act="equipSkill" data-id="${dm.id}" data-slot="${s}">S${s + 1}</button>`).join('')}</div>` : '';
      body = `<div class="skl-body">
        <div class="skl-desc full">${esc(dm.desc)}</div>${chips}
        ${status ? `<div class="st-lock-note">🔒 ${esc(status)}</div>` : ''}${dpHtml}
        <div class="skl-btns">${dSk ? `<button class="btn small st-pv" data-act="skillPreview" data-id="${dm.id}" aria-label="${esc(dm.name)}の効果を見る">▶ 効果を見る</button>` : ''}${btns}</div>
        ${eqBtns}
      </div>`;
    }
    return `<div class="skl-row ${stCls}${exp ? ' open' : ''}">
      <button class="skl-hd" data-act="skRow" data-tree="${tr.id}" data-i="${r.mi}" aria-expanded="${exp}">
        <span class="skl-ic">${r.icon}</span>
        <span class="skl-mid"><span class="skl-nm"><b>${esc(dm.name)}</b>${r.state === 'next' ? ' <i class="skl-nxb">NEXT</i>' : ''} <span class="tag ${dty[1]}">${dty[0]}</span></span>${exp ? '' : `<span class="skl-desc">${esc(dm.desc)}</span>`}</span>
        <span class="skl-rt">${right}</span>
      </button>${body}
    </div>`;
  };
  const forkRowHtml = (r) => {
    if (r.rt) return `<div class="skl-fork done"><button class="btn small" data-act="ngBranch" data-tree="${r.base.id}" style="--fc:${r.rt.color}">🧭 選択中：${r.rt.icon} ${esc(shortRt(r.rt))}の道　›　見る</button></div>`;
    return `<div class="skl-fork${r.state === 'next' ? ' next' : ''}">
      <div class="skl-fh"><b>🧭 ここで道を選ぶ（1つだけ）</b>${r.state === 'next' ? ' <i class="skl-nxb">NEXT</i>' : ''}</div>
      <div class="sub" style="margin:2px 0 6px">選んだ道のスキルが下に並びます。リセットで選び直せます。</div>
      <div class="skl-rts">${r.routes.map(rt => `<div style="--fc:${rt.color}"><b>${rt.icon} ${esc(shortRt(rt))}</b><small>${esc(rt.desc)}</small></div>`).join('')}</div>
      <button class="btn small${r.ready ? ' primary' : ''}" data-act="ngBranch" data-tree="${r.base.id}" style="width:100%;margin-top:6px">${r.ready ? '🧭 道を見比べて選ぶ' : '🧭 道を見る（まだ選べません）'}</button>
    </div>`;
  };
  const nextBadge = l => {
    if (!l.open || !l.next) return '';
    if (l.next.kind === 'fork') return '<i class="skl-nxb">道</i>';
    return p.sp >= needOf(l.next) ? '<i class="skl-okb">取得可</i>' : '<i class="skl-nxb">NEXT</i>';
  };
  const laneTabs = `<div class="skl-tabs" role="tablist">${lanes.map(l => `<button class="skl-tab${l.b.id === laneId ? ' on' : ''}${l.open ? '' : ' lk'}" role="tab" aria-selected="${l.b.id === laneId}" data-act="skLane" data-id="${l.b.id}"><b>${l.b.icon} ${esc(laneName(l))}</b><small>${l.open ? `${l.total}/30 ${nextBadge(l)}` : '🔒 未開放'}</small></button>`).join('')}</div>`;
  const nextList = lanes.filter(l => l.open && l.next).map(l => {
    const r = l.next;
    const txt = r.kind === 'fork' ? '🧭 道を選ぶ' : esc(r.ms.name);
    const need = r.kind === 'fork' ? 0 : needOf(r);
    const rt = r.kind === 'fork' ? '' : (p.sp >= need ? `<span class="skl-ok">取得可</span> <small>+${need}SP</small>` : `あと${need}SP`);
    return `<button class="skl-nx" data-act="skWinOpen" data-id="${l.b.id}"><span>${l.b.icon} ${esc(laneName(l))}：<b>${txt}</b></span><span>${rt}</span></button>`;
  }).join('');
  const lockTop = curLane.open ? '' : `<div class="skl-lockbox">🔒 ${esc(typeof curLane.b.lockNote === 'function' ? curLane.b.lockNote(p) : curLane.b.desc)}</div>`;
  const skWinOn = !!G._skWin && !G._ngOpen;
  const laneBody = !skWinOn ? '' : `${lockTop}<div class="skl-bar"><i style="width:${Math.min(100, Math.round(curLane.total / 30 * 100))}%"></i></div>${curLane.rows.map(r => r.kind === 'fork' ? forkRowHtml(r) : skRowHtml(r, curLane)).join('')}`;

  const isOpen = !!G._ngOpen;
  const canCnt = lanes.filter(l => l.open && l.next && l.next.kind !== 'fork' && p.sp >= needOf(l.next)).length;
  const openSummaryHtml = `<div class="ng-summary skl-wrap">
    <div class="ng-sum-row">
      <div class="ng-sp">▲ 残りSP <b>${p.sp}</b></div>
      ${IS_DEV_BUILD ? '<div class="ng-ctrls"><button class="btn small" data-act="debugSp">SP+100</button></div>' : ''}
    </div>
    <button class="btn primary skl-go" data-act="skWinOpen"${tutOn && !skWinOn ? ' data-tut="1"' : ''}>📖 スキルを覚える画面へ${canCnt ? `<i class="skl-badge">取得可 ${canCnt}</i>` : ''}</button>
    <div class="skl-next"><div class="skl-nh">次に取れるもの <small>タップでその枠へ</small></div>${nextList || '<div class="sub">いま取れるスキルはありません（SPを貯めましょう）</div>'}</div>
  </div>`;
  const skWinHtml = skWinOn ? `<div class="skl-fs" role="dialog" aria-label="スキルを覚える">
    <div class="ng-bar">
      <div class="ng-sp">▲ SP: <b>${p.sp}</b></div>
      <div class="ng-ctrls">
        ${IS_DEV_BUILD ? '<button class="btn small" data-act="debugSp">SP+100</button>' : ''}
        <button class="btn small" data-act="ngOpen">🌳 図で見る</button>
        <button class="btn small" data-act="skWinClose" aria-label="スキルを覚える画面を閉じる">✕ 閉じる</button>
      </div>
    </div>
    <div class="skl-scroll">${laneTabs}${laneBody}</div>
  </div>` : '';

  const fsOverlayHtml = isOpen ? `<div class="ng-fs" role="dialog" aria-label="スキルツリー">
    <div class="ng-bar">
      <div class="ng-sp">▲ SP: <b>${p.sp}</b></div>
      <div class="ng-ctrls">
        ${IS_DEV_BUILD ? '<button class="btn small" data-act="debugSp">SP+100</button>' : ''}
        <button class="btn small${showNames ? ' on' : ''}" data-act="ngNames">名前表示</button>
        <button class="btn small${G._ngResetOpen ? ' on' : ''}" data-act="ngResetToggle">リセット</button>
        <button class="btn small" data-act="ngClose" aria-label="スキルツリーを閉じる">✕ 閉じる</button>
      </div>
    </div>
    ${resetDrawer}
    ${modeTabs}
    <div class="skl-legend"><span><i class="lg done"></i>習得済み</span><span><i class="lg next"></i>次に取る</span><span><i class="lg lock"></i>未習得</span><span>🧭 道は1つだけ選べます</span></div>
    <div class="ng-canvas${tab === 'all' ? ' all' : ' focus'}">
      <div class="ng-scroll" style="height:${canvasH}px">
        ${tab === 'all' ? '<div class="ng-lanes"><div></div><div></div><div></div></div>' : ''}
        <svg class="ng-svg" viewBox="0 0 ${W} ${canvasH}" preserveAspectRatio="none">${svgPaths}</svg>
        <div class="ng-crest" style="left:50%;top:${rootPos.y}px">${skinImg ? `<img src="${skinImg}" alt="${esc(cMeta.name)}">` : cMeta.name}</div>
        ${lblHtml}
        ${forkHtml}
        ${nodeHtml}
        ${footerHtml}
      </div>
    </div>
    ${detailHtml}
  </div>` : '';

  return `<div class="panel" id="skill-trees-panel">
    <h2>スキル枠（${esc(cMeta.name)}・${esc(cMeta.job)}）</h2>
    ${buildPanel}
    ${isOpen ? '' : openSummaryHtml}
    ${skWinHtml}
    ${fsOverlayHtml}
    <p class="sub" style="margin:6px 0 0;font-size:10px">各ツリーは途中から<b>2〜3つのルートに分かれ、1つしか進められません</b>（リセットで選び直せます）。${routeNoteHtml}</p>
  </div>`;
}

const SK_CATS = [{ id: 'atk', label: '⚔️ 攻撃' }, { id: 'buff', label: '✨ 強化' }, { id: 'heal', label: '💚 回復' }];
function skillPickCat(p, slot) {
  // 開いたときのカテゴリ: チュートリアル中はその対象スキル／いまそのスロットにあるスキル／習得済みのある最初の種類
  const learned = SK_ORDER.filter(id => p.skills[id] && SK[id]);
  const eq = (p.equippedSkills || [])[slot];
  let want = null;
  if (G.tutorial && !G.tutorial.done) { const t = getCharTutorialTarget(p.skin); if (t && SK[t.skillId]) want = SK[t.skillId].type; }
  if (!want && eq && SK[eq]) want = SK[eq].type;
  if (want && SK_CATS.some(c => c.id === want)) return want;
  const first = SK_CATS.find(c => learned.some(id => SK[id].type === c.id));
  return first ? first.id : 'atk';
}
function skillPickHtml() {
  const sp = G._skPick; if (!sp) return '';
  const p = G.p, slots = p.equippedSkills || [null, null, null], slot = sp.slot;
  const learned = SK_ORDER.filter(id => p.skills[id] && SK[id]);
  if (!sp.cat) sp.cat = skillPickCat(p, slot);
  const cnt = c => learned.filter(id => SK[id].type === c).length;
  const tabs = renderSubTabs(SK_CATS.map(c => ({ id: c.id, label: `${c.label} ${cnt(c.id)}` })), sp.cat, 'skPickCat', 'スキルの種類');
  const list = learned.filter(id => SK[id].type === sp.cat);
  const rows = learned.length === 0
    ? '<p class="empty">スキルをまだ習得していません。スキル枠にSPを割り振りましょう。</p>'
    : list.length === 0 ? '<p class="empty">この種類のスキルはまだ習得していません。</p>'
    : list.map(id => {
      const s = SK[id], eq = slots.indexOf(id), here = eq === slot;
      const btn = here
        ? `<button class="btn small" data-act="unequipSkill" data-slot="${slot}">外す</button>`
        : `<button class="btn small primary" data-act="equipSkill" data-id="${id}" data-slot="${slot}">${eq >= 0 ? 'ここに移す' : 'セットする'}</button>`;
      // 構え系バフ: このスロットに入れたとき、他スロットの構え系と同時に使えるか
      let cmp = '';
      if (s.type === 'buff' && s.gen) {
        const others = slots.filter((x, i) => i !== slot && x && x !== id && SK[x] && SK[x].type === 'buff' && SK[x].gen).map(x => SK[x].name);
        cmp = others.length
          ? `<div class="sk-cmp bad">⚠ 「${others.map(esc).join('」「')}」と同時に使えません</div>`
          : `<div class="sk-cmp ok">✓ 今の装備と同時に使えます</div>`;
      }
      return `<div class="sk-list-item ${eq >= 0 ? 'equipped' : ''}">
        <div style="flex:1;min-width:0">
          <div class="sk-list-name">${esc(s.name)}${eq >= 0 ? ` <span style="font-size:10px;color:var(--accent)">▶ ${here ? 'このスロットにセット中' : `スロット${eq + 1}`}</span>` : ''}</div>
          <div class="sk-list-meta"><span class="mp">MP ${skillMpCost(p, s)}</span><span class="ct">CT ${s.ct}T</span><span>${esc(s.desc)}</span></div>
          ${cmp}
        </div>
        <div class="sk-equip-btns"><button class="btn small" data-act="skillPreview" data-id="${id}">▶見る</button>${btn}</div>
      </div>`;
    }).join('');
  return `<h2 class="win" id="m-title">スロット${slot + 1}にセットするスキル</h2>
    ${tabs}
    <div class="sk-list">${rows}</div>
    <div class="act"><button class="btn" data-act="closeTowerModal" style="grid-column:1/-1">閉じる</button></div>`;
}
function renderSkillPick() {
  const h = skillPickHtml(); if (!h) return;
  const sh = $('#m-sheet'); sh.innerHTML = h; sh.classList.add('skfs');
  $('#modal').hidden = false; G.modalOpen = true;
}
function openSkillPick(slot) {
  G._skPick = { slot: Math.max(0, Math.min(2, Number(slot) || 0)) };
  renderSkillPick();
  if (G.tutorial && !G.tutorial.done) setTimeout(renderTutorial, 60);
}

function renderSkillSlots(p) {
  const slots = p.equippedSkills || [null, null, null];

  const slotHtml = slots.map((id, i) => {
    if (!id || !SK[id]) return `<div class="sk-slot sk-slot-tap" data-act="openSkillPick" data-slot="${i}" role="button" tabindex="0" aria-label="スロット${i + 1}にスキルをセットする">
      <div class="sk-slot-num">スロット${i + 1}</div>
      <div class="sk-slot-empty">＋ セットする</div>
    </div>`;
    const s = SK[id];
    return `<div class="sk-slot sk-slot-tap filled" data-act="openSkillPick" data-slot="${i}" role="button" tabindex="0" aria-label="スロット${i + 1}のスキルを変更する">
      <div class="sk-slot-num">スロット${i + 1}</div>
      <div class="sk-slot-name">${esc(s.name)}</div>
      <div class="sk-slot-mp">MP ${skillMpCost(p, s)}</div>
      <div class="sk-slot-ct">CT ${s.ct}T</div>
      <div class="sk-slot-desc">${esc(s.desc)}</div>
      <button class="btn small" style="font-size:10px;padding:2px 6px;margin-top:4px" data-act="unequipSkill" data-slot="${i}">外す</button>
    </div>`;
  }).join('');

  return `<div class="panel skill-slots-panel">
    <h2>スキルセット</h2>
    <p class="sub">戦闘中は装備したスキルが自動発動します。<br>クールタイム（CT）経過後に再発動します。<br>スロットをタップすると、習得済みスキルの一覧からセットできます。</p>
    ${(() => { const c = genConflictNames(p); return c.length ? `<p class="sk-warn" role="alert">⚠ 「${c.map(esc).join('」と「')}」は同時に使えません（構え系バフは1つだけ効きます）。効果中は後のスキルが使われません。</p>` : ''; })()}
    <div class="slot-grid">${slotHtml}</div>
  </div>`;
}

function renderSubTabs(tabs, curTab, actName, ariaLabel) {
  return `<div class="st-tabs" role="tablist" aria-label="${esc(ariaLabel)}">${tabs.map(t => {
    const on = t.id === curTab;
    return `<button class="st-tab${on ? ' on' : ''}" role="tab" aria-selected="${on ? 'true' : 'false'}" data-act="${actName}" data-tab="${t.id}">${t.label}${t.dot ? '<i class="st-dot" aria-hidden="true"></i>' : ''}</button>`;
  }).join('')}</div>`;
}

function renderCharDescBox(charId) {
  const m = CHAR_CLASS_META[charId] || CHAR_CLASS_META.stella;
  const tutTgt = getCharTutorialTarget(m.id);
  const br = s => esc(s).replace(/。(?=.)/g, '。<br>').replace(/、/g, '、<br>').replace(/（/g, '<br>（');
  const blurb = br(m.blurb).replace(/^<br>/, '');
  const row = (k, v) => `<div class="cd-row"><b>${k}</b><span>${v}</span></div>`;
  return `<div class="rk-box cd-box" id="char-desc-box" style="margin-top:10px;text-align:left">
    <div class="cd-head">${esc(m.name)}<small>（${esc(m.job)}）</small><span class="cd-role">${esc(m.role)}</span></div>
    <p class="cd-blurb">${blurb}</p>
    ${row('得意', esc(m.strengths).replace(/、/g, '<br>'))}${row('弱み', br(m.weakness))}${row('初期スキル', esc(tutTgt.skillName) + '（3SP）')}
  </div>`;
}

// キャラ変更・称号変更（勇者タブのボタンから開く別ウィンドウ）
function charModalHtml() {
  const cur = G.p.skin || 'ruby', ci = Math.max(0, CHAR_SKINS.findIndex(s => s.id === cur));
  G._slideIdx = G._slideIdx == null ? ci : G._slideIdx;
  const slides = CHAR_SKINS.map(sk => {
    const m = CHAR_CLASS_META[sk.id] || CHAR_CLASS_META.stella, tg = getCharTutorialTarget(m.id);
    return `<div class="sl" data-id="${sk.id}">
      <div class="sl-head"><div class="sl-art">${skinArt(sk, 'width:84px;height:84px')}</div>
        <div class="sl-info"><div class="sl-name">${esc(m.name)}<small>（${esc(m.job)}）</small></div><span class="cd-role">${esc(m.role)}</span><div class="sl-sk">初期スキル<br>${esc(tg.skillName)}</div></div></div>
      <p class="sl-blurb">${esc(m.blurb).replace(/。(?=.)/g, '。<br>')}</p>
      <div class="sl-row"><b>得意</b><span>${esc(m.strengths).replace(/、/g, '・')}</span></div>
      <div class="sl-row"><b>弱み</b><span>${esc(m.weakness).replace(/、/g, '')}</span></div>
    </div>`;
  }).join('');
  const dots = CHAR_SKINS.map((sk, i) => `<button class="sl-dot${i === G._slideIdx ? ' on' : ''}" data-act="charSlide" data-i="${i}" aria-label="${esc(sk.name)}"></button>`).join('');
  return `<h2 class="win" id="m-title">キャラ変更</h2>
    <p class="sub" style="margin:0 0 8px">${G.run ? '⚠️ ダンジョン攻略中はキャラを変更できません。' : '左右に切り替えて選びます。<br>装備はそのまま、<br>SPとスキルは勇者ごとです。'}</p>
    <div class="sl-wrap"><button class="sl-ar" data-act="charSlide" data-d="-1" aria-label="前のキャラ">‹</button><div class="sl-track" id="sl-track">${slides}</div><button class="sl-ar" data-act="charSlide" data-d="1" aria-label="次のキャラ">›</button></div>
    <div class="sl-dots">${dots}</div>
    <div class="act"><button class="btn primary" id="sl-go" data-act="changeSkin" data-id="${CHAR_SKINS[G._slideIdx].id}">このキャラに変更</button><button class="btn" data-act="closeTowerModal">閉じる</button></div>`;
}
function charSlideSync() {
  const t = $('#sl-track'); if (!t || !t.clientWidth) return;
  const i = clamp(Math.round(t.scrollLeft / t.clientWidth), 0, CHAR_SKINS.length - 1); G._slideIdx = i;
  document.querySelectorAll('.sl-dot').forEach((d, k) => d.classList.toggle('on', k === i));
  const go = $('#sl-go'), sk = CHAR_SKINS[i], same = sk.id === (G.p.skin || 'ruby');
  if (go) { go.dataset.id = sk.id; go.disabled = !!G.run || same; go.textContent = same ? '現在のキャラ' : `${sk.name}に変更`; }
}
function charSlideTo(i, smooth) {
  const t = $('#sl-track'); if (!t) return;
  const n = CHAR_SKINS.length; i = ((i % n) + n) % n;   // 端では反対側へ回り込む
  t.scrollTo({ left: i * t.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
  if (!smooth) { G._slideIdx = i; charSlideSync(); }
}
function openCharModal() {
  G._slideIdx = null; G._charModal = true; G._titleModal = false;
  $('#m-sheet').innerHTML = charModalHtml(); $('#modal').hidden = false; G.modalOpen = true;
  const t = $('#sl-track'); if (t) { t.addEventListener('scroll', () => { clearTimeout(t._st); t._st = setTimeout(charSlideSync, 60); }); charSlideTo(G._slideIdx, false); }
}
function titleModalHtml() {
  const p = G.p, ts = (p.tower && p.tower.titles) || [], cur = p.tower && p.tower.title, ct = TOWER_TITLES.find(x => x.id === cur);
  return `<h2 class="win" id="m-title">称号変更</h2>
    <p class="sub" style="margin:0 0 8px">獲得済み ${ts.length} / ${TOWER_TITLES.length}（効果はなく、名前の横に表示されます）</p>
    ${!ts.length ? '<p class="empty">まだ称号を獲得していません（回廊・図鑑・実績で獲得できます）。</p>'
      : `<div style="display:flex;flex-wrap:wrap;gap:8px">${ts.map(tid => { const tt = TOWER_TITLES.find(x => x.id === tid); if (!tt) return ''; const eq = cur === tid;
          return `<button class="pill ${eq ? 'on' : ''}" data-act="equipStatusTitle" data-id="${tid}">${eq ? '✓ ' : ''}${esc(tt.name)}</button>`; }).join('')}</div>`}
    <p class="sub" style="margin:10px 0 0">${ct ? `装備中：${esc(ct.name)}<br>${esc(ct.desc || '')}` : '装備中：なし（もう一度押すと外せます）'}</p>
    <div class="act" style="grid-template-columns:1fr"><button class="btn" data-act="closeTowerModal">閉じる</button></div>`;
}
function openTitleModal() { G._titleModal = true; G._charModal = false; $('#m-sheet').innerHTML = titleModalHtml(); $('#modal').hidden = false; G.modalOpen = true; }
function refreshTitleModal() { if (G._titleModal) $('#m-sheet').innerHTML = titleModalHtml(); }

// 戦闘中のバフ・状態の残りターン（自分のバフ＝色つき、敵の状態＝灰色）。数字は「あと何ターン（敵に攻撃されるたび1減る）」
function buffList(run, en) {
  const L = [], add = (nm, n, tone, unit) => { if (n > 0) L.push({ nm, n: Math.ceil(n), tone, unit: unit || 'ターン' }); };
  if (!run) return L;
  add('鉄壁', run.guard, 'def'); add('マジックシールド', run.magicShield, 'def');
  add(run.defBuffNm || '防御UP', run.defBuff, 'def');
  add('バーサーク', run.berserk, 'atk'); add('鬼神の構え', run.warGod, 'atk'); add('修羅の構え', run.shura, 'atk'); add('鬼神降臨', run.kishin, 'atk');
  add('英雄の覚醒', run.awaken, 'all'); add('勇者の光臨', run.advent, 'all'); add('全能力UP', run.heroDef, 'all');
  if (run.gen && run.gen.turns > 0) { const g = run.gen; add(g.nm || 'バフ', g.turns, g.allMult > 1 ? 'all' : (g.atkMult > 1 || g.stackAtk || g.defToAtk ? 'atk' : 'def')); }
  add(run.regenNm || '再生', run.regenTurns, 'def');
  add('バリア', run.barrier, 'def', '回');
  if (run.reflectX && run.reflectX.t > 0) add('反射', run.reflectX.t, 'def');
  if (en) {
    if (en.atkDown && en.atkDown.t > 0) add('敵の攻撃ダウン', en.atkDown.t, 'foe');
    if (en.poison && en.poison.t > 0) add('敵に毒・炎', en.poison.t, 'foe');
    if (run.frozen > 0) add('敵が行動不能', run.frozen, 'foe');
  }
  return L;
}
function buffChipsHtml(run, en) {
  const L = buffList(run, en);
  if (!L.length) return '';
  const chip = b => `<span class="bchip ${b.tone}"><span class="bn">${esc(b.nm)}</span><b class="bt">${b.n}${b.unit === '回' ? '回' : ''}</b></span>`;
  return `<span class="bh">残りターン</span>${L.map(chip).join('')}`;
}
function renderStatus() {
  const p = G.p;
  const tab = ['hero', 'gear', 'skill', 'mastery', 'data'].includes(G.statusTab) ? G.statusTab : 'hero';
  G.statusTab = tab;
  const pSkin = CHAR_SKINS.find(x => x.id === (p.skin || 'ruby')) || CHAR_SKINS[0];
  const pTier = skinTier(pSkin), pSel = skinSel(pSkin), pKey = pSkin.id + ':' + pSel;
  let tierChanged = false;
  if (G._lastLook && G._lastLook.startsWith(pSkin.id + ':') && G._lastLook !== pKey) tierChanged = true;
  G._lastLook = pKey;
  const bag = [...p.bag].sort((a, b) => b.rarity - a.rarity || b.star - a.star || itemPower(b) - itemPower(a));
  const tabs = [
    { id: 'hero',    label: '勇者',   dot: false },
    { id: 'gear',    label: '装備',   dot: false },
    { id: 'skill',   label: 'スキル', dot: p.sp > 0 },
    { id: 'mastery', label: '極意',   dot: !!(p.ending && p.sp > 0) },
    { id: 'data',    label: 'データ・設定', dot: false }
  ];
  const tabBarHtml = renderSubTabs(tabs, tab, 'statusTab', 'ステータス項目');
  const powerPanel = (() => {
    const pw = playerPower(p), rk = powerRank(pw), at = playerAtk(p), df = playerDef(p), hp = Math.round(maxHp(p) / 8), mp = Math.round(maxMp(p) / 20);
    const tot = Math.max(1, at + df + hp + mp), seg = (v, c, n) => `<i style="width:${(v / tot * 100).toFixed(1)}%;background:${c}" title="${n} ${fmt(v)}"></i>`;
    // 挑戦可能で未踏破のうち、いちばん手強いものの目安
    let tgt = null; for (const dd of DUNGEONS) DIFFS.forEach((dfx, i) => { if (isDiffUnlocked(p, dd, dfx) && !(p.cleared && p.cleared[dd.id] && p.cleared[dd.id][dfx.id])) { if (!tgt || refPower(dd, i) > refPower(tgt.d, tgt.i)) tgt = { d: dd, i }; } });
    const tv = tgt ? powerVerdict(pw, refPower(tgt.d, tgt.i), p.lv, tgt.d.rec[tgt.i]) : null;
    return `<div class="panel pwpanel" style="--rc:${rk.color}"><h2>戦闘力</h2>
      <div class="pwp-top"><div class="pwp-num" id="pwp-num">${fmt(pw)}</div><div class="pwp-rank"><span class="pwp-badge">${rk.name}</span><small>${rk.next ? `次のランク「${rk.next.name}」まで あと ${fmt(Math.max(0, rk.next.min - pw))}` : '最高ランクです'}</small></div></div>
      <div class="pwp-bar"><i style="width:${(rk.pct * 100).toFixed(1)}%"></i></div>
      <details class="pwp-more"><summary>内訳と挑戦先の目安</summary>
      <div class="pwp-mix">${seg(at, '#ff8a6a', '攻撃力')}${seg(df, '#6aa6ff', '防御力')}${seg(hp, '#58c98a', 'HP/8')}${seg(mp, '#b48cff', 'MP/20')}</div>
      <div class="pwp-leg"><span><u style="background:#ff8a6a"></u>攻撃 ${fmt(at)}</span><span><u style="background:#6aa6ff"></u>防御 ${fmt(df)}</span><span><u style="background:#58c98a"></u>HP ${fmt(hp)}</span><span><u style="background:#b48cff"></u>MP ${fmt(mp)}</span></div>
      ${tv ? `<p class="pwp-tg v-${tv.k}">次の挑戦先「ダンジョン${tgt.d.id}・${DIFFS[tgt.i].name}」の目安は <b>${fmt(refPower(tgt.d, tgt.i))}</b>（推奨Lv${tgt.d.rec[tgt.i]}／あなた Lv${p.lv}）　→　<em>${tv.label}</em>${tv.lvLow ? '（Lv不足）' : ''}</p>` : ''}
      <p class="sub" style="margin:6px 0 0;font-size:11px">戦闘力＝攻撃力＋防御力＋最大HP÷8＋最大MP÷20。Lv・装備・スキル・極意すべての強化が反映されます（目安は標準的な装備での値）。</p></details></div>`;
  })();
  const heroPanels = `
    ${hintBox('status', '「戦闘力」は今の強さの目安です。<br>装備タブで武器・防具を切り替えると、<br>変化が▲▼で分かります。')}
    <div class="panel"><h2>勇者</h2>
      <div class="portrait${tierChanged ? ' changed' : ''}" id="st-portrait">
        <div class="pt-img cos-stage">${skinArt(pSkin, 'width:96px;height:96px')}${cosOverlayHtml(p)}</div>
        <div class="pt-info">
          <div class="pt-name">${esc(pSkin.name)} <span class="sub">${esc(pSkin.job)}</span>${(() => { const tid = p.tower && p.tower.title; const tt = tid && TOWER_TITLES.find(x => x.id === tid); return tt ? ` <span class="badge">${esc(tt.name)}</span>` : ''; })()}</div>
          <div class="pt-tier">${pTier ? '<span class="pt-star">' + '★'.repeat(pTier) + '</span> ' : ''}${esc(skinLook(pSkin))}</div>
          <div class="pt-hint">${pSel ? 'ガチャで手に入れた衣装を着ています' : '衣装は「福音のくじ」で手に入ります'}</div>
          ${tierChanged ? '<div class="pt-new">見た目が変わった！</div>' : ''}
        </div>
      </div>
      <dl class="kv">
        <dt>レベル</dt><dd>${p.lv}</dd>
        <dt>攻撃力</dt><dd>${playerAtk(p)}（基本 ${baseAtk(p)} ＋ 武器 ${weaponAtk(p.weapon)}）</dd>
        <dt>防御力</dt><dd>${playerDef(p)}（基本 ${baseDef(p)} ＋ 防具 ${armorDef(p.armor)}）</dd>
        <dt>最大HP / MP</dt><dd>${maxHp(p)} / ${maxMp(p)}</dd>
        <dt>スキルポイント</dt><dd>${p.sp}</dd>
        <dt>探索 / 踏破 / 撃破</dt><dd>${p.stats.runs} / ${p.stats.clears} / ${p.stats.kills}</dd>
      </dl>
      <div class="hero-btns">
        <button class="btn primary" data-act="openDex">📖 図鑑・実績${dexNewCount(p) ? ` <span class="dex-new">NEW ${dexNewCount(p)}</span>` : ''}</button>
        <button class="btn" data-act="openCharModal">🧑 キャラ変更</button>
        <button class="btn" data-act="openTitleModal">🎖 称号変更</button>
      </div>
      <div class="hero-btns hero-btns2">
        <button class="btn primary" data-act="openLookModal">🎨 見た目の着せ替え<small> 衣装・おまけ・飾り・トドメ演出</small></button>
      </div></div>
    ${powerPanel}`;
  const gearPanels = gearSlotPanels(p) + `
    <div class="panel"><h2>薬</h2><p class="sub">ダンジョンの戦闘中にも使えます（探索画面のボタン）。</p>
      <div class="row">
        <button class="btn small" data-act="potion" data-k="hp" ${p.potions.hp > 0 ? '' : 'disabled'}>生命の薬 ×${p.potions.hp}（HP30%）</button>
        <button class="btn small" data-act="potion" data-k="mp" ${p.potions.mp > 0 ? '' : 'disabled'}>魔力の薬 ×${p.potions.mp}（MP50%）</button>
      </div></div>
    <div class="panel"><h2>強化石</h2><p class="sub">鍛冶屋での強化に使います。</p>
      <div class="row" style="flex-wrap:wrap;gap:8px">${STONES.map(st => `<span style="background:${st.color}22;border:1px solid ${st.color};border-radius:6px;padding:4px 10px;font-size:13px"><span style="color:${st.color}">●</span> ${st.name} <b>×${p.stones[st.id] || 0}</b></span>`).join('')}</div>
      <p class="sub" style="margin:8px 0 0">初級：A　中級：B　上級：C　時の欠片：D〜Fのボス・強敵</p></div>`;
  const skillPanels = `${renderSkillSlots(p)}${renderSkillTrees(p)}`;
  const masteryPanels = `
    <div class="panel"><h2>極意（共通パッシブ）${p.ending ? ` <span class="sub">残りSP: ${p.sp}</span>` : ''}</h2>
      ${!p.ending
        ? '<p class="empty">🔒 本編クリア（虚空の神殿・極級）で解放されます。</p>'
        : `<div style="display:grid;gap:6px">${MASTERY_LIST.map(it => {
            const r = (p.mastery && p.mastery[it.id]) || 0;
            const cost = r < MASTERY_MAX ? masteryCost(r + 1) : 0;
            return `<div class="item" style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <div><div><b>${esc(it.name)}</b> <span class="sub">Lv ${r} / ${MASTERY_MAX}</span></div><div class="sub">${esc(it.desc)}</div></div>
              <button class="btn small primary" data-act="masteryUp" data-id="${it.id}" ${r < MASTERY_MAX && p.sp >= cost ? '' : 'disabled'}>${r >= MASTERY_MAX ? 'MAX' : `+1 (${cost}SP)`}</button>
            </div>`;
          }).join('')}</div>
          <div style="margin-top:8px"><button class="btn small danger" data-act="masteryReset">極意リセット (${fmt(skillResetCost(p))}G)</button></div>`}
    </div>`;
  const dataPanels = `
    <div class="panel"><h2>データ・設定</h2><p class="sub">進行状況は${saveWhere()}に自動保存されます。</p>
      <h3 class="set-h">💾 セーブ・バックアップ</h3>
      ${IS_DEV_BUILD ? `<button class="btn small" data-act="debugAllGear">テスト用：全装備を入手</button> <button class="btn small" data-act="debugCoins">テスト用：回廊コイン+200,000</button> <button class="btn small" data-act="debugLvCap">テスト用：Lvを今の上限にする</button> <button class="btn small" data-act="openFxDebug">🎬 エフェクト確認</button> <button class="btn small${p.ending ? ' on' : ''}" data-act="debugEnding" aria-pressed="${!!p.ending}">テスト用：エンディング後の状態 ${p.ending ? 'ON' : 'OFF'}</button> <button class="btn small" data-act="debugEpilogue">テスト用：後日談（エンディング）を見る</button> <button class="btn small" data-act="debugStoryReset">テスト用：住人の話・後日談を未視聴に戻す</button> <button class="btn small" data-act="debugEpiAll">テスト用：キャラ別の後日談を全解放 ${G.epiAll ? "ON→OFF" : "OFF→ON"}</button> <button class="btn small" data-act="debugGif3">テスト用：攻撃モーションを3枚版にする ${G.gif3 ? "ON→OFF" : "OFF→ON"}</button> <button class="btn small" data-act="debugGifIdle">テスト用：GIF版の立ち絵・待機を止めて元の立ち絵に戻す ${G.gifIdleOff ? "ON→OFF" : "OFF→ON"}</button> <button class="btn small" data-act="debugCgAll">テスト用：CG全開放 ${G.cgAll ? "ON→OFF" : "OFF→ON"}</button>` : ''}
      <div style="margin-top:12px;padding-top:10px;border-top:1px solid #2b3245">
        <div class="sub" style="margin-bottom:6px;font-size:12px">セーブの書き出し・読み込み（バックアップ／引き継ぎ）<br>最終書き出し：<b>${formatBackupDate(readBackupMeta().lastExportAt)}</b>${(() => { const le = readBackupMeta().lastExportAt; return (!le || Date.now() - le >= BACKUP_REMIND_MS) && hasAnyDungeonClear(p) ? (le ? '　<span class="bk-warn">⚠ 1週間以上書き出していません</span>' : '　<span class="bk-warn">⚠ バックアップをおすすめします</span>') : ''; })()}<br>自動バックアップ：${saveWhere()}内に直近${SAVE_HIST_MAX}世代を保存${G._lastBackupAt ? `（最新 ${formatBackupDate(G._lastBackupAt)}）` : ''}</div>
        <div class="row" style="flex-wrap:wrap;gap:6px">
          <button class="btn small" data-act="exportSaveFile">セーブを書き出す（ファイル）</button>
          <button class="btn small" data-act="exportSaveCode">セーブを書き出す（コード）</button>
          <button class="btn small" data-act="openImportModal">セーブを読み込む</button>
          <button class="btn small" data-act="openRecovery">バックアップから復元</button>
          <button class="btn small" data-act="openBugReport">不具合・ご意見を送る</button>
          ${isNativeApp() ? '<button class="btn small" data-act="shellDialog">📲 アプリ本体を更新する</button>' : ''}
          <button class="btn small" data-act="openStoryList">物語を見返す</button>
          <button class="btn small" data-act="openCredits">クレジット</button>
          <button class="btn small" data-act="openPrivacy">プライバシーポリシー</button>
        </div>
      </div>
      <div style="margin-top:12px;padding-top:10px;border-top:1px solid #2b3245" id="sound-panel">
        <h3 class="set-h">🔊 サウンド</h3>
        ${soundPanelHtml()}
      </div>
      <div style="margin-top:12px;padding-top:10px;border-top:1px solid #2b3245">
        <h3 class="set-h">⚔ 挑戦前の確認</h3>
        <div class="row" style="margin-bottom:12px"><button class="btn small ${!G.opts.skipLaunchConfirm ? 'on' : ''}" data-act="launchConfirmTog" aria-pressed="${!G.opts.skipLaunchConfirm}">挑戦前に設定を確認する：${!G.opts.skipLaunchConfirm ? 'ON' : 'OFF'}</button></div>
        <h3 class="set-h">🎬 表示</h3>
        <div class="row" style="justify-content:space-between;align-items:center;gap:8px">
          <span class="sub" style="font-size:12px">戦闘エフェクト</span>
          <span class="row" style="gap:6px" id="fx-mode-row">${[['off', 'なし'], ['lite', '軽量版'], ['full', '通常版']].map(([v, l]) => `<button class="btn small ${fxModeOf() === v ? 'on' : ''}" data-act="fxMode" data-v="${v}" aria-pressed="${fxModeOf() === v}">${l}</button>`).join('')}</span>
        </div>
        <p class="sub" style="margin:6px 0 0;font-size:11px">スキルや攻撃のエフェクト、ボス激昂時の閃光・オーラ表示を切り替えます。動きが重いときは「軽量版」にしてください（ダメージ数字やログは常に表示されます）。</p>
        <label class="sub" style="display:flex;gap:8px;align-items:center;margin:12px 0 0"><input type="checkbox" id="opt-finisher" data-act="finToggle" ${G.opts.finisher !== false ? 'checked' : ''}> ボス撃破の「トドメ演出」（カットイン）を表示</label>
        <p class="sub" style="margin:4px 0 0;font-size:11px">ボスを倒した瞬間のカットイン演出です。演出の種類は、ステータス › 勇者 › 見た目の着せ替え で変えられます。</p>
      </div>
      <div style="margin-top:12px;padding-top:10px;border-top:1px solid #2b3245">
        <h3 class="set-h">⚙ 自動設定（回復・薬）</h3>
        <div class="auto-panel">${autoPanelHtml()}</div>
      </div>
      ${redeemPanelHtml()}
      <div style="margin-top:12px;padding-top:10px;border-top:1px solid #2b3245">
        <h3 class="set-h">📡 プライバシー</h3>
        <div class="row" style="justify-content:space-between;align-items:center;gap:8px">
          <button class="btn small ${!isAnalyticsOptOut() ? 'on' : ''}" data-act="toggleAnalyticsOptOut" aria-pressed="${!isAnalyticsOptOut()}">匿名の利用状況を送信する：${!isAnalyticsOptOut() ? 'ON' : 'OFF'}</button>
        </div>
        <p class="sub" style="margin:6px 0 0;font-size:11px">進行状況（Lv・到達ダンジョン・プレイ時間など）を1日1回匿名で送信します。名前やセーブデータ等の個人情報は送信しません。</p>
      </div>
      <div style="margin-top:12px;padding-top:10px;border-top:1px solid #2b3245">
        <h3 class="set-h">⚠️ 危険な操作</h3>
        <button class="btn small danger" data-act="reset">${G.resetArm ? 'もう一度押すと初期化します' : 'セーブデータを初期化'}</button>
      </div></div>`;
  const bodyByTab = { hero: heroPanels, gear: gearPanels, skill: skillPanels, mastery: masteryPanels, data: dataPanels };
  const STH = { hero: ['⚔️', '勇者の状態', '能力・経験・称号'], gear: ['🛡️', '装備', '武器・防具・所持品'], skill: ['📜', 'スキル', '習得と装備の管理'], mastery: ['🏯', '極意', '達成で得られる恒久強化'], data: ['📊', 'データ', '記録・設定・セーブ'] };
  const sth = STH[tab] || STH.hero;
  $('#view-status').innerHTML = viewHero('st_' + (STH[tab] ? tab : 'hero'), sth[0], sth[1], sth[2]) + tabBarHtml + (bodyByTab[tab] || heroPanels);
}

/* ================= render: modal ================= */
function openBugReportModal(statusMsg, isErr) {
  const configured = isBugReportConfigured();
  const wait = bugReportWaitSec();
  const diag = buildBugDiag();
  const qLen = readBugQueue().length;
  const notice = !configured
    ? '<p id="br-notice" style="color:#ff7b72;font-size:12px;margin:6px 0">準備中です（送信先が未設定のため送信できません）</p>'
    : (wait > 0 ? `<p id="br-notice" style="color:#ff7b72;font-size:12px;margin:6px 0">連続送信は${BUGREPORT_CFG.rateLimitSec}秒に1回までです（あと${wait}秒）</p>` : '');
  const msgHtml = statusMsg ? `<p id="br-msg" style="color:${isErr ? '#ff7b72' : 'var(--good)'};font-size:12px;margin:6px 0">${esc(statusMsg)}</p>` : '';
  const qHtml = qLen > 0 ? `<p class="sub" style="font-size:11px;margin:4px 0">未送信キュー：${qLen}件（オンライン時に再送されます）</p>` : '';
  $('#m-sheet').innerHTML = `
    <h2 id="m-title">不具合・ご意見を送る</h2>
    ${notice}${msgHtml}${qHtml}
    <div style="margin:8px 0">
      <label for="br-kind" style="display:block;font-size:12px;color:var(--muted);margin-bottom:4px">種類</label>
      <select id="br-kind" style="width:100%;padding:6px 8px;background:#0d111a;color:#e6edf3;border:1px solid #2b3245;border-radius:6px;font-size:13px">
        <option value="不具合">不具合</option>
        <option value="バランス">バランス</option>
        <option value="要望">要望</option>
        <option value="その他">その他</option>
      </select>
    </div>
    <div style="margin:8px 0">
      <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted);margin-bottom:4px">
        <label for="br-text">内容（${BUGREPORT_CFG.textMin}〜${BUGREPORT_CFG.textMax}文字）</label>
        <span id="br-count">0 / ${BUGREPORT_CFG.textMax}</span>
      </div>
      <textarea id="br-text" maxlength="${BUGREPORT_CFG.textMax}" placeholder="不具合の状況やご意見をご記入ください" style="width:100%;box-sizing:border-box;height:96px;background:#0d111a;color:#e6edf3;border:1px solid #2b3245;border-radius:6px;padding:8px;font-size:12px"></textarea>
      <div class="sub" style="font-size:11px;margin-top:4px">どの画面で何を押したか、書いてもらえると助かります</div>
    </div>
    <div style="margin:8px 0">
      <label for="br-diag" style="display:block;font-size:12px;color:var(--muted);margin-bottom:4px">送信される診断情報（読み取り専用）</label>
      <textarea id="br-diag" readonly style="width:100%;box-sizing:border-box;height:96px;background:#0d111a;color:#8b949e;border:1px solid #2b3245;border-radius:6px;padding:6px;font-size:11px">${esc(diag)}</textarea>
    </div>
    <label style="display:flex;align-items:flex-start;gap:8px;font-size:12px;margin:8px 0;cursor:pointer">
      <input type="checkbox" id="br-agree" style="margin-top:2px">
      <span>内容と診断情報（端末情報・セーブデータの概要・購入状況・匿名のユーザーIDを含みます。氏名・メールアドレス・ニックネームは含みません）を送信することに同意します</span>
    </label>
    <p id="br-hint" style="color:#e3b341;font-size:12px;margin:6px 0;min-height:16px"></p>
    <div class="act" style="gap:8px">
      <button class="btn primary" id="br-send" data-act="submitBugReport"${configured ? '' : ' disabled'}>送信する</button>
      <button class="btn" data-act="closeTowerModal">キャンセル</button>
    </div>
    <div class="sub" style="font-size:11px;margin-top:10px">返事が必要なとき（購入のトラブルなど）は、メールでもお問い合わせいただけます。上の診断情報が本文に入ります。<br><button class="btn small" data-act="mailInquiry" style="margin-top:6px">✉️ メールで問い合わせる</button></div>`;
  $('#modal').hidden = false; G.modalOpen = true;
  const ta = $('#br-text'), cnt = $('#br-count'), agr = $('#br-agree'), btn = $('#br-send');
  const syncState = () => {
    const len = ta ? ta.value.trim().length : 0;
    if (cnt) cnt.textContent = `${ta ? ta.value.length : 0} / ${BUGREPORT_CFG.textMax}`;
    const okLen = len >= BUGREPORT_CFG.textMin && len <= BUGREPORT_CFG.textMax;
    const okAgree = !!(agr && agr.checked);
    const hint = $('#br-hint');
    if (hint) hint.textContent = !configured ? '' : wait > 0 ? '' : !okLen ? (len < BUGREPORT_CFG.textMin ? `内容をあと${BUGREPORT_CFG.textMin - len}文字以上入力してください` : '') : !okAgree ? '「同意します」にチェックすると送信できます' : '';
    if (btn) btn.classList.toggle('dim', !(configured && wait === 0 && okLen && okAgree));
  };
  if (ta) ta.addEventListener('input', syncState);
  if (agr) agr.addEventListener('change', syncState);
  syncState();
}
// 自動設定（回復スキルのHP・薬の自動使用・HPを払うスキルの下限）。戦闘中のモーダル／ステータスのデータ／タイトルのオプションで共通
function autoPanelHtml() {
  const a = autoCfg();
  const step = (k, v, lab, sub) => `<div class="row" style="align-items:center;gap:8px;margin:8px 0"><div style="flex:1;min-width:0"><b>${lab}</b>${sub ? `<div class="sub" style="font-size:11px">${sub}</div>` : ''}</div>
    <button class="btn small" data-act="autoSet" data-k="${k}" data-d="-10" aria-label="${lab}を10%下げる">−</button><b style="min-width:3em;text-align:center">${v}%</b><button class="btn small" data-act="autoSet" data-k="${k}" data-d="10" aria-label="${lab}を10%上げる">＋</button></div>`;
  const tog = (k, on, lab) => `<button class="btn small ${on ? 'on' : ''}" data-act="autoTog" data-k="${k}" aria-pressed="${on}">${lab}：${on ? 'ON' : 'OFF'}</button>`;
  return `${step('healAt', a.healAt, '回復スキルを使うHP', 'HPがこの値を下回ったら、回復スキルを使う')}
    ${step('minHp', a.minHp, 'HPを払うスキルのHP下限', 'HPがこの値を下回っているときは、HPを払うスキルを使わない')}
    <p class="sub" style="margin:10px 0 4px">薬の自動使用（探索中のみ。薬がなければ使われません）</p>
    ${tog('potHp', a.potHp.on, '生命の薬を自動で使う')}
    ${step('potHpAt', a.potHp.at, '　HPが下回ったら', '')}
    ${tog('potMp', a.potMp.on, '魔力の薬を自動で使う')}
    ${step('potMpAt', a.potMp.at, '　MPが下回ったら', '')}`;
}
function refreshAuto() { document.querySelectorAll('.auto-panel').forEach(e => { e.innerHTML = autoPanelHtml(); }); }
function openAutoModal() {
  $('#m-sheet').innerHTML = `
    <h2 id="m-title">⚙ 自動設定</h2>
    <div class="panel auto-panel" style="margin:6px 0">${autoPanelHtml()}</div>
    <div class="act"><button class="btn primary" data-act="autoClose">閉じる</button></div>`;
  $('#modal').hidden = false; G.modalOpen = true;
}
function openBugSentModal(queued) {
  $('#m-sheet').innerHTML = `
    <h2 id="m-title">${queued ? '端末に保存しました' : '送信しました'}</h2>
    <p style="margin:10px 0;font-size:14px">${queued ? 'オフラインのため端末に保存しました。接続できたときに自動で再送します。' : 'ご報告ありがとうございます。確認して改善に役立てます。'}</p>
    <div class="sub" style="font-size:11px;margin-bottom:8px">${esc(buildBugDiag())}</div>
    <div class="act"><button class="btn primary" data-act="closeTowerModal">閉じる</button></div>`;
  $('#modal').hidden = false; G.modalOpen = true;
}
function openExportCodeModal(code) {
  $('#m-sheet').innerHTML = `
    <h2 id="m-title">セーブコード</h2>
    <p class="sub" style="margin:0 0 8px">以下のコードをコピーして安全な場所に保管してください。</p>
    <textarea id="exp-code" readonly style="width:100%;box-sizing:border-box;height:110px;background:#0d111a;color:#e6edf3;border:1px solid #2b3245;border-radius:6px;padding:8px;font-size:11px">${esc(code)}</textarea>
    <div class="act"><button class="btn primary" data-act="closeTowerModal">閉じる</button></div>`;
  $('#modal').hidden = false; G.modalOpen = true;
  const ta = $('#exp-code');
  if (ta) { ta.focus(); ta.select(); }
}
function openImportSaveModal(preview, errorMsg) {
  const cur = summarizeSavePlayer(G.p);
  const prevHtml = preview ? `
    <div style="background:#111722;border:1px solid #2b3245;border-radius:8px;padding:10px;margin:10px 0;font-size:12px">
      <div style="font-weight:bold;margin-bottom:6px;color:var(--gold)">現在のセーブを置き換えますか？</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div><div style="color:var(--muted)">現在</div><div>Lv ${cur.lv}</div><div>${fmt(cur.gold)} G</div><div>${esc(cur.progress)}</div></div>
        <div><div style="color:var(--accent)">書き出し側</div><div>Lv ${preview.summary.lv}</div><div>${fmt(preview.summary.gold)} G</div><div>${esc(preview.summary.progress)}</div></div>
      </div>
    </div>` : '';
  const errHtml = errorMsg ? `<p id="imp-err" style="color:#ff7b72;font-size:12px;margin:8px 0">${esc(errorMsg)}</p>` : '';
  $('#m-sheet').innerHTML = `
    <h2 id="m-title">セーブを読み込む</h2>
    <p class="sub" style="margin:0 0 8px">書き出した JSON ファイルを選ぶか、セーブコードを貼り付けてください。</p>
    <div style="margin-bottom:8px"><input id="imp-file" type="file" accept=".json,application/json,text/plain" style="max-width:100%;font-size:12px"></div>
    <textarea id="imp-code" placeholder="ここにセーブコード（RGS1:...）またはJSONを貼り付け" style="width:100%;box-sizing:border-box;height:90px;background:#0d111a;color:#e6edf3;border:1px solid #2b3245;border-radius:6px;padding:8px;font-size:11px">${preview ? esc($('#imp-code')?.value || '') : ''}</textarea>
    ${errHtml}
    ${prevHtml}
    <div class="act" style="gap:8px">
      ${preview ? '<button class="btn primary" data-act="confirmImportSave">読み込む</button>' : '<button class="btn primary" data-act="validateImportInput">確認する</button>'}
      <button class="btn" data-act="closeTowerModal">キャンセル</button>
    </div>`;
  $('#modal').hidden = false; G.modalOpen = true;
  const fi = $('#imp-file');
  if (fi) {
    fi.onchange = async () => {
      const f = fi.files && fi.files[0];
      if (!f) return;
      try {
        const text = await f.text();
        const ta = $('#imp-code');
        if (ta) ta.value = text;
        ACTS.validateImportInput();
      } catch (e) {
        openImportSaveModal(null, 'ファイルの読み込みに失敗しました。');
      }
    };
  }
}
function openIdbRestoreModal(rec) {
  let sum = { lv: 1, gold: 0, progress: '' };
  try {
    const parsed = JSON.parse(rec.raw);
    const mig = migrateSave(parsed);
    if (mig && mig.p) sum = summarizeSavePlayer(mig.p);
  } catch (e) {}
  G._pendingIdbRestore = rec;
  $('#m-sheet').innerHTML = `
    <h2 id="m-title">前回のデータが見つかりました</h2>
    <p class="sub" style="margin:0 0 10px">前回のセーブデータのバックアップが見つかりました。復元しますか？</p>
    <div style="background:#111722;border:1px solid #2b3245;border-radius:8px;padding:10px;margin:0 0 12px;font-size:12px">
      <div>Lv ${sum.lv} ／ ${fmt(sum.gold)} G ／ ${esc(sum.progress)}</div>
    </div>
    <div class="act" style="gap:8px">
      <button class="btn primary" data-act="restoreIdbSave">復元する</button>
      <button class="btn" data-act="dismissIdbRestore">新しく始める</button>
    </div>`;
  $('#modal').hidden = false; G.modalOpen = true;
}
function openBlessModal() {
  const run = G.run;
  if (!run || !run.tower || !run.tower.pendingChoice) return;
  const list = run.tower.pendingChoice;
  $('#m-sheet').innerHTML = `
    <h2 class="win" id="m-title">✨ 祝福を1つ選ぼう</h2>
    <p class="sub" style="margin:0 0 10px">第${run.floor}層の${run.floor % 10 === 0 ? 'ボス' : '節目の強敵'}を撃破！（ラン中のみ有効）</p>
    <div style="display:grid;gap:8px">${list.map(b => `
      <button class="btn" style="text-align:left;padding:10px 12px;display:grid;gap:3px" data-act="pickBless" data-id="${b.id}">
        <div><span class="badge">${esc(b.cat)}</span> <b>${esc(b.name)}</b></div>
        <div class="sub">${esc(b.desc)}</div>
      </button>`).join('')}</div>`;
  $('#modal').hidden = false; G.modalOpen = true;
}
function openBlessListModal() {
  const run = G.run;
  if (!run || !run.tower) return;
  const bs = run.tower.blessings.map(id => TOWER_BLESSINGS.find(x => x.id === id)).filter(Boolean);
  $('#m-sheet').innerHTML = `
    <h2 id="m-title">✨ 取得済みの祝福（${bs.length}個）</h2>
    ${bs.length
      ? `<div style="display:grid;gap:6px;max-height:55vh;overflow:auto">${bs.map(b => `<div class="item"><div><span class="badge">${esc(b.cat)}</span> <b>${esc(b.name)}</b></div><div class="sub">${esc(b.desc)}</div></div>`).join('')}</div>`
      : '<p class="empty">まだ祝福を持っていません（10階ごとに獲得）。</p>'}
    <div class="act"><button class="btn primary" data-act="closeTowerModal">閉じる</button></div>`;
  $('#modal').hidden = false; G.modalOpen = true;
}
function openTowerShopModal() {
  const p = G.p, tw = p.tower || { best: 0, coins: 0, titles: [], title: null };
  $('#m-sheet').innerHTML = `
    <h2 id="m-title">🪙 回廊コイン交換所</h2>
    <p class="sub" style="margin:0 0 10px">${esc((CHAR_SKINS.find(x => x.id === (p.skin || 'ruby')) || CHAR_SKINS[0]).name)}の所持コイン：<b>🪙 ${fmt(tw.coins || 0)}枚</b>　／　最高到達階：<b>${tw.best || 0}F</b></p>
    <p class="slot-t">★8 神話装備（倍率 6.0）</p>
    <div style="display:grid;gap:8px;margin-bottom:12px">${TOWER_SHOP.map(it => `
      <div class="item r4" style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <div><div><b class="rc">${esc(PREFIX[4] + gearBaseName(it.slot, it.star, G.p.skin))}</b></div><div class="sub">${esc(it.desc)}</div></div>
        <button class="btn primary small" data-act="buyTowerShop" data-id="${it.id}" ${(tw.coins || 0) >= it.price ? '' : 'disabled'}>🪙 ${it.price}</button>
      </div>`).join('')}</div>
    <p class="slot-t">塔の準備品（買うと次の塔ランで使う）</p>
    <div style="display:grid;gap:8px;margin-bottom:12px">${['pack', 'book'].map(k => { const it = TOWER_PREP[k], have = tw[k === 'pack' ? 'packs' : 'book'] || 0, full = have >= it.maxStock;
      return `<div class="item" style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <div><div><b>${esc(it.name)}</b> <span class="badge">所持 ${have}／${it.maxStock}</span></div><div class="sub">${esc(it.desc)}</div></div>
        <button class="btn small" data-act="buyTowerPrep" data-id="${k}" ${!full && (tw.coins || 0) >= it.price ? '' : 'disabled'}>${full ? '上限' : '🪙 ' + it.price}</button>
      </div>`; }).join('')}</div>
    <p class="slot-t">護符（塔の中だけ有効・このキャラの分）</p>
    <div style="display:grid;gap:8px;margin-bottom:12px">${['def', 'atk'].map(k => { const am = TOWER_AMULETS[k], lv = tw[k === 'def' ? 'amDef' : 'amAtk'] || 0, max = lv >= am.prices.length;
      return `<div class="item" style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <div><div><b>${esc(am.name)}</b> <span class="badge">Lv ${lv}／${am.prices.length}</span></div><div class="sub">${esc(am.desc)}（いま ${k === 'def' ? '−' : '+'}${Math.round(am.per * lv * 100)}%）</div></div>
        <button class="btn small" data-act="buyTowerAmulet" data-id="${k}" ${!max && (tw.coins || 0) >= am.prices[lv] ? '' : 'disabled'}>${max ? '最大' : '🪙 ' + am.prices[lv]}</button>
      </div>`; }).join('')}</div>
    ${p.ending ? `<p class="slot-t">鍛錬（常時有効・このキャラの分）</p>
    <div style="display:grid;gap:8px;margin-bottom:12px">${['hp', 'atk', 'def'].map(k => { const lv = trainLv(p, k), max = lv >= TRAIN_CFG.maxLv, now = Math.round(TRAIN_CFG.max[k] * lv / TRAIN_CFG.maxLv * 1000) / 10, nx = Math.round(TRAIN_CFG.max[k] * (lv + 1) / TRAIN_CFG.maxLv * 1000) / 10;
      return `<div class="item" style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <div><div><b>${esc(TRAIN_CFG.names[k])}の鍛錬</b> <span class="badge">Lv ${lv}／${TRAIN_CFG.maxLv}</span></div><div class="sub">${k === 'hp' ? '最大HP' : k === 'atk' ? '攻撃力' : '防御力'} +${now}%${max ? '（最大）' : ` → +${nx}%`}</div></div>
        <button class="btn small" data-act="buyTrain" data-id="${k}" ${!max && (tw.coins || 0) >= TRAIN_CFG.prices[lv] ? '' : 'disabled'}>${max ? '最大' : '🪙 ' + fmt(TRAIN_CFG.prices[lv])}</button>
      </div>`; }).join('')}</div>
    <p class="slot-t">レベル上限の解放（このキャラの分）</p>
    <div style="display:grid;gap:8px;margin-bottom:12px">${(() => { const n = lvBreakN(p), st = LV_BREAK.steps[n], cap = lvCapOf(p);
      return `<div class="item" style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <div><div><b>上限解放</b> <span class="badge">いまの上限 Lv${cap}／${LV_CAP + 10 * LV_BREAK.steps.length}</span></div><div class="sub">${st ? `Lv${cap}に到達すると、上限が Lv${st.cap} になる（いまLv${p.lv}）` : 'これ以上は解放できません'}</div></div>
        <button class="btn small" data-act="buyLvBreak" ${st && p.lv >= cap && (tw.coins || 0) >= st.price ? '' : 'disabled'}>${st ? '🪙 ' + fmt(st.price) : '最大'}</button>
      </div>`; })()}</div>` : ''}
    <p class="slot-t">称号（ステータス画面に表示）</p>
    <div style="display:grid;gap:6px;max-height:36vh;overflow:auto;margin-bottom:10px">${TOWER_TITLES.map(t => {
      const owned = (tw.titles || []).includes(t.id);
      const eq = tw.title === t.id;
      return `<div class="item" style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <div><div><b>${esc(t.name)}</b>${eq ? ' <span class="badge rec">装備中</span>' : ''}</div><div class="sub">${esc(t.desc)}</div></div>
        ${owned
          ? `<button class="btn small ${eq ? 'primary' : ''}" data-act="equipTowerTitle" data-id="${t.id}">${eq ? '外す' : '装備'}</button>`
          : (t.price
            ? `<button class="btn small" data-act="buyTowerTitle" data-id="${t.id}" ${(tw.coins || 0) >= t.price ? '' : 'disabled'}>🪙 ${t.price}</button>`
            : `<span class="sub">🔒 ${t.floor}F</span>`)}
      </div>`;
    }).join('')}</div>
    <div class="act"><button class="btn primary" data-act="closeTowerModal">閉じる</button></div>`;
  $('#modal').hidden = false; G.modalOpen = true;
}

function renderRankingModal(res) {
  const p = G.p, best = (p && p.tower && p.tower.best) || 0;
  const upd = res && res.data && res.data.updated ? res.data.updated : '準備中';
  const sheet = $('#m-sheet');
  sheet.innerHTML = '';
  const h2 = document.createElement('h2');
  h2.className = 'win'; h2.id = 'm-title';
  h2.textContent = `天蓋の塔 ランキング（更新: ${upd}）`;
  sheet.appendChild(h2);

  if (res && res.offline) {
    const note = document.createElement('p');
    note.className = 'sub'; note.style.margin = '0';
    note.textContent = res.ok ? 'オフライン（前回取得分を表示）' : 'ランキングを取得できません';
    sheet.appendChild(note);
  }

  const entries = (res && res.data && res.data.entries) || [];
  const pos = calcRankPosition(best, entries);
  const myP = document.createElement('p');
  myP.className = 'sub'; myP.style.margin = '0';
  myP.textContent = `あなたの最高到達階: ${best}階（ランキング換算: ${pos.text}）`;
  sheet.appendChild(myP);

  const wrap = document.createElement('div');
  wrap.className = 'rk-wrap';
  if (!entries.length) {
    const emp = document.createElement('p');
    emp.className = 'empty'; emp.style.margin = '12px';
    emp.textContent = res && !res.ok ? 'ランキングを取得できません。' : '掲載されている記録はまだありません。';
    wrap.appendChild(emp);
  } else {
    const tbl = document.createElement('table');
    tbl.className = 'rk-table';
    const thead = document.createElement('thead');
    thead.innerHTML = '<tr><th style="width:54px;text-align:center">順位</th><th>ニックネーム</th><th style="width:76px;text-align:right">到達階</th></tr>';
    tbl.appendChild(thead);
    const tbody = document.createElement('tbody');
    entries.forEach((e, idx) => {
      const rank = idx + 1;
      const tr = document.createElement('tr');
      if (rank <= 3) tr.className = `rk-${rank}`;
      const tdPos = document.createElement('td');
      tdPos.className = 'rk-pos';
      tdPos.textContent = rank === 1 ? '🥇 1' : rank === 2 ? '🥈 2' : rank === 3 ? '🥉 3' : String(rank);
      const tdName = document.createElement('td');
      tdName.textContent = e.name;
      const tdFl = document.createElement('td');
      tdFl.className = 'rk-fl';
      tdFl.textContent = `${e.floor}F`;
      tr.append(tdPos, tdName, tdFl);
      tbody.appendChild(tr);
    });
    tbl.appendChild(tbody);
    wrap.appendChild(tbl);
  }
  sheet.appendChild(wrap);

  const box = document.createElement('div');
  box.className = 'rk-box';
  box.id = 'rk-submit-box';
  const tw = (p && p.tower) || {};
  const st = document.createElement('p');
  st.className = 'sub'; st.style.margin = '0';
  st.textContent = `設定: ${tw.rankOptIn ? '送信する' : '送信しない'} / 名前: ${tw.nick || '未設定'} / 送信済最高: ${tw.sentBest ? tw.sentBest + 'F' : 'なし'}`;
  box.appendChild(st);
  if (!isRankingSubmitConfigured()) {
    const msg = document.createElement('p');
    msg.className = 'sub'; msg.style.margin = '0';
    msg.textContent = 'ランキング送信は準備中です';
    box.appendChild(msg);
  } else {
    const row1 = document.createElement('div');
    row1.className = 'rk-row';
    const inp = document.createElement('input');
    inp.type = 'text'; inp.id = 'rk-nick'; inp.className = 'rk-in';
    inp.maxLength = 20; inp.placeholder = 'ニックネーム（1〜12文字）';
    inp.value = tw.nick || '';
    const btnSave = document.createElement('button');
    btnSave.className = 'btn primary small'; btnSave.dataset.act = 'saveRankOptIn';
    btnSave.textContent = '保存して有効にする';
    row1.append(inp, btnSave);
    box.appendChild(row1);

    const lbl = document.createElement('label');
    lbl.className = 'rk-chk';
    const chk = document.createElement('input');
    chk.type = 'checkbox'; chk.id = 'rk-agree'; chk.checked = !!tw.rankOptIn;
    const span = document.createElement('span');
    span.textContent = 'ニックネームと最高到達階が、ランキング用に送信されます（個人情報は送信しません）。送信した内容は運営者の確認後にランキングへ掲載されます。';
    lbl.append(chk, span);
    box.appendChild(lbl);

    const row2 = document.createElement('div');
    row2.className = 'rk-row';
    const canManual = !!(tw.rankOptIn && tw.nick && towerBestAll(G.p) >= 1 && towerBestAll(G.p) > (tw.sentBest || 0));
    const btnSend = document.createElement('button');
    btnSend.className = 'btn small'; btnSend.dataset.act = 'manualRankSubmit';
    btnSend.textContent = '今の最高記録を送信';
    if (!canManual) btnSend.disabled = true;
    const btnClear = document.createElement('button');
    btnClear.className = 'btn small'; btnClear.dataset.act = 'clearRankOptIn';
    btnClear.textContent = '設定を解除';
    row2.append(btnSend, btnClear);
    box.appendChild(row2);

    const fmsg = document.createElement('p');
    fmsg.id = 'rk-form-msg'; fmsg.className = 'sub'; fmsg.style.margin = '0';
    fmsg.textContent = G.rankMsg || '';
    box.appendChild(fmsg);
  }
  sheet.appendChild(box);

  const act = document.createElement('div');
  act.className = 'act';
  act.style.gridTemplateColumns = '1fr';
  const btnClose = document.createElement('button');
  btnClose.className = 'btn primary';
  btnClose.dataset.act = 'closeTowerModal';
  btnClose.textContent = '閉じる';
  act.appendChild(btnClose);
  sheet.appendChild(act);
}

function openRankingModal() {
  const sheet = $('#m-sheet');
  sheet.innerHTML = '<h2 class="win" id="m-title">天蓋の塔 ランキング</h2><p class="sub" style="margin:0">読み込み中…</p><div class="act" style="grid-template-columns:1fr"><button class="btn primary" data-act="closeTowerModal">閉じる</button></div>';
  $('#modal').hidden = false; G.modalOpen = true;
  fetchRanking().then(res => { if (G.modalOpen) renderRankingModal(res); });
}

// 実績達成：画面中央に称号バナー（戦闘力の残像と同系の光の帯）。演出OFF・reduced-motionでは従来のトースト
function achBanner(a, tail, tObj) {
  const msg = `🏆 実績解除「${a.name}」 ${tail}${tObj ? ` 称号「${tObj.name}」` : ''}`;
  if (G.headless || !isFxEnabled() || isReducedMotion() || typeof document === 'undefined') { toast(msg); return; }
  document.querySelectorAll('.ach-banner').forEach(n => n.remove());
  const b = document.createElement('div'); b.className = 'ach-banner'; b.setAttribute('role', 'status');
  b.innerHTML = `<b>🏆 実績解除</b><span>${esc(a.name)}</span><small>${esc(tail)}${tObj ? ' ／ 称号「' + esc(tObj.name) + '」' : ''}</small>`;
  document.body.appendChild(b); setTimeout(() => b.remove(), 2600);
}
function dexBar(done, total, label) {
  const pct = total ? Math.round(done / total * 100) : 0;
  return `<div class="dex-prog"><div class="dex-bar"><i style="width:${pct}%"></i></div><span>${label ? esc(label) + ' ' : ''}${done}/${total}（${pct}%）</span></div>`;
}
function openDexModal(tab = 'enemies') {
  G.dexTab = tab === 'items' ? 'items' : tab === 'ach' ? 'ach' : tab === 'cg' ? 'cg' : tab === 'npc' ? 'npc' : tab === 'chr' ? 'chr' : 'enemies';
  const p = G.p, dex = (p && p.dex) || { enemies: {}, items: {}, rewards: {} };
  const enMap = dex.enemies || {}, itMap = dex.items || {}, achMap = (p && p.ach) || {};
  const groups = dexEnemyGroups();
  const allEnemies = groups.flatMap(g => g.list);
  const seenTotal = allEnemies.filter(e => enMap[e.id] && enMap[e.id].seen).length;
  const achTotal = ACHIEVEMENTS.filter(a => achMap[a.id]).length;
  const itemKeys = [];
  for (const sl of ['weapon', 'armor']) {
    for (const st of DEX_STARS) itemKeys.push({ key: `${sl}_${st}`, slot: sl, star: st, mythic: false, hkey: String(st) });
    for (const st of DEX_MYTHICS) itemKeys.push({ key: `${sl}_m${st}`, slot: sl, star: st, mythic: true, hkey: `m${st}` });
  }
  const gotTotal = itemKeys.filter(x => itMap[x.key]).length;
  const cgSeenCount = CG_LIST.filter(c => c.seen(p)).length;
  const npcMetMap = (dex && dex.npcs) || {}, npcMetCount = NPC_ORDER.filter(id => npcMetMap[id]).length;
  const fl = G.dexFilter === 'todo' || G.dexFilter === 'done' ? G.dexFilter : 'all';
  const keep = got => fl === 'all' || (fl === 'done' ? got : !got);
  const fresh = (p && p.dexNew) || { e: {}, i: {}, a: {} };
  const NEW = '<span class="dex-new">NEW</span>';
  const allTotal = allEnemies.length + itemKeys.length + ACHIEVEMENTS.length, allDone = seenTotal + gotTotal + achTotal;
  const filterBar = `<div class="dex-filter" role="group" aria-label="絞り込み">${[['all', 'すべて'], ['todo', '未達成のみ'], ['done', '達成済みのみ']].map(([v, l]) => `<button class="btn small ${fl === v ? 'on' : ''}" data-act="dexFilter" data-v="${v}" aria-pressed="${fl === v}">${l}</button>`).join('')}</div>`;

  const rewardBtn = (key, ready, label) => {
    const claimed = !!(dex.rewards && dex.rewards[key]);
    if (claimed) return `<span class="badge rec">✓ 受取済</span>`;
    if (!ready) return `<span class="sub">${esc(label)}</span>`;
    if (!p.ending) return `<span class="sub">🔒 本編クリアで受け取り可能</span>`;
    return `<button class="btn small primary" data-act="claimDex" data-key="${key}">🎁 受け取る（${esc(label)}）</button>`;
  };

  let body = '';
  if (G.dexTab === 'enemies') {
    const allEnReady = seenTotal === allEnemies.length;
    body = `<div class="dex-gh"><span class="sub">発見 <b>${seenTotal} / ${allEnemies.length}</b></span>${rewardBtn('all_enemies', allEnReady, '🪙100＋称号「図鑑博士」')}</div>
      ${dexBar(seenTotal, allEnemies.length, '敵図鑑')}${allEnReady ? '' : `<p class="sub" style="margin:2px 0 6px">あと${allEnemies.length - seenTotal}種で全種コンプ（図鑑博士）</p>`}${filterBar}
      <div class="dex-scroll">${groups.map(g => {
        const gSeen = g.list.filter(e => enMap[e.id] && enMap[e.id].seen).length;
        const reqList = g.id === 'O' ? g.list.slice(0, 6) : g.list;
        const gReady = reqList.every(e => enMap[e.id] && enMap[e.id].seen);
        return `<div class="dex-grp">
          <div class="dex-gh"><b>${esc(g.title)}</b><span class="sub">発見 ${gSeen}/${g.list.length}</span>${rewardBtn('grp_' + g.id, gReady, `🪙${g.rewardCoins}`)}</div>
          <div class="dex-grid">${g.list.filter(e => keep(!!(enMap[e.id] && enMap[e.id].seen))).map(e => {
            const rec = enMap[e.id], seen = !!(rec && rec.seen);
            return `<div class="dex-card${seen ? ' dex-tap' : ''}"${seen ? ` data-act="dexEnemy" data-id="${e.id}"` : ''}>${seen && fresh.e && fresh.e[e.id] ? NEW : ''}
              <div class="dex-spr${seen ? '' : ' dex-sil'}">${enemyArt(e, e.dId)}</div>
              <div class="dex-nm">${seen ? esc(e.name) : '？？？'}</div>
              <div class="dex-sub">${seen ? `撃破 ${rec.kills || 0}` : '未発見'}</div>
            </div>`;
          }).join('')}</div>
        </div>`;
      }).join('')}</div>`;
  } else if (G.dexTab === 'npc') {
    body = `<div class="dex-gh"><span class="sub">出会い <b>${npcMetCount} / ${NPC_ORDER.length}</b></span></div>
      ${dexBar(npcMetCount, NPC_ORDER.length, '住人')}
      <div class="dex-hint">初めて話した住人が解放されます。タップすると、立ち絵とプロフィールが見られます。</div>
      <div class="dex-scroll"><div class="npc-grid">${NPC_ORDER.map(id => { const n = NPCS[id], pr = NPC_PROFILE[id], ok = !!npcMetMap[id];
        return `<button class="npc-card${ok ? '' : ' lock'}" ${ok ? `data-act="npcView" data-id="${id}"` : 'disabled'} aria-label="${ok ? esc(n.name + ' ' + n.role) : '未解放の住人'}" style="--nc:${n.color}">
          <span class="npc-card-pt${ok ? '' : ' dex-sil'}"><img src="${NPC_PNG[id].normal}" alt="" draggable="false"></span>
          <b>${ok ? esc(n.name) : '？？？'}</b><small>${ok ? esc(n.role) : esc(pr.hint)}</small></button>`; }).join('')}</div></div>`;
  } else if (G.dexTab === 'chr') {
    body = dexCharBodyHtml(p);
  } else if (G.dexTab === 'cg') {
    const cats = [...new Set(CG_LIST.map(c => c.cat))];
    body = `<div class="dex-gh"><span class="sub">解放 <b>${cgSeenCount}${' / '}${CG_LIST.length}</b></span></div>
      ${dexBar(cgSeenCount, CG_LIST.length, 'CG')}
      <div class="dex-hint">解放したCGをタップすると大きく見られます。未解放のCGには、解放の条件が書いてあります。</div>
      <div class="dex-scroll">${finCutSectionHtml(p)}${cats.map(cat => `<div class="dex-grp"><div class="dex-gh"><b>${esc(cat)}</b></div>
        <div class="cg-grid">${CG_LIST.filter(c => c.cat === cat).map(c => { const ok = c.seen(p), src = ok ? c.src() : '', view = ok && src;
          return `<button class="cg-card${ok ? '' : ' lock'}" ${view ? `data-act="cgView" data-id="${c.id}"` : 'disabled'} aria-label="${ok ? esc(c.title + ' ' + c.sub()) : '未解放'}">
            ${view ? `<img src="${src}" alt="" draggable="false">` : `<div class="cg-q">${ok ? '🖼️' : '？'}</div>`}
            <span class="cg-nm">${ok ? esc(c.sub()) + (src ? '' : '（準備中）') : '？？？'}</span>${ok ? '' : `<span class="cg-hint">${esc(c.hint || '')}</span>`}</button>`; }).join('')}</div></div>`).join('')}</div>`;
  } else if (G.dexTab === 'ach') {
    const pend = (!p.ending && p.pendingAchCoins > 0) ? ` <span class="sub">（保留コイン: 🪙${fmt(p.pendingAchCoins)}枚 / クリア後付与）</span>` : '';
    body = `<div class="dex-gh"><span class="sub">達成 <b>${achTotal} / ${ACHIEVEMENTS.length}</b>${pend}</span></div>
      ${dexBar(achTotal, ACHIEVEMENTS.length, '実績')}${filterBar}
      <div class="dex-scroll">${ACH_CATS.map(cat => {
        const list0 = ACHIEVEMENTS.filter(a => a.cat === cat);
        const done = list0.filter(a => achMap[a.id]).length;
        const list = list0.filter(a => keep(!!achMap[a.id]));
        if (!list.length) return '';
        return `<div class="dex-grp">
          <div class="dex-gh"><b>${esc(cat)}</b><span class="sub">${done}/${list0.length}</span></div>${dexBar(done, list0.length, '')}
          <div style="display:grid;gap:5px">${list.map(a => {
            const dt = achMap[a.id];
            const hid = !dt && a.hidden;
            const tObj = a.titleId && TOWER_TITLES.find(t => t.id === a.titleId);
            const rewTxt = [...achRewardParts(a), tObj ? `称号「${tObj.name}」` : ''].filter(Boolean).join(' ＋ ');
            const pgTxt = !dt && !hid && a.prog ? ` <span class="sub">(${esc(a.prog(p))})</span>` : '';
            return `<div class="item" style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <div style="min-width:0"><div><b>${dt ? '🏆 ' : '🔒 '}${hid ? '？？？' : esc(a.name)}</b>${dt && fresh.a && fresh.a[a.id] ? ' ' + NEW : ''}${pgTxt}</div>
                <div class="sub">${hid ? '隠し実績' : esc(a.desc)}</div></div>
              <div style="text-align:right;white-space:nowrap;font-size:11px">${dt ? `<div class="l-good">${esc(dt)}</div>` : ''}<div class="sub">${hid ? '？？？' : esc(rewTxt)}</div></div>
            </div>`;
          }).join('')}</div>
        </div>`;
      }).join('')}</div>`;
  } else {
    const renderSlotGrid = (sl, label, mythic) => {
      const stars = mythic ? DEX_MYTHICS : DEX_STARS;
      return `<div class="dex-grp"><div class="dex-gh"><b>${label}</b></div>
        <div class="dex-igrid">${stars.filter(st => keep(!!itMap[`${sl}_${mythic ? 'm' : ''}${st}`])).map(st => {
          const key = `${sl}_${mythic ? 'm' : ''}${st}`;
          const got = !!itMap[key];
          const fake = { slot: sl, star: st, rarity: mythic ? 4 : (st >= 8 ? 3 : 0) };
          const nm = itemName(fake);
          const lbl = `${mythic ? '神話 ' : ''}★${st} ${sl === 'weapon' ? '武器' : '防具'}`;
          return `<div class="dex-icard${mythic ? ' r4' : ''}" ${got ? `data-act="dexGear" data-slot="${sl}" data-star="${st}"` : `data-act="dexHint" data-hkey="${mythic ? 'm' + st : st}" data-label="${esc(lbl)}"`}>
            ${got && fresh.i && fresh.i[key] ? NEW : ''}<div class="${got ? '' : 'dex-sil'}">${itemIcon(fake)}</div>
            <div class="dex-nm">${got ? esc(nm) : `★${st} 未入手`}</div>
            <div class="dex-sub">${got ? `★${st}・タップで説明` : 'タップでヒント'}</div>
          </div>`;
        }).join('')}</div></div>`;
    };
    const allItReady = gotTotal === itemKeys.length, it90Ready = gotTotal >= Math.ceil(itemKeys.length * 0.9);
    body = `<div class="dex-gh"><span class="sub">入手 <b>${gotTotal} / ${itemKeys.length}</b></span>${rewardBtn('items_90', it90Ready, '🪙20＋守り札2（90%）')}${rewardBtn('all_items', allItReady, '🪙100＋称号「蒐集家」')}</div>
      ${dexBar(gotTotal, itemKeys.length, '装備図鑑')}${filterBar}
      <div class="dex-hint" id="dex-hint-box">未入手の装備をタップすると入手条件のヒントが、入手済みの装備をタップすると説明が表示されます。名前と説明は、いま選んでいるキャラ（${esc((CHAR_SKINS.find(x => x.id === (p && p.skin)) || {}).name || '勇者')}）のものです。</div>
      <div class="dex-scroll">
        ${renderSlotGrid('weapon', '武器（★1〜★9）', false)}
        ${renderSlotGrid('armor', '防具（★1〜★9）', false)}
        ${renderSlotGrid('weapon', '神話レア武器（★8〜★9）', true)}
        ${renderSlotGrid('armor', '神話レア防具（★8〜★9）', true)}
      </div>`;
  }

  { const fr = DEX_FRAMES.find(f => p && p.gacha && f.id === p.gacha.frame);
    G._dexFrame = fr ? `--dxb:${fr.bd};--dxg:${fr.glow};--dxbg:${fr.bg}` : ''; }
  $('#m-sheet').innerHTML = `<div class="dxf">
    <h2 class="win" id="m-title">📖 図鑑・実績</h2>
    ${dexBar(allDone, allTotal, '全体のコンプ率')}
    <div class="dex-tabs">
      <button class="btn small ${G.dexTab === 'enemies' ? 'primary' : ''}" data-act="dexTab" data-tab="enemies">敵図鑑（${seenTotal}/${allEnemies.length}）${Object.keys(fresh.e || {}).length && G.dexTab !== 'enemies' ? '<i class="st-dot"></i>' : ''}</button>
      <button class="btn small ${G.dexTab === 'items' ? 'primary' : ''}" data-act="dexTab" data-tab="items">装備図鑑（${gotTotal}/${itemKeys.length}）${Object.keys(fresh.i || {}).length && G.dexTab !== 'items' ? '<i class="st-dot"></i>' : ''}</button>
      <button class="btn small ${G.dexTab === 'npc' ? 'primary' : ''}" data-act="dexTab" data-tab="npc">住人（${npcMetCount}/${NPC_ORDER.length}）</button>
      <button class="btn small ${G.dexTab === 'chr' ? 'primary' : ''}" data-act="dexTab" data-tab="chr">キャラ</button>
      <button class="btn small ${G.dexTab === 'cg' ? 'primary' : ''}" data-act="dexTab" data-tab="cg">CG（${cgSeenCount}/${CG_LIST.length}）</button>
      <button class="btn small ${G.dexTab === 'ach' ? 'primary' : ''}" data-act="dexTab" data-tab="ach">実績（${achTotal}/${ACHIEVEMENTS.length}）${Object.keys(fresh.a || {}).length && G.dexTab !== 'ach' ? '<i class="st-dot"></i>' : ''}</button>
    </div>
    ${body}
    <div class="act" style="grid-template-columns:1fr"><button class="btn primary" data-act="closeTowerModal">閉じる</button></div></div>`;
  { const fr = DEX_FRAMES.find(f => p && p.gacha && f.id === p.gacha.frame), sh = $('#m-sheet'); sh.classList.toggle('dxon', !!fr); if (fr) { sh.style.setProperty('--dxb', fr.bd); sh.style.setProperty('--dxg', fr.glow); sh.style.setProperty('--dxbg', fr.bg); } }
  $('#modal').hidden = false; G.modalOpen = true;
  // 見た時点でNEWを消す（このタブ分）。ステータスのドットも更新
  if (p && p.dexNew) { const k = G.dexTab === 'enemies' ? 'e' : G.dexTab === 'items' ? 'i' : G.dexTab === 'cg' ? 'x' : G.dexTab === 'npc' ? 'n' : 'a'; if (Object.keys(p.dexNew[k] || {}).length) { p.dexNew[k] = {}; save(); if (G.view === 'status') renderStatus(); } }
}

// CGを大きく見る（タップで閉じる）
function openCgViewer(id) {
  const c = CG_LIST.find(x => x.id === id), p = G.p; if (!c || !c.seen(p)) return;
  const el = document.createElement('div'); el.id = 'cg-viewer'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', c.title + ' ' + c.sub());
  el.innerHTML = `<img src="${c.src()}" alt="" draggable="false"><div class="cg-cap"><b>${esc(c.title)}・${esc(c.sub())}</b>${c.line ? `<p>${esc(c.line()).replace(/\n/g, '<br>')}</p>` : ''}${c.story && STORY[c.story] ? `<button class="btn small" id="cg-story" type="button">📖 物語を見る</button>` : ''}<span class="sub">タップで閉じる</span></div>`;
  const close = () => { el.remove(); document.removeEventListener('keydown', onKey, true); };
  const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  el.addEventListener('click', close); document.addEventListener('keydown', onKey, true);
  const sb = el.querySelector('#cg-story'); if (sb) sb.addEventListener('click', ev => { ev.stopPropagation(); close(); closeModal(); setTimeout(() => playStory(c.story, { hero: c.hero }), 250); });   // 図鑑を閉じて、その場面を見返す（既読の記録は変えない）
  document.body.appendChild(el);
}

// 住人を大きく見る（立ち絵の表情切り替え・プロフィール・エンディング後の「もうひとつの話」）
function openNpcViewer(id) {
  const p = G.p, n = NPCS[id], pr = NPC_PROFILE[id];
  if (!p || !n || !pr || !((p.dex && p.dex.npcs) || {})[id]) return;
  const old = document.getElementById('npc-viewer'); if (old) old.remove();
  const el = document.createElement('div'); el.id = 'npc-viewer'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', n.name + ' ' + n.role);
  el.style.setProperty('--nc', n.color);
  const EX = [['normal', '通常'], ['joy', '喜び'], ['surprise', '驚き']];
  const sec = pr.secret, seenSc = storySeen(p, 'NPC_' + id), hintTxt = p.ending ? `🔒 エンディング後に、${pr.place}を訪ねてみよう` : '🔒 エンディングを見ると読めます';
  el.innerHTML = `<div class="npcv-in">
    <div class="npcv-pt"><img id="npcv-img" src="${NPC_PNG[id].normal}" alt="" draggable="false"></div>
    <div class="npcv-ex" role="group" aria-label="表情">${EX.map(([k, l]) => `<button class="btn small${k === 'normal' ? ' primary' : ''}" data-ex="${k}">${l}</button>`).join('')}</div>
    <div class="npcv-nm"><b>${esc(n.name)}</b><span class="npcv-role">${esc(n.role)}</span></div>
    <div class="npcv-box"><h4>いる場所</h4><p>${esc(pr.place)}</p></div>
    <div class="npcv-box"><h4>プロフィール</h4><p>${esc(pr.profile)}</p></div>
    <div class="npcv-box"><h4>口ぐせ</h4>${pr.quote.map(q => `<p>「${esc(q)}」</p>`).join('')}</div>
    <div class="npcv-box secret${seenSc ? '' : ' lock'}"><h4>もうひとつの話${seenSc ? '：' + esc(sec.title) : ''}</h4>${seenSc ? `<p>${esc(sec.text)}</p><button class="btn small" data-replay="1">▶ もう一度見る</button>` : `<p>${hintTxt}</p>`}</div>
    <button class="btn primary npcv-close" data-close="1">閉じる</button>
  </div>`;
  const close = () => { el.remove(); document.removeEventListener('keydown', onKey, true); };
  const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  el.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('button');
    if (b && b.dataset.ex) { ev.stopPropagation(); el.querySelector('#npcv-img').src = NPC_PNG[id][b.dataset.ex] || NPC_PNG[id].normal; el.querySelectorAll('.npcv-ex .btn').forEach(x => x.classList.toggle('primary', x === b)); return; }
    if (b && b.dataset.replay) { ev.stopPropagation(); close(); closeModal(); setTimeout(() => playStory('NPC_' + id), 250); return; }
    if ((b && b.dataset.close) || ev.target === el) close();
  });
  document.addEventListener('keydown', onKey, true);
  document.body.appendChild(el);
}

function openUnlockNoticeModal() {
  const rows = [
    { name: '🏰 天蓋の塔（無限回廊）', desc: '階層は無限。10階ごとの祝福と回廊コイン交換所でさらなる高みへ！', to: 'tower' },
    { name: '🕳️ 深淵ダンジョン', desc: '全15ダンジョンの極級クリアで解放。累積する呪いと★9神話ドロップに挑もう。', to: 'abyss' },
    { name: '✨ 極意（共通パッシブ）', desc: '全キャラ共通のパッシブ強化10種が解放されました。', to: 'status', tab: 'mastery' },
    { name: '⚔️ 進化枠 第3段階', desc: '各進化スキル枠の上限が30SPに拡張され、究極スキルを習得できます。', to: 'status', tab: 'skill' },
    { name: '📖 図鑑・🏆 実績・称号', desc: '魔物・装備の記録や実績達成で回廊コインと称号を獲得できます。', to: 'dex' }
  ];
  $('#m-sheet').innerHTML = `
    <h2 class="win" id="m-title">🎉 クリア後の新要素が解放！</h2>
    <p class="sub" style="margin:0">虚空の神殿・極級の踏破により、以下のエンドコンテンツが解放されました。</p>
    <div style="display:grid;gap:6px">${rows.map(r => `
      <div class="item" style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <div style="min-width:0"><div><b>${esc(r.name)}</b></div><div class="sub">${esc(r.desc)}</div></div>
        <button class="btn small primary" data-act="jumpNotice" data-to="${r.to}"${r.tab ? ` data-tab="${r.tab}"` : ''}>見る</button>
      </div>`).join('')}</div>
    <div class="act" style="grid-template-columns:1fr"><button class="btn primary" data-act="mTown">街へ戻る</button></div>`;
  $('#modal').hidden = false; G.modalOpen = true;
}

const dsign = n => (n > 0 ? '+' : n < 0 ? '−' : '±') + fmt(Math.abs(n));
// 戦利品を「現在（自動装備された場合は出撃前）」の装備と比較する。強い▲／弱い▼／同等＝
function dropCompareHtml(it, snap) {
  const p = G.p, isW = it.slot === 'weapon', label = isW ? '攻撃力' : '防御力';
  const equipped = !!(p[it.slot] && p[it.slot].id === it.id);
  const ref = equipped ? (snap && snap[it.slot]) : gearSnap(p[it.slot]);
  const g1 = gearPower(it), s1 = gearScore(it), g0 = ref ? ref.pw : 0, s0 = ref ? ref.score : 0;
  const diff = g1 - g0, pct = g0 > 0 ? Math.round(diff / g0 * 100) : null;
  const k = s1 > s0 ? 'up' : s1 < s0 ? 'down' : 'same';
  const verdict = k === 'up' ? '▲ 強い' : k === 'down' ? '▼ 弱い' : '＝ 同等';
  return `<div class="cmp ${k}">
    <div class="cmp-r"><span class="cmp-l">${equipped ? '出撃前' : '現在'}</span><span class="cmp-n">${ref ? esc(ref.name) : 'なし'}</span><b>${label} +${fmt(g0)}</b></div>
    <div class="cmp-r"><span class="cmp-l">これ</span><span class="cmp-n">${esc(itemName(it))}</span><b>${label} +${fmt(g1)}</b></div>
    <div class="cmp-v">${verdict}　${dsign(diff)}${pct != null ? `（${pct >= 0 ? '+' : '−'}${Math.abs(pct)}%）` : ''}${equipped ? '　✔ 装備中' : ''}</div></div>`;
}
function dropCardHtml(it, snap) {
  const p = G.p, isW = it.slot === 'weapon', nm = it.slot === 'acc' ? 'アクセサリー' : isW ? '武器' : '防具';
  if (it.slot === 'acc') {
    const eqd = accList(p).includes(it), inB = p.bag.some(x => x.id === it.id);
    if (!eqd && !inB) return `<div class="drop-sold">${itemCard(it, { sell: false, showRec: false })}<div class="ds-tag">💰 自動売却済み（+${fmt(it.soldFor || 0)}G）<small>今のアクセサリーより強くなかったため</small></div></div>`;
    if (eqd) return itemCard(it, { sell: true, showRec: false }).replace(/<\/div>\s*$/, '<div class="cmp up"><div class="cmp-v">✔ 装備中</div></div></div>');
    return `<div class="swap-card">${itemCard(it, { sell: true, showRec: false })}${accCmpHtml(it)}<div class="it-act">${accEquipBtns(it, 'm')}</div></div>`;
  }
  if (it.soldFor != null && !p.bag.some(x => x.id === it.id) && !(p[it.slot] && p[it.slot].id === it.id)) {
    // 自動売却された装備（今の装備より弱いものだけが対象）。切り替えはできない
    return `<div class="drop-sold">${itemCard(it, { sell: false, showRec: false })}<div class="ds-tag">💰 自動売却済み（+${fmt(it.soldFor)}G）<small>今の${nm}より強くなかったため</small></div></div>`;
  }
  const inBag = p.bag.some(x => x.id === it.id);
  const eq = p[it.slot] && p[it.slot].id === it.id;
  if (!eq && inBag) {
    // まだ装備していない：装備タブと同じ「今→後」の比較と、すぐ押せる切り替えボタン
    return `<div class="swap-card">${itemCard(it, { sell: true, showRec: false, statDelta: swapStatDelta(it) })}${swapCmpHtml(it)}<div class="it-act"><button class="btn small primary" data-act="mEquip" data-id="${it.id}">この${nm}に切り替える</button></div></div>`;
  }
  // 装備済み（自動装備ONなど）：出撃前との比較と、元の装備に戻すボタン
  const prev = snap && snap[it.slot], back = eq && prev && p.bag.find(x => x.id === prev.id);
  const btn = back ? `<div class="it-act"><button class="btn small" data-act="mEquip" data-id="${back.id}">元の${nm}（${esc(prev.name)}）に戻す</button></div>` : '';
  return itemCard(it, { sell: true, showRec: false }).replace(/<\/div>\s*$/, dropCompareHtml(it, snap) + btn + '</div>');
}
function dropsHtml(l) {
  const snap = l.snap, p = G.p;
  if (l.items && l.items.length) { const hb = hintBox('drop', '拾った装備は、カードの「装備する」で切り替えられます。戦闘力の増減を見て選びましょう。'); if (hb) return hb + dropsHtml2(l); }
  return dropsHtml2(l);
}
function dropsHtml2(l) {
  const snap = l.snap, p = G.p;
  const rank = it => { const eq = p[it.slot] && p[it.slot].id === it.id; const ref = eq ? (snap && snap[it.slot]) : gearSnap(p[it.slot]); return gearScore(it) - (ref ? ref.score : 0); };
  const items = [...l.items].sort((a, b) => rank(b) - rank(a) || b.rarity - a.rarity || b.star - a.star);
  return items.length ? `<div class="drops">${items.map(it => dropCardHtml(it, snap)).join('')}</div>` : '<p class="empty">装備は手に入らなかった。</p>';
}
// 出撃前→現在の「強くなった」表示（Lv・各ステータス・戦力・装備）
function growthHtml(l) {
  const a = l.snap, b = l.after && statSnap(G.p); // 結果画面で装備を切り替えたら、上の「戦闘力 A → B」も追従する
  if (!a || !b) return '';
  const dPow = b.power - a.power;
  const rows = [['Lv', a.lv, b.lv], ['攻撃力', a.atk, b.atk], ['防御力', a.def, b.def], ['最大HP', a.hp, b.hp], ['最大MP', a.mp, b.mp]];
  const gear = (slot, label) => {
    const x = a[slot], y = b[slot];
    if (!x && !y) return '';
    const same = x && y && x.id === y.id;
    return `<div class="gr-gear"><span class="gr-gl">${label}</span>${same ? `<span class="gr-gn">${esc(y.name)}　+${fmt(y.pw)}<small>（変更なし）</small></span>` : `<span class="gr-gn">${x ? esc(x.name) + ' +' + fmt(x.pw) : 'なし'} → <b>${y ? esc(y.name) + ' +' + fmt(y.pw) : 'なし'}</b><span class="gr-d ${(y ? y.pw : 0) >= (x ? x.pw : 0) ? 'up' : 'down'}">${dsign((y ? y.pw : 0) - (x ? x.pw : 0))}</span></span>`}</div>`;
  };
  return `<div class="growth ${dPow > 0 ? 'is-up' : ''}">
    <div class="gr-head"><span>戦闘力</span><b>${fmt(a.power)} → ${fmt(b.power)}</b><span class="gr-d ${dPow > 0 ? 'up' : dPow < 0 ? 'down' : 'same'}">${dPow > 0 ? '▲ ' : dPow < 0 ? '▼ ' : ''}${dsign(dPow)}</span></div>
    <div class="gr-grid">${rows.map(([n, x, y]) => `<div class="gr-c ${y > x ? 'up' : ''}"><small>${n}</small><span>${fmt(x)}${y !== x ? ` → <b>${fmt(y)}</b>` : ''}</span>${y !== x ? `<em>${dsign(y - x)}</em>` : ''}</div>`).join('')}</div>
    ${gear('weapon', '武器')}${gear('armor', '防具')}
    ${dPow <= 0 ? '<p class="sub" style="margin:6px 0 0">戦闘力の変化なし。装備の更新やSPの割り振りで強化しよう。</p>' : ''}
  </div>`;
}
function openModal() {
  const l = G.last; if (!l) return;
  const p = G.p;
  if (l.tower) {
    const tw = l.tower;
    const bs = tw.blessings.map(id => TOWER_BLESSINGS.find(x => x.id === id)).filter(Boolean);
    const items = [...l.items].sort((a, b) => b.rarity - a.rarity || b.star - a.star);
    $('#m-sheet').innerHTML = `
      <h2 class="${l.result === 'defeat' ? 'lose' : 'win'}" id="m-title">天蓋の塔 探索終了</h2>
      <p class="sub" style="margin:0">到達階：<b>${tw.reached}F</b>${tw.isNewBest ? ' <span class="badge rec">自己ベスト更新！</span>' : ''}　撃破 ${l.kills}体</p>
      <p class="sub" id="rk-res-status" style="margin:0"></p>
      <div class="res">
        <div><small>獲得コイン</small><b>🪙 +${fmt(tw.coins)}枚</b></div>
        <div><small>獲得Gold</small><b>+${fmt(l.gold)}G</b>${l.lost ? `<span class="neg">敗北半減（−${fmt(l.lost)}G）</span>` : ''}</div>
        <div><small>レベル</small><b>${l.lvTo > l.lvFrom ? `Lv${l.lvFrom} → Lv${l.lvTo}` : `Lv${l.lvTo}`}</b></div>
        <div><small>取得した祝福</small><b>${bs.length}個</b></div>
      </div>
      ${tw.newTitles.length ? `<p class="l-good" style="margin:6px 0">称号獲得：${tw.newTitles.map(esc).join(' / ')}</p>` : ''}
      ${bs.length ? `<div style="margin:6px 0"><p class="slot-t">取得した祝福</p><div style="display:flex;flex-wrap:wrap;gap:4px">${bs.map(b => `<span class="badge">${esc(b.name)}</span>`).join('')}</div></div>` : ''}
      ${growthHtml(l)}
      <div><p class="slot-t">獲得した装備（${items.length}個）</p>
        ${dropsHtml(l)}</div>
      <div class="act"><button class="btn primary" data-act="mRetry" id="m-retry">再挑戦</button><button class="btn" data-act="mTown">街へ戻る</button></div>`;
    $('#modal').hidden = false; G.modalOpen = true;
    setTimeout(() => { const b = $('#m-retry'); if (b) b.focus(); }, 0);
    return;
  }
  if (l.ending) {
    $('#m-sheet').innerHTML = `
      <h2 class="win" id="m-title">ゲームクリア！</h2>
      <p style="margin:8px 0;line-height:1.6">終焉神ニヒルを倒した！ 世界は救われた！<br>しかし旅はまだ続く——エンドコンテンツは準備中。</p>
      <div class="res">
        <div><small>総ラン数</small><b>${fmt(p.stats.runs)}回</b></div>
        <div><small>総撃破数</small><b>${fmt(p.stats.kills)}体</b></div>
        <div><small>到達レベル</small><b>Lv${p.lv}</b></div>
        <div><small>獲得Gold</small><b>+${fmt(l.gold)}G</b></div>
      </div>
      <div class="act"><button class="btn primary" data-act="mTown" id="m-retry">続ける</button></div>`;
    $('#modal').hidden = false; G.modalOpen = true;
    setTimeout(() => { const b = $('#m-retry'); if (b) b.focus(); }, 0);
    return;
  }
  if (l.part1End) {
    $('#m-sheet').innerHTML = `
      <h2 class="win" id="m-title">前編 完</h2>
      <p style="margin:8px 0;line-height:1.6">魔王ガルゼを倒した！<br>しかし真の黒幕との戦いはまだ続く——後編へ進む！</p>
      <div class="res">
        <div><small>総ラン数</small><b>${fmt(p.stats.runs)}回</b></div>
        <div><small>総撃破数</small><b>${fmt(p.stats.kills)}体</b></div>
        <div><small>到達レベル</small><b>Lv${p.lv}</b></div>
        <div><small>獲得Gold</small><b>+${fmt(l.gold)}G</b></div>
      </div>
      <div class="act"><button class="btn primary" data-act="mTown" id="m-retry">続ける</button></div>`;
    $('#modal').hidden = false; G.modalOpen = true;
    setTimeout(() => { const b = $('#m-retry'); if (b) b.focus(); }, 0);
    return;
  }
  const title = l.result === 'clear' ? 'ダンジョン踏破！' : l.result === 'defeat' ? '力尽きた…' : '撤退した';
  const cls = l.result === 'clear' ? 'win' : l.result === 'defeat' ? 'lose' : '';
  const items = [...l.items].sort((a, b) => b.rarity - a.rarity || b.star - a.star);
  $('#m-sheet').innerHTML = `
    <h2 class="${cls}" id="m-title">${title}</h2>
    <p class="sub" style="margin:0">${l.daily ? `鐘の試練「${esc(l.daily.theme.name)}」` : l.abyss ? `深淵（難度${l.abyss.lv}）` : `ダンジョン${l.d.id}「${esc(l.d.name)}」（${l.df.name}）`}　到達 ${l.floor} / ${l.floors}F　撃破 ${l.kills}体</p>
    ${l.abyss && l.abyss.mythicDrops && l.abyss.mythicDrops.length ? `<p class="l-r4" style="margin:6px 0;font-weight:700">★ 深淵の主から神話レア装備を獲得！（${l.abyss.mythicDrops.map(it => esc(itemName(it))).join(', ')}）</p>` : ''}
    ${l.cycle ? l.cycle.lines.map(t => `<p class="l-good" style="margin:4px 0">🔁 巡り${l.cycle.n}：${esc(t)}</p>`).join('') : ''}
    ${l.daily && l.daily.weekly ? (l.daily.weeklyLines || []).map(t => `<p class="l-good" style="margin:4px 0">📅 ${esc(t)}</p>`).join('') : ''}
    ${l.tower && l.tower.weeklyLines ? l.tower.weeklyLines.map(t => `<p class="l-good" style="margin:4px 0">📅 週間到達報酬 ${esc(t)}</p>`).join('') : ''}
    ${l.daily && !l.daily.weekly && l.result === 'clear' ? `<p class="l-good" style="margin:4px 0">💧 鐘のしずく +${l.daily.drops}個 獲得！${l.daily.sp ? `　SP +${l.daily.sp}` : ''}${l.daily.chest ? `　宝箱：${esc(itemName(l.daily.chest))}` : ''}</p>` : ''}
    ${l.abyss && l.abyss.coins ? `<p class="l-good" style="margin:4px 0">回廊コイン 🪙 +${l.abyss.coins}枚 獲得！</p>` : ''}
    <div class="res">
      <div><small>獲得Gold</small><b>+${fmt(l.gold)}G</b>${l.lost ? `<span class="neg">敗北で所持金が半減（−${fmt(l.lost)}G）</span>` : ''}${l.clearGold ? `<small>うち踏破ボーナス ${fmt(l.clearGold)}G</small>` : ''}</div>
      <div><small>獲得SP</small><b>+${l.sp}</b></div>
      <div><small>レベル</small><b>${l.lvTo > l.lvFrom ? `Lv${l.lvFrom} → Lv${l.lvTo}` : `Lv${l.lvTo}（変化なし）`}</b></div>
      <div><small>薬</small><b>${l.potions.hp + l.potions.mp ? `生命+${l.potions.hp} 魔力+${l.potions.mp}` : 'なし'}</b></div>
    </div>
    ${growthHtml(l)}
    <div><p class="slot-t">獲得した装備（${items.length}個）</p>
      ${dropsHtml(l)}</div>
    <div class="act"><button class="btn primary" data-act="mRetry" id="m-retry">再挑戦</button><button class="btn" data-act="mTown">街へ戻る</button></div>`;
  $('#modal').hidden = false; G.modalOpen = true;
  setTimeout(() => { const b = $('#m-retry'); if (b) b.focus(); }, 0);
}

/* ================= スキルプレビュー（取得前でも効果を試し見） ================= */
const _fxPv = { id: null, enemy: 'mob', loop: false, speed: 1, cleanupTimer: null, rageBurstTimer: null, tStart: null, tLoop: null, tAtk: null };
function fxPreviewTarget() {
  return { isDebug: true, arena: $('#fxp-arena'), layer: $('#fxp-layer'), fp: $('#fxp-player'), fe: $('#fxp-enemy'), nm: $('#fxp-ename'),
    timerHost: _fxPv, speed: 1, forceFx: true, buffTone: 'none' };
}
function fxPreviewStop() {
  clearTimeout(_fxPv.tStart); clearTimeout(_fxPv.tLoop); clearTimeout(_fxPv.tAtk);
  _fxPv.tStart = _fxPv.tLoop = _fxPv.tAtk = null;
  if ($('#fxp-arena')) clearAllBattleFx(fxPreviewTarget());
}
function renderFxPreviewArena() {
  const arena = $('#fxp-arena'), nm = $('#fxp-ename'), sprE = $('#fxp-spr-enemy'), sprP = $('#fxp-spr-player');
  if (!arena || !nm || !sprE || !sprP) return;
  const isBoss = _fxPv.enemy === 'boss', dId = 'A';   // ボスもダンジョンAのもの（終盤のボスはネタバレになるため）
  const dObj = dungeonOf(dId) || DUNGEONS[0];
  arena.style.setProperty('--a1', dObj.a1); arena.style.setProperty('--a2', dObj.a2);
  const base = isBoss ? dObj.boss : dObj.mobs[0];
  sprE.innerHTML = enemyArt({ id: base.id, fallbackId: base.id, name: base.name, shape: base.shape }, dId);
  sprP.innerHTML = getPlayerSVG();
  nm.textContent = base.name;
}
function fxPreviewPlay() {
  const id = _fxPv.id, s = SK[id];
  if (!s || !$('#fxp-arena')) return;
  clearTimeout(_fxPv.tLoop); clearTimeout(_fxPv.tAtk);
  const tg = fxPreviewTarget();
  // 攻撃スキルは攻撃絵に切り替える
  if (s.type === 'atk' && !G.headless) {
    const skin = CHAR_SKINS.find(x => x.id === ((G.p && G.p.skin) || 'ruby')), im = $('#fxp-spr-player img.sprite-img');
    const fr = skin && skinFrames(skin), hc = cosHair(G.p);
    if (fr && fr.atk && im && (!hc || hairCached(fr.atk, skin.id, hc))) {
      const a0 = hc ? hairSrc(fr.atk, skin.id, hc) : fr.atk, b0 = hc ? hairSrc(fr.img, skin.id, hc) : fr.img;
      im.src = a0;
      _fxPv.tAtk = setTimeout(() => { const i2 = $('#fxp-spr-player img.sprite-img'); if (i2) i2.src = b0; }, 520);
    }
  }
  playSkillFx(id, s.hits || 1, tg);
  if (_fxPv.loop) {
    const spec = getSkillFxSpec(id), dur = Math.min(1200, spec.durMs || 900);
    _fxPv.tLoop = setTimeout(() => { if ($('#fxp-arena') && _fxPv.loop) fxPreviewPlay(); }, dur + 1200);
  }
}
function renderFxPreviewCtrl() {
  const b = $('#fxp-ctrl'); if (!b) return;
  b.innerHTML = `<button class="btn primary" data-act="fxpReplay">▶ もう一度</button>
    <button class="btn ${_fxPv.loop ? 'on' : ''}" data-act="fxpLoop" aria-pressed="${!!_fxPv.loop}">🔁 くり返し：${_fxPv.loop ? 'ON' : 'OFF'}</button>
    <div class="fxp-enemy-row"><button class="btn ${_fxPv.enemy === 'mob' ? 'on' : ''}" data-act="fxpEnemy" data-v="mob">ザコ</button><button class="btn ${_fxPv.enemy === 'boss' ? 'on' : ''}" data-act="fxpEnemy" data-v="boss">ボス</button></div>`;
}
function openSkillPreviewModal(id) {
  const s = SK[id]; if (!s) return;
  fxPreviewStop();
  _fxPv.id = id; _fxPv.loop = true; _fxPv.enemy = 'mob';
  const p = G.p, learned = !!(p && p.skills && p.skills[id]);
  const kinds = { atk: '攻撃', buff: '強化', heal: '回復' };
  const rmNote = isReducedMotion() ? '<p class="sub" style="margin:4px 0 0;font-size:11px">※「視差効果を減らす」設定のため、簡易表示です。</p>' : '';
  $('#m-sheet').innerHTML = `
    <h2 class="win" id="m-title">🎬 スキルを見る：${esc(s.name)}</h2>
    <div class="arena fxd-arena" id="fxp-arena">
      <div class="fx-layer" id="fxp-layer" aria-hidden="true"></div>
      <div class="arena-row">
        <div class="fighter" id="fxp-player"><div class="spr" id="fxp-spr-player"></div><div class="fname">${esc((CHAR_SKINS.find(x => x.id === p.skin) || {}).name || '勇者')}</div></div>
        <div class="fighter" id="fxp-enemy"><div class="spr" id="fxp-spr-enemy"></div><div class="fname" id="fxp-ename">-</div></div>
      </div>
    </div>
    ${rmNote}
    <div class="fxp-info"><b>${esc(s.name)}</b> <span class="sub">${kinds[s.type] || ''}｜MP${skillMpCost(p, s)}｜CT${s.ct}T｜${learned ? '習得済み' : '未習得'}</span>
      <p class="sub" style="margin:2px 0 0">${esc(s.desc)}</p></div>
    <div class="fxp-ctrl" id="fxp-ctrl"></div>
    <p class="sub" style="margin:4px 0">※見るだけです。セーブ・戦闘には影響しません。</p>
    <div class="act" style="grid-template-columns:1fr"><button class="btn" data-act="closeTowerModal">閉じる</button></div>`;
  $('#modal').hidden = false; G.modalOpen = true;
  renderFxPreviewArena(); renderFxPreviewCtrl();
  _fxPv.tStart = setTimeout(fxPreviewPlay, 300);
}
function renderFxDebugArena() {
  if (!IS_DEV_BUILD) return;
  const arena = $('#fxd-arena'), fe = $('#fxd-enemy'), nm = $('#fxd-ename'), sprE = $('#fxd-spr-enemy'), sprP = $('#fxd-spr-player');
  if (!arena || !fe || !nm || !sprE || !sprP) return;
  const isBoss = _fxDbgState.enemy === 'boss';
  const dId = isBoss ? 'O' : 'A';
  const dObj = dungeonOf(dId) || DUNGEONS[0];
  arena.style.setProperty('--a1', dObj.a1);
  arena.style.setProperty('--a2', dObj.a2);
  const raged = !!_fxDbgState.raged;
  const baseEn = isBoss ? dObj.boss : dObj.mobs[0];
  const fakeEn = {
    id: (isBoss && raged && baseEn.rageId) ? baseEn.rageId : baseEn.id,
    fallbackId: baseEn.id,
    name: (isBoss && raged && baseEn.rageName) ? baseEn.rageName : baseEn.name,
    shape: baseEn.shape,
    raged,
    bossFilter: raged ? 'hue-rotate(140deg) saturate(1.6)' : ''
  };
  sprE.innerHTML = enemyArt(fakeEn, dId);
  { const sk = fxDbgPoseSkin(); sprP.innerHTML = sk ? fxDbgWithOutfit(sk, () => skinArt(sk)) : getPlayerSVG(); _fxDbgState.pose = 'idle'; }
  nm.textContent = fakeEn.name;
  arena.classList.toggle('rage-active', raged);
  fe.classList.toggle('rage-aura', raged);
  nm.classList.toggle('rage-name', raged);
  syncBuffAura(fxDebugTarget());
}
// ---- エフェクト確認：戦闘ポーズ（基本衣装の追加フレーム）を見る ----
const FXD_POSES = [['idle', '通常'], ['wind', '構え'], ['atk', '攻撃'], ['follow', '余韻'], ['hit', '被弾'], ['win', '勝利'], ['pinch', 'ピンチ']];
function fxDbgPoseSkin() { return CHAR_SKINS.find(x => x.id === (_fxDbgState.pchar || (G.p && G.p.skin) || 'ruby')) || CHAR_SKINS[0]; }
// エフェクト確認用: 選んだ衣装（_fxDbgState.pout: null=今着ている衣装 / 0=基本 / 3〜5=★の装い / 文字列=特別衣装）で一時的に描く。セーブは変えない
function fxDbgWithOutfit(sk, fn) {
  const o = _fxDbgState.pout; if (o === null || o === undefined || !G.p) return fn();
  const had = G.p.gacha, g = had || (G.p.gacha = {}), hadO = g.outfit, oo = g.outfit = Object.assign({}, hadO || {});
  oo[sk.id] = o;
  try { return fn(); } finally { if (had) { if (hadO === undefined) delete g.outfit; else g.outfit = hadO; } else delete G.p.gacha; }
}
// 衣装の選択肢: [値, 表示名, 立ち絵があるか]。着ていない衣装も試せる（持っているかは見ない）
function fxDbgOutfitList(sk) {
  const l = [[0, '基本']];
  [3, 4, 5].forEach(t => { if (sk.tiers && sk.tiers[t]) l.push([t, tierName(sk, t)]); });
  (typeof OUTFIT_SPECIAL !== 'undefined' ? OUTFIT_SPECIAL : []).forEach(x => { if (OUTFIT_IMG[x.key + '_' + sk.id]) l.push([x.key, x.name]); });
  return l;
}
// その衣装の追加フレームの数（5枚中）
function fxDbgFrameCount(sk, v) {
  const t = v === 0 ? (typeof CHAR_FRAMES !== 'undefined' && CHAR_FRAMES[sk.id]) : (typeof OUTFIT_FRAMES !== 'undefined' && OUTFIT_FRAMES[(typeof v === 'number' ? 't' + v : v) + '_' + sk.id]);
  return t ? ['wind', 'follow', 'hit', 'win', 'pinch'].filter(n => t[n]).length : 0;
}
function fxDbgPoseArt(sk, name) {
  return fxDbgWithOutfit(sk, () => {
    const fr = skinFrames(sk) || {};
    if (name === 'idle') return { src: fr.img, has: true };
    if (name === 'atk') return { src: fr.atk || fr.img, has: !!fr.atk };
    const s = extraFrame(sk, name);
    return { src: s || fr.img, has: !!s };
  });
}
function fxDbgPoseSet(name) {
  const sk = fxDbgPoseSkin(), im = $('#fxd-spr-player img.sprite-img') || $('#fxd-spr-player img'); if (!im) return;
  const a = fxDbgPoseArt(sk, name); if (a.src) im.src = a.src;
  _fxDbgState.pose = name;
  const lb = $('#fxd-pose-label'); if (lb) lb.textContent = `${sk.name}：${(FXD_POSES.find(x => x[0] === name) || [])[1] || ''}${a.has ? '' : '（この絵はまだ無いので、通常の絵のまま）'}`;
}
function fxDbgPoseStop() { (_fxDbgState.poseTimers || []).forEach(clearTimeout); _fxDbgState.poseTimers = []; }
function fxDbgPoseSeq() {
  fxDbgPoseStop();
  const steps = [['wind', 350], ['atk', 500], ['follow', 450], ['idle', 0]]; let t = 0;
  steps.forEach(([n, ms]) => { _fxDbgState.poseTimers.push(setTimeout(() => { if ($('#fxd-arena')) fxDbgPoseSet(n); }, t)); t += ms; });
}
function renderFxDebugControls() {
  if (!IS_DEV_BUILD) return;
  const box = $('#fxd-ctrl');
  if (!box) return;
  const spd = _fxDbgState.speed || 1;
  const raged = !!_fxDbgState.raged;
  const buff = _fxDbgState.buff || 'none';
  const en = _fxDbgState.enemy || 'mob';
  box.innerHTML = `
    <div class="fxd-row">
      <span class="fxd-lbl">速度</span>
      ${[1, 2, 4].map(v => `<button class="btn small ${spd === v ? 'on' : ''}" data-act="fxDbgSpeed" data-v="${v}">×${v}</button>`).join('')}
      <span class="fxd-lbl" style="margin-left:4px">敵</span>
      <button class="btn small ${en === 'mob' ? 'on' : ''}" data-act="fxDbgEnemy" data-v="mob">雑魚</button>
      <button class="btn small ${en === 'boss' ? 'on' : ''}" data-act="fxDbgEnemy" data-v="boss">ボス(O)</button>
    </div>
    <div class="fxd-row">
      <span class="fxd-lbl">激昂</span>
      <button class="btn small ${raged ? 'on' : ''}" data-act="fxDbgRageToggle">激昂表示：${raged ? 'ON' : 'OFF'}</button>
      <button class="btn small" data-act="fxDbgRageBurst">激昂の瞬間を再生</button>
      <button class="btn small danger" data-act="fxDbgStop">演出を止める</button>
    </div>
    <div class="fxd-row">
      <span class="fxd-lbl">バフ</span>
      ${[['none', 'なし'], ['atk', '攻撃'], ['def', '防御'], ['all', '全能力']].map(([k, lbl]) => `<button class="btn small ${buff === k ? 'on' : ''}" data-act="fxDbgBuff" data-v="${k}">${lbl}</button>`).join('')}
    </
    </div>
    <div class="fxd-row">
      <span class="fxd-lbl">キャラ</span>
      ${['stella', 'ruby', 'silia', 'chloe', 'dain', 'rio'].map(id => { const sk = CHAR_SKINS.find(x => x.id === id); const has = !!(typeof CHAR_FRAMES !== 'undefined' && CHAR_FRAMES[id]); return sk ? `<button class="btn small ${fxDbgPoseSkin().id === id ? 'on' : ''}" data-act="fxDbgPoseChar" data-id="${id}">${esc(sk.name)}${has ? '' : '△'}</button>` : ''; }).join('')}
    </div>
    <div class="fxd-row">
      <span class="fxd-lbl">衣装</span>
      <button class="btn small ${_fxDbgState.pout === null ? 'on' : ''}" data-act="fxDbgPoseOutfit" data-v="cur">今の衣装</button>
      ${fxDbgOutfitList(fxDbgPoseSkin()).map(([v, nm]) => `<button class="btn small ${_fxDbgState.pout === v ? 'on' : ''}" data-act="fxDbgPoseOutfit" data-v="${v}">${esc(nm)} ${fxDbgFrameCount(fxDbgPoseSkin(), v)}/5</button>`).join('')}
    </div>
    <div class="fxd-row">
      <span class="fxd-lbl">ポーズ</span>
      ${FXD_POSES.map(([k, lbl]) => `<button class="btn small ${_fxDbgState.pose === k ? 'on' : ''}" data-act="fxDbgPose" data-v="${k}">${lbl}</button>`).join('')}
      <button class="btn small" data-act="fxDbgPose" data-v="seq">▶ 構え→攻撃→余韻</button>
    </div>
    <p class="sub" id="fxd-pose-label" style="margin:2px 0 0;font-size:11px">衣装のボタンの数字は、追加ポーズの絵の数（5枚中）。着ていない衣装も試せます（セーブは変わりません）。△は追加ポーズがまだ無いキャラ。</p>`;
}
function openFxDebugModal() {
  if (!IS_DEV_BUILD) return;
  _fxDbgState.speed = 1;
  _fxDbgState.raged = false;
  _fxDbgState.buff = 'none';
  _fxDbgState.enemy = 'mob';
  const cats = [
    { key: 'slash', label: '⚔️ 斬撃（剣系）' },
    { key: 'magic', label: '✨ 魔法（攻撃魔法）' },
    { key: 'ult',   label: '💥 大技・奥義' },
    { key: 'heal',  label: '💚 回復' },
    { key: 'buff',  label: '🛡️ 強化（バフ）' }
  ];
  const groupsHtml = cats.map(c => {
    const ids = SK_ORDER.filter(id => SK[id] && getSkillFxSpec(id).cat === c.key);
    return `<div class="fxd-grp">
      <div class="fxd-gh">${esc(c.label)}（${ids.length}）</div>
      <div class="fxd-grid">${ids.map(id => `<button class="btn small" data-act="fxDbgSkill" data-id="${id}">${esc(SK[id].name)}</button>`).join('')}</div>
    </div>`;
  }).join('');
  const rmNote = isReducedMotion() ? '<p class="sub" id="fxd-rm-note" style="margin:2px 0 0;color:var(--accent);font-size:11px">※ OSの「視差効果を減らす（prefers-reduced-motion）」が有効なため、簡易フェード表示になります。</p>' : '';
  $('#m-sheet').innerHTML = `
    <div class="fxd-sticky" id="fxd-sticky">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
        <h2 id="m-title" style="font-size:17px">🎬 エフェクト確認</h2>
        <span class="sub" style="margin:0;font-size:11px">※セーブ・戦闘に影響しません</span>
      </div>
      <div class="arena fxd-arena" id="fxd-arena">
        <div class="fx-layer" id="fxd-layer" aria-hidden="true"></div>
        <div class="arena-row">
          <div class="fighter" id="fxd-player">
            <div class="spr" id="fxd-spr-player"></div>
            <div class="fname">勇者</div>
          </div>
          <div class="fighter" id="fxd-enemy">
            <div class="spr" id="fxd-spr-enemy"></div>
            <div class="fname" id="fxd-ename">-</div>
          </div>
        </div>
      </div>
      ${rmNote}
    </div>
    <div class="fxd-ctrl" id="fxd-ctrl"></div>
    <div style="display:grid;gap:8px" id="fxd-skills">${groupsHtml}</div>
    <div class="act" style="grid-template-columns:1fr"><button class="btn primary" data-act="closeTowerModal">閉じる</button></div>`;
  $('#modal').hidden = false; G.modalOpen = true;
  renderFxDebugArena();
  renderFxDebugControls();
}
function openCharSelectModal(pickedId) {
  G._charSelectOpen = true;
  if (pickedId !== undefined) G._charSelectPick = pickedId;
  const cur = G._charSelectPick || null;
  const order = ['stella', 'ruby', 'silia', 'chloe', 'dain', 'rio'];
  const cards = order.map(cid => {
    const sk = CHAR_SKINS.find(x => x.id === cid) || CHAR_SKINS[0];
    const sel = cur === cid;
    return `<button class="skin-card cmp ${sel ? 'selected' : ''}" data-act="selectStartChar" data-id="${sk.id}">
      <div class="sc-img">${skinArt(sk, 'width:52px;height:52px')}</div>
      <div class="sc-txt"><div class="sc-name">${esc(sk.name)}</div><div class="sc-job">${esc(sk.job)}</div></div>
    </button>`;
  }).join('');
  const descHtml = cur
    ? renderCharDescBox(cur)
    : '<div class="rk-box" id="char-desc-box" style="margin-top:10px;text-align:center;color:var(--muted)">上のカードを押すと、そのキャラクターの特徴が表示されます。</div>';
  $('#m-sheet').innerHTML = `
    <h2 class="win" id="m-title">キャラクターを選ぼう</h2>
    <p class="sub" style="margin:0">最初のキャラクターを選んでください。キャラは後から、ステータス画面でいつでも変えられます（ダンジョン攻略中を除く）。スキルはキャラごとに別々に育てます。</p>
    <div class="skin-grid" id="char-select-grid">${cards}</div>
    ${descHtml}
    <div class="act" style="grid-template-columns:1fr">
      <button class="btn primary" id="btn-confirm-char" data-act="confirmStartChar" ${cur ? '' : 'disabled'}>このキャラで始める</button>
    </div>`;
  $('#modal').hidden = false; G.modalOpen = true;
}
function openV9ResetNoticeModal() {
  if (!G.p || !G.p.v9ResetNoticePending) return;
  $('#m-sheet').innerHTML = `
    <h2 class="win" id="m-title">スキルシステム変更のお知らせ</h2>
    <p style="margin:6px 0;line-height:1.6">システムが変わりました。SPを全て返却したので、キャラごとに振り直してください。</p>
    <p class="sub" style="margin:0">・現在の所持SP：<b style="color:var(--accent)">${fmt(G.p.sp)} SP</b>（全キャラ共通プール）<br>・ステータス画面の「スキル」タブで、キャラクターごとにスキル枠へ割り振れます。</p>
    <div class="act" style="grid-template-columns:1fr">
      <button class="btn primary" id="btn-close-v9-notice" data-act="closeV9Notice">確認して閉じる</button>
    </div>`;
  $('#modal').hidden = false; G.modalOpen = true;
}
// 「危険」判定のダンジョンに入る前の確認ポップアップ（チュートリアル中は出さない）
function dangerOf(dId, dfId) {
  const d = dungeonOf(dId), df = diffOf(dfId); if (!d || !df || !G.p) return null;
  const i = DIFFS.indexOf(df), rec = d.rec[i], v = powerVerdict(playerPower(G.p), refPower(d, i), G.p.lv, rec);
  return v.k === 'bad' ? { d, df, i, rec, v } : null;
}
function startRunGuarded(dId, dfId) {
  if (G.run) return;
  const dg = (G.tutorial && !G.tutorial.done) ? null : dangerOf(dId, dfId);
  if (!dg) { launchWith(runLabel(dId, dfId), () => startRun(dId, dfId)); return; }
  G._pendingRun = { d: dId, df: dfId };
  $('#m-sheet').innerHTML = `
    <h2 id="m-title" class="lose">⚠ 厳しい戦いになるかも…</h2>
    <p style="margin:6px 0">「${esc(dg.d.name)}」${esc(dg.df.name)}は、今の力だと<b style="color:#ff7a7a">危険</b>です。<br>本当に挑戦する？</p>
    <p class="sub" style="margin:0 0 4px">推奨Lv${dg.rec}／あなた Lv${G.p.lv}<br>目安戦闘力 ${fmt(refPower(dg.d, dg.i))}／あなた ${fmt(playerPower(G.p))}</p>
    <div class="act"><button class="btn primary" data-act="dangerCancel" id="m-danger-cancel">やめる</button><button class="btn danger" data-act="dangerGo">それでも挑戦する</button></div>`;
  $('#modal').hidden = false; G.modalOpen = true;
  const b = $('#m-danger-cancel'); if (b) b.focus();
}
// ---- 挑戦前の確認（スキル・薬の自動使用をここで切り替えられる） ----
function runLabel(dId, dfId) {
  const d = DUNGEONS.find(x => x.id === dId), df = DIFFS.find(x => x.id === dfId);
  return d ? `ダンジョン${d.id}「${d.name}」${df ? '　' + df.name + '・全' + df.floors + '階' : ''}` : 'ダンジョン';
}
function launchWith(label, fn, kind) {
  if (G.run) return;
  if ((G.tutorial && !G.tutorial.done) || G.opts.skipLaunchConfirm) { fn(); return; }
  G._pendingLaunch = fn; G._launchInfo = { label, kind: kind || '' };
  refreshLaunchModal();
  $('#modal').hidden = false; G.modalOpen = true;
}
function launchModalHtml() {
  const p = G.p, a = autoCfg(), li = G._launchInfo || {}, m = G.opts.skillMode, isTower = li.kind === 'tower', nopot = li.kind === 'weekly' && (() => { const wm = weeklyMod(); return !!(wm && wm.id === 'nopot'); })();
  const seg = [['on', 'ON', '常に使う'], ['boss', 'ボスのみ', 'ボス・強敵だけ'], ['off', 'OFF', '使わない']].map(([k, n, s]) => `<button class="seg-b ${m === k ? 'on' : ''}" aria-pressed="${m === k}" data-act="launchSkill" data-m="${k}">${n}<small>${s}</small></button>`).join('');
  const pot = (k, name, cfg, lab) => `<div class="row lp-row"><span>${name} ×${p.potions[k] || 0} / ${POTION_CAP}<small class="sub lp-sub">${nopot ? 'この週課では薬が使えません' : `${lab} ${cfg.at}%以下で自動使用`}</small></span><button class="btn small lp-btn ${cfg.on ? 'on' : ''}" data-act="launchPot" data-k="${k}" aria-pressed="${cfg.on}" ${nopot ? 'disabled' : ''}>自動使用：${cfg.on ? 'ON' : 'OFF'}</button></div>`;
  return `<div class="lp-wrap"><h2 id="m-title">⚔ この設定で挑戦します</h2>
    <p style="margin:0 0 4px"><b>${esc(li.label || '')}</b></p>
    <p class="slot-t" style="margin:0 0 6px">スキルの自動発動</p>
    <div class="seg" style="grid-template-columns:repeat(3,1fr)">${seg}</div>
    <p class="sub" style="margin:4px 0 8px;font-size:12px">「ボスのみ」だと、ザコ戦では MP を温存します。</p>
    <p class="slot-t" style="margin:0 0 6px">戦闘の速さ</p>
    <div class="seg" style="grid-template-columns:repeat(3,1fr);margin:0 0 12px">${[1, 2, 4].map(v => `<button class="seg-b ${G.opts.speed === v ? 'on' : ''}" aria-pressed="${G.opts.speed === v}" data-act="launchSpeed" data-v="${v}">${speedLocked(v) ? '🔒' : ''}×${v}</button>`).join('')}</div>
    <label class="sub" style="display:flex;gap:8px;align-items:center;margin:0 0 12px"><input type="checkbox" id="lp-finisher" data-act="finToggle" ${G.opts.finisher !== false ? 'checked' : ''}> ボス撃破の「トドメ演出」（カットイン）を表示</label>
    <p class="slot-t" style="margin:0 0 6px">持ち物</p>
    <div style="display:grid;gap:8px;margin:0 0 ${isTower ? 6 : 12}px">${pot('hp', '生命の薬', a.potHp, 'HP')}${pot('mp', '魔力の薬', a.potMp, 'MP')}</div>
    ${isTower ? `<p class="sub" style="margin:0 0 12px;font-size:12px">塔では、階を進むごとに生命の薬 +${TOWER_CFG.supplyHp}・魔力の薬 +${TOWER_CFG.supplyMp} が補給されます（塔の中だけ・上限なし）。補給ぶんから先に使います。序盤は自動使用を OFF にして、薬を貯めておくこともできます。</p>` : ''}
    <label class="sub" style="display:flex;gap:8px;align-items:center;margin:0 0 12px"><input type="checkbox" data-act="launchSkip" ${G.opts.skipLaunchConfirm ? 'checked' : ''}> 次回から確認しない（「データ・設定」で戻せます）</label>
    <div class="act"><button class="btn" data-act="launchCancel">やめる</button><button class="btn primary" data-act="launchGo" id="m-launch-go">挑戦する</button></div></div>`;
}
function refreshLaunchModal() { $('#m-sheet').innerHTML = launchModalHtml(); }
function setSkillMode(m) { G.opts.skillMode = ['on', 'boss', 'off'].includes(m) ? m : 'on'; G.opts.autoSkill = G.opts.skillMode !== 'off'; save(); }
function closeModal() {
  if (G._charSelectOpen) return;
  if (G._reviewPending) setTimeout(() => reviewTry(0), 800);
  G._brPick = null; G._skPick = null;
  G._charModal = false; G._titleModal = false; G._lookModal = false; G._skinPick = null; G._slideIdx = null;
  { const sh = $('#m-sheet'); if (sh) { sh.classList.remove('dxon', 'skfs'); sh.removeAttribute('data-dx'); sh.style.removeProperty('--dxb'); sh.style.removeProperty('--dxg'); sh.style.removeProperty('--dxbg'); } }
  if ($('#fxp-arena')) fxPreviewStop();
  if ($('#fxd-arena')) {
    _fxDbgState.raged = false;
    _fxDbgState.buff = 'none';
    clearAllBattleFx(fxDebugTarget());
  }
  $('#modal').hidden = true; G.modalOpen = false; ensureLoop();
  if (G._storyQueue && G._storyQueue.length && !G._storyUp) setTimeout(() => { if (!G._storyUp && !G.modalOpen && G._storyQueue.length) playStoryEntry(G._storyQueue.shift()); }, 300);
}

/* ================= render: help ================= */
const HELP_TABS = ['intro', 'world', 'skill', 'gacha', 'endgame'];
function renderHelp() {
  const tab = HELP_TABS.includes(G.helpTab) ? G.helpTab : 'intro';
  G.helpTab = tab;
  const tabs = [
    { id: 'intro',   label: 'はじめに',   dot: false },
    { id: 'world',   label: '街・迷宮',   dot: false },
    { id: 'skill',   label: 'スキル',     dot: false },
    { id: 'gacha',   label: 'くじ', dot: false },
    { id: 'endgame', label: 'やり込み',   dot: false }
  ];
  const tabBarHtml = renderSubTabs(tabs, tab, 'helpTab', 'ヘルプ項目');
  const row = (k, v) => `<div class="help-row"><span class="help-facility">${k}</span><span>${v}</span></div>`;
  const introPanels = `
  <div class="panel help-guide">
    <div class="help-badge">⚠️ まずここを読もう</div>
    <h2 style="margin:8px 0 4px;font-size:18px">初心者ガイド</h2>
    <p class="sub" style="margin:0 0 12px">鐘鳴りのダンジョンの遊び方と、大切なルール</p>
    <div class="help-retreat">
      <div class="help-retreat-icon">🏃</div>
      <div>
        <div class="help-retreat-title">「撤退」は負けではない！</div>
        <div class="help-retreat-body">負けそうになったら<b>迷わず撤退ボタンを押すこと！</b><br>
        撤退すると街に帰還してHPが<b>全回復</b>する。<br>
        無理に戦い続けて敗北するとゴールドが<b>半分失われる</b>。</div>
      </div>
    </div>
    <div class="help-steps">
      <div class="help-step"><span class="help-step-n">1</span><div><b>ダンジョンに挑む</b><br><span class="sub">ダンジョンタブでダンジョンと難易度を選んでスタート（戦闘は自動）</span></div></div>
      <div class="help-arrow">↓</div>
      <div class="help-step"><span class="help-step-n">2</span><div><b>HPが減ったら撤退 or クリア</b><br><span class="sub">撤退しても何度でも挑める。拾った装備・経験値・SPは持ち帰れる</span></div></div>
      <div class="help-arrow">↓</div>
      <div class="help-step"><span class="help-step-n">3</span><div><b>強くなる</b><br><span class="sub">装備の変更・強化、SPでスキル習得、しずくでくじ</span></div></div>
      <div class="help-arrow">↓</div>
      <div class="help-step"><span class="help-step-n">4</span><div><b>先のダンジョンへ</b><br><span class="sub">まずはダンジョンAの初級クリアを目標に！</span></div></div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn small" data-act="showGoals">はじめの目標を表示</button><button class="btn small" data-act="tutRestart">チュートリアルをやり直す</button></div>
  </div>
  <div class="panel">
    <h2>🧭 画面の見かた</h2>
    <p class="sub" style="margin:0 0 8px">下のメニューの4つの画面で遊びます。</p>
    <div class="help-table">
      ${row('🏘️ 街', 'HP回復・ショップ・鍛冶屋・銀行・福音のくじ')}
      ${row('⚔️ ダンジョン', '通常ダンジョン／日替わりダンジョン、天蓋の塔、深淵')}
      ${row('📊 ステータス', 'キャラの強さ・装備・スキル・極意・データ管理')}
      ${row('📖 ヘルプ', 'いま見ているこの画面。いつでも読み返せる')}
    </div>
  </div>
  <div class="panel">
    <h2>💡 知っておくと便利</h2>
    <ul class="help-tips">
      <li><b>戦闘力</b>：今の強さの目安。推奨レベルと合わせて挑む難易度を選ぼう</li>
      <li><b>自動売却</b>：ショップでレア度を設定すると、拾った不要装備を自動で売却できる</li>
      <li><b>銀行</b>：ゴールドを預けておけば、敗北してもロストしない</li>
      <li><b>6人のキャラ</b>：ステータス＞勇者でキャラを選び「変更する」で切り替え。装備・ゴールドは共通、SP・スキル枠・ビルドはキャラごと</li>
      <li><b>セーブのバックアップ・引き継ぎ</b>：ステータス＞データから、ファイルまたはコードで書き出し・読み込みができる</li>
      <li><b>不具合・ご意見の報告</b>：このヘルプの下部、またはステータス＞データから送信できる</li>
      <li><b>匿名の利用状況送信</b>：進行状況（Lv・到達ダンジョン・プレイ時間など。個人情報は含まない）を1日1回匿名で送信。ステータス＞データでオフにできる</li>
    </ul>
  </div>`;
  const worldPanels = `
  <div class="panel">
    <h2>🏘️ 街でできること</h2>
    <p class="sub" style="margin:0 0 8px">街にいる間、HPが1秒ごとに <b>+2</b> 回復します。</p>
    <div class="help-table">
      ${row('宿屋「満月亭」', 'MPを無料で全回復')}
      ${row('ショップ', '装備の売却・自動売却フィルターの設定、薬・強化石・ビルドの書の購入')}
      ${row('鍛冶屋「鉄の大地」', 'ゴールドと強化石で装備を★強化（最大★9。★6以上は上位の強化素材が必要）')}
      ${row('福音銀行', 'ゴールドの預け入れ・引き出し。敗北時のロストを防ぐ')}
      ${row('福音のくじ', '鐘のしずくでくじを引く／衣装・おまけ装備の着せ替え（「くじ」を参照）')}
      ${row('演習場', '木人を相手に、今の装備・スキルでの<b>1ターン最大火力・平均火力</b>、MPが持つ目安、耐久、回復力、スキル別の単発ダメージを無料で測れる（セーブや所持品には影響しない）')}
      ${monetAdsOn() ? row('プレミアム売店', '4倍速・広告スキップ・お得セットの購入と復元（アプリ版のみ）') : ''}
    </div>
  </div>
  <div class="panel">
    <h2>🔨 装備と強化</h2>
    <div class="help-table">
      ${row('装備の変更', 'ステータス＞装備。ダンジョン結果画面からも変更できる。「おまかせ装備」で自動選択')}
      ${row('強化石', 'ダンジョンA〜Cで対応する石がドロップ（ショップでも購入可）。上位素材は特定のボスから入手')}
      ${row('ロック', 'バッグの装備をロックすると、売却や自動売却の対象外になる')}
    </div>
  </div>`;
  const dungeonPanels = `
  <div class="panel">
    <h2>⚔️ 通常ダンジョン</h2>
    <div class="help-table">
      ${row('ダンジョン', 'A〜O の15種（前編A〜I、後編J〜O）。前のダンジョンをクリアすると次が開く')}
      ${row('難易度', '初級・中級・上級・超級・極級の5段階（上の難易度は下をクリアすると開く）')}
      ${row('戦闘', '自動で進行。装備したスキルが条件に合わせて自動で発動する')}
      ${row('撤退', 'いつでも押せる。街に帰還してHP<b>全回復</b>')}
      ${row('敗北', 'ゴールドが半分失われ、HP25%で帰還')}
      ${row('クリア報酬', 'ゴールド・SP・経験値・装備。初めてクリアした難易度（初級〜上級）では鐘のしずくも貰える')}
    </div>
  </div>
  <div class="panel">
    <h2>⏳ 日替わりダンジョン「鐘の試練」</h2>
    <p class="sub" style="margin:0 0 8px">ダンジョンタブの「日替わりダンジョン」から挑戦できる、1日限定のダンジョンです。</p>
    <div class="help-table">
      ${row('内容', '全10階。敵の強さは自分のレベルに合わせて決まる')}
      ${row('回数', '1日3回まで。日付が変わると回復')}
      ${row('難易度', 'やさしい／ふつう／むずかしい。むずかしいほど強敵で、貰えるしずくとゴールドが増える')}
      ${row('曜日テーマ', '曜日ごとに舞台と追加ボーナスが変わる（しずく増量、EXP・Gold倍率、装備宝箱、SP+1 など）')}
      ${row('クリア報酬', '鐘のしずく。くじで衣装などを手に入れるための主な入手源')}
      ${monetAdsOn() ? row('回数の追加', '本日の3回を使い切ったとき、広告を見ると挑戦回数が +1（1日1回）') : ''}
    </div>
  </div>`;
  const _routeTable = (() => {
    try {
      return CHAR_IDS.map(cid => {
        const m = CHAR_CLASS_META[cid], tr = getCharTrees(cid);
        const rn = (base) => tr.filter(t => t.base === base && t.route).map(t => (t.name.split('：')[1] || t.name)).join(' ／ ');
        const bases = tr.filter(t => !t.route && t.id !== 'hero');
        return row(`${esc(m.name)}（${esc(m.job)}）`, bases.map(b => `${esc(b.name)}：${esc(rn(b.id))}`).join('<br>'));
      }).join('');
    } catch (e) { return ''; }
  })();
  const skillPanels = `
  <div class="panel">
    <h2>🎯 スキルシステムガイド</h2>
    <div class="help-skill-step"><div class="help-skill-num">1</div><div>
      <b>SPを割り振ってスキルを習得</b>
      <p class="sub" style="margin:4px 0 0">レベルアップやダンジョンクリアでSP（スキルポイント）が貰えます。ステータス＞スキルの「スキル枠」にSPを割り振ると、一定ポイントに達したところで自動でスキルやパッシブを習得します。SPは全キャラ共通のプールです。</p>
    </div></div>
    <div class="help-skill-step"><div class="help-skill-num">2</div><div>
      <b>スキルセットに装備</b>
      <p class="sub" style="margin:4px 0 0">習得しただけでは使われません。「スキルセット」のスロット（タップして一覧から選択）に装備して初めて、戦闘で自動発動します。同時に装備できるのは3つまで。</p>
    </div></div>
    <div class="help-skill-step"><div class="help-skill-num">3</div><div>
      <b>戦闘中は自動で発動</b>
      <p class="sub" style="margin:4px 0 0">「回復 → バフ → 攻撃」の優先順位で自動発動します。ダンジョン画面のスキル行で、再使用までの残りターンを確認できます。</p>
    </div></div>
    <div class="help-callout"><span style="font-size:16px">⏱️</span><div><b>クールタイム（CT）とは？</b><br>
      <span class="sub">スキルを使うと一定ターンの間は再使用できません。強力なスキルほどCTが長く、0になると自動で再発動します。MPも消費します。</span></div></div>
  </div>
  <div class="panel">
    <h2>🌿 ルート式スキルツリー</h2>
    <p class="sub" style="margin:0 0 8px">各キャラのスキル枠は「共通枠 → ルート（2〜3つ）」に分かれています。共通枠を進めるとルートが開き、<b>1つだけ</b>取得できます（ほかのルートは選べません）。</p>
    <div class="help-table">${_routeTable}</div>
    <ul class="help-tips" style="margin-top:10px">
      <li><b>選び直し</b>：ルートのリセット（ゴールドが必要）でSPが戻り、別ルートを選べる。共通枠をリセットすると、そこからつながるルートも戻る</li>
      <li><b>解放の順番</b>：基本枠（共通15SP＋ルート15SP）→ 進化枠（共通10SP＋ルート）→ 英雄枠。進化枠のルート後半と英雄枠の第3段階は本編クリアで解放</li>
      <li><b>英雄枠</b>：基本枠30SPかつ進化枠20SPで第2段階が解放。キャラ最強クラスのスキルを習得できる</li>
    </ul>
  </div>
  <div class="panel">
    <h2>📘 ビルド</h2>
    <p class="sub" style="margin:0 0 8px">キャラごとにスキル枠の振り方とスキルセットを最大3つまで保存でき、街で切り替えられます。ビルド枠はショップの「ビルドの書」で増やせます。切り替えは街でのみ可能で無料、SPは全ビルド共通のプールを使います。「全ツリーをリセット」でまとめて振り直すこともできます。</p>
  </div>
  <div class="panel">
    <h2>📜 スキル一覧</h2>
    <div class="help-table">
      ${SK_ORDER.map(id => { const s = SK[id]; return `<div class="help-row"><span class="help-facility">${s.name}</span><span>${s.desc} <small style="color:var(--accent)">MP${skillMpCost(G.p, s)} CT${s.ct}T</small></span></div>`; }).join('')}
    </div>
  </div>`;
  const statusPanels = `
  <div class="panel">
    <h2>📊 ステータスタブでできること</h2>
    <p class="sub" style="margin:0 0 8px">上部の5つのタブ（勇者／装備／スキル／極意／データ）で項目を切り替えます。</p>
    <div class="help-table">
      ${row('勇者', 'レベル・HP/MP・ATK/DEF・SPの確認、キャラの切り替え、衣装の試着、図鑑・実績・称号')}
      ${row('装備', '装備中の武器・防具・アクセサリー（2枠）、見た目（衣装・おまけ装備）の切り替え、おまかせ装備・自動装備、バッグ（ロック・拡張）、薬の使用、強化石の所持数')}
      ${row('アクセサリー', 'ダンジョンで武器・防具と同じ宝箱から出る補助装備。最大HP／最大MP／ゴールド／EXP／装備ドロップ率が上がる。鍛冶屋で★強化できる（再鍛造・装備図鑑の対象外）')}
      ${row('スキル', 'ビルド切り替え、スキルセット（S1〜S3）、スキル枠へのSP割り振り・リセット')}
      ${row('極意', '本編クリア後に解放。全キャラ共通のパッシブ（10項目・各最大Lv10）の強化とリセット')}
      ${row('データ', 'セーブの書き出し・読み込み、不具合・ご意見の送信、匿名送信の設定、初期化。')}
    </div>
  </div>
  <div class="panel">
    <h2>🧑‍🤝‍🧑 ${CHAR_IDS.length}人のキャラクター</h2>
    <div class="help-table">
      ${CHAR_IDS.map(cid => { const m = CHAR_CLASS_META[cid]; return row(esc(m.name), esc(m.job)); }).join('')}
    </div>
    <p class="sub" style="margin:8px 0 0">キャラごとに専用のスキル枠・ビルド・見た目（衣装）を持ちます。</p>
  </div>`;
  const _dexN = (() => { try { return { en: dexEnemyGroups().reduce((a, g) => a + (g.list ? g.list.length : 0), 0), it: DEX_STARS.length * 2 + DEX_MYTHICS.length * 2, ach: ACHIEVEMENTS.length }; } catch (e) { return { en: '', it: '', ach: '' }; } })();
  const gachaPanels = `
  <div class="panel">
    <h2>🔔 福音のくじ</h2>
    <p class="sub" style="margin:0 0 8px">街の「福音のくじ」で、<b>鐘のしずく</b>を使ってくじを引きます（1回3個・10連30個）。景品は見た目だけで、強さには影響しません。</p>
    <div class="help-table">
      ${row('👘 衣装', 'キャラごとの衣装（SR・SSR）。試着すると立ち絵と攻撃モーションを確認できる。水着・浴衣・制服などは、手に入れると短い物語と1枚絵が見られる（図鑑のCGで見返せる）')}
      ${row('👗 おまけ装備', '背中・足元・オーラ。キャラの見た目が変わる')}
      ${row('🖼️ 図鑑の飾り', '図鑑・実績画面を飾る額縁')}
      ${row('🏷️ 称号', 'ステータスで名前の横に付けられる二つ名')}
    </div>
    <ul class="help-tips" style="margin-top:10px">
      <li><b>提供割合</b>：くじ画面に表示。ジャンルごとに「天井」（一定回数でSSR確定）がある</li>
      <li><b>ダブり</b>：同じ景品が出ると、しずくが一部戻る</li>
      <li><b>着せ替え</b>：ステータス＞装備の「見た目」で、手に入れた衣装・おまけ装備をすぐ切り替えられる（試着は「景品一覧」）</li>
    </ul>
  </div>
  <div class="panel">
    <h2>💧 鐘のしずくの集め方</h2>
    <div class="help-table">
      ${row('ログインボーナス', '毎日ログインして受け取る（7日周期）')}
      ${row('日替わりダンジョン', '「鐘の試練」のクリア報酬（1日3回）')}
      ${row('初踏破', '各ダンジョンを初めてクリアした難易度（初級〜上級）ごと')}
      ${row('実績・目標', '実績の初達成、「はじめの目標」の達成')}
      ${monetAdsOn() ? row('広告（任意）', 'くじ画面で広告を見ると +10（1日3回まで）。「広告スキップ」を購入すると、広告を見ずに受け取れる') : ''}
    </div>
  </div>
  <div class="panel">
    <h2>👘 着せ替え</h2>
    <p class="sub" style="margin:0 0 8px">ステータス＞勇者の外見変更で、手に入れた衣装・おまけ装備を設定できます。衣装は試着で立ち絵と攻撃モーションを見られます。</p>
  </div>`;
  const endgamePanels = `
  <div class="panel" id="help-endgame">
    <h2>🌌 やり込み・クリア後の要素</h2>
    <p class="sub" style="margin:0 0 10px">中盤〜本編クリア後に解放される要素です（タップで開閉）。</p>
    <details class="help-det">
      <summary>🏰 天蓋の塔（無限回廊）</summary>
      <p>本編クリア（虚空の神殿・極級）で解放されるエンドレスダンジョンです。<br>
      5階ごとの節目の強敵で「2択」、10階ごとのボスで「3択」の祝福を獲得でき、同じラン中ずっと効果が累積します。<br>
      獲得した回廊コインは交換所で★8神話装備や称号と交換できます（50階以降は獲得コイン2倍）。<br>
      本編クリア後は、交換所でキャラ別の「鍛錬」（HP・攻撃・守りの恒久強化）と「上限解放」（Lv140→180まで10Lvずつ）も買えます。<br>
      51階以降は、敵の獲得EXPの伸びが抑えられます（50階までは階が進むほど増えます）。</p>
    </details>
    <details class="help-det">
      <summary>🏆 天蓋の塔 ランキング</summary>
      <p>天蓋の塔カードの「🏆 ランキング」から上位20位と自分の順位換算を確認できます。<br>
      送信設定でニックネーム（1〜12文字）と同意を保存したプレイヤーのみ、自己ベスト更新時に自動で記録が送信されます。<br>
      送信した記録は運営者の確認後に掲載されるため、反映には時間がかかります。</p>
    </details>
    <details class="help-det">
      <summary>🕳️ 深淵ダンジョン</summary>
      <p>全15ダンジョン（A〜O）の極級をすべてクリアすると解放されます。<br>
      全50階固定・難度1〜10の段階挑戦で、難度が上がるごとに「呪い」が累積します（回復半減・詠唱遅延など）。<br>
      50階の「深淵の主」を倒すと、極めて低い確率で★9神話レア装備がドロップすることがあります。</p>
    </details>
    <details class="help-det">
      <summary>✨ 極意と進化第3段階</summary>
      <p>本編クリア後、進化枠ルートの後半と英雄枠の第3段階（SP21〜30）が解放されます。<br>
      同時に、ステータス画面に全キャラ共通パッシブ「極意」（10項目・各最大Lv10）が解放されます。<br>
      スキル枠と極意は、ゴールドでリセットしてSPを振り直せます。</p>
    </details>
    <details class="help-det">
      <summary>⚔️ 装備強化（★6〜★9）・神話レア・複数特性</summary>
      <p>★5→★6は上級石、★6→★7は時の欠片（D〜Fのボス）、★7→★8は機神の核（H・Iのボス）、★8→★9は創世の欠片（Oのボス）で強化できます。<br>
      神話レアは通常より高い基礎倍率を持ち、★9神話ドロップ品は武器0〜3個・防具0〜2個の複数特性が付くことがあります。<br>
      ★9神話装備は鍛冶屋の再鍛造で特性数と内容を一括で振り直せます。</p>
    </details>
    <details class="help-det">
      <summary>📖 図鑑・🏆 実績・称号</summary>
      <p>ステータス画面の「📖 図鑑」「🏆 実績」から、遭遇・撃破した敵（全${_dexN.en}種）と入手した装備（全${_dexN.it}種）、実績（全${_dexN.ach}種）を確認できます。<br>
      コンプリートや実績達成の報酬は回廊コインと称号です。<br>
      獲得した称号はステータス画面で1つ選んで装備でき、キャラ名の横に表示されます。</p>
    </details>
  </div>`;
  const bodyByTab = { intro: introPanels + statusPanels, world: worldPanels + dungeonPanels, skill: skillPanels, gacha: gachaPanels, endgame: endgamePanels };
  const footHtml = `<div class="help-foot" style="text-align:center;padding:4px 0"><button class="btn small" data-act="openBugReport">不具合・ご意見を送る</button></div>`;
  $('#view-help').innerHTML = viewHero('help', '📖', 'ヘルプ', '遊び方・仕組みの手引き') + tabBarHtml + (bodyByTab[tab] || introPanels) + footHtml;
}

/* ================= render: all ================= */
function renderAll() {
  if ((!G.tutorial || G.tutorial.done) && G._charSelectOpen) {
    G._charSelectOpen = false;
    closeModal();
  }
  const v = G.view;
  document.body.dataset.view = v || 'town';
  document.body.dataset.fac = G.townView || 'plaza';   // お店に入っているときだけ G・預金を出す（CSS）
  for (const id of ['town', 'dungeon', 'status', 'help']) {
    $('#view-' + id).hidden = id !== v;
    const nb = $('#nav-' + id); if (nb) nb.classList.toggle('on', id === v);
    $('#nav-' + id).setAttribute('aria-current', id === v ? 'page' : 'false');
  }
  // チュートリアル: 画面遷移後にオーバーレイを再配置
  if (G.tutorial && !G.tutorial.done) {
    setTimeout(() => renderTutorial(), 50);
  }
  $('#nav-town').classList.toggle('locked', !!G.run);
  renderHUD();
  checkGoals();
  Sound.setScene(G.run ? (G.run.tower ? 'tower' : (G.run.enemy && G.run.enemy.boss ? 'boss' : 'dungeon')) : 'town');
  if (v === 'town') renderTown();
  if (v === 'dungeon') {
    $('#dg-select').hidden = !!G.run; $('#dg-battle').hidden = !G.run;
    if (G.run) { renderEnemy(true); renderBattle(); } else { if (typeof clearAllBattleFx === 'function') clearAllBattleFx(); renderDungeonSelect(); }
  }
  if (v === 'status') renderStatus();
  if (v === 'help') renderHelp();
}


