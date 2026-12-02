import sys
from playwright.sync_api import sync_playwright
ok=True
def chk(n,c):
    global ok; print(('PASS' if c else 'FAIL'),n); ok&=bool(c)
with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_page(viewport={'width':390,'height':780}); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/rogue-demo/index.html'); pg.wait_for_timeout(800)
    def hide(v):
        pg.evaluate("v=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>v});document.dispatchEvent(new Event('visibilitychange'))}",v)
    pg.evaluate("()=>{G.run={};}")
    hide(True); chk('隠れたら停止',pg.evaluate("G.paused===true"))
    hide(False); chk('戻ったら再開',pg.evaluate("G.paused===false"))
    pg.evaluate("()=>{G.paused=true;G._autoPaused=false;}")
    hide(True); hide(False); chk('手動停止は再開しない',pg.evaluate("G.paused===true"))
    pg.evaluate("()=>{G.paused=false;G.run=null;}")
    hide(True); chk('戦闘外は止めない',pg.evaluate("G.paused===false"))
    hide(False)
    chk('ページエラーなし',not errs)
    b.close()
print('RESULT:','OK' if ok else 'NG'); sys.exit(0 if ok else 1)
