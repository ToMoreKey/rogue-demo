import sys
from playwright.sync_api import sync_playwright
F=0
def check(n,c,x=''):
    global F
    print(('PASS ' if c else 'FAIL ')+n, '' if c else x)
    if not c: F+=1
with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/rogue-demo/index.html?story=1'); pg.wait_for_timeout(1500)
    R="window.__rogue"
    fin="G.modalOpen=false; document.getElementById('modal').hidden=true; G.run=null;"
    # 条件は4週で一巡
    r=pg.evaluate(f"()=>[0,1,2,3,4].map(w=>{R}.weeklyModOf(w).id)")
    check('条件は4種を順に回す', r[:4]==['nopot','small','turns','noprop'] and r[4]==r[0], r)
    # 未解放
    r=pg.evaluate(f"()=>{{const G=window.G,p=G.p; G.tutorial=null; p.ending=false; {R}.startWeeklyRun(); return !!G.run;}}")
    check('本編クリア前は挑戦できない', r==False, r)
    # 開始・回数
    r=pg.evaluate(f"""()=>{{const R={R},G=window.G,p=G.p; p.ending=true; p.weekly={{}}; R.ensureWeekly(p); const wk=p.weekly.wk; 
      R.startWeeklyRun(); const a=!!G.run && G.run.floors===12; const left=R.weeklyLeft(p); {fin} return [a,left,wk]; }}""")
    check('開始（12階層・残り4回）', r[0]==True and r[1]==4, r)
    # クリア報酬・連続
    r=pg.evaluate(f"""()=>{{const R={R},G=window.G,p=G.p; p.charms=0; p.stones.stone_hi=0; p.stones.stone_time=0; const w=p.weekly; w.streak=0; w.lastClearWk=-999; w.cleared=false;
      R.startWeeklyRun(); G.run.floor=G.run.floors; R.finishRun('clear'); {fin}
      const first=[p.charms,p.stones.stone_hi,p.stones.stone_time,w.cleared,w.streak];
      R.startWeeklyRun(); G.run.floor=G.run.floors; R.finishRun('clear'); {fin}
      return [first,p.charms,w.streak]; }}""")
    check('初回クリア報酬（守り札2・石束）と連続1', r[0]==[2,2,1,True,1], r)
    check('同じ週の2回目は報酬なし', r[1]==2 and r[2]==1, r)
    # 4週連続で称号
    r=pg.evaluate(f"""()=>{{const R={R},G=window.G,p=G.p; const w=p.weekly; w.streak=3; w.lastClearWk=w.wk-1; w.cleared=false; p.charms=0; w.used=0;
      R.startWeeklyRun(); G.run.floor=G.run.floors; R.finishRun('clear'); {fin}
      return [w.streak,p.charms,p.tower.titles.includes('a_weekly')]; }}""")
    check('4週連続で守り札5(2+3)・称号', r==[4,5,True], r)
    # 途切れるとリセット
    r=pg.evaluate(f"""()=>{{const R={R},G=window.G,p=G.p; const w=p.weekly; w.streak=3; w.lastClearWk=w.wk-2; w.cleared=false; w.used=0;
      R.startWeeklyRun(); G.run.floor=G.run.floors; R.finishRun('clear'); {fin} return w.streak; }}""")
    check('週を飛ばすと連続は1に戻る', r==1, r)
    # 敗北は報酬なし
    r=pg.evaluate(f"""()=>{{const R={R},G=window.G,p=G.p; const w=p.weekly; w.cleared=false; w.used=0; p.charms=0;
      R.startWeeklyRun(); G.run.floor=3; R.finishRun('defeat'); {fin} return [p.charms,w.cleared]; }}""")
    check('敗北では報酬なし', r==[0,False], r)
    # 小さな体: 最大HPが半分（走行中のみ）
    r=pg.evaluate(f"""()=>{{const R={R},G=window.G,p=G.p; const w=p.weekly; w.used=0; const base=R.maxHp(p);
      R.startWeeklyRun(); G.run.daily.weekly.mod=R.WEEKLY_MODS[1]; const small=R.maxHp(p); G.run.floor=G.run.floors; R.finishRun('clear'); {fin} const after=R.maxHp(p); return [base,small,after]; }}""")
    check('小さな体で最大HP半分・終了後は戻る', abs(r[1]-r[0]*0.5)<=1, r); check('終了後は元の最大HP', r[2]==r[0], r)
    # 薬なし
    r=pg.evaluate(f"""()=>{{const R={R},G=window.G,p=G.p; const w=p.weekly; w.used=0; R.startWeeklyRun(); G.run.daily.weekly.mod=R.WEEKLY_MODS[0]; G.run.potions.hp=3; p.hp=1; R.usePotion('hp'); const left=G.run.potions.hp+(p.potions.hp||0); {fin} return [p.hp, left]; }}""")
    check('薬なしでは薬を使えない', r[0]==1, r)
    # 制限ターン
    r=pg.evaluate(f"""()=>{{const R={R},G=window.G,p=G.p; const w=p.weekly; w.used=0; w.cleared=true; p.charms=0; R.startWeeklyRun(); G.run.daily.weekly.mod=R.WEEKLY_MODS[2]; G.run.turns=R.WEEKLY_MODS[2].turnCap; R.battleRound(); const ended=!G.run || G.run.phase==='over' || G.modalOpen===true || !G.run.enemy; {fin} return ended; }}""")
    check('制限ターン超過で失敗', r==True, r)
    # 塔の週間到達
    r=pg.evaluate(f"""()=>{{const R={R},G=window.G,p=G.p; const w=R.ensureWeekly(p); w.towerBest=0; w.towerGot=[]; p.charms=0; p.stones.stone_hi=0; p.stones.stone_time=0;
      const a=R.weeklyTowerCheck(p,45); const b=R.weeklyTowerCheck(p,45); const c=R.weeklyTowerCheck(p,85);
      return [a.length,b.length,c.length,p.charms,w.towerGot.length]; }}""")
    check('塔: 45階で20/40階報酬、再到達は無し、85階で60/80階', r==[2,0,2,1+2,4], r)
    # 週が変わるとリセット
    r=pg.evaluate(f"""()=>{{const R={R},G=window.G,p=G.p; p.weekly.wk-=1; p.weekly.date='2000-01-01'; const w=R.ensureWeekly(p); return [w.towerBest,w.towerGot.length,w.cleared,w.used]; }}""")
    check('週が変わると到達・初回報酬・回数がリセット', r==[0,0,False,0], r)
    # セーブ往復
    r=pg.evaluate(f"""()=>{{const R={R},G=window.G,p=G.p; p.weekly.streak=7; R.save(); R.load(); return window.G.p.weekly.streak; }}""")
    check('p.weekly がセーブされる', r==7, r)
    # UI
    r=pg.evaluate(f"""()=>{{const G=window.G; G.run=null; G.dgTab='weekly'; G.view='dungeonSelect'; try{{ {R}.renderAll(); }}catch(e){{}} const h=document.body.innerHTML; return [h.includes('鐘の週課'), h.includes('週間到達')]; }}""")
    check('週課タブとカードが描画される', r==[True,True], r)
    check('JSエラーなし', not errs, errs)
    b.close()
print('RESULT: OK' if F==0 else 'RESULT: FAIL'); sys.exit(1 if F else 0)
