/* ================= boot ================= */
function boot() {
  let hadLocalSave = false;
  try { hadLocalSave = !!localStorage.getItem(SAVE_KEY); } catch (e) {}
  let corrupt = false;
  if (!load()) {
    G.p = newPlayer();
    if (hadLocalSave) {   // セーブはあるのに読めない＝壊れている。上書きせずに退避して保護する
      let raw = null; try { raw = localStorage.getItem(SAVE_KEY); } catch (e) {}
      if (raw) { stashCorruptSave(raw); corrupt = true; G._saveBlocked = true; }
    }
  }
  const storageOk = probeStorage();
  if (!storageOk) G._saveErr = 'storage unavailable';
  watchOtherTabs();
  // チュートリアル中: captureフェーズで全クリックを横取りし、許可ACTのみ実行
  document.addEventListener('click', e => {
    requestPersistOnce();
    const b = e.target.closest('[data-act]');
    if (!b) return;

    // チュートリアルの戦闘中（step 2）は操作は自由だが、撤退だけはルルの指示（step 3）まで押せない
    if (G.tutorial && !G.tutorial.done && G.tutorial.step === 2 && b.dataset.act === 'retreat') {
      e.stopPropagation(); e.preventDefault(); toast('ルルの合図があるまで、撤退は待ってね'); return;
    }
    // チュートリアル中は許可チェック → 不許可ならブロックして終了
    if (G.tutorial && !G.tutorial.done && G.tutorial.step !== 2) {
      const allow = tutAllowClick(G.tutorial.step, b);
      if (!allow) {
        e.stopPropagation();
        e.preventDefault();
        return; // 以降のリスナーにも届かせない
      }
    }

    // disabled ならスキップ
    if (b.disabled) { e.stopPropagation(); e.preventDefault(); return; }
    Sound.play('click');

    // ACT を実行してバブリングもキャンセル（二重実行防止）
    e.stopPropagation();
    const fn = ACTS[b.dataset.act];
    if (POWER_ACTS[b.dataset.act]) G._pwArm = Date.now();
    if (b.dataset.act === 'townEnter' || b.dataset.act === 'townBack') { G._npc = null; G._npcEvt = null; G._npcEx = null; }
    else if (NPC_ACTS[b.dataset.act]) { G._npc = null; G._npcEvt = b.dataset.act; G._npcEx = null; }
    if (fn) fn(b.dataset, b);
  }, true); // capture: true
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target && e.target.id === 'bank-amt') { e.preventDefault(); bankMove('dep', false); }
  });
  setInterval(() => {
    const p = G.p;
    if (G.view === 'town' && !G.run && p.hp < maxHp(p)) { p.hp = Math.min(maxHp(p), p.hp + 2); renderHUD(); if (G.townView === 'plaza') renderTown(); }
  }, 1000);
  setInterval(() => { if (!document.hidden) flushAnalyticsPlayTime(); else _sessionLastTickAt = Date.now(); }, 30000);
  window.addEventListener('pagehide', () => { flushAnalyticsPlayTime(); save(); idbMirrorSave(true); });
  // ホームボタン・アプリ切り替えで画面が隠れたら戦闘を自動で一時停止し、戻ったら自動で再開する（手動で止めていた場合は再開しない）
  function autoPauseSync() {
    try {
      if (document.hidden) {
        if (G.run && !G.paused) { G.paused = true; G._autoPaused = true; renderBattle(); ensureLoop(); }
      } else if (G._autoPaused) {
        G._autoPaused = false;
        if (G.run && G.paused) { G.paused = false; renderBattle(); ensureLoop(); }
      }
    } catch (e) {}
  }
  document.addEventListener('visibilitychange', autoPauseSync);
  window.__rogue_autoPauseSync = autoPauseSync;
  window.addEventListener('online', () => { flushBugQueue(); });
  flushBugQueue();
  recordAnalyticsLaunch();
  maybeSendAnalytics();
  try { monetBoot().then(() => { try { renderAll(); } catch (e) {} }); } catch (e) {}
  renderAll();
  renderSaveWarn();
  if (hadLocalSave && !corrupt) setTimeout(() => idbMirrorSave(true), 1500);   // 起動時にも1世代
  // 新規プレイヤーのみチュートリアルを開始
  tutInit();
  if (corrupt) {
    G._charSelectOpen = false; G.tutorial = G.tutorial && !G.tutorial.done ? G.tutorial : { done: true };
    openRecoveryModal('セーブデータを読み込めませんでした。');
  } else if (!hadLocalSave) {
    idbReadSave().then(rec => {
      let nowHas = false;
      try { nowHas = !!localStorage.getItem(SAVE_KEY); } catch (e) {}
      if (!nowHas && rec && typeof rec.raw === 'string' && (!G.modalOpen || G._charSelectOpen)) {
        G._charSelectOpen = false;
        openIdbRestoreModal(rec);
      }
    });
  } else {
    maybeShowBackupToast();
  }
}

