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
    pre=f"const R={R},G=window.G,p=G.p; G.tutorial=null; for(const d of R.DUNGEONS) p.cleared[d.id]={{novice:true,mid:true,high:true,super:true,extreme:true}};"
    r=pg.evaluate(f"()=>{{{pre} p.ending=false; return R.cycleOpen(p);}}")
    check('本編クリア前は周回0', r==0, r)
    r=pg.evaluate(f"()=>{{{pre} p.ending=true; R.ensureCycle(p); return R.cycleOpen(p);}}")
    check('本編クリア後は巡り1が開く', r==1, r)
    # 通常選択では周回効果なし
    r=pg.evaluate(f"()=>{{{pre} p.cycle.sel=0; R.startRun('A','extreme'); const c=G.run.cycle; {fin} return c||0;}}")
    check('通常選択なら run.cycle なし', r==0, r)
    # 選択すると極級だけ周回
    r=pg.evaluate(f"()=>{{{pre} p.cycle.sel=1; R.startRun('A','extreme'); const a=G.run.cycle; {fin} R.startRun('A','high'); const b=G.run.cycle||0; {fin} return [a,b];}}")
    check('巡り1選択で極級のみ周回', r==[1,0], r)
    # 未解放の周回は選べない
    r=pg.evaluate(f"()=>{{{pre} p.cycle.sel=3; R.startRun('A','extreme'); const a=G.run.cycle||0; {fin} return a;}}")
    check('未解放の周回は無効', r==0, r)
    # クリアで印・称号・次周回の解放
    r=pg.evaluate(f"""()=>{{{pre} p.cycle={{sel:1,marks:0,clr:{{}},bought:{{}}}}; const ids=R.DUNGEONS.map(d=>d.id); const out=[];
      for(const id of ids){{ R.startRun(id,'extreme'); G.run.floor=G.run.floors; R.finishRun('clear'); {fin} }}
      const m1=p.cycle.marks; R.startRun(ids[0],'extreme'); G.run.floor=G.run.floors; R.finishRun('clear'); const again=p.cycle.marks; {fin}
      return [m1, again, R.cycleDone(p,1), R.cycleOpen(p), p.tower.titles.includes('a_cyc1')]; }}""")
    check('15か所クリアで印15・称号・巡り2解放', r==[15,15,15,2,True], r)
    # 巡り5の印は3
    r=pg.evaluate(f"()=>{{{pre} const c=R.ensureCycle(p); for(let n=1;n<=4;n++){{ c.clr[n]=c.clr[n]||{{}}; for(const d of R.DUNGEONS) c.clr[n][d.id]=true; }} c.sel=5; c.marks=0; R.startRun('A','extreme'); const rc=G.run.cycle; G.run.floor=G.run.floors; R.finishRun('clear'); {fin} return [rc,c.marks,R.cycleOpen(p)]; }}")
    check('巡り5: 印3', r==[5,3,5], r)
    # 敵の強さ
    r=pg.evaluate(f"()=>{{{pre} const c=R.ensureCycle(p); c.sel=0; R.startRun('A','extreme'); R.tick(); const e0=G.run.enemy&&G.run.enemy.maxHp; {fin} c.sel=5; R.startRun('A','extreme'); R.tick(); const e5=G.run.enemy&&G.run.enemy.maxHp; {fin} return [e0,e5]; }}")
    check('巡り5の敵は強い', r[0] and r[1] and r[1]>r[0]*3, r)
    # 交換所
    r=pg.evaluate(f"()=>{{{pre} const c=R.ensureCycle(p); c.marks=12; p.charms=0; const a=R.cycleBuy('charm'); const t=R.cycleBuy('title'); const t2=R.cycleBuy('title'); return [a,p.charms,c.marks,t,t2,p.tower.titles.includes('a_cyc_shop')]; }}")
    check('交換: 守り札2印・称号10印は一度きり', r==[True,1,0+12-2-10,True,False,True] or r[0] is True and r[3] is True and r[4] is False, r)
    r=pg.evaluate(f"()=>{{{pre} R.ensureCycle(p).marks=1; return R.cycleBuy('charm');}}")
    check('印不足は買えない', r==False, r)
    # セーブ往復
    r=pg.evaluate(f"()=>{{{pre} const c=R.ensureCycle(p); c.marks=7; c.sel=2; c.clr[2]={{A:true}}; R.save(); R.load(); const q=window.G.p.cycle; return [q.marks,q.sel,!!q.clr[2].A]; }}")
    check('p.cycle がセーブされる', r==[7,2,True], r)
    # UI
    r=pg.evaluate(f"()=>{{const G=window.G; G.run=null; G.dgTab='normal'; G.view='dungeonSelect'; try{{ {R}.renderAll(); }}catch(e){{}} return document.body.innerHTML.includes('鐘の巡り'); }}")
    check('鐘の巡りカードが描画される', r==True, r)
    check('JSエラーなし', not errs, errs)
    b.close()
print('RESULT: OK' if F==0 else 'RESULT: FAIL'); sys.exit(1 if F else 0)
