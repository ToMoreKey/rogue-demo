import sys
from playwright.sync_api import sync_playwright
FAILS=0
def check(n,c,x=''):
    global FAILS
    print(('PASS ' if c else 'FAIL ')+n, '' if c else x)
    if not c: FAILS+=1
with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/rogue-demo/index.html'); pg.wait_for_timeout(800); pg.mouse.click(5,5); pg.wait_for_timeout(200)
    pg.evaluate("()=>{const G=window.G; G.tutorial=null; G.run=null; G.view='status'; G.statusTab='skill'; window.__rogue.renderAll();}")
    pg.go_back(); pg.wait_for_timeout(300)
    check('ステータス→戻るで街', pg.evaluate("()=>window.G.view")=='town')
    pg.wait_for_timeout(600)
    pg.evaluate("()=>{const G=window.G; G.view='town'; G.townView='range'; window.__rogue.renderAll();}")
    pg.go_back(); pg.wait_for_timeout(300)
    check('施設→戻るで広場', pg.evaluate("()=>window.G.townView")=='plaza' and pg.evaluate("()=>window.G.view")=='town')
    pg.wait_for_timeout(600)
    pg.evaluate("()=>{window.G.view='dungeon'; window.__rogue.renderAll();}")
    pg.go_back(); pg.wait_for_timeout(300)
    check('ダンジョン→戻るで街', pg.evaluate("()=>window.G.view")=='town')
    pg.wait_for_timeout(600)
    pg.evaluate("()=>{const G=window.G; G.view='town'; G.townView='plaza'; window.__rogue.renderAll();}"); pg.wait_for_timeout(600)
    pg.go_back(); pg.wait_for_timeout(300)
    check('広場で戻る→「タイトルに戻りますか？」', 'タイトルに戻りますか' in pg.locator('#m-sheet').inner_text())
    pg.wait_for_timeout(600); pg.go_back(); pg.wait_for_timeout(300)
    check('確認ポップアップは戻るでも閉じる（いいえ扱い）', pg.evaluate("()=>!window.G.modalOpen"))
    pg.wait_for_timeout(600); pg.go_back(); pg.wait_for_timeout(300)
    pg.locator('[data-act=backNo]').click(); pg.wait_for_timeout(200)
    check('いいえで閉じる', pg.evaluate("()=>!window.G.modalOpen") and pg.locator('#title-screen').count()==0)
    pg.wait_for_timeout(600); pg.go_back(); pg.wait_for_timeout(300)
    pg.locator('[data-act=backYes]').click(); pg.wait_for_timeout(500)
    check('はいでタイトルへ', pg.locator('#title-screen').count()==1)
    check('エラーなし', not errs, errs)
    b.close()
print("RESULT:", "OK" if FAILS == 0 else "NG"); sys.exit(1 if FAILS else 0)
