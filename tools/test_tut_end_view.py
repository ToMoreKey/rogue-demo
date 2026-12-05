#!/usr/bin/env python3
"""チュートリアルが終わったら、ダンジョンタブへ移る（スキル画面に取り残されない）"""
import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844})
    pg.goto('file://' + ROOT + '/index.html'); pg.wait_for_timeout(1000)
    pg.evaluate("() => { G._titleUp = false; G._charSelectOpen = false; const m = document.getElementById('modal'); if (m) m.hidden = true; G.modalOpen = false; G.opts.skipStory = true; }")
    # スキル画面でステップ6（完了のあいさつ）まで進める → 終わったらダンジョンタブ
    pg.evaluate("() => { G.run = null; G.tutorial = { step: 5, done: false }; G.view = 'status'; G.statusTab = 'skill'; __rogue.renderAll(); __rogue.tutStep(6); }")
    pg.wait_for_timeout(300)
    check('あいさつ中はまだスキル画面', pg.evaluate("() => G.view") == 'status')
    pg.wait_for_function("() => G.tutorial && G.tutorial.done", timeout=9000)
    pg.wait_for_timeout(300)
    r = pg.evaluate("() => ({ view: G.view, nav: document.getElementById('nav-dungeon').classList.contains('on'), tab: G.dgTab })")
    check('チュートリアルが終わったらダンジョンタブへ', r['view'] == 'dungeon' and r['nav'], r)
    b.close()
print('ALL PASS' if not F else 'FAILED'); sys.exit(1 if F else 0)
