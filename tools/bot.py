# 自動プレイBOT: 全ステージをクリアするまでの周回数・所要時間(4倍速換算)・レベル推移を測る回帰テスト
# 使い方:
#   python3 tools/bot.py [HTMLのパス]                    # 周回モード (3シード)
#   python3 tools/bot.py --mode linear [HTMLのパス]      # 線形モード (各セル1回ずつ、負けたら再戦)
from playwright.sync_api import sync_playwright
import argparse, json, os

BOT = r"""
({seed, mode, blessMode, charId, route, slotMode, mults, potCap, growth2, growth2From, build, supply, sup})=>{
 const R=window.__rogue; R.SMITH_RULE.on=false; let s=seed; R.setRng(()=>{s=(s*1664525+1013904223)%4294967296;return s/4294967296});
 R.setHeadless(true); R.noTimer(true);
 const G=window.G; G.tutorial=null; G.opts.autoEquip=true; /* BOTは常に最強装備に切替える理想的プレイヤーとして動かす */ G._charSelectOpen=false; G.p=R.newPlayer();
 const RT=route||'a';
 const cid=(charId&&R.CHAR_TREES&&R.CHAR_TREES[charId])?charId:'stella';
 G.p.skin=cid; if(R.syncActiveCharState) R.syncActiveCharState(G.p);
 const cells=[];
 for(const d of R.DUNGEONS) d.rec.forEach((r,i)=>cells.push({d:d.id,df:R.DIFFS[i].id,rec:r,idx:i,cleared:false,fail:0,tried:false,firstClear:false}));
 cells.sort((a,b)=>a.rec-b.rec);
 let ticks=0,runs=0,defeats=0,retreats=0,floorsTraversed=0; const log=[]; const steps=[];
 const maxSmith=R.SMITH_MAX_STAR||5;
 const spPlan=()=>{const p=G.p;
   const trees=R.getCharTrees?R.getCharTrees(p.skin):R.SKILL_TREES;
   // ルート式: 主ツリー=共通15+ルートA15、第2ツリー=共通10+ルートA20、最後が英雄枠
   const t0=trees[0].id, t3=(trees.find(x=>!x.route&&x!==trees[0]&&x!==trees[trees.length-1])||{}).id||null, t2=trees[trees.length-1].id;
   const cap={}; trees.forEach(t=>{cap[t.id]=t.maxSp;});
   const A=(t,n)=>{
     if(!t) return;
     const tree=trees.find(x=>x.id===t);
     if(!tree||(tree.unlockWhen&&!tree.unlockWhen(p))) return;
     const mx=(tree.stage2When&&!tree.stage2When(p))?10:cap[t];
     n=Math.min(n,p.sp,mx-(p.skillPts[t]||0));
     if(n>0) R.ACTS.spAlloc({tree:t,amount:n});
   };
   const AM=n=>{ const c=Math.min(n,15-(p.skillPts[t0]||0)); if(c>0) A(t0,c); const r=n-Math.max(c,0); if(r>0) A(t0+'_'+RT,r); };
   const AS=n=>{ if(!t3) return; const c=Math.min(n,10-(p.skillPts[t3]||0)); if(c>0) A(t3,c); const r=n-Math.max(c,0); if(r>0) A(t3+'_'+RT,r); };
   AM(20); AS(20); A(t2,10);
   AM(10); AS(10); A(t2,20);
   const order=['absoluteShade','assassinFlash','heavenFavor','mageSummit','conquerorSlash','graceJudgment','overflowMana','fightSlash','sneakAttack','skyArrow','starShower','stormOfArrows','windArrow','barrage','phantomVolley','sniperShot','piercingShot','rapidFire','curtainArrow','finishingArrow','guardianGod','titanFall','shieldStorm','martyrBlow','giantCrush','unyieldingHammer','lastStandHammer','earthBreaker','crushBlow','sacrificeStrike','counterSmash','ironSmash','shieldBash','genesisRay','swordGod','endMagic','nightSky','skyStar','skyMeteorite','heavenStars','thousandMask','meteorNova','tenma','nightParade','starSword','starDust','celestialLance','trumpCard','cosmicNova','hagun','thousandCuts','zeroAbs','divineWrath','ultima','skySlash','shadowPierce','heroic','arcaneMiracle','angelMiracle','grandHeist','iceAge','meteor','holyNova','blizzard','bladeDance','lightningStorm','ult','phantomSlash','flameSlash','judgment','blaze','thunder','rush','multi','doubleStab','strike','fireball','holyBolt','berserk'];
   const heal=['eternal','goddess','requiem','holyLight','saintPrayer','resurrection','fullheal','highRegen','heal','regen','firstAid'];
   const buff=['ambushStance','sanctuaryPrayer','manaRunaway','conquerorStance','shadowWalk','loveOath','manaCritical','relentless','auraRelease','manaResonance','graceRing','prayerGrace','spiritStance','manaSpring','creepingShadow','archerAdvent','predatorStance','huntersMark','hawkEye','huntKingOath','preyTracking','huntSignal','tailwindMark','guardianAdvent','unyieldingGiant','martyrGod','bloodArmor','steelGiant','unyieldingWill','bloodOath','counterStance','steelSpirit','fortress','titanGuard','bastion','bulwark','ironWall','heroAdvent','heroAwaken','phantomAdvent','kishin','mirageStance','shura','swiftStance','warGod','frenzyEdge','holyBarrier','barrier','guard','shadowStep','magicshield'];
   const slots=[null,null,null];
   // slotMode 'buff': 回復スキルより先にルートのバフを1枠目に入れる（積み上げ系ルートの再現。回復は薬で代用）。シリアは回復優先のまま
   const healFirst = slotMode!=='buff' || p.skin==='silia';
   const h=healFirst ? (heal.find(x=>p.skills[x])||buff.find(x=>p.skills[x])) : (buff.find(x=>p.skills[x])||heal.find(x=>p.skills[x])); if(h) slots[0]=h;
   const atk=order.filter(x=>p.skills[x]&&x!==slots[0]).slice(0,2);
   atk.forEach((x,i)=>slots[i+1]=x);
   for(let i=0;i<3;i++){
     if(!slots[i]){
       const b=buff.find(x=>p.skills[x]&&!slots.includes(x))||heal.find(x=>p.skills[x]&&!slots.includes(x));
       if(b) slots[i]=b;
     }
   }
   if(p.skin==='silia' && RT==='a' && p.skills.holyBarrier && slotMode==='barrier') slots[2]='holyBarrier';   // 癒しルート: ホーリーバリア（攻撃バフ付き）を使う想定
   p.equippedSkills=slots;
   if(p.chars&&p.chars[p.skin]) p.chars[p.skin].equippedSkills=slots;
 };
 const buyNeedStone=(stoneId)=>{
   if(!R.SHOP_ITEMS||!R.buyShopItem) return;
   const p=G.p, item=R.SHOP_ITEMS.find(x=>x.id===stoneId);
   if(item && p.gold>=item.price && (p.stones[stoneId]||0)<1) R.buyShopItem(stoneId);
 };
 const town=()=>{const p=G.p; R.equipBest();
   for(const it of [p.weapon,p.armor]){
     if(it&&it.star<maxSmith){
       for(let k=0;k<4;k++){
         if(it.star>=maxSmith) break;
         const req=R.STONE_REQ[it.star];
         if(req && (p.stones[req]||0)<1 && R.SHOP_ITEMS && p.gold>=R.smithCost(it)+(R.SHOP_ITEMS.find(x=>x.id===req)?.price||0)) buyNeedStone(req);
         if(p.gold>=R.smithCost(it)&&(!req||(p.stones[req]||0)>0)) R.smithUpgrade(it.id);
         else break;
       }
     }
   }
   // 特性がない武器に再鍛造（余りゴールドが多ければ炎上・吸血を狙う）
   if(R.smithReforge && p.weapon){
     if(!p.weapon.prop && p.gold>=R.reforgeCost(p.weapon)*2) R.smithReforge(p.weapon.id);
     else if(p.weapon.prop!=='flame' && p.gold>=60000) R.smithReforge(p.weapon.id);
   }
   if(R.buyShopItem){
     const pCap = Math.min(p.lv >= 90 ? 25 : 8, R.POTION_CAP || 5);   // 薬の所持上限（v273で5個）を超えて買い続けると無限ループになる
     while(p.potions.hp<pCap && p.gold>=200) R.buyShopItem('hp');
     while(p.potions.mp<pCap && p.gold>=250) R.buyShopItem('mp');
   }
   if(R.expandBag){
     while((p.bagCap||60)<(R.MAX_BAG_CAP||60) && p.gold>=R.bagExpandCost(p.bagCap||60)) R.expandBag();
   }
   const t=p.bag.filter(it=>!it.locked&&it.rarity<=1); p.bag=p.bag.filter(it=>!t.includes(it)); p.gold+=t.reduce((a,b)=>a+R.sellValue(b),0);
   if(p.bag.length>50){p.bag.sort((a,b)=>a.star-b.star);p.bag=p.bag.slice(-40);}
   spPlan(); p.hp=R.maxHp(p); p.mp=R.maxMp(p);
 };

 const doRun=(target)=>{
   R.startRun(target.d,target.df); runs++;
   while(G.run){
     const hpR=G.p.hp/R.maxHp(G.p);
     if(hpR<0.3&&G.p.potions.hp>0) R.usePotion('hp');
     else if(G.p.mp<18&&G.p.potions.mp>0) R.usePotion('mp');
     else if(mode==='loop'&&hpR<0.2&&G.run.floor<G.run.floors-1&&G.run.phase!=='battle'){ R.ACTS.retreat(); retreats++; break; }
     R.tick(); ticks++; if(ticks>2000000) break;
   }
   if(G.last) floorsTraversed += (G.last.floor || 0);
   return G.last;
 };

 const metrics=()=>{
   const sec=floorsTraversed*2.5 + runs*50;
   const firstClears=cells.filter(c=>c.firstClear).length;
   return {
     floorsTraversed,
     ticksPerFloor: Math.round(ticks/Math.max(1,floorsTraversed)*100)/100,
     model_minutes: Math.round(sec/60*10)/10,
     model_hours: Math.round(sec/3600*100)/100,
     firstClearRate: Math.round(firstClears/cells.length*1000)/10,
     defeatRate: Math.round(defeats/Math.max(1,runs)*1000)/10
   };
 };

 if(mode==='cycle'){
   const results=[]; const dgs=R.DUNGEONS.map(d=>d.id);
   for(const bld of ['std','enh']){
     for(const m of (mults&&mults.length?mults:[1.6,2.3,3.2,4.4,6.0])){
       let clears=0,n=0,tk=0;
       for(const dId of dgs){ for(let tr=0;tr<2;tr++){
         const p=G.p=R.newPlayer(); p.skin=cid; if(R.syncActiveCharState) R.syncActiveCharState(p);
         p.lv=bld==='std'?126:132; p.sp=bld==='std'?170:320; p.ending=true; p.gold=200000;
         for(const d of R.DUNGEONS){ p.cleared[d.id]={novice:true,mid:true,high:true,super:true,extreme:true}; }
         p.potions={hp:25,mp:25}; const trees=R.getCharTrees?R.getCharTrees(p.skin):[];
         const hi=bld==='enh';
         p.weapon=R.genItem(R.DIFFS[4],false,'weapon',8,8); p.weapon.rarity=hi?4:3; p.weapon.roll=hi?1.0:0.9; p.weapon.prop='flame'; p.weapon.props=['flame'];
         p.armor=R.genItem(R.DIFFS[4],false,'armor',8,8); p.armor.rarity=hi?4:3; p.armor.roll=hi?1.0:0.9;
         if(!hi){ const mainId=trees[0].id, secId=(trees.find(x=>!x.route&&x!==trees[0]&&x!==trees[trees.length-1])||{}).id||null, heroId=trees[trees.length-1].id;
           R.ACTS.spAlloc({tree:mainId,amount:15}); R.ACTS.spAlloc({tree:mainId+'_'+RT,amount:15}); if(secId){ R.ACTS.spAlloc({tree:secId,amount:10}); R.ACTS.spAlloc({tree:secId+'_'+RT,amount:10}); } R.ACTS.spAlloc({tree:heroId,amount:20}); }
         else { for(let rr=0;rr<4;rr++) for(const t of trees){ if(!t.unlockWhen||t.unlockWhen(p)) R.ACTS.spAlloc({tree:t.id,amount:t.maxSp-(p.skillPts[t.id]||0)}); } for(const mm of R.MASTERY_LIST) for(let k=0;k<8;k++) R.ACTS.masteryUp({id:mm.id}); }
         spPlan(); p.hp=R.maxHp(p); p.mp=R.maxMp(p);
         G.cycleMul=m; let t=0; R.startRun(dId,'extreme'); n++;
         while(G.run && t<20000){ const hpR=G.p.hp/R.maxHp(G.p); if(hpR<0.35&&G.p.potions.hp>0) R.usePotion('hp'); else if(G.p.mp<(hi?85:40)&&G.p.potions.mp>0) R.usePotion('mp'); R.tick(); t++; }
         G.cycleMul=1; tk+=t; if(G.last&&G.last.result==='clear') clears++;
       } }
       results.push({build:bld,mul:m,clearRate:Math.round(clears/n*100),avgTicks:Math.round(tk/n)});
     }
   }
   return {mode:'cycle',seed,char:cid,results};
 }
 if(mode==='weekly'){
   const results=[]; const dgs=R.DUNGEONS.map(d=>d.id);
   for(const bld of ['mid','std','enh']){
     for(const mod of R.WEEKLY_MODS){ for(const m of (mults&&mults.length?mults:[R.WEEKLY_CFG.mul])){
       let clears=0,n=0,tk=0,turnsSum=0;
       for(let tr=0;tr<10;tr++){ {
         const p=G.p=R.newPlayer(); p.skin=cid; if(R.syncActiveCharState) R.syncActiveCharState(p);
         p.lv=bld==='mid'?100:bld==='std'?126:132; p.sp=bld==='mid'?100:bld==='std'?170:320; p.ending=true; p.gold=200000;
         for(const d of R.DUNGEONS){ p.cleared[d.id]={novice:true,mid:true,high:true,super:true,extreme:true}; }
         p.potions={hp:25,mp:25}; const trees=R.getCharTrees?R.getCharTrees(p.skin):[];
         const hi=bld==='enh';
         p.weapon=R.genItem(R.DIFFS[bld==='mid'?3:4],false,'weapon',bld==='mid'?6:8,bld==='mid'?6:8); p.weapon.rarity=hi?4:3; p.weapon.roll=hi?1.0:0.9; p.weapon.prop='flame'; p.weapon.props=['flame'];
         p.armor=R.genItem(R.DIFFS[bld==='mid'?3:4],false,'armor',bld==='mid'?6:8,bld==='mid'?6:8); p.armor.rarity=hi?4:3; p.armor.roll=hi?1.0:0.9;
         if(!hi){ const mainId=trees[0].id, secId=(trees.find(x=>!x.route&&x!==trees[0]&&x!==trees[trees.length-1])||{}).id||null, heroId=trees[trees.length-1].id;
           R.ACTS.spAlloc({tree:mainId,amount:15}); R.ACTS.spAlloc({tree:mainId+'_'+RT,amount:15}); if(secId){ R.ACTS.spAlloc({tree:secId,amount:10}); R.ACTS.spAlloc({tree:secId+'_'+RT,amount:10}); } R.ACTS.spAlloc({tree:heroId,amount:20}); }
         else { for(let rr=0;rr<4;rr++) for(const t of trees){ if(!t.unlockWhen||t.unlockWhen(p)) R.ACTS.spAlloc({tree:t.id,amount:t.maxSp-(p.skillPts[t.id]||0)}); } for(const mm of R.MASTERY_LIST) for(let k=0;k<8;k++) R.ACTS.masteryUp({id:mm.id}); }
         spPlan(); p.hp=R.maxHp(p); p.mp=R.maxMp(p);
         let t=0, mt=0; p.weekly={}; const w=R.ensureWeekly(p); w.used=0; R.startWeeklyRun(); if(!G.run) continue; G.run.daily.weekly.mod=mod; G.run.daily.S0*=m/R.WEEKLY_CFG.mul; n++;
         while(G.run && t<20000){ const hpR=G.p.hp/R.maxHp(G.p); if(hpR<0.35&&G.p.potions.hp>0) R.usePotion('hp'); else if(G.p.mp<(hi?85:40)&&G.p.potions.mp>0) R.usePotion('mp'); if(G.run&&G.run.turns) mt=G.run.turns; R.tick(); t++; }
         tk+=t; turnsSum+=mt; if(G.last&&G.last.result==='clear') clears++;
       } }
       results.push({build:bld,mod:mod.id,mul:m,clearRate:Math.round(clears/n*100),avgTicks:Math.round(tk/n),avgTurns:Math.round(turnsSum/Math.max(1,n))}); }
     }
   }
   return {mode:'weekly',seed,char:cid,results};
 }
 if(mode==='abyss'){
   const results=[];
   for(const bld of ['std','enh']){
     const perDiff=[];
     for(let lv=1; lv<=10; lv++){
       let clears=0, totalTicks=0, trials=5;
       for(let tr=0; tr<trials; tr++){
         const p=G.p=R.newPlayer();
         p.skin=cid; if(R.syncActiveCharState) R.syncActiveCharState(p);
         p.lv=bld==='std'?126:132; p.sp=bld==='std'?170:320; p.ending=true; p.gold=200000;
         for(const d of R.DUNGEONS){ p.cleared[d.id]={novice:true,mid:true,high:true,super:true,extreme:true}; }
         p.abyss={best:10,cleared:{1:true,2:true,3:true,4:true,5:true,6:true,7:true,8:true,9:true,10:true}};
         p.potions={hp:25,mp:25};
         const trees=R.getCharTrees?R.getCharTrees(p.skin):[];
         if(bld==='std'){
           p.weapon=R.genItem(R.DIFFS[4],false,'weapon',8,8); p.weapon.rarity=3; p.weapon.roll=0.9; p.weapon.prop='flame'; p.weapon.props=['flame'];
           p.armor=R.genItem(R.DIFFS[4],false,'armor',8,8); p.armor.rarity=3; p.armor.roll=0.9;
           // ルート式: 共通枠→ルートA（主30SP相当）、第2も共通→ルートAで20SP、英雄枠20
           const mainId=trees[0].id, secId=(trees.find(x=>!x.route&&x!==trees[0]&&x!==trees[trees.length-1])||{}).id||null, heroId=trees[trees.length-1].id;
           R.ACTS.spAlloc({tree:mainId,amount:15}); R.ACTS.spAlloc({tree:mainId+'_'+RT,amount:15});
           if(secId){ R.ACTS.spAlloc({tree:secId,amount:10}); R.ACTS.spAlloc({tree:secId+'_'+RT,amount:10}); }
           R.ACTS.spAlloc({tree:heroId,amount:20});
           spPlan();
         }else{
           p.weapon=R.genItem(R.DIFFS[4],false,'weapon',8,8); p.weapon.rarity=4; p.weapon.roll=1.0; p.weapon.prop='flame'; p.weapon.props=['flame'];
           p.armor=R.genItem(R.DIFFS[4],false,'armor',8,8); p.armor.rarity=4; p.armor.roll=1.0;
           for(let rr=0;rr<4;rr++) for(const t of trees){ if(!t.unlockWhen||t.unlockWhen(p)) R.ACTS.spAlloc({tree:t.id,amount:t.maxSp-(p.skillPts[t.id]||0)}); }
           for(const m of R.MASTERY_LIST) for(let k=0;k<8;k++) R.ACTS.masteryUp({id:m.id});
           spPlan();
         }
         // 援護枠（--sup）: ほかのキャラを育てきった前提で、指定のスキルをセット
         if(sup){ for(const oc of R.CHAR_IDS){ if(oc===cid) continue; const c=p.chars[oc]; for(const t of R.getCharTrees(oc)) c.skillPts[t.id]=t.maxSp; }
           if(R.abyssSupOptions(p).some(o=>o.id===sup)) p.chars[cid].abyssSup=sup; else throw new Error('sup not available: '+sup); }
         p.hp=R.maxHp(p); p.mp=R.maxMp(p);
         let t=0;
         R.startAbyssRun(lv);
         while(G.run && t<10000){
           const hpR=G.p.hp/R.maxHp(G.p);
           if(hpR<0.35&&G.p.potions.hp>0) R.usePotion('hp');
           else if(G.p.mp<(bld==='enh'?85:40)&&G.p.potions.mp>0) R.usePotion('mp');
           R.tick(); t++;
         }
         totalTicks+=t;
         if(G.last && G.last.result==='clear') clears++;
       }
       perDiff.push({lv, clearRate:Math.round(clears/trials*100), avgTicks:Math.round(totalTicks/trials)});
     }
     results.push({build:bld, seed, perDiff});
   }
   return {mode:'abyss', seed, results};
 }

 if(mode==='tower'){
   const p=G.p;
   if(growth2) R.TOWER_CFG.growth2=growth2; if(growth2From) R.TOWER_CFG.growth2From=growth2From;
   const hi=build==='enh';
   p.lv=hi?132:126; p.sp=hi?320:200; p.ending=true; p.gold=100000;
   const pc=(potCap===undefined||potCap===null)?25:potCap; p.potions={hp:pc,mp:pc};
   p.weapon=R.genItem(R.DIFFS[4],false,'weapon',8,8); p.weapon.rarity=hi?4:3; p.weapon.roll=hi?1.0:0.9; p.weapon.prop='flame'; p.weapon.props=['flame'];
   p.armor=R.genItem(R.DIFFS[4],false,'armor',8,8); p.armor.rarity=hi?4:3; p.armor.roll=hi?1.0:0.9;
   if(hi){ const trees=R.getCharTrees?R.getCharTrees(p.skin):[]; for(let rr=0;rr<4;rr++) for(const t of trees){ if(!t.unlockWhen||t.unlockWhen(p)) R.ACTS.spAlloc({tree:t.id,amount:t.maxSp-(p.skillPts[t.id]||0)}); } for(const mm of R.MASTERY_LIST) for(let k=0;k<8;k++) R.ACTS.masteryUp({id:mm.id}); }
   spPlan(); p.hp=R.maxHp(p); p.mp=R.maxMp(p);
   const scoreBless=(b)=>{
     const e=b.eff||{}; let sc=0;
     if(e.atkPct) sc+=e.atkPct*90;
     if(e.dmgPct) sc+=e.dmgPct*100;
     if(e.defPct) sc+=e.defPct*(e.defPct>0?110:180);
     if(e.hpPct) sc+=e.hpPct*(e.hpPct>0?110:200);
     if(e.takenPct) sc+=(-e.takenPct)*(e.takenPct<0?160:220);
     if(e.floorAtk10) sc+=70;
     if(e.floorDef10) sc+=90;
     if(e.floorDmg10) sc+=75;
     if(e.floorHp10) sc+=85;
     if(e.reviveOnce) sc+=110;
     if(e.lifeSteal) sc+=95;
     if(e.bossDmg) sc+=60;
     if(e.ctRed) sc+=65;
     if(e.firstCrit) sc+=40;
     if(e.killHeal) sc+=55;
     return sc;
   };
   const potUsed={hp:0,mp:0}; let lastFl=0, acc=0, accM=0; R.startTowerRun();
   while(G.run && ticks<200000){
     if(G.run.phase==='bless' && G.run.tower && G.run.tower.pendingChoice){
       const ch=G.run.tower.pendingChoice;
       let pick=ch[0];
       if(blessMode==='opt') pick=[...ch].sort((a,b)=>scoreBless(b)-scoreBless(a))[0];
       else pick=ch[Math.floor((s=(s*1664525+1013904223)%4294967296)/4294967296*ch.length)];
       R.pickBlessing(pick.id);
       continue;
     }
     if(supply&&G.run.floor!==lastFl){ if(G.run.floor>lastFl){ acc+=supply*(G.run.floor-lastFl); const k=Math.floor(acc); acc-=k; G.p.potions.hp+=k; accM+=supply*0.2*(G.run.floor-lastFl); const km=Math.floor(accM); accM-=km; G.p.potions.mp+=km; } lastFl=G.run.floor; }
     const hpR=G.p.hp/R.maxHp(G.p);
     if(hpR<0.35&&R.potCount('hp')>0){ R.usePotion('hp'); potUsed.hp++; }
     else if(G.p.mp<30&&R.potCount('mp')>0){ R.usePotion('mp'); potUsed.mp++; }
     R.tick(); ticks++;
   }
   const tw=G.last && G.last.tower;
   return {mode:'tower', blessMode:blessMode||'opt', seed, reached:tw?tw.reached:0, coins:tw?tw.coins:0, ticks, ticksPerFloor:Math.round(ticks/Math.max(1,(tw?tw.reached:1))*100)/100, blessings:tw?tw.blessings.length:0, potHp:potUsed.hp, potMp:potUsed.mp};
 }

 if(mode==='linear'){
   for(const target of cells){
     town();
     const enterLv=G.p.lv;
     let cellFails=0;
     while(!target.cleared && cellFails<10){
       town();
       const wasTried=target.tried; target.tried=true;
       const L=doRun(target);
       if(L&&L.result==='clear'){ target.cleared=true; if(!wasTried) target.firstClear=true; }
       else if(L&&L.result==='defeat'){ defeats++; cellFails++; }
       else break;
     }
     steps.push({cell:target.d+'_'+target.df, rec:target.rec, enterLv, diff:enterLv-target.rec, endLv:G.p.lv, fails:cellFails});
   }
   return Object.assign({mode, done:!cells.some(c=>!c.cleared), runs, defeats, retreats, ticks, lv:G.p.lv, gold:G.p.gold,
     x4_min_game:Math.round(ticks*650/4/60000*10)/10, steps}, metrics());
 }

 let guard=0; const dfl=[];
 while(cells.some(c=>!c.cleared)&&guard++<4000){
   town(); const p=G.p;
   const unlocked=R.isDiffUnlocked
     ? cells.filter(c=>R.isDiffUnlocked(p, R.DUNGEONS.find(x=>x.id===c.d), R.DIFFS.find(x=>x.id===c.df)))
     : cells;
   const pend=unlocked.filter(c=>!c.cleared); const t=pend[0];
   if(!t) break;
   let target;
   if(p.lv>=t.rec+t.fail*2-2) target=t;
   else { const ok=unlocked.filter(c=>c.rec<=p.lv+2); target=ok.length?ok[ok.length-1]:unlocked[0]; }
   const wasTried=target.tried; target.tried=true;
   const L=doRun(target);
   if(L&&L.result==='clear'){ target.cleared=true; if(!wasTried) target.firstClear=true; }
   else if(L&&L.result==='defeat'){ defeats++; target.fail++; dfl.push(target.d+target.df+'@Lv'+p.lv); }
   if(runs%10===0) log.push([runs,p.lv,ticks]);
 }
 return Object.assign({mode:'loop', char:cid, route:RT, ending:!!G.p.ending, part1:!!G.p.part1Cleared, done:!cells.some(c=>!c.cleared),runs,defeats,retreats,ticks,lv:G.p.lv,sp:G.p.sp,gold:G.p.gold,log:log.slice(-6), defeatList:dfl.reduce((a,x)=>{a[x]=(a[x]||0)+1;return a;},{}),
   x4_min_game:Math.round(ticks*650/4/60000*10)/10, overhead_min:Math.round(runs*20/60*10)/10}, metrics());
}
"""

