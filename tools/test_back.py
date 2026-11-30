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
    pg.evaluate("()=>{window.__rogue.openModal('<div>x</div>');}")
    pg.go_back(); pg.wait_for_timeout(300)
    check('モーダル→戻るで閉じる', pg.evaluate("()=>!window.G.modalOpen") and pg.evaluate("()=>window.G.view")=='town')
    pg.evaluate("()=>{const G=window.G; G.view='town'; G.townView='plaza'; window.__rogue.renderAll(); G.range={def:'high',speed:4,phase:'done',res:{}};}")
    pg.evaluate("()=>window.__rogue.ACTS.townEnter({v:'range'})")
    check('演習場は毎回リセット', pg.evaluate("()=>!window.G.range || (window.G.range.def!=='high' && window.G.range.phase!=='done')"))
    check('エラーなし', not errs, errs)
    b.close()
print("RESULT:", "OK" if FAILS == 0 else "NG"); sys.exit(1 if FAILS else 0)