window.G = G;
window.__rogue = {
  DUNGEON_GOLD_MULT, spawnEnemy, logDrop, FINISHERS, FIN_STANDARD, finBasic, finCutHtml, FIN_ART, openLookModal, finById, currentFinisher, playFinisher, GACHA_POOL, gachaPull, onKill, load,
  changeSkinKeep: d => { const p = G.p; if (p && p.chars && d && p.chars[d.id]) p.statOwner = d.id; ACTS.changeSkin(d); },   // テスト用: Lv・SP・塔コインを引き継いで切り替える
  stashStats, switchStats, maxLvAll, towerBestAll, expCatchup, CATCHUP,
  skinFrames, CHAR_FRAMES, OUTFIT_FRAMES, charModalHtml, openCharModal, openTitleModal, extraFrame, poseFlash, poseSync, poseIdle, gifIdleTick, playAttackMotion, hitFlash,
  NPC_ORDER, NPC_PROFILE, NPC_PNG, npcMet, openNpcViewer, npcSecretMaybe, playStory, openStoryList, initEpilogueReplay, CG_LIST, CG_IMG, GIF_MOTION, handleBack, openCgViewer, monetMode, speedLocked, monetAdsOn, adButtonHtml, monetReward, adLeft, monetBuy, ensureIap, ensureDaily, ensureGacha, dailyLeft, closeModal, save, shellStatus, checkShellUpdate,
  stashGear, switchGear, activeGear, starterGear, mkItem,
  shareSaveFileNative, saveWhere, openCharViewer, chrFrames, chrOutfits, expScaleOf, TRAIN_CFG, LV_BREAK, trainLv, trainMult, lvBreakN, lvCapOf, checkForUpdate, NEWS, newsUnread, openNews, maybeAutoNews, parseSwVersion, isNewerVersion, checkPlayUpdate, isPlayBuild, PLAY_UPDATE, applyUpdate, autoCfg, autoSanitize, showOptions, refreshAuto, autoPanelHtml, autoPotions, potCount, spendPotion, towerSupplyTick, redeemTry, redeemVerify, redeemTag, redeemEnabled, redeemLockLeft, REDEEM_CFG, sha256Bytes, sacrificeOk, openAutoModal, usePotion, SK_ORDER, CHAR_SKINS, skinArt, chestFor, ARMOR_STAR5_NAMES, gearBaseName, gearDesc, POTION_CAP, launchWith, launchModalHtml, setSkillMode, chooseAction, openEnemyInfo, enemyMotion, MONSTER_DESC, ITEM_ICON_CHAR, ITEM_ICON, itemIcon, CHAR_WEAPON_NAMES, CHAR_ARMOR_NAMES, hairCached, hairUnsupported, startRunGuarded, dangerOf, startDailyRun, openGachaCollection, gcState, OUTFITS, OUTFIT_IMG, OUTFIT_SPECIAL, skinTier, skinSel, hairSrc, hairRecolorData, HAIR_CFG, HAIR_FIX, OUTFIT_IMG, cosHair, GACHA_GENRES, gachaRevealEnd, dailyScale, ensureDaily, dailyUsed, dailyLeft, dailyTheme, DAILY_CFG, DAILY_THEMES, DAILY_DIFFS, ensureGacha, gachaPull, addDrops, cosOverlayHtml, loginBonusPrompt, loginClaim, GACHA_CFG, GACHA_POOL, COSMETICS, DEX_FRAMES, GACHA_TITLES, LOGIN_REWARDS, todayStr, STORY, playStory, queueStory, storySeen, openStoryList, initEpilogueReplay, SMITH_RULE, smithChance, cycleOpen, cycleDone, cycleClear, cycleBuy, ensureCycle, CYCLE_CFG, CYCLE_SHOP, weekIndex, weeklyModOf, weeklyMod, ensureWeekly, weeklyLeft, weeklyStreakNow, startWeeklyRun, weeklyTowerCheck, WEEKLY_CFG, WEEKLY_MODS, WEEKLY_TOWER, charClearOf, ACHIEVEMENTS, DEX_FRAMES, claimDexReward, smithUpgrade, tierOf, itemIcon, idbReadHistory, openRecoveryModal, renderSaveWarn, saveSummaryOf, probeStorage, migrateSave, claimDexReward, ACH_CATS, ACHIEVEMENTS, checkAchievements, flushPendingAchCoins, SAVE_VERSION, SAVE_KEY, BACKUP_META_KEY, IDB_BACKUP_NAME, BUGREPORT_CFG, ANALYTICS_CFG, REVIEW_CFG, reviewAsked, reviewEligible, reviewRequest, reviewTry, bugUserInfo, APP_VERSION, IS_DEV_BUILD, buildBugDiag, isBugReportConfigured, bugReportWaitSec, readBugQueue, sendBugReport, flushBugQueue, pushBugError, openBugReportModal, getOrCreateAnonId, recordAnalyticsLaunch, flushAnalyticsPlayTime, isAnalyticsOptOut, setAnalyticsOptOut, buildAnalyticsLine, maybeSendAnalytics, buildSavePayload, encodeSaveCode, decodeAndValidateSaveInput, applyImportedSave, idbMirrorSave, idbReadSave, readBackupMeta, maybeShowBackupToast, migrations, isDungeonUnlocked, isDiffUnlocked, MAX_BAG_CAP, MAX_STAR, SMITH_MAX_STAR, gearPower, gearScore, bestGearItem, itemProps, hasProp, ARMOR_PROPS, genMythic9, runEvent, nextFloor, onKill, gainExp, battleRound, spawnEnemy, calcDmg, itemName, PROPS, RARITY, BAG_CAP, LV_CAP,
  rangeMeasure, rangeGoal, rangeBossStats, STORY, queueStory, queueStoryOnce, queueRouteStory, loginLuluLine, LOGIN_MILESTONE_BONUS, TUNE, BOSS_TELE, EARLY_EASE, earlyEase, G, ACTS, tick, startRun, startTowerRun, startAbyssRun, isAbyssUnlocked, isAbyssDiffUnlocked, abyssEff, ABYSS_CFG, ABYSS_CURSES, ABYSS_BOSSES, RANKING_CFG, validateRankingData, calcRankPosition, fetchRanking, cleanRankNick, submitTowerRank, isRankingSubmitConfigured, DEX_ITEM_HINTS, DEX_STARS, DEX_MYTHICS, dexItemKey, dexEnemyGroups, recordDexEnemy, recordDexItem, pickBlessing, towerEff, TOWER_CFG, TOWER_BLESSINGS, TOWER_SHOP, TOWER_PREP, TOWER_AMULETS, TOWER_TITLES, TOWER_LULU, TOWER_GOAL_FLOORS, towerNextGoal, finishRun, genItem, receiveItem, itemPower, weaponAtk, sellValue, spriteSVG, SHAPES, PAL, DUNGEONS, DIFFS, SK,
  SKILL_TREES, CHAR_IDS, CHAR_CLASS_META, CHAR_TREES, getCharTrees, getCharSkillPts, getCharTutorialTarget, makeDefaultChars, syncActiveCharState, openCharSelectModal, openV9ResetNoticeModal, MASTERY_LIST, MASTERY_MAX, masteryCost, passiveBonus, masteryBonus, CHAR_SKINS,
  saveSignature,
  tutStep, tutSkillId: skin => getCharTutorialTarget(skin).skillId, openGearInfo, gearInfoHtml, recDungeonDrop, dgDropEntries, openDgDrops, accVal, accBonus, accList, allGear, accAutoSlot, equipBest, accText, ACC_KINDS, ACC_PROPS, smithCost, smithUpgrade, reforgeCost, smithReforge, SHOP_ITEMS, buyShopItem, bagExpandCost, expandBag, skillResetCost, markDexNew, dexNewCount, achBanner, openDexModal, NPCS, NPC_EXTRA, NPC_PNG, npcReact, renderEnemy, ENEMY_FLIP, enemyArt, GUIDE_LINES, npcSay, npcTalk, npcStage, npcTalkPool, Sound, popDamage, battleImpact, bossBanner, levelBand, killFx, lowHpWarn, buyBuildBook, switchBuild, FIRST_GOALS, goalState, checkGoals, goalsVisible, resetAllTrees, allResetInfo, buildCount, BUILD_BOOK_PRICES, syncActiveCharState, STONES, STONE_REQ,
  maxHp, maxMp, playerAtk, playerDef, armorDef, skillMpCost, expNeed, renderAll, renderBattle, renderEnemy, save, load, equipBest, newPlayer, usePotion, scaleOf,
  COS_SLOTS, RETIRED_DYE_IDS, smithRerollQuality, rerollQualityCost, showTitle, getTutMsg, tutRenderBubble, SK, openSkillPreviewModal, fxPreviewPlay, fxPreviewStop, _fxPv, SKILL_FX_MAP, getSkillFxSpec, playSkillFx, playAttackFx, fx2Play, fx2Stop, FX2_CONFIG, fx3PlayAttack, fx3Stop, FX3, fxAllPlay, fxAllStop, FX_ALL_MAP, abyssSupOptions, abyssSupOf, charLearnedSkills, runSupId, fxSePlanFor, fxSeSchedule, fxSeClear, FX_SE_ATTACK, FX_PERF, fxPerfWatch, fxPerfFeed, fxPerfAsk, Sound, triggerRageFx, clearRageFx, clearSkillFxLayer, clearAllBattleFx, syncBuffAura, isFxEnabled, isFxLite, fxModeOf, isReducedMotion, openFxDebugModal, fxDebugTarget,
  playerAct, enemyAct, useSkillEffect, genBuffMult, genBlocked, genConflictNames, canUse, renderSkillSlots, skillPickHtml, statSnap, playerPower, powerRank, powerVerdict, refPower, powerAfterimage, POWER_RANKS, openModal, dropsHtml, growthHtml, sceneUri, SCENE_ACCENT, weaponAtk,
  setHeadless(v) { G.headless = !!v; },
  setRng(f) { rng = f || Math.random; },
  noTimer(v) { G.noTimer = !!v; ensureLoop(); },
  regen(n) { const p = G.p; p.hp = Math.min(maxHp(p), p.hp + n); renderAll(); }
};
/* 端末の戻るボタン（Android）: 開いている画面を閉じる → 施設なら広場 → 他タブなら街タブ。街の広場で押すと1回目は案内、2回目でアプリ終了。
   履歴に番兵を1つ積み、popstate で受けて積み直す（PWA/Capacitor 共通、追加プラグイン不要） */
