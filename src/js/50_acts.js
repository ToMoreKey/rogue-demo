// チュートリアル中は、画面の中身が入れ替わったあとに強調の穴と吹き出しを置き直す
function tutRefresh() { if (G.tutorial && !G.tutorial.done) setTimeout(() => renderTutorial(), 50); }
const ACTS = {
  nav(d) {
    const v = d.v;
    if (v === 'town' && G.run) { toast('探索中は街に戻れません。先に撤退してください'); return; }
    // 街タブを街の中で押したら、施設から広場に戻る
    if (v === 'town' && G.view === 'town' && G.townView && G.townView !== 'plaza') { G.townView = 'plaza'; G._npc = null; G._npcEvt = null; renderTown(); return; }
    // チュートリアル step 0: ダンジョンタブを押したら step 1 へ
    if (G.tutorial && !G.tutorial.done && G.tutorial.step === 0 && v === 'dungeon') {
      G.view = v; renderAll(); ensureLoop();
      tutStep(1);
      return;
    }
    // チュートリアル step 4: ステータスタブを押したら step 41(SP割り振り) へ
    if (G.tutorial && !G.tutorial.done && G.tutorial.step === 4 && v === 'status') {
      G.statusTab = 'skill';
      G.view = v; renderAll(); ensureLoop();
      // やり直し: すでに覚えている/セット済みなら、SP振り・スキルセットはやらせない
      const tt = getCharTutorialTarget(G.p.skin);
      if (G.p.skills[tt.skillId]) {
        const eq = (G.p.equippedSkills || []).includes(tt.skillId);
        setTimeout(() => tutStep(eq ? 6 : 5), 300);
        return;
      }
      setTimeout(() => {
        if (G.p.sp < 3) { G.p.sp = 3; renderHUD(); renderStatus(); }
        G.tutorial.step = 41; renderStatus(); renderTutorial();
      }, 300);
      return;
    }
    // タブを押したら、そのタブのトップ（最初の画面）を開く。店・サブタブの途中状態は残さない
    if (v === 'town') { G.townView = 'plaza'; G._npc = null; G._npcEvt = null; }
    else if (v === 'status') G.statusTab = 'hero';
    else if (v === 'help') G.helpTab = 'intro';
    G.view = v; renderAll(); ensureLoop();
    // 画面のスクロールは #app の中で起きるので、両方を先頭へ（同じタブをもう一度押したときも先頭へ戻る）
    try { const app = document.getElementById('app'); if (app) app.scrollTop = 0; window.scrollTo(0, 0); } catch (e) {}
    if (v === 'town') npcSecretMaybe('guide');   // エンディング後、広場でルルの話
  },
  statusTab(d) {
    const t = d && d.tab;
    if (!['hero', 'gear', 'skill', 'mastery', 'data'].includes(t)) return;
    if (t === "skill" && G.statusTab !== "skill") { G._ngOpen = false; G._ngResetOpen = false; G._skWin = false; }
    G.statusTab = t;
    renderStatus();
    const app = document.getElementById('app');
    if (app) app.scrollTop = 0;
    window.scrollTo(0, 0);
  },
  helpTab(d) {
    const t = d && d.tab;
    if (!HELP_TABS.includes(t)) return;
    G.helpTab = t;
    renderHelp();
    const app = document.getElementById('app');
    if (app) app.scrollTop = 0;
    window.scrollTo(0, 0);
  },
  townEnter(d) {
    if (d.v === 'smith') G.smithBag = false;
    if (d.v === 'range') { rangeStop(); G.range = null; }   // 演習場は毎回まっさらな状態で入る（前回の結果・選択を引き継がない）
    G.townView = d.v; renderTown(); npcSecretMaybe(d.v);   // エンディング後、施設で住人の話
    if (d.v === 'range') { const app = $('#app'); if (app) app.scrollTop = 0; window.scrollTo(0, 0); }
  },
  townBack() { G.townView = 'plaza'; renderTown(); npcSecretMaybe('guide'); },
  inn() {
    const p = G.p, full = p.mp >= maxMp(p);
    p.mp = maxMp(p); save(); toast(full ? 'ぐっすり眠った。（MPはすでに満タン）' : 'ぐっすり眠った。MPが全回復した！'); renderAll();
    if (!STORY.INN_WAKE || storySkip()) return;
    const sid = 'INN_WAKE_' + p.skin;
    if (G.opts.skipCg) {   // 表示スキップでも、初回はCGギャラリーに解放する
      if (!storySeen(p, sid)) { p.story = p.story || { seen: {} }; p.story.seen[sid] = true; save(); }
    } else setTimeout(() => playStory('INN_WAKE', { seenId: sid }), 350);   // チェックなしなら、泊まるたびに起き上がる絵とひとこと（初回でCGギャラリーに解放）
  },
  sell: sellBag,
  shopToggle(d) { const i = Number(d.i); G.shopSel[i] = !G.shopSel[i]; save(); renderTown(); },
  dep() { bankMove('dep', false); }, wd() { bankMove('wd', false); },
  depAll() { bankMove('dep', true); }, wdAll() { bankMove('wd', true); },
  diff(d) {
    const dg = dungeonOf(d.d), df = diffOf(d.df);
    if (!dg || !df || !isDiffUnlocked(G.p, dg, df)) { toast('この難易度はまだ解放されていません'); return; }
    G.sel[d.d] = d.df; save(); renderDungeonSelect();
  },
  go(d) {
    if (d.d === 'B' && G.p) (G.p.goalFlags = G.p.goalFlags || {}).tryB = true;
    // チュートリアル step 1: ダンジョンA novice を選んだら step 2 へ
    if (G.tutorial && !G.tutorial.done && G.tutorial.step === 1) {
      if (d.d === 'A') {
        if (G.sel['A'] !== 'novice') { G._tutPrevSelA = G.sel['A']; G.sel['A'] = 'novice'; }   // 選択中が初級以外でも、チュートリアルは初級に潜る（再視聴で詰まらないように）
        // ヒール取得に必要なSPを保証（生命枠3SP必要）
        if (G.p.sp < 3) G.p.sp = 3;
        startRun(d.d, G.sel[d.d]);
        tutStep(2);
        return;
      }
    }
    startRunGuarded(d.d, G.sel[d.d]);
  },
  routeCompare(d) { openBranchPick(d.tree); },
  ngBranch(d) { if (d && d.tree) openBranchPick(d.tree); },
  brMove(d) { if (!G._brPick) return; G._brPick.i += Number(d && d.d) || 0; renderBranchPick(); },
  brSel(d) { if (!G._brPick) return; G._brPick.i = Number(d && d.i) || 0; renderBranchPick(); },
  brGo(d) {
    const p = G.p, rt = getCharTrees(p.skin).find(t => t.id === (d && d.tree)); if (!rt || !G._brPick) return;
    const first = rt.milestones[0], need = Math.max(0, first.sp - (p.skillPts[rt.id] || 0));
    closeModal();
    if (need > 0) ACTS.spAlloc({ tree: rt.id, amount: need }); else renderStatus();
  },
  closeRouteCompare() { closeModal(); },
  dangerCancel() { G._pendingRun = null; closeModal(); },
  dangerGo() { const r = G._pendingRun; G._pendingRun = null; closeModal(); if (r) launchWith(runLabel(r.d, r.df), () => startRun(r.d, r.df)); },
  speed(d) { const v = Number(d.v); if (speedLocked(v)) { openMonetShop(); return; } G.opts.speed = v; save(); renderBattle(); ensureLoop(); },
  dgDrops(d) { openDgDrops(d.d); },
  gearInfo(d) { const inModal = !$('#modal').hidden; openGearInfo(d.slot, d.star, d.kind, d.back || (inModal ? 'modal' : null)); },
  gearInfoClose() {
    const b = G._infoBack; G._infoBack = null;
    if (b === 'dex') { openDexModal('items'); return; }
    if (b && b.startsWith('dg:')) openDgDrops(b.slice(3));
    else if (b === 'modal' && G.last) openModal();
    else closeModal();
  },
  dgDropsClose() { closeModal(); },
  pause() { if (!G.run) return; G.paused = !G.paused; G._autoPaused = false; renderBattle(); ensureLoop(); toast(G.paused ? '⏸ 一時停止中（もう一度押すと再開）' : '▶ 再開しました'); },
  monetShop() { openMonetShop(); },
  monetBuy(d) { monetBuy(d.id); },
  monetRestore() { monetRestore(); },
  monetReward(d) { monetReward(d.kind); },
  monetClose() { closeModal(); },
  autoOpen() { openAutoModal(); },
  autoClose() { closeModal(); if (G.run) { renderBattle(); ensureLoop(); } else renderAll(); },
  autoSet(d) {
    const a = autoCfg(), dv = Number(d.d) || 0, c = v => autoPct(v + dv, v);
    if (d.k === 'healAt') a.healAt = c(a.healAt); else if (d.k === 'minHp') a.minHp = c(a.minHp);
    else if (d.k === 'potHpAt') a.potHp.at = c(a.potHp.at); else if (d.k === 'potMpAt') a.potMp.at = c(a.potMp.at); else return;
    try { save(); } catch (e) {} refreshAuto();
  },
  autoTog(d) { const a = autoCfg(); if (d.k === 'potHp' || d.k === 'potMp') { a[d.k].on = !a[d.k].on; try { save(); } catch (e) {} refreshAuto(); } },
  autoSkill() { setSkillMode({ on: 'boss', boss: 'off', off: 'on' }[G.opts.skillMode] || 'on'); renderBattle(); },
  launchSkill(d) { setSkillMode(d.m); refreshLaunchModal(); },
  launchPot(d) { const a = G.opts.auto = autoSanitize(G.opts.auto); a[d.k === 'hp' ? 'potHp' : 'potMp'].on = !a[d.k === 'hp' ? 'potHp' : 'potMp'].on; save(); refreshLaunchModal(); },
  launchSpeed(d) { const v = Number(d.v); if (![1, 2, 4].includes(v)) return; if (speedLocked(v)) { G._pendingLaunch = null; openMonetShop(); return; } G.opts.speed = v; save(); refreshLaunchModal(); },
  innCgSkip() { G.opts.skipCg = !G.opts.skipCg; save(); },
  finToggle() { G.opts.finisher = !(G.opts.finisher !== false); save(); },   // トドメ演出のON/OFF（オプション・挑戦前の確認・見た目の着せ替えの3か所から）
  launchSkip() { G.opts.skipLaunchConfirm = !G.opts.skipLaunchConfirm; save(); refreshLaunchModal(); },
  launchConfirmTog() { G.opts.skipLaunchConfirm = !G.opts.skipLaunchConfirm; save(); renderStatus(); },
  launchGo() { const fn = G._pendingLaunch; G._pendingLaunch = null; closeModal(); if (fn) fn(); },
  launchCancel() { G._pendingLaunch = null; closeModal(); },
  skill(d) {
    const run = G.run; if (!run) return;
    run.queued = run.queued === d.id ? null : d.id; run.skKey = ''; renderBattle();
  },
  potion(d) { usePotion(d.k); },
  retreat() {
    if (!G.run) return;
    if (G.tutorial && !G.tutorial.done && G.tutorial.step < 3) return;   // チュートリアル中はルルの指示（step 3）まで撤退できない
    finishRun('retreat');
    // チュートリアル step 3: 撤退後はモーダルを自動で閉じて街に戻り、step 4 へ
    if (G.tutorial && !G.tutorial.done && G.tutorial.step === 3) {
      G.noTimer = false;
      setTimeout(() => {
        closeModal();
        G.view = 'town'; G.townView = 'plaza';
        renderAll();
        setTimeout(() => tutStep(4), 150);
      }, 600);
    }
  },
  gearSlot(d) { G.gearSlot = d.slot === 'armor' ? 'armor' : d.slot === 'acc' ? 'acc' : d.slot === 'look' ? 'look' : 'weapon'; renderStatus(); },
  // 見た目（装備欄）: 入手済みの衣装・おまけ装備だけを、その場で切り替える
  lookOutfit(d) {
    const p = G.p, g = ensureGacha(p), t = /^\d+$/.test(String(d.tier)) ? Number(d.tier) : String(d.tier || '');
    if (!CHAR_SKINS.some(h => h.id === p.skin)) return;
    if (t && (!outfitValid(p.skin, t) || !g.owned['outfit:o_' + p.skin + '_' + t])) { toast('未入手の衣装です'); return; }
    g.outfit[p.skin] = t; save(); renderAll();
  },
  lookCos(d) {
    const g = ensureGacha(G.p); if (!COS_SLOTS.some(s => s.k === d.slot)) return;
    if (!d.id) g.eq[d.slot] = null;
    else if (g.owned['cos:' + d.id] && cosById(d.id) && cosById(d.id).slot === d.slot) g.eq[d.slot] = d.id; else { toast('未入手のおまけ装備です'); return; }
    save(); renderAll();
  },
  equip(d) {
    const p = G.p, it = p.bag.find(x => x.id === Number(d.id)); if (!it) return;
    p.bag = p.bag.filter(x => x !== it);
    if (it.slot === 'acc') {
      p.accs = Array.isArray(p.accs) ? p.accs : [null, null];
      let si = Number(d.si); if (!(si >= 0 && si < ACC_SLOTS)) si = accAutoSlot(p, it); if (si < 0) si = 0;
      if (p.accs[si]) p.bag.push(p.accs[si]);
      p.accs[si] = it;
    } else {
      if (p[it.slot]) p.bag.push(p[it.slot]);
      p[it.slot] = it;
    } (p.goalFlags = p.goalFlags || {}).equip = true; save(); renderAll();
  },
  unequipAcc(d) {
    const p = G.p, si = Number(d.si), it = p.accs && p.accs[si]; if (!it) return;
    if (p.bag.length >= (p.bagCap || BAG_CAP)) { toast('バッグがいっぱいです'); return; }
    p.accs[si] = null; p.bag.push(it); save(); renderAll();
  },
  updApply() { applyUpdate(); },
  updClose() { const b = document.getElementById('upd-banner'); if (b) b.remove(); },
  mEquip(d) {
    // 結果画面から装備を変更し、比較表示を更新する（スクロール位置は維持）
    const sh = $('#m-sheet'), st = sh ? sh.scrollTop : 0;
    G._pwArm = Date.now();
    ACTS.equip(d);
    openModal();
    const sh2 = $('#m-sheet'); if (sh2) sh2.scrollTop = st;
  },
  lock(d) { const it = G.p.bag.find(x => x.id === Number(d.id)); if (it) { it.locked = !it.locked; save(); renderStatus(); } },
  learn(d) {
    // 旧互換: data-act="learn" は廃止、spAlloc経由に統合
  },
  stSel(d) { const i = Number(d && d.i); if (!d || !d.tree || !Number.isInteger(i)) return; (G._stSel = G._stSel || {})[d.tree] = i; G._ngSel = { tree: d.tree, i }; renderAll(); tutRefresh(); },
  skWinOpen(d) { G._skWin = true; G._ngOpen = false; G._ngResetOpen = false; if (d && d.id) { G._skLane = d.id; G._ngSel = null; } renderStatus(); tutRefresh(); },
  skWinClose() { G._skWin = false; G._ngOpen = false; G._ngResetOpen = false; renderStatus(); tutRefresh(); },
  skLane(d) { if (!d || !d.id) return; G._skLane = d.id; G._ngSel = null; renderStatus(); tutRefresh(); },
  skRow(d) { const i = Number(d && d.i); if (!d || !d.tree || !Number.isInteger(i)) return; const c = G._ngSel; G._ngSel = (c && c.tree === d.tree && c.i === i) ? null : { tree: d.tree, i }; renderStatus(); tutRefresh(); },
  bdToggle() { G._bdOpen = !G._bdOpen; renderStatus(); },
  ngTab(d) { G._ngTab = (d && d.tab) || 'all'; G._ngSel = null; G._ngResetOpen = false; renderStatus(); tutRefresh(); },
  ngOpen() { G._ngOpen = true; G._ngResetOpen = false; renderStatus(); tutRefresh(); },
  ngClose() { G._ngOpen = false; G._ngResetOpen = false; renderStatus(); tutRefresh(); },
  ngNames() { const cur = typeof G._ngNames === 'boolean' ? G._ngNames : (G._ngTab && G._ngTab !== 'all'); G._ngNames = !cur; renderStatus(); },
  ngResetToggle() { G._ngResetOpen = !G._ngResetOpen; renderStatus(); },
  spAlloc(d) {
    if (G._stSel && d) delete G._stSel[d.tree];
    G._ngSel = null;
    const p = G.p;
    const trees = getCharTrees(p && p.skin);
    const tree = trees.find(t => t.id === d.tree) || SKILL_TREES.find(t => t.id === d.tree);
    if (!tree) return;
    if (!tree.unlockWhen(p)) { toast('このスキル枠はまだ解放されていません'); return; }
    const amount = Number(d.amount) || 1;
    if (p.sp < amount) { toast('SPが足りません'); return; }
    const curPts = p.skillPts[d.tree] || 0;
    let cap = tree.maxSp;
    if (tree.stage2When && !tree.stage2When(p)) cap = Math.min(cap, 10);
    else if (tree.stage3When && !tree.stage3When(p)) cap = Math.min(cap, 20);
    if (curPts >= cap) {
      const msg = (cap === 10 && tree.stage2Desc) || (cap === 20 && tree.stage3Desc) || 'このスキル枠はすでに最大です';
      toast(msg); return;
    }
    if (curPts + amount > cap) { toast(`最大${cap}SPまでしか割り振れません`); return; }
    const prevPts = curPts;
    p.sp -= amount;
    p.skillPts[d.tree] = curPts + amount;
    if (p.chars && p.chars[p.skin]) p.chars[p.skin].skillPts[d.tree] = p.skillPts[d.tree];
    // マイルストーンチェック：新たに到達したSP閾値のスキルを自動解放
    for (const ms of tree.milestones) {
      if (prevPts < ms.sp && p.skillPts[d.tree] >= ms.sp) {
        if (ms.id && SK[ms.id]) {
          p.skills[ms.id] = true;
          toast(`「${ms.name}」を習得した！`);
        } else if (ms.passive) {
          p.passiveSkills[ms.passive] = true;
          toast(`パッシブ「${ms.name}」を獲得した！`);
        }
      }
    }
    p.hp = Math.min(maxHp(p), p.hp);
    p.mp = Math.min(maxMp(p), p.mp);
    if (prevPts === 0 && tree.route) { try { queueRouteStory(p, tree); } catch (e) {} }
    save(); checkAchievements('sp'); renderHUD(); renderStatus();
    // チュートリアル step 41: 現キャラの初期スキルを取得したら step 5 へ
    if (G.tutorial && !G.tutorial.done && G.tutorial.step === 41) {
      const tutTgt = getCharTutorialTarget(p.skin);
      if (G.p.skills[tutTgt.skillId]) {
        G._ngOpen = false;
        setTimeout(() => tutStep(5), 400);
      }
    }
  },
  spAllocReset(d) {
    if (G._stSel && d) delete G._stSel[d.tree];
    G._ngSel = null;
    // ツリーリセット（確認フラグ）
    const p = G.p;
    const key = 'resetTree_' + d.tree;
    if (!G[key]) {
      G[key] = true;
      renderStatus();
      setTimeout(() => { if (G[key]) { delete G[key]; if (G.view === 'status') renderStatus(); } }, 4000);
      return;
    }
    delete G[key];
    const trees = getCharTrees(p && p.skin);
    const tree = trees.find(t => t.id === d.tree) || SKILL_TREES.find(t => t.id === d.tree);
    if (!tree) return;
    const cost = skillResetCost(p);
    if (p.gold < cost) { toast(`リセットには ${fmt(cost)}G 必要です`); return; }
    p.gold -= cost;
    const pts = p.skillPts[d.tree] || 0;
    // SPを返還
    p.sp += pts;
    p.skillPts[d.tree] = 0;
    if (p.chars && p.chars[p.skin]) p.chars[p.skin].skillPts[d.tree] = 0;
    // このツリーのスキル・パッシブを削除
    for (const ms of tree.milestones) {
      if (ms.id) delete p.skills[ms.id];
      if (ms.passive) delete p.passiveSkills[ms.passive];
    }
    // 進化枠が解放条件を満たさなくなった場合、その枠もリセット
    const checkTrees = trees.some(t => t.id === d.tree) ? trees : SKILL_TREES;
    for (const evoTree of checkTrees) {
      if (evoTree.id === checkTrees[0].id) continue;
      if (!evoTree.unlockWhen(p) && (p.skillPts[evoTree.id] || 0) > 0) {
        const evoPts = p.skillPts[evoTree.id];
        p.sp += evoPts;
        p.skillPts[evoTree.id] = 0;
        if (p.chars && p.chars[p.skin]) p.chars[p.skin].skillPts[evoTree.id] = 0;
        for (const ms of evoTree.milestones) {
          if (ms.id) delete p.skills[ms.id];
          if (ms.passive) delete p.passiveSkills[ms.passive];
        }
        toast(`「${evoTree.name}」の条件を満たさなくなりリセットされました`);
      } else if (evoTree.stage2When && !evoTree.stage2When(p) && (p.skillPts[evoTree.id] || 0) > 10) {
        const excess = p.skillPts[evoTree.id] - 10;
        p.sp += excess;
        p.skillPts[evoTree.id] = 10;
        if (p.chars && p.chars[p.skin]) p.chars[p.skin].skillPts[evoTree.id] = 10;
        for (const ms of evoTree.milestones) if (ms.sp > 10) {
          if (ms.id) delete p.skills[ms.id];
          if (ms.passive) delete p.passiveSkills[ms.passive];
        }
        toast(`「${evoTree.name}」の第2段階が未解放となり10SPに戻りました`);
      }
    }
    // 未習得となった装備スキルをスロットから外す
    for (let i = 0; i < 3; i++) {
      const sid = p.equippedSkills[i];
      if (sid && !p.skills[sid]) p.equippedSkills[i] = null;
    }
    p.hp = Math.min(maxHp(p), p.hp);
    p.mp = Math.min(maxMp(p), p.mp);
    save();
    toast(`「${tree.name}」のSPをリセットしました`);
    renderHUD(); renderStatus();
  },
  equipSkill(d) {
    // d.id: skill id, d.slot: 0/1/2
    const p = G.p;
    const slot = Number(d.slot);
    if (slot < 0 || slot > 2) return;
    const id = d.id;
    if (!p.skills[id]) return;
    // 既に別スロットに装備中なら外す
    for (let i = 0; i < 3; i++) if (p.equippedSkills[i] === id) p.equippedSkills[i] = null;
    p.equippedSkills[slot] = id;
    if (G._skPick) closeModal();
    if (p.chars && p.chars[p.skin]) p.chars[p.skin].equippedSkills = p.equippedSkills;
    save(); renderStatus();
    toast(`スロット${slot + 1}に「${SK[id].name}」をセットした`);
    { const c = genConflictNames(p); if (c.length && c.includes(SK[id].name)) setTimeout(() => toast(`⚠ ${c.join('と')}は同時に使えません`), 1200); }
    // チュートリアル step 5: 現キャラの初期スキルをスロットに装備したら完了
    if (G.tutorial && !G.tutorial.done && G.tutorial.step === 5) {
      const tutTgt = getCharTutorialTarget(p.skin);
      if (id === tutTgt.skillId) {
        setTimeout(() => tutStep(6), 400);
      }
    }
  },
  unequipSkill(d) {
    const p = G.p;
    const slot = Number(d.slot);
    if (slot < 0 || slot > 2) return;
    const name = p.equippedSkills[slot] ? SK[p.equippedSkills[slot]]?.name : '';
    p.equippedSkills[slot] = null;
    if (G._skPick) closeModal();
    if (p.chars && p.chars[p.skin]) p.chars[p.skin].equippedSkills = p.equippedSkills;
    save(); renderStatus();
    if (name) toast(`スロット${slot + 1}から「${name}」を外した`);
  },
  openSkillPick(d) { openSkillPick(d.slot); },
  skPickCat(d) { if (G._skPick && d && d.tab) { G._skPick.cat = d.tab; renderSkillPick(); } },
  goLearnSkill() { G.view = 'status'; G.statusTab = 'skill'; renderAll(); },
  charSlide(d) { const t = $('#sl-track'); if (!t) return; const cur = G._slideIdx || 0; charSlideTo(d && d.i !== undefined ? +d.i : cur + (+d.d || 0), true); },
  openCharModal() { openCharModal(); },
  openTitleModal() { openTitleModal(); },
  changeSkin(d) {
    G._skinPick = null;
    if (G.run) { toast('ダンジョン攻略中はキャラを変更できません'); return; }
    const id = d && d.id;
    if (!CHAR_SKINS.find(s => s.id === id)) return;
    G.p.skin = id;
    syncActiveCharState(G.p);
    G.p.hp = Math.min(maxHp(G.p), G.p.hp);
    G.p.mp = Math.min(maxMp(G.p), G.p.mp);
    const spEl = $('#spr-player');
    if (spEl) spEl.innerHTML = getPlayerSVG();
    save(); renderHUD(); closeModal(); renderStatus();
    const skin = CHAR_SKINS.find(s => s.id === id);
    toast(`キャラクターを「${skin.name}（${skin.job}）」に変更しました`);
  },
  selectStartChar(d) {
    const id = d && d.id;
    if (!CHAR_SKINS.find(s => s.id === id)) return;
    G._charSelectPick = id;
    openCharSelectModal(id);
  },
  confirmStartChar() {
    const id = G._charSelectPick;
    if (!id || !CHAR_SKINS.find(s => s.id === id)) return;
    G.p.skin = id;
    syncActiveCharState(G.p);
    G.p.hp = maxHp(G.p);
    G.p.mp = maxMp(G.p);
    G._charSelectOpen = false;
    closeModal();
    save();
    renderAll();
    tutStartAfterCharSelect();
  },
  closeV9Notice() {
    if (G.p) { G.p.v9ResetNoticePending = false; save(); }
    closeModal();
  },
  autoEquipNow() { const n = equipBest(); if (n) (G.p.goalFlags = G.p.goalFlags || {}).equip = true; save(); toast(n ? '最強の装備に切り替えました' : 'すでに最強の装備です'); renderAll(); },
  autoEquipToggle() { G.opts.autoEquip = !G.opts.autoEquip; G.opts.autoEquipV2 = true; save(); renderStatus(); },
  seToggle() { G.opts.se = G.opts.se === false; save(); refreshSoundUi(); Sound.play('click'); },
  bgmToggle() { G.opts.bgm = !G.opts.bgm; Sound.unlock(); Sound.bgmUpdate(); save(); refreshSoundUi(); },
  seVolSet(d) { G.opts.seVol = Number(d.v); save(); refreshSoundUi(); Sound.play('heal'); },
  bgmVolSet(d) { G.opts.bgmVol = Number(d.v); Sound.bgmUpdate(); save(); refreshSoundUi(); },
  fxMode(d) {
    const v = d && d.v; if (!['off', 'lite', 'full'].includes(v)) return;
    G.opts.fx = v !== 'off';
    if (v === 'lite') G.opts.fxLite = true; else if (v === 'full') delete G.opts.fxLite;
    if ((v === 'off' || v === 'lite') && typeof clearAllBattleFx === 'function') clearAllBattleFx();
    save(); renderStatus(); if (G.run) renderBattle();
  },
  fxToggle() { G.opts.fx = G.opts.fx === false; if (!G.opts.fx && typeof clearAllBattleFx === 'function') clearAllBattleFx(); save(); renderStatus(); if (G.run) renderBattle(); },
  reset() {
    if (G.run) { toast('探索中は初期化できません'); return; }
    if (!G.resetArm) { G.resetArm = true; renderStatus(); setTimeout(() => { if (G.resetArm) { G.resetArm = false; if (G.view === 'status') renderStatus(); } }, 4000); return; }
    G.resetArm = false; G.p = newPlayer(); G.last = null;
    G.view = 'town'; G.townView = 'plaza';
    // チュートリアルフラグも削除
    try { localStorage.removeItem(TUT_SAVE_KEY); } catch (e) {}
    G.tutorial = null; tutHide();
    save();
    toast('セーブデータを初期化しました'); renderAll();
    // tutInitの遅延をなくし即座に開始（遅延中にユーザーが操作するのを防ぐ）
    tutInit();
    // 初期化したらタイトルへ戻る（起動直後と同じ。裏でキャラ選択が待っていて、「はじめる」でプロローグ→キャラ選択へ進む）
    try { showTitle(true); } catch (e) {}
  },
  debugDrops() {   // テスト用: 鐘のしずくを100個もらう（TEST版のみ）
    if (!IS_DEV_BUILD) return;
    ensureGacha(G.p).drops += 100; save(); renderAll(); toast('💧 鐘のしずく +100（テスト用）');
  },
  debugAdReset() {
    if (!IS_DEV_BUILD) return;
    const a = ensureIap(G.p).ads; a.drops = 0; a.charm = 0; a.daily = 0; save(); renderAll(); toast('広告の回数をリセットしました');
  },
  // テスト用: 全種類の武器・防具（★1〜5 × レア度4種）とアクセサリー（5種 × ★1〜5）をバッグに追加
  debugAllGear() {
    if (!IS_DEV_BUILD) return;
    if (G.run) { toast('探索中は使えません'); return; }
    const p = G.p, cnt = { weapon: 0, armor: 0, acc: 0 };
    // 全部入るようにバッグ容量を上限まで広げる（テスト用）
    p.bagCap = Math.max(p.bagCap || BAG_CAP, Math.min(MAX_BAG_CAP, p.bag.length + 2 * SMITH_MAX_STAR * 4 + Object.keys(ACC_KINDS).length * SMITH_MAX_STAR));
    const add = o => { if (p.bag.length >= p.bagCap) return; p.bag.push(mkItem(p, o)); cnt[o.slot]++; };
    // ★ごとに 武器4 → 防具4 → アクセ5種 の順に追加（容量が足りなくても各種類が出るように）
    for (let star = 1; star <= SMITH_MAX_STAR; star++) {
      for (let r = 0; r < 4; r++) add({ slot: 'weapon', star, rarity: r, roll: 1 });
      for (let r = 0; r < 4; r++) add({ slot: 'armor', star, rarity: r, roll: 1 });
      Object.keys(ACC_KINDS).forEach((kind, k) => add({ slot: 'acc', kind, star, rarity: (star + k) % 4, roll: 1 }));
    }
    save(); toast(`テスト用装備を追加（武器${cnt.weapon}・防具${cnt.armor}・アクセ${cnt.acc}）`); renderAll();
  },
  // テスト用: 「エンディング後」の状態を入れ切りする（住人の「もうひとつの話」など、エンディング後の表示の確認用。TEST版のみ）
  debugEnding() {
    if (!IS_DEV_BUILD) return;
    const p = G.p; p.ending = !p.ending;
    if (p.ending) { p.part1Cleared = true; p.unlockNoticeShown = true; }
    save(); renderAll(); toast(p.ending ? 'エンディング後の状態にしました（テスト用）' : 'エンディング前の状態に戻しました（テスト用）');
  },
  // テスト用: 「物語を見返す」でキャラ別の後日談6本を全部押せるようにする（TEST版のみ・再読み込みで元に戻る）
  debugEpiAll() { if (!IS_DEV_BUILD) return; G.epiAll = !G.epiAll; renderAll(); toast(G.epiAll ? 'キャラ別の後日談を全解放しました（テスト用）' : '全解放を解除しました'); },
  // テスト用: 複数コマ（6枚版）の攻撃モーションを、3枚版に戻して見比べる（TEST版のみ・再読み込みで元に戻る）
  debugGifIdle() { if (!IS_DEV_BUILD) return; G.gifIdleOff = !G.gifIdleOff; renderAll(); toast(G.gifIdleOff ? 'GIF版の立ち絵・待機を止めて、元の立ち絵に戻しました（テスト用）' : 'GIF版の立ち絵・待機に戻しました'); },
  debugGif3() { if (!IS_DEV_BUILD) return; G.gif3 = !G.gif3; renderAll(); toast(G.gif3 ? '攻撃モーションを3枚版にしました（テスト用）' : '攻撃モーションを6枚版に戻しました'); },
  // テスト用: CGを全部解放して見られるようにする（TEST版のみ・再読み込みで元に戻る）
  debugCgAll() { if (!IS_DEV_BUILD) return; G.cgAll = !G.cgAll; renderAll(); toast(G.cgAll ? 'CGを全開放しました（テスト用）' : 'CGの全開放を解除しました'); },
  // テスト用: 住人の「もうひとつの話」と、キャラ別の後日談を、未視聴に戻す（TEST版のみ。流れを何度も確認するため）
  debugStoryReset() {
    if (!IS_DEV_BUILD) return;
    const seen = ((G.p.story || {}).seen) || {}; let n = 0;
    for (const k of Object.keys(seen)) if (/^(NPC_|EPI_)/.test(k)) { delete seen[k]; n++; }
    save(); renderAll(); toast(`住人の話・後日談を未視聴に戻しました（${n}件・テスト用）`);
  },
  // テスト用: エンディング後の後日談を再生する（TEST版のみ）
  debugEpilogue() {
    if (!IS_DEV_BUILD) return;
    if (G.run) { toast('探索中は使えません'); return; }
    if (!STORY.EPI) { toast('後日談がありません'); return; }
    playStory('EPI');
  },
  // テスト用: スキル習得の確認用にSPを+100（テスト版のみ）
  debugCoins() {   // テスト用: 回廊コイン +200,000（このキャラの分・TEST版のみ）
    if (!IS_DEV_BUILD) return;
    const p = G.p; p.tower = p.tower || { best: 0, coins: 0, totalCoins: 0, title: null, titles: [] };
    p.tower.coins = (p.tower.coins || 0) + 200000; save(); renderAll(); toast('テスト用：回廊コインを+200,000しました');
  },
  debugLvCap() {   // テスト用: いまのキャラのLvを、いまの上限まで上げる（TEST版のみ）
    if (!IS_DEV_BUILD) return;
    const p = G.p; p.lv = lvCapOf(p); p.exp = 0; save(); renderAll(); toast(`テスト用：Lv${p.lv}にしました`);
  },
  debugSp() {
    if (!IS_DEV_BUILD) return;
    G.p.sp = (G.p.sp || 0) + 100; save(); toast('テスト用：SPを+100しました'); renderAll();
  },
  skillPreview(d) { if (d && d.id && SK[d.id]) openSkillPreviewModal(d.id); },
  fxpReplay() { fxPreviewPlay(); },
  fxpLoop() { _fxPv.loop = !_fxPv.loop; if (!_fxPv.loop) clearTimeout(_fxPv.tLoop); else fxPreviewPlay(); renderFxPreviewCtrl(); },
  fxpEnemy(d) { _fxPv.enemy = (d && d.v) === 'boss' ? 'boss' : 'mob'; renderFxPreviewArena(); renderFxPreviewCtrl(); fxPreviewPlay(); },
  openFxDebug() {
    if (!IS_DEV_BUILD) return;
    openFxDebugModal();
  },
  fxDbgSkill(d) {
    if (!IS_DEV_BUILD || !d || !d.id) return;
    const s = SK[d.id];
    playSkillFx(d.id, (s && s.hits) || 1, fxDebugTarget());
  },
  fxDbgSpeed(d) {
    if (!IS_DEV_BUILD) return;
    const v = Number(d && d.v);
    if ([1, 2, 4].includes(v)) { _fxDbgState.speed = v; renderFxDebugControls(); }
  },
  fxDbgRageToggle() {
    if (!IS_DEV_BUILD) return;
    _fxDbgState.raged = !_fxDbgState.raged;
    renderFxDebugArena();
    renderFxDebugControls();
  },
  fxDbgRageBurst() {
    if (!IS_DEV_BUILD) return;
    _fxDbgState.raged = true;
    renderFxDebugArena();
    renderFxDebugControls();
    triggerRageFx(fxDebugTarget());
  },
  fxDbgBuff(d) {
    if (!IS_DEV_BUILD) return;
    const b = (d && d.v) || 'none';
    if (['none', 'atk', 'def', 'all'].includes(b)) {
      _fxDbgState.buff = b;
      syncBuffAura(fxDebugTarget());
      renderFxDebugControls();
    }
  },
  fxDbgEnemy(d) {
    if (!IS_DEV_BUILD) return;
    const e = (d && d.v) === 'boss' ? 'boss' : 'mob';
    _fxDbgState.enemy = e;
    renderFxDebugArena();
    renderFxDebugControls();
  },
  fxDbgPoseChar(d) {
    if (!IS_DEV_BUILD) return;
    fxDbgPoseStop(); _fxDbgState.pchar = d.id; _fxDbgState.pout = null; renderFxDebugArena(); renderFxDebugControls();
  },
  fxDbgPoseOutfit(d) {
    if (!IS_DEV_BUILD) return;
    const sk = fxDbgPoseSkin(); let v = d.v === 'cur' ? null : (/^\d+$/.test(d.v) ? parseInt(d.v, 10) : d.v);
    if (v !== null && !fxDbgOutfitList(sk).some(x => x[0] === v)) return;
    fxDbgPoseStop(); _fxDbgState.pout = v; renderFxDebugArena(); renderFxDebugControls();
  },
  fxDbgPose(d) {
    if (!IS_DEV_BUILD) return;
    if (d.v === 'seq') { fxDbgPoseSeq(); return; }
    fxDbgPoseStop(); fxDbgPoseSet(d.v); renderFxDebugControls(); const lb = $('#fxd-pose-label'); if (lb) { const sk = fxDbgPoseSkin(), a = fxDbgPoseArt(sk, d.v); lb.textContent = `${sk.name}：${(FXD_POSES.find(x => x[0] === d.v) || [])[1] || ''}${a.has ? '' : '（この絵はまだ無いので、通常の絵のまま）'}`; }
  },
  fxDbgStop() {
    if (!IS_DEV_BUILD) return;
    _fxDbgState.raged = false;
    _fxDbgState.buff = 'none';
    clearAllBattleFx(fxDebugTarget());
    renderFxDebugArena();
    renderFxDebugControls();
  },
  smithHelp() { $('#m-sheet').innerHTML = smithHelpHtml(); $('#modal').hidden = false; G.modalOpen = true; },
  smithHelpClose() { closeModal(); },
  smithBag() { G.smithBag = true; renderTown(); },
  smithBagClose() { G.smithBag = false; renderTown(); },
  smithTab(d) { G.smithTab = d.t; renderTown(); },
  toggleCharm(d) { G.useCharm = !G.useCharm; if (G.useCharm && !((G.p.charms || 0) > 0)) G.useCharm = false; renderTown(); },
  smithUpgrade(d) { smithUpgrade(d.id); },
  smithReforge(d) { smithReforge(d.id); },
  // 品質リロール: 高額なので1回目は確認待ち、4秒以内にもう一度押すと実行
  smithRerollQuality(d) {
    if (G._rrArm !== String(d.id)) { G._rrArm = String(d.id); renderAll(); setTimeout(() => { if (G._rrArm === String(d.id)) { G._rrArm = null; try { renderAll(); } catch (e) {} } }, 4000); return; }
    smithRerollQuality(d.id);
  },
  buyShop(d) { buyShopItem(d.id); },
  buyBuildBook() { buyBuildBook(); },
  npcTalk(d) { npcTalk(d.f); },
  openCredits() { showCredits(); },
  openPrivacy() { openPrivacyPolicy(); },
  toTitle() { if (G.run) { toast('探索中はタイトルに戻れません'); return; } try { closeModal(); } catch (e) {} showTitle(true); },
  gachaGenre(d) { if (GACHA_GENRES.some(x => x.k === d.g)) { G.gcGenre = d.g; renderTown(); } },
  gachaPull(d) { const res = gachaPull(Number(d.n) === 10 ? 10 : 1, G.gcGenre); if (res) { renderTown(); renderHUD && renderHUD(); openGachaResult(res); queueOutfitStories(res); } },
  gachaEquip(d) { const g = ensureGacha(G.p); if (!COS_SLOTS.some(s => s.k === d.slot)) return; if (!d.id) g.eq[d.slot] = null; else if (g.owned['cos:' + d.id] && cosById(d.id) && cosById(d.id).slot === d.slot) g.eq[d.slot] = d.id; save(); renderTown(); },
  gachaCollection() { G._gc = null; openGachaCollection('cos'); },
  gcTab(d) { openGachaCollection(d.tab); },
  gcTry(d) { const st = gcState(); if (!COS_SLOTS.some(s => s.k === d.slot)) return; if (!d.id) st.eq[d.slot] = null; else if (cosById(d.id) && cosById(d.id).slot === d.slot) st.eq[d.slot] = d.id;
    const vk = CHAR_SKINS.find(h => h.id === (st.view || G.p.skin || 'ruby'));
    if (d.id && vk && hairCosSelected(d.id) && hairUnsupported(vk.id)) { openGachaCollection(null, true); openHairNoEffectModal(vk.name, 'gcBack'); return; }   // 試着でも染めが効かないことを案内
    openGachaCollection(null, true); },
  gcBack() { openGachaCollection(null, true); },
  gcFrame(d) { const st = gcState(); st.frame = d.id && DEX_FRAMES.some(f => f.id === d.id) ? d.id : null; openGachaCollection(null, true); },
  gcOutfit(d) { const st = gcState(), t = /^\d+$/.test(String(d.tier)) ? Number(d.tier) : String(d.tier || ''); if (!CHAR_SKINS.some(h => h.id === d.skin) || (t && !outfitValid(d.skin, t))) return; st.outfit[d.skin] = t; st.view = d.skin; openGachaCollection(null, true); },
  gcTitle(d) { const p = G.p, g = ensureGacha(p); if (!g.owned['title:' + d.id]) { toast('未入手の称号です'); return; } p.tower = p.tower || { best: 0, coins: 0, totalCoins: 0, title: null, titles: [] }; p.tower.title = p.tower.title === d.id ? null : d.id; save(); openGachaCollection(null, true); },
  gcApply() {
    const g = ensureGacha(G.p), st = gcState();
    for (const s of COS_SLOTS) { const id = st.eq[s.k]; if (id && !g.owned['cos:' + id]) { toast('未入手の景品は反映できません'); return; } }
    if (st.frame && !g.owned['frame:' + st.frame]) { toast('未入手の景品は反映できません'); return; }
    for (const h of CHAR_SKINS) { const t = st.outfit[h.id] || 0; if (t && !g.owned['outfit:o_' + h.id + '_' + t]) { toast('未入手の景品は反映できません'); return; } }
    for (const h of CHAR_SKINS) { const f = st.fin[h.id]; if (f && !g.owned['fin:' + f]) { toast('未入手の景品は反映できません'); return; } }
    for (const s of COS_SLOTS) g.eq[s.k] = st.eq[s.k] || null;
    for (const h of CHAR_SKINS) g.fin[h.id] = st.fin[h.id] || null;
    for (const h of CHAR_SKINS) g.outfit[h.id] = st.outfit[h.id] || 0;
    g.frame = st.frame || null; save(); toast('見た目を変更した'); G._gc = null; openGachaCollection(); renderTown(); renderAll();
    const hk = CHAR_SKINS.find(h => h.id === (G.p.skin || 'ruby'));
    if (hk && hairCosSelected(g.eq.tint) && hairUnsupported(hk.id)) openHairNoEffectModal(hk.name);   // 染めが効かないキャラで装備したときの案内
  },
  gcFin(d) {
    const st = gcState(), f = d.id ? finById(d.id) : null;
    if (!CHAR_SKINS.some(h => h.id === d.skin) || (d.id && (!f || f.skin !== d.skin))) return;
    st.fin[d.skin] = d.id || null; st.view = d.skin; st.finPlay = d.id || '';
    openGachaCollection(null, true); setTimeout(() => gcFinPlay(), 40);
  },
  gcFinPlay() { gcFinPlay(); },
  openLookModal() { G._lookTab = G._lookTab || 'outfit'; openLookModal(); },
  lmTab(d) { openLookModal(d.tab); },
  lmOutfit(d) { ACTS.lookOutfit(d); openLookModal(null, true); },
  lmCos(d) { ACTS.lookCos(d); openLookModal(null, true); },
  lmFrame(d) { ACTS.gachaFrame(d); renderAll(); openLookModal(null, true); },
  lmFin(d) {
    const p = G.p, g = ensureGacha(p), f = d.id ? finById(d.id) : null, sk = p.skin || 'ruby';
    if (d.id && (!f || f.skin !== sk || !g.owned['fin:' + f.id])) { toast('未入手のトドメ演出です'); return; }
    g.fin[sk] = d.id || null; save(); openLookModal(null, true); setTimeout(() => lmPlay(), 40);
  },
  lmPlay() { lmPlay(); },
  gcAtk() { const st = gcState(); st.atk = !st.atk; openGachaCollection(null, true); },
  gcReset() { G._gc = null; openGachaCollection(); },
  gcClose() { gcClose(); },
  gcSkip() { gachaRevealEnd(); },
  gachaFrame(d) { const g = ensureGacha(G.p); if (!d.id) g.frame = null; else if (g.owned['frame:' + d.id]) g.frame = d.id; save(); renderTown(); },
  loginClaim() { loginClaim(); },
  openStoryList() { openStoryList(); },
  storyPlay(d) { closeModal(); playStory(d.id); },
  hintOk(d) { const p = G.p; if (!p.hints) p.hints = {}; p.hints[d.k] = true; save(); renderAll(); },
  goalGo(d) {
    const t = d.g;
    if (t === 'dungeon') { G.view = 'dungeon'; }
    else { G.view = 'status'; G.statusTab = t; }
    renderAll();
  },
  hideGoals() { G.p.goalsHidden = true; save(); renderAll(); },
  showGoals() { G.p.goalsHidden = false; save(); renderAll(); },
  tutRestart() {
    if (G.run) { toast('ダンジョン攻略中はできません'); return; }
    G.tutorial = { step: 0 }; G._charSelectOpen = false; G.view = 'town'; G.townView = 'plaza';
    try { localStorage.removeItem(TUT_SAVE_KEY); } catch (e) {}
    renderAll(); tutIntro(() => tutStep(0));
  },
  switchBuild(d) { switchBuild(d.i); },
  resetAllTrees() { resetAllTrees(); },
  renameBuild() {
    const p = G.p, c = p.chars[p.skin], el = $('#build-name');
    if (!el) return;
    const nm = el.value.replace(/\s+/g, ' ').trim().slice(0, 8);
    if (!nm) { toast('名前を入力してください'); return; }
    c.builds[c.activeBuild].name = nm; save(); toast('ビルド名を変更した'); renderStatus();
  },
  expandBag() { expandBag(); },
  autoSellRaritySet(d) {
    const v = Number(d.v);
    if (v >= -1 && v <= 3) { G.autoSellRarity = v; save(); renderTown(); }
  },
  mRetry() {
    const l = G.last; closeModal();
    if (l && l.daily) launchWith('⏳ 日替わりダンジョン', () => startDailyRun(l.daily.df));
    else if (l && l.tower) launchWith('🗼 回廊', () => startTowerRun(), 'tower');
    else if (l && l.abyss) launchWith(`🌀 深淵　難度${l.abyss.lv}`, () => startAbyssRun(l.abyss.lv));
    else if (l) startRunGuarded(l.d.id, l.df.id);
  },
  abyssSel(d) { G.abyssLv = Number(d.lv) || 1; renderDungeonSelect(); },
  goAbyss() { const lv = G.abyssLv || 1; launchWith(`🌀 深淵　難度${lv}`, () => startAbyssRun(lv)); },
  goTower() { launchWith('🗼 回廊', () => startTowerRun(), 'tower'); },
  goDaily() { const df = G.dailyDf; launchWith('⏳ 日替わりダンジョン', () => startDailyRun(df)); },
  dgTab(d) { G.dgTab = ['daily', 'weekly', 'cycle', 'goal'].includes(d.tab) ? d.tab : 'normal'; renderDungeonSelect(); },
  goWeekly() { launchWith('📅 週課', () => startWeeklyRun(), 'weekly'); },
  cycleSel(d) { const c = ensureCycle(G.p), n = Number(d.n) || 0; if (n <= cycleOpen(G.p)) c.sel = n; save(); renderDungeonSelect(); },
  cycleShop() { openCycleShop(); },
  cycleBuy(d) { if (cycleBuy(d.id)) openCycleShop(); },
  dailyDf(d) { if (DAILY_DIFFS.some(x => x.id === d.df)) { G.dailyDf = d.df; try { localStorage.setItem(DAILY_DF_KEY, d.df); } catch (e) {} renderDungeonSelect(); } },
  openDex() { openDexModal(G.dexTab || 'enemies'); },
  openAch() { openDexModal('ach'); },
  dexFilter(d) { G.dexFilter = d.v; openDexModal(G.dexTab || 'enemies'); },
  cgView(d) { openCgViewer(d && d.id); },
  finCutView(d) { openFinCutViewer(d && d.k); },
  finCharView(d) { const es = finCutSlots(G.p).filter(e => e.sk.id === (d && d.c) && !e.locked); if (es[0]) openFinCutViewer(es[0].k); },
  chrView(d) { openCharViewer(d && d.id); },
  npcView(d) { openNpcViewer(d && d.id); },
  dexTab(d) { openDexModal(d.tab || 'enemies'); },
  equipStatusTitle(d) {
    const p = G.p;
    p.tower = p.tower || { best: 0, coins: 0, totalCoins: 0, title: null, titles: [] };
    if (!(p.tower.titles || []).includes(d.id)) return;
    p.tower.title = p.tower.title === d.id ? null : d.id;
    save(); renderStatus(); refreshTitleModal();
  },
  dexEnemy(d) { openEnemyInfo(d.id); },
  enemyMotion(d) { enemyMotion(d.m); },
  enemyInfoClose() { (G._eiTimers || []).forEach(clearTimeout); G._eiTimers = []; openDexModal('enemies'); },
  dexGear(d) { openGearInfo(d.slot, d.star, null, 'dex'); },
  dexHint(d) {
    const el = $('#dex-hint-box');
    if (!el) return;
    const h = DEX_ITEM_HINTS[d.hkey] || '';
    el.textContent = d.label ? `${d.label}: ${h}` : h;
  },
  claimDex(d) {
    const res = claimDexReward(d.key);
    if (res && res.ok) openDexModal(G.dexTab || 'enemies');
  },
  towerRanking() { G.rankMsg = ''; openRankingModal(); },
  saveRankOptIn() {
    if (!isRankingSubmitConfigured()) { toast('ランキング送信は準備中です'); return; }
    const p = G.p; p.tower = p.tower || { best: 0, coins: 0, totalCoins: 0, title: null, titles: [], nick: '', rankOptIn: false, sentBest: 0 };
    const inEl = $('#rk-nick'), chkEl = $('#rk-agree'), msgEl = $('#rk-form-msg');
    const nc = cleanRankNick(inEl ? inEl.value : '');
    if (!nc.ok) { if (msgEl) msgEl.textContent = nc.error; toast(nc.error); return; }
    if (!chkEl || !chkEl.checked) {
      const m = '同意のチェックを入れてください';
      if (msgEl) msgEl.textContent = m; toast(m); return;
    }
    p.tower.nick = nc.name;
    p.tower.rankOptIn = true;
    save();
    G.rankMsg = '送信設定を保存しました';
    toast(G.rankMsg);
    openRankingModal();
  },
  clearRankOptIn() {
    const p = G.p;
    if (p.tower) { p.tower.rankOptIn = false; save(); }
    G.rankMsg = 'ランキング送信を解除しました';
    toast(G.rankMsg);
    openRankingModal();
  },
  async manualRankSubmit() {
    const p = G.p;
    await submitTowerRank(p && p.tower ? towerBestAll(p) : 0, { manual: true });
    if (G.modalOpen && $('#rk-submit-box')) openRankingModal();
  },
  pickBless(d) { pickBlessing(d.id); },
  towerBlessList() { openBlessListModal(); },
  closeTowerModal() { if (G._brPick && $('#fxp-arena')) { fxPreviewStop(); renderBranchPick(); return; }
    if (G._skPick && $('#fxp-arena')) { fxPreviewStop(); renderSkillPick(); return; } closeModal(); },
  openRecovery() { openRecoveryModal(G._saveBlocked ? 'セーブデータを読み込めませんでした。' : ''); },
  recoverRestore(d) { recoveryRestore(Number(d.idx)); },
  recoverNew() { recoveryNew(); },
  reloadPage() { try { location.reload(); } catch (e) {} },
  towerShop() { openTowerShopModal(); },
  buyTowerShop(d) {
    const p = G.p, item = TOWER_SHOP.find(x => x.id === d.id);
    if (!item || !p.ending) return;
    p.tower = p.tower || { best: 0, coins: 0, totalCoins: 0, title: null, titles: [] };
    if (p.tower.coins < item.price) { toast('回廊コインが足りません'); return; }
    if (p.bag.length >= (p.bagCap || BAG_CAP)) { toast('バッグがいっぱいです'); return; }
    p.tower.coins -= item.price;
    const it = mkItem(p, { slot: item.slot, star: item.star, rarity: 4, roll: 1.0 });
    const out = receiveItem(it);
    save();
    toast(`${itemName(it)}を手に入れた！${out === 'equipped' ? '（装備）' : ''}`);
    openTowerShopModal(); renderTown();
  },
  buyTowerTitle(d) {
    const p = G.p, t = TOWER_TITLES.find(x => x.id === d.id && x.price);
    if (!t || !p.ending) return;
    p.tower = p.tower || { best: 0, coins: 0, totalCoins: 0, title: null, titles: [] };
    if (p.tower.titles.includes(t.id)) return;
    if (p.tower.coins < t.price) { toast('回廊コインが足りません'); return; }
    p.tower.coins -= t.price;
    p.tower.titles.push(t.id);
    p.tower.title = t.id;
    save();
    toast(`称号「${t.name}」を獲得した！`);
    openTowerShopModal();
  },
  buyTowerPrep(d) {
    const p = G.p, it = TOWER_PREP[d.id], key = d.id === 'pack' ? 'packs' : 'book';
    if (!it || !p.ending) return;
    p.tower = p.tower || { best: 0, coins: 0, totalCoins: 0, title: null, titles: [] };
    if ((p.tower[key] || 0) >= it.maxStock) { toast(`${it.name}は${it.maxStock}個までです`); return; }
    if (p.tower.coins < it.price) { toast('回廊コインが足りません'); return; }
    p.tower.coins -= it.price; p.tower[key] = (p.tower[key] || 0) + 1;
    save(); toast(`${it.name}を手に入れた！（次の塔ランで使う）`); openTowerShopModal();
  },
  buyTowerAmulet(d) {
    const p = G.p, am = TOWER_AMULETS[d.id], key = d.id === 'def' ? 'amDef' : 'amAtk';
    if (!am || !p.ending) return;
    p.tower = p.tower || { best: 0, coins: 0, totalCoins: 0, title: null, titles: [] };
    const lv = p.tower[key] || 0;
    if (lv >= am.prices.length) return;
    if (p.tower.coins < am.prices[lv]) { toast('回廊コインが足りません'); return; }
    p.tower.coins -= am.prices[lv]; p.tower[key] = lv + 1;
    save(); toast(`${am.name}がLv${lv + 1}になった！`); openTowerShopModal();
  },
  buyTrain(d) {   // 鍛錬（クリア後・キャラ別・回廊コイン）
    const p = G.p, k = d.id, key = TRAIN_CFG.keys[k];
    if (!key || !p.ending) return;
    p.tower = p.tower || { best: 0, coins: 0, totalCoins: 0, title: null, titles: [] };
    const lv = trainLv(p, k);
    if (lv >= TRAIN_CFG.maxLv) return;
    const price = TRAIN_CFG.prices[lv];
    if (p.tower.coins < price) { toast('回廊コインが足りません'); return; }
    p.tower.coins -= price; p.tower[key] = lv + 1;
    save(); toast(`鍛錬「${TRAIN_CFG.names[k]}」がLv${lv + 1}になった！`); openTowerShopModal();
  },
  buyLvBreak() {   // 上限解放（クリア後・キャラ別・回廊コイン）
    const p = G.p;
    if (!p.ending) return;
    p.tower = p.tower || { best: 0, coins: 0, totalCoins: 0, title: null, titles: [] };
    const n = lvBreakN(p), st = LV_BREAK.steps[n];
    if (!st) return;
    if (p.lv < lvCapOf(p)) { toast(`Lv${lvCapOf(p)}に到達すると解放できます`); return; }
    if (p.tower.coins < st.price) { toast('回廊コインが足りません'); return; }
    p.tower.coins -= st.price; p.tower.lvBrk = n + 1;
    save(); toast(`レベル上限が${st.cap}になった！`); openTowerShopModal();
  },
  masteryUp(d) {
    const p = G.p, item = MASTERY_LIST.find(x => x.id === d.id);
    if (!item) return;
    if (!p.ending) { toast('本編クリア（虚空の神殿・極級）で解放されます'); return; }
    p.mastery = p.mastery || {};
    const cur = p.mastery[item.id] || 0;
    if (cur >= MASTERY_MAX) { toast('最大ランクです'); return; }
    const cost = masteryCost(cur + 1);
    if (p.sp < cost) { toast(`SPが足りません（必要: ${cost}SP）`); return; }
    p.sp -= cost;
    p.mastery[item.id] = cur + 1;
    p.hp = Math.min(maxHp(p), p.hp);
    p.mp = Math.min(maxMp(p), p.mp);
    save(); checkAchievements('sp'); renderHUD(); renderStatus();
  },
  masteryReset() {
    const p = G.p;
    if (!p.ending) return;
    const m = p.mastery || {};
    let refund = 0;
    for (const item of MASTERY_LIST) {
      const r = m[item.id] || 0;
      for (let k = 1; k <= r; k++) refund += masteryCost(k);
    }
    if (refund <= 0) { toast('リセットする極意がありません'); return; }
    const cost = skillResetCost(p);
    if (p.gold < cost) { toast(`リセットには ${fmt(cost)}G 必要です`); return; }
    p.gold -= cost;
    p.sp += refund;
    p.mastery = {};
    p.hp = Math.min(maxHp(p), p.hp);
    p.mp = Math.min(maxMp(p), p.mp);
    save(); toast(`極意をリセットし、${refund}SPが戻りました`);
    renderHUD(); renderStatus();
  },
  equipTowerTitle(d) {
    const p = G.p;
    p.tower = p.tower || { best: 0, coins: 0, totalCoins: 0, title: null, titles: [] };
    if (!p.tower.titles.includes(d.id)) return;
    p.tower.title = (p.tower.title === d.id) ? null : d.id;
    save();
    openTowerShopModal();
    if (G.view === 'status') renderStatus();
  },
  mTown() {
    const wasEnding = !!(G.last && G.last.ending);
    closeModal();
    if (wasEnding && G.p && G.p.ending && !G.p.unlockNoticeShown) {
      G.p.unlockNoticeShown = true;
      save();
      openUnlockNoticeModal();
      return;
    }
    G.view = 'town'; renderAll(); ensureLoop();
  },
  jumpNotice(d) {
    closeModal();
    if (d.to === 'tower' || d.to === 'abyss') {
      G.view = 'dungeon'; renderAll(); ensureLoop();
    } else if (d.to === 'status') {
      if (d.tab && ['hero', 'gear', 'skill', 'mastery', 'data'].includes(d.tab)) G.statusTab = d.tab;
      G.view = 'status'; renderAll(); ensureLoop();
    } else if (d.to === 'dex') {
      G.view = 'status'; renderAll(); openDexModal('enemies');
    }
  },
  async exportSaveFile() {
    const payload = buildSavePayload();
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    const fname = `rogue-save-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.json`;
    const json = JSON.stringify(payload, null, 2);
    // アプリ版: ダウンロードは使えないので、共有の画面からファイルを保存・送信してもらう
    if (monetMode() === 'native' || G._forceShareExport) {
      const r = G._forceShareExport ? G._forceShareExport(fname, json) : await shareSaveFileNative(fname, json);
      if (r === 'ok') { writeBackupMeta({ lastExportAt: Date.now() }); toast('共有の画面から、セーブファイルを保存・送信してください'); if (G.view === 'status') renderStatus(); }
      else if (r === 'cancel') { toast('書き出しをやめました'); }
      else { toast('ファイルを書き出せませんでした。コードで書き出します'); await ACTS.exportSaveCode(); }
      return;
    }
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = fname;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    writeBackupMeta({ lastExportAt: Date.now() });
    toast('セーブファイルを書き出しました');
    if (G.view === 'status') renderStatus();
  },
  async exportSaveCode() {
    const payload = buildSavePayload();
    const code = await encodeSaveCode(payload);
    writeBackupMeta({ lastExportAt: Date.now() });
    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
        copied = true;
      }
    } catch (e) {}
    if (copied) {
      toast('セーブコードをクリップボードにコピーしました');
      if (G.view === 'status') renderStatus();
    } else {
      openExportCodeModal(code);
      if (G.view === 'status') renderStatus();
    }
  },
  openImportModal() {
    if (G.run) { toast('探索中は読み込めません'); return; }
    G._pendingImport = null;
    openImportSaveModal(null, '');
  },
  async validateImportInput() {
    const el = $('#imp-code');
    const txt = el ? el.value : '';
    const res = await decodeAndValidateSaveInput(txt);
    if (!res.ok) {
      G._pendingImport = null;
      openImportSaveModal(null, res.error);
      return;
    }
    G._pendingImport = res;
    openImportSaveModal(res, '');
  },
  confirmImportSave() {
    if (G.run) { toast('探索中は読み込めません'); return; }
    const pend = G._pendingImport;
    if (!pend || !pend.payload) return;
    G._pendingImport = null;
    if (applyImportedSave(pend.payload)) {
      closeModal();
      toast('セーブデータを読み込みました');
    } else {
      openImportSaveModal(null, 'セーブデータの読み込みに失敗しました。');
    }
  },
  restoreIdbSave() {
    const pend = G._pendingIdbRestore;
    G._pendingIdbRestore = null;
    if (!pend || !pend.raw) { closeModal(); return; }
    try { localStorage.setItem(SAVE_KEY, pend.raw); } catch (e) {}
    if (load()) {
      G.tutorial = { done: true };
      try { localStorage.setItem(TUT_SAVE_KEY, '1'); } catch (e) {}
      if (typeof tutHide === 'function') tutHide();
      closeModal();
      renderAll();
      toast('前回のセーブデータを復元しました');
    } else {
      closeModal();
      toast('復元に失敗しました');
    }
  },
  dismissIdbRestore() {
    G._pendingIdbRestore = null;
    closeModal();
    if (G.tutorial && !G.tutorial.done && G.tutorial.step === 0) {
      openCharSelectModal(G._charSelectPick || null);
    }
  },
  openBugReport() {
    openBugReportModal('', false);
  },
  mailInquiry() {
    const diag = ($('#br-diag') && $('#br-diag').value) || buildBugDiag();
    const kind = ($('#br-kind') && $('#br-kind').value) || 'お問い合わせ';
    const subj = `【鐘鳴りのダンジョン】${kind}`;
    const body = `（ここに内容をご記入ください）\n\n\n--- 診断情報（削除しないでください。氏名・メールアドレスは含まれません）---\n${diag}`;
    const url = `mailto:${BUGREPORT_CFG.contactMail}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
    try { location.href = url; } catch (e) { toast(`メールアプリを開けませんでした。${BUGREPORT_CFG.contactMail} までご連絡ください`); }
  },
  redeemSubmit() {
    const el = document.getElementById('redeem-input'), r = redeemTry(el ? el.value : '');
    if (r === 'ok') { toast('4倍速を解除しました！ありがとうございます'); renderAll(); }
    else if (r === 'owned') toast('4倍速は、すでに解除されています');
    else if (r === 'locked') toast(`入力を間違えすぎました。${redeemLockLeft()}秒あとにもう一度お試しください`);
    else if (r === 'bad') toast('コードが正しくありません。もう一度確認してください');
    else toast('この環境ではコードは使えません');
  },
  toggleAnalyticsOptOut() {
    const next = !isAnalyticsOptOut();
    setAnalyticsOptOut(next);
    if (G.view === 'status') renderStatus();
  },
  async submitBugReport() {
    const kind = ($('#br-kind') && $('#br-kind').value) || '不具合';
    const text = ($('#br-text') && $('#br-text').value) || '';
    const agree = !!($('#br-agree') && $('#br-agree').checked);
    const diag = ($('#br-diag') && $('#br-diag').value) || buildBugDiag();
    if (!isBugReportConfigured()) { openBugReportModal('準備中です', true); return; }
    if (!agree) { openBugReportModal('送信への同意チェックが必要です', true); return; }
    const wait = bugReportWaitSec();
    if (wait > 0) { openBugReportModal(`連続送信は${BUGREPORT_CFG.rateLimitSec}秒に1回までです（あと${wait}秒）`, true); return; }
    const res = await sendBugReport(kind, text, diag);
    if (res.ok) {
      openBugSentModal(false);
    } else if (res.queued) {
      openBugSentModal(true);
    } else if (res.reason === 'invalid_length') {
      openBugReportModal(`内容は${BUGREPORT_CFG.textMin}〜${BUGREPORT_CFG.textMax}文字で入力してください`, true);
    } else if (res.reason === 'rate_limit') {
      openBugReportModal(`連続送信は${BUGREPORT_CFG.rateLimitSec}秒に1回までです（あと${res.wait}秒）`, true);
    } else {
      openBugReportModal('送信できませんでした', true);
    }
  }
};