ap = argparse.ArgumentParser()
ap.add_argument('--mode', choices=['loop', 'linear', 'tower', 'abyss', 'cycle', 'weekly'], default='loop')
ap.add_argument('--bless', choices=['opt', 'rand'], default='opt')
ap.add_argument('--char', choices=['stella', 'ruby', 'silia', 'chloe', 'dain', 'rio'], default='stella')
ap.add_argument('--route', choices=['a', 'b', 'c'], default='a')
ap.add_argument('--slots', choices=['heal', 'buff', 'barrier'], default='heal', help='1枠目: heal=回復優先(従来) / buff=ルートのバフ優先')
ap.add_argument('--seeds', type=int, default=3, help='loop/tower/abyss のシード数（1..N）')
ap.add_argument('--potcap', type=int, default=None, help='tower: 開始時の薬の数（既定25=従来BOT）')
ap.add_argument('--growth2', type=float, default=None, help='tower: 100階以降の成長率')
ap.add_argument('--supply', type=float, default=None, help='tower: 補給のBOT側の上乗せ（既定なし。ゲーム本体の補給とは別。通常は指定しない）')
ap.add_argument('--from2', type=int, default=None, help='tower: growth2 を使い始める階（既定100）')
ap.add_argument('--build', choices=['std','enh'], default='std', help='tower: 装備・SPの育成度')
ap.add_argument('--sup', default='', help='abyss: 援護枠に入れるスキルID（ほかのキャラは育てきった前提）')
ap.add_argument('--mults', default='', help='cycle: 倍率をカンマ区切りで指定')
ap.add_argument('html', nargs='?', default=os.path.join(os.path.dirname(__file__), '..', 'index.html'))
args = ap.parse_args()
HTML = os.path.abspath(args.html)

with sync_playwright() as p:
    b = p.chromium.launch(args=['--disable-dev-shm-usage']); pg = b.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + HTML); pg.wait_for_timeout(400)
    seeds = (1,) if args.mode == 'linear' else tuple(range(1, args.seeds + 1))
    for seed in seeds:
        r = pg.evaluate(BOT, {'seed': seed, 'mode': args.mode, 'blessMode': args.bless, 'charId': args.char, 'route': args.route, 'slotMode': args.slots, 'potCap': args.potcap, 'sup': args.sup or None, 'growth2': args.growth2, 'growth2From': args.from2, 'build': args.build, 'supply': args.supply, 'mults': [float(x) for x in args.mults.split(',') if x]})
        print(json.dumps(r, ensure_ascii=False))
    print(errs)
    b.close()
