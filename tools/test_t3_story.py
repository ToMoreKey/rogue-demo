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
    check('TWR/ABY の場面が定義されている', pg.evaluate(f"()=>!!({R}.STORY.TWR && {R}.STORY.ABY)"))
    check('全キャラ分のセリフがある', pg.evaluate(f"()=>['TWR','ABY'].every(id=>{R}.STORY[id].lines.filter(l=>l.sp==='hero').every(l=>['ruby','stella','silia','chloe','dain','rio'].every(c=>l.t[c])))"))
    pg.evaluate(f"()=>{{ const G=window.G; G.tutorial=null; G._storyQueue=[]; G.p.story={{seen:{{}}}}; {R}.queueStoryOnce(G.p,'TWR'); {R}.queueStoryOnce(G.p,'TWR'); }}")
    check('queueStoryOnce は重複しない', pg.evaluate("()=>window.G._storyQueue.length")==1)
    pg.evaluate("()=>{ window.G.p.story.seen.TWR=true; window.G._storyQueue=[]; }")
    pg.evaluate(f"()=>{{ {R}.queueStoryOnce(window.G.p,'TWR'); }}")
    check('視聴済みは予約しない', pg.evaluate("()=>window.G._storyQueue.length")==0)
    # 塔：10階到達で予約 / 9階では予約しない
    for fl,exp in ((9,False),(11,True)):
        r=pg.evaluate(f"""()=>{{ const R={R}, G=window.G, p=G.p; p.story={{seen:{{}}}}; G._storyQueue=[]; G.p.ending=true; G.noTimer=true;
          p.tower={{best:0,coins:0,totalCoins:0,title:null,titles:[]}};
          R.startTowerRun(); G.run.floor={fl}; R.finishRun('defeat'); const q=G._storyQueue.slice(); G.view='town'; G.townView='plaza'; G.run=null; G.modalOpen=false; document.getElementById('modal').hidden=true; return q; }}""")
        check(f'塔{fl}階で TWR 予約={exp}', ('TWR' in r)==exp, r)
    # 深淵：クリアで予約
    r=pg.evaluate(f"""()=>{{ const R={R}, G=window.G, p=G.p; p.story={{seen:{{}}}}; G._storyQueue=[]; G.p.ending=true; G.noTimer=true;
      for (const d of R.DUNGEONS) p.cleared[d.id]={{extreme:true}}; R.startAbyssRun(1); G.run.floor=G.run.floors; R.finishRun('clear'); const q=G._storyQueue.slice(); G.run=null; G.modalOpen=false; document.getElementById('modal').hidden=true; return q; }}""")
    check('深淵クリアで ABY 予約', 'ABY' in r, r)
    # 一覧
    pg.evaluate(f"()=>{{ const G=window.G; G._storyQueue=[]; G.p.story={{seen:{{}}}}; G.p.tower={{best:12,coins:0,totalCoins:0,titles:[]}}; G.p.abyss={{best:1,cleared:{{1:true}}}}; G.p.cleared.O={{extreme:true}}; {R}.ACTS.openStoryList(); }}")
    pg.wait_for_timeout(200)
    check('見返す一覧に 塔・深・終 が出て解放済み', all(pg.locator(f'[data-act=storyPlay][data-id={i}]:not([disabled])').count()==1 for i in ('TWR','ABY','EPI')))
    pg.evaluate("()=>{ window.__rogue.closeModal(); }")
    # EPI 自動再生（O極級クリア済み・未視聴）
    pg.evaluate(f"()=>{{ const G=window.G; G.p.story={{seen:{{}}}}; G.p.cleared.O={{extreme:true}}; G.run=null; G.modalOpen=false; {R}.initEpilogueReplay(); }}")
    pg.wait_for_timeout(2500)
    check('EPI が自動再生される', pg.locator('#story-screen').count()==1)
    b.close()
print('RESULT:', 'OK' if F==0 else 'NG'); sys.exit(1 if F else 0)
