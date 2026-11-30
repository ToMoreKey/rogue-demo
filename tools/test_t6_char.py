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
    n=pg.evaluate(f"()=>{R}.ACHIEVEMENTS.filter(a=>a.cat==='キャラ').length")
    check('キャラ実績は14種', n==14, n)
    check('額縁は16種（+4）', pg.evaluate(f"()=>{R}.DEX_FRAMES.length")==16)
    # 本編クリアの記録（キャラ別）
    r=pg.evaluate(f"""()=>{{ const R={R}, G=window.G, p=G.p; G.tutorial=null; p.ending=true; p.charClear={{}}; p.charms=0;
      const ids=['stella','ruby','silia','chloe','dain','rio']; const out=[];
      for(const x of R.DUNGEONS) p.cleared[x.id]={{novice:true,mid:true,high:true,super:true,extreme:true}};
      p.skin='ruby'; R.syncActiveCharState && R.syncActiveCharState(p);
      R.startRun('O','extreme'); G.run.floor=G.run.floors; R.finishRun('clear'); G.modalOpen=false; document.getElementById('modal').hidden=true; G.run=null;
      return [R.charClearOf(p,'ruby').ending, R.charClearOf(p,'stella').ending, !!p.ach.ch_end_ruby, !!p.ach.ch_end_stella]; }}""")
    check('ルビィでクリア→ルビィだけ記録・実績', r==[True,False,True,False], r)
    # 全員
    r=pg.evaluate(f"""()=>{{ const R={R}, G=window.G, p=G.p; for(const id of ['stella','silia','chloe','dain','rio']) R.charClearOf(p,id).ending=true; p.charms=0; R.checkAchievements('run');
      return [!!p.ach.ch_six_end, p.charms, p.tower.titles.includes('a_six_end')]; }}""")
    check('全員クリアで「六人の継ぎ手」・守り札3・称号', r==[True,3,True], r)
    # 塔
    r=pg.evaluate(f"""()=>{{ const R={R}, G=window.G, p=G.p; p.skin='dain'; G.noTimer=true; R.startTowerRun(); G.run.floor=31; R.finishRun('defeat'); G.modalOpen=false; document.getElementById('modal').hidden=true; G.run=null;
      return [R.charClearOf(p,'dain').tower, !!p.ach.ch_tw_dain, !!p.ach.ch_tw_rio]; }}""")
    check('塔30階: ダインだけ達成', r[0]>=30 and r[1]==True and r[2]==False, r)
    # セーブ往復と旧セーブ移行
    r=pg.evaluate(f"""()=>{{ const R={R}, G=window.G, p=G.p; R.save(); const raw=JSON.parse(localStorage.getItem(R.SAVE_KEY)); return [raw.p.charClear.ruby.ending, raw.p.charClear.dain.tower>=30]; }}""")
    check('charClear がセーブされる', r==[True,True], r)
    r=pg.evaluate(f"""()=>{{ const R={R}, raw=JSON.parse(localStorage.getItem(R.SAVE_KEY)); delete raw.p.charClear; raw.p.skin='rio'; raw.p.ending=true; raw.p.tower.best=40; localStorage.setItem(R.SAVE_KEY, JSON.stringify(raw)); R.load(); const p=window.G.p; return [R.charClearOf(p,'rio').ending, R.charClearOf(p,'rio').tower, R.charClearOf(p,'stella').ending]; }}""")
    check('旧セーブは今のキャラの分として引き継ぐ', r==[True,40,False], r)
    # 図鑑90%
    r=pg.evaluate(f"""()=>{{ const R={R}, G=window.G, p=G.p; p.ending=true; p.charms=0; p.dex.rewards={{}}; const a=R.claimDexReward('items_90'); p.dex.items={{}}; const keys=[]; for(const sl of ['weapon','armor']){{ for(let s=1;s<=9;s++) keys.push(sl+'_'+s); for(const m of [8,9]) keys.push(sl+'_m'+m); }}
      const need=Math.ceil(keys.length*0.9); keys.slice(0,need).forEach(k=>p.dex.items[k]=true); const c=R.claimDexReward('items_90'); return [a.ok, c.ok, p.charms]; }}""")
    check('図鑑90%で守り札2（未達では受け取れない）', r[0]==False and r[1]==True and r[2]==2, r)
    pg.evaluate(f"()=>{{ const G=window.G; G.modalOpen=false; document.getElementById('modal').hidden=true; G.view='status'; {R}.ACTS.openAch(); }}"); pg.wait_for_timeout(300)
    t=pg.locator('#m-sheet').inner_text()
    check('「六人の〜」の報酬は守り札表示（コイン0枚と出ない）', '守り札3枚' in t and '🪙0' not in t, [x for x in t.split('\n') if '六人' in x or '守り札' in x][:6])
    check('エラーなし', not errs, errs)
    b.close()
print('RESULT:', 'OK' if F==0 else 'NG'); sys.exit(1 if F else 0)
