# 挑戦確認モーダル: 低い画面でも「次回から確認しない」が見える（ボタンと重ならない）
import sys, os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ng = 0
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for w, h in ((390, 700), (360, 640), (390, 844)):
        pg = b.new_page(viewport={'width': w, 'height': h})
        pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(600)
        pg.evaluate("() => { G.tutorial = { done: true }; G.opts.skipLaunchConfirm = false; G.p.potions={hp:0,mp:0}; __rogue.ACTS.nav({ v: 'dungeon' }); }"); pg.wait_for_timeout(300)
        pg.locator('[data-act=go][data-d=A]').first.click(); pg.wait_for_timeout(300)
        pg.evaluate("() => document.querySelector('#m-sheet label').scrollIntoView({block:'center'})"); pg.wait_for_timeout(100)
        r = pg.evaluate("""() => { const s=document.getElementById('m-sheet'); const R=x=>x.getBoundingClientRect(); const l=R(s.querySelector('label')), a=R(s.querySelector('.act')), sr=R(s);
          return { ok: l.top>=sr.top && l.bottom<=sr.bottom && l.bottom<=a.top+1 && a.bottom<=sr.bottom+1 } }""")
        print(w, h, r)
        if not r['ok']: ng += 1
        pg.close()
    b.close()
print('ALL PASS' if not ng else 'NG'); sys.exit(1 if ng else 0)
