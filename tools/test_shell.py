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
    pg.goto('file:///home/claude/rogue-demo/index.html'); pg.wait_for_timeout(8000)
    check('Web版では本体更新ポップアップが出ない', '再ダウンロード' not in pg.evaluate("()=>document.querySelector('#m-sheet')?document.querySelector('#m-sheet').innerText:''"))
    # 古いアプリ本体（App プラグインなし）
    pg.evaluate("""()=>{ window.__opened=[]; window.open=(u,t)=>{window.__opened.push([u,t]);return {}};
      window.Capacitor={isNativePlatform:()=>true,isPluginAvailable:()=>false,registerPlugin:()=>({})};
      const G=window.G; G.tutorial=null; G.modalOpen=false; try{localStorage.removeItem('rogue_shell_snooze')}catch(e){} }""")
    pg.evaluate("()=>window.__rogue.ACTS.shellDialog && 0")
    r=pg.evaluate("async()=>{ const R=window.__rogue; return await R.shellStatus(); }") if False else None
    pg.evaluate("()=>{ window.__rogue.checkShellUpdate(); }"); pg.wait_for_timeout(500)
    check('古い本体ならポップアップが出る', pg.evaluate("()=>window.G.modalOpen") and '再ダウンロード' in pg.locator('#m-sheet').inner_text())
    pg.locator('[data-act=shellOpen]').click(); pg.wait_for_timeout(200)
    check('ボタンでダウンロード先を外部で開く', pg.evaluate("()=>window.__opened.length")==1 and 'releases' in pg.evaluate("()=>window.__opened[0][0]"), pg.evaluate("()=>window.__opened"))
    pg.locator('[data-act=shellLater]').click(); pg.wait_for_timeout(200)
    check('あとでで閉じる', pg.evaluate("()=>!window.G.modalOpen"))
    pg.evaluate("()=>{ window.__rogue.checkShellUpdate(); }"); pg.wait_for_timeout(500)
    check('同じ日は再表示しない', pg.evaluate("()=>!window.G.modalOpen"))
    pg.evaluate("()=>{ window.G.view='status'; window.G.statusTab='data'; window.__rogue.renderAll(); }"); pg.wait_for_timeout(200)
    check('データ画面から開ける', pg.locator('[data-act=shellDialog]').count()==1)
    pg.locator('[data-act=shellDialog]').click(); pg.wait_for_timeout(200)
    check('そこから開くとポップアップが出る', pg.evaluate("()=>window.G.modalOpen"))
    pg.evaluate("()=>window.__rogue.closeModal()")
    pg.evaluate("()=>{ window.G.shellPlugin=true; try{localStorage.removeItem('rogue_shell_snooze')}catch(e){} }")
    pg.evaluate("()=>{ window.__rogue.checkShellUpdate(); }"); pg.wait_for_timeout(500)
    check('プラグイン登録済みなら isPluginAvailable が偽でも出ない', pg.evaluate("()=>!window.G.modalOpen"))
    pg.evaluate("()=>{ window.G.shellPlugin=false; }")
    # 新しい本体（プラグインあり・build 高い）
    pg.evaluate("""()=>{ window.Capacitor={isNativePlatform:()=>true,isPluginAvailable:()=>true,registerPlugin:()=>({getInfo:async()=>({build:'9',version:'1.0'})})}; try{localStorage.removeItem('rogue_shell_snooze')}catch(e){} }""")
    pg.evaluate("()=>{ window.__rogue.checkShellUpdate(); }"); pg.wait_for_timeout(500)
    check('新しい本体では出ない', pg.evaluate("()=>!window.G.modalOpen"))
    check('エラーなし', not errs, errs)
    b.close()
print('RESULT:', 'OK' if F==0 else 'NG'); sys.exit(1 if F else 0)
