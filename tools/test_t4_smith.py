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
    pg.evaluate("()=>{const G=window.G; G.tutorial=null; G.p.gold=1e9; for(const k in G.p.stones) G.p.stones[k]=999; G.p.charms=0;}")
    # 成功率表
    t=pg.evaluate(f"""()=>{{ const R={R}; const o={{}}; for(let s=1;s<=8;s++){{ const it=R.genItem(R.DIFFS[4],false,'weapon',s,s); o[s]=R.smithChance(it); }} return o; }}""")
    check('★1〜2は100%', t['1']['rate']==1 and t['2']['rate']==1)
    check('★6/7/8 は 39/35/30%', [round(t[k]['rate']*100) for k in '678']==[39,35,30], t)
    check('★4以下は失敗しても必ず維持', t['3']['keep']==1 and t['4']['keep']==1)
    check('★5〜8 の維持率 60/50/40/30', [round(t[k]['keep']*100) for k in '5678']==[60,50,40,30])
    # 救済
    pit=pg.evaluate(f"""()=>{{ const R={R}; const it=R.genItem(R.DIFFS[4],false,'weapon',7,7); it.tier=1; it.fail=3; const a=R.smithChance(it).rate; it.fail=99; const b=R.smithChance(it).rate; return [a,b]; }}""")
    check('救済: 連続失敗+5%ずつ、上限+25%', abs(pit[0]-0.50)<1e-9 and abs(pit[1]-0.60)<1e-9, pit)
    # 統計: ★7→8 を多数回
    st=pg.evaluate(f"""()=>{{ const R={R}, G=window.G, p=G.p; let s=1; R.setRng(()=>{{ s=(s*1664525+1013904223)%4294967296; return s/4294967296; }});
      let ok=0, keep=0, down=0, N=3000; const t0=R.SMITH_RULE; t0.pityStep=0;
      for(let i=0;i<N;i++){{ const it=R.genItem(R.DIFFS[4],false,'weapon',7,7); it.tier=1; p.weapon=it; p.gold=1e9; p.stones.stone_core=999; G.useCharm=false;
        R.smithUpgrade(it.id); if(it.star===8) ok++; else if(it.star===7) keep++; else if(it.star===6) down++; }}
      t0.pityStep=0.05; return [ok/N, keep/N, down/N]; }}""")
    check('★7→8の成功率は約35%', abs(st[0]-0.35)<0.04, st)
    check('失敗時の内訳: 維持 約26%・ダウン約39%', abs(st[1]-0.26)<0.04 and abs(st[2]-0.39)<0.04, st)
    # 守り札
    r=pg.evaluate(f"""()=>{{ const R={R}, G=window.G, p=G.p; p.charms=5; G.useCharm=true; let down=0, used0=p.charms; R.SMITH_RULE.rate[7]=0; R.SMITH_RULE.keep[7]=0;
      const it=R.genItem(R.DIFFS[4],false,'weapon',7,7); it.tier=1; p.weapon=it; p.stones.stone_core=99; R.smithUpgrade(it.id); return [it.star, p.charms, it.fail]; }}""")
    check('守り札: ★維持・1枚消費・連続失敗が増える', r==[7,4,1], r)
    r=pg.evaluate(f"""()=>{{ const R={R}, G=window.G, p=G.p; p.charms=0; G.useCharm=true; const it=R.genItem(R.DIFFS[4],false,'weapon',7,7); it.tier=1; p.weapon=it; p.stones.stone_core=99; R.smithUpgrade(it.id); return it.star; }}""")
    check('守り札なしだと★が下がる', r==6, r)
    r=pg.evaluate(f"""()=>{{ const R={R}, G=window.G, p=G.p; p.charms=3; G.useCharm=true; R.SMITH_RULE.rate[3]=0; const it=R.genItem(R.DIFFS[4],false,'weapon',3,3); p.weapon=it; p.stones.stone_nov=99; R.smithUpgrade(it.id); return [it.star,p.charms]; }}""")
    check('★4以下の失敗では守り札を消費しない', r==[3,3], r)
    # セーブ往復
    r=pg.evaluate(f"""()=>{{ const R={R}, G=window.G, p=G.p; p.charms=7; p.weapon.fail=2; R.save(); const raw=JSON.parse(localStorage.getItem(R.SAVE_KEY)); return [raw.p.charms, raw.p.weapon.fail]; }}""")
    check('守り札と連続失敗がセーブされる', r==[7,2], r)
    # 画面
    pg.evaluate(f"()=>{{ const G=window.G; G.useCharm=false; G.view='town'; G.townView='smith'; {R}.SMITH_RULE.rate[7]=0.35; G.p.bag=[]; G.p.weapon={R}.genItem({R}.DIFFS[4],false,'weapon',7,7); G.p.weapon.tier=5; G.smithBag=false; {R}.renderAll(); }}")
    pg.wait_for_timeout(300)
    txt=pg.locator('#smith-items').inner_text()
    check('強化ボタンに成功率が出る', '成功率 35%' in txt and '★が下がります' in txt, txt[:200])
    check('守り札パネルとチェックがある', pg.locator('[data-act=toggleCharm]').count()==1 and '鍛冶の守り札' in pg.locator('#app').inner_text())
    # ダンジョンクリアのドロップ
    r=pg.evaluate(f"""()=>{{ const R={R}, G=window.G, p=G.p; const res={{}};
      for (const [d,df,roll] of [['L','extreme',0.05],['L','extreme',0.5],['L','high',0.05],['K','extreme',0.05],['O','extreme',0.05]]) {{
        p.charms=0; G.run=null; R.setRng(()=>roll); for(const x of R.DUNGEONS) p.cleared[x.id]={{novice:true,mid:true,high:true,super:true,extreme:true}};
        R.startRun(d,df); G.run.floor=G.run.floors; G.noTimer=true; R.finishRun('clear'); res[d+df+roll]=p.charms; G.modalOpen=false; document.getElementById('modal').hidden=true; G.run=null; }}
      return res; }}""")
    check('L〜Oの極級だけ10%で出る', r['Lextreme0.05']==1 and r['Lextreme0.5']==0 and r['Lhigh0.05']==0 and r['Kextreme0.05']==0 and r['Oextreme0.05']==1, r)
    check('エラーなし', not errs, errs)
    b.close()
print('RESULT:', 'OK' if F==0 else 'NG'); sys.exit(1 if F else 0)
