import sys
from playwright.sync_api import sync_playwright
F=0
def check(n,c,x=''):
    global F
    print(('PASS ' if c else 'FAIL ')+n, '' if c else x)
    if not c: F+=1
SHOT='/tmp/claude-0/-home-claude/31418a13-3116-538f-a41a-c3e7861122d7/scratchpad/'
with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_page(viewport={'width':390,'height':800}); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/rogue-demo/index.html?story=1'); pg.wait_for_timeout(1500)
    R="window.__rogue"
    pg.evaluate(f"""()=>{{ const R={R}, G=window.G, p=G.p; G.tutorial=null; p.gold=1e9; p.bag=[]; for(const k in p.stones) p.stones[k]=99;
      p.weapon=R.genItem(R.DIFFS[4],false,'weapon',5,5); p.armor=R.genItem(R.DIFFS[4],false,'armor',5,5);
      for(let i=0;i<4;i++) p.bag.push(R.genItem(R.DIFFS[4],false,'weapon',2+i,2+i));
      for(let i=0;i<3;i++) p.bag.push(R.genItem(R.DIFFS[4],false,'armor',1+i,1+i));
      p.bag.push(R.genItem(R.DIFFS[4],false,'acc',3,3));
      G.view='town'; G.townView='plaza'; R.renderAll(); R.ACTS.townEnter({{v:'smith'}}); }}""")
    pg.wait_for_timeout(300)
    txt=pg.locator('#smith-items').inner_text()
    check('初期表示は装備中のみ（カバンの品は並ばない）', pg.locator('#smith-items .smith-item').count()==2 and '装備中' in txt, pg.locator('#smith-items .smith-item').count())
    check('「カバン」ボタンに件数が出る', '武器4・防具3・アクセ1' in pg.locator('[data-act=smithBag]').inner_text())
    pg.screenshot(path=SHOT+'smith_main.png')
    pg.locator('[data-act=smithBag]').click(); pg.wait_for_timeout(300)
    check('カバン画面: 武器タブに武器4件', pg.locator('#smith-items .smith-item').count()==4)
    check('強化カードに品質(%)が出る（装備中・カバンとも）', all('品質' in t and '%' in t for t in pg.evaluate("()=>[...document.querySelectorAll('#smith-items .smith-item .it-meta')].map(e=>e.textContent)")))
    check('★が高い順', pg.evaluate("()=>[...document.querySelectorAll('#smith-items .smith-item .it-star')].map(e=>e.textContent.split('☆')[0].length)")==[5,4,3,2])
    pg.screenshot(path=SHOT+'smith_bag.png')
    pg.locator('[data-act=smithTab][data-t=armor]').click(); pg.wait_for_timeout(200)
    check('防具タブに防具3件', pg.locator('#smith-items .smith-item').count()==3)
    pg.locator('[data-act=smithTab][data-t=acc]').click(); pg.wait_for_timeout(200)
    check('アクセタブに1件', pg.locator('#smith-items .smith-item').count()==1)
    pg.locator('[data-act=smithTab][data-t=weapon]').click(); pg.wait_for_timeout(200)
    pg.evaluate(f"()=>{{ {R}.SMITH_RULE.on=false; }}")
    pg.locator('#smith-items [data-act=smithUpgrade]').first.click(); pg.wait_for_timeout(300)
    check('カバン内で強化してもカバン画面にとどまる', pg.locator('[data-act=smithBagClose]').count()==1)
    pg.evaluate("()=>history.pushState({},'')") 
    pg.locator('[data-act=smithBagClose]').click(); pg.wait_for_timeout(200)
    check('「鍛冶屋にもどる」で装備中の一覧へ', pg.locator('[data-act=smithBag]').count()==1)
    # 入り直すと初期表示
    pg.locator('[data-act=smithBag]').click(); pg.wait_for_timeout(100)
    pg.evaluate(f"()=>{{ {R}.ACTS.townBack(); {R}.ACTS.townEnter({{v:'smith'}}); }}"); pg.wait_for_timeout(200)
    check('入り直すと装備中の一覧に戻る', pg.locator('[data-act=smithBag]').count()==1)
    pg.evaluate(f"()=>{{ {R}.ACTS.smithBagClose(); {R}.ACTS.townBack(); {R}.ACTS.townEnter({{v:'smith'}}); }}"); pg.wait_for_timeout(200)
    check('鍛冶屋にヘルプボタンがあり、長い説明は本文から外れた', pg.locator('[data-act=smithHelp]').count()==1 and '連続失敗' not in pg.locator('#app').inner_text())
    pg.locator('[data-act=smithHelp]').click(); pg.wait_for_timeout(200)
    t=pg.locator('#m-sheet').inner_text()
    check('ヘルプに成功率表・救済・守り札・母体・図鑑の説明がある', all(k in t for k in ('39%','35%','30%','連続失敗','守り札','+n','図鑑')), t[:200])
    pg.locator('[data-act=smithHelpClose]').click(); pg.wait_for_timeout(150)
    check('閉じるでヘルプが閉じる', pg.evaluate("()=>!window.G.modalOpen"))
    check('エラーなし', not errs, errs)
    b.close()
print('RESULT:', 'OK' if F==0 else 'NG'); sys.exit(1 if F else 0)