let backArm = 0, backSent = true, backTouched = false;
function openBackConfirm() {
  $('#m-sheet').innerHTML = `
    <h2 id="m-title">タイトルに戻りますか？</h2>
    <p class="sub" style="margin:0 0 10px">進行状況は自動で保存されています。</p>
    <div class="act" style="gap:8px"><button class="btn primary" data-act="backYes">はい</button><button class="btn" data-act="backNo">いいえ</button></div>`;
  $('#modal').hidden = false; G.modalOpen = true;
}
Object.assign(ACTS, { backYes() { closeModal(); try { save(); } catch (e) {} ACTS.toTitle(); }, backNo() { closeModal(); } });
// 戻る操作の共通処理。'ok'=処理した / 'warn'=終了の案内を出した / 'exit'=アプリを終了してよい
function handleBack() {
  if (document.getElementById('title-screen')) {   // タイトル画面: 2回押しでアプリ終了
    if (Date.now() - backArm < 2500) return 'exit';
    backArm = Date.now(); toast('もう一度「戻る」でアプリを終了します'); return 'warn';
  }
  { const cv = document.getElementById('cg-viewer') || document.getElementById('npc-viewer') || document.getElementById('chr-viewer'); if (cv) { cv.click(); return 'ok'; } }   // CG・住人ビューアを開いているときは、まずそれだけを閉じる（図鑑は残す）
  if (G.modalOpen) { closeModal(); return 'ok'; }
  if (G.tutorial && !G.tutorial.done) return 'ok';
  if (G.view === 'town') {
    if (G.townView === 'smith' && G.smithBag) { G.smithBag = false; renderTown(); return 'ok'; }   // カバン一覧→鍛冶屋
    if (G.townView && G.townView !== 'plaza') { ACTS.nav({ v: 'town' }); return 'ok'; }
    openBackConfirm(); return 'ok';   // 街の広場: 「タイトルに戻りますか？」
  }
  ACTS.nav({ v: 'town' }); return 'ok';
}
function initBackButton() {
  try {
    // アプリ版（Capacitor + @capacitor/app）: 戻るボタンを直接受け取る
    const C = window.Capacitor, AP = C && (C.registerPlugin ? C.registerPlugin('App') : (C.Plugins && C.Plugins.App));
    if (C && typeof C.isNativePlatform === 'function' && C.isNativePlatform() && AP && AP.addListener) {
      AP.addListener('backButton', () => { if (handleBack() === 'exit') { try { AP.exitApp(); } catch (e) {} } });
      G.shellPlugin = true;   // 本体に App プラグインが入っている（新しい本体）
      return;
    }
    // Web/PWA: 履歴に番兵を積み、popstate で受ける（操作なしで積んだ履歴は飛ばされるので最初のタップで積む）
    const keep = () => { try { history.pushState({ rg: 1 }, ''); backSent = true; } catch (e) {} };
    history.replaceState({ rg: 0 }, ''); backSent = false;
    const first = () => { backTouched = true; if (!backSent) keep(); };
    ['pointerdown', 'touchstart', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, first, { capture: true, passive: true }));
    window.addEventListener('popstate', () => {
      backSent = false;
      if (handleBack() !== 'warn') keep();   // 終了の案内中は積み直さない → 2回目はOSの戻る（終了）
    });
    setInterval(() => { if (backTouched && !backSent && Date.now() - backArm > 2500) keep(); }, 400);
  } catch (e) {}
}
// 起動後に裏で読む絵のデータ（トドメ演出のカットイン・CG）。読めたら、本体の空のオブジェクトに中身を入れる
function loadLazyArt() {
  const list = window.__KAL || []; window.__KAL = [];
  list.forEach(([name, src, target]) => {
    const done = () => { const v = window.__KA && window.__KA[name]; if (v) { Object.assign(target, v); delete window.__KA[name]; } };
    if (window.__KA && window.__KA[name]) { done(); return; }
    const sc = document.createElement('script'); sc.src = src; sc.async = true;
    sc.onload = done;
    sc.onerror = () => { setTimeout(() => { (window.__KAL = window.__KAL || []).push([name, src, target]); loadLazyArt(); }, 15000); };   // 失敗したら、しばらくして取り直す
    document.head.appendChild(sc);
  });
}
boot();
setTimeout(loadLazyArt, 400);
initBackButton();
initEpilogueReplay();
initUpdateCheck();
initNews();
showTitle();
if (!document.getElementById('title-screen')) setTimeout(() => { try { loginBonusPrompt(); } catch (e) {} }, 800);   // タイトルを出さない起動でもログインボーナスを出す
// 「Now Loading...」を外す（タイトルが出ている時はタイトルが覆ってから／出さない時は即）
{ const bl = document.getElementById('boot-loading'); if (bl) { bl.classList.add('done'); setTimeout(() => { try { bl.remove(); } catch (e) {} }, 450); } }
})();
