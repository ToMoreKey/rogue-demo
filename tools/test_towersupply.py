import sys
from playwright.sync_api import sync_playwright
ok=True
def chk(n,c,x=''):
    global ok; print(('PASS' if c else 'FAIL'),n,x if not c else ''); ok&=bool(c)
with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_page(viewport={'width':390,'height':780}); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/rogue-demo/index.html'); pg.wait_for_timeout(800)
    r=pg.evaluate("""()=>{ const R=window.__rogue,G=R.G; const o={};
      G.tutorial={done:true}; G._charSelectOpen=false; G.p=R.newPlayer(); G.p.ending=true; G.p.potions={hp:5,mp:5}; G.p.lv=50; G.p.hp=1;
      R.startTowerRun(); const run=G.run; o.init=JSON.stringify(run.tower.supply);
      run.floor=0; for(let i=0;i<10;i++){ run.floor++; R.towerSupplyTick(run); }
      o.s10=JSON.stringify(run.tower.supply); o.cnt=R.potCount('hp');
      // 補給ぶんから先に使う
      G.p.hp=1; R.usePotion('hp',true); o.afterUse=[run.tower.supply.hp,G.p.potions.hp];
      // 補給が0なら持ち込みぶんを使う
      run.tower.supply.hp=0; G.p.hp=1; R.usePotion('hp',true); o.afterUse2=[run.tower.supply.hp,G.p.potions.hp];
      // 成長率: 100階まで従来、以降は1.055
      const T=R.TOWER_CFG; o.g=[T.growth,T.growth2,T.growth2From];
      return o; }""")
    chk('補給の初期値は0',r['init']=='{"hp":0,"mp":0,"mpAcc":0}',r['init'])
    chk('10階で生命+20・魔力+10',r['s10'].startswith('{"hp":20,"mp":10'),r['s10'])
    chk('所持数は補給＋持ち込み',r['cnt']==25,r['cnt'])
    chk('補給ぶんから先に使う',r['afterUse']==[19,5],r['afterUse'])
    chk('補給が無ければ持ち込みぶんを使う',r['afterUse2']==[0,4],r['afterUse2'])
    chk('成長率の設定',r['g']==[1.072,1.055,100],r['g'])
    r2=pg.evaluate("""()=>{ const R=window.__rogue,G=R.G; G.run=null; const sc=(f)=>{G.run={tower:{}}; const v=R.scaleOf(G.run,f); G.run=null; return v;};
      const b=3.10; return {f99:sc(99)/(b*Math.pow(1.072,98)), f100:sc(100)/(b*Math.pow(1.072,99)), f110:sc(110)/(b*Math.pow(1.072,99)*Math.pow(1.055,10))}; }""")
    chk('100階までは従来どおり',abs(r2['f99']-1)<1e-9 and abs(r2['f100']-1)<1e-9,r2)
    chk('100階以降は1.055で伸びる',abs(r2['f110']-1)<1e-9,r2)
    # ポップアップ（塔）
    r3=pg.evaluate("""()=>{ const R=window.__rogue,G=R.G; G.run=null; G.p=R.newPlayer(); G.p.ending=true; G.p.potions={hp:0,mp:0}; G.opts.skipLaunchConfirm=false;
      R.ACTS.goTower(); const h=document.querySelector('#m-sheet').innerHTML; const b=[...document.querySelectorAll('#m-sheet .lp-btn')];
      return {txt:h.includes('補給されます'), dis:b.map(x=>x.disabled)}; }""")
    chk('塔の確認ポップアップに補給の説明',r3['txt'])
    chk('持ち込みが0でも自動使用を切り替えられる',r3['dis']==[False,False],r3['dis'])
    chk('ページエラーなし',not errs,errs)
    b.close()
print('RESULT:','OK' if ok else 'NG'); sys.exit(0 if ok else 1)
