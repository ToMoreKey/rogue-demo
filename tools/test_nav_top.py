#!/usr/bin/env python3
"""下のタブを押すと、そのタブの先頭へ戻る（#app のスクロールも）。同じタブの再タップでも戻る"""
import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 700}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(600)
    pg.evaluate("() => { G.tutorial = { done: true }; G._charSelectOpen = false; document.getElementById('modal').hidden = true; G.modalOpen = false; __rogue.ACTS.nav({ v: 'help' }); }")
    top = lambda: pg.evaluate("() => document.getElementById('app').scrollTop + scrollY")
    for a, bb, name in [('help', 'help', '同じタブ（ヘルプ）の再タップ'), ('help', 'status', 'ヘルプ→ステータス'), ('status', 'town', 'ステータス→街'), ('status', 'dungeon', 'ステータス→ダンジョン')]:
        pg.click('#nav-' + a); pg.wait_for_timeout(100)
        pg.evaluate("() => { document.getElementById('app').scrollTop = 1200; }")
        moved = top() > 0
        pg.click('#nav-' + bb); pg.wait_for_timeout(150)
        check(name + 'で先頭へ戻る', (not moved) or top() == 0, str(top()))
    check('ページエラーなし', not errs, str(errs))
print('RESULT: OK' if F == 0 else f'RESULT: NG ({F})'); sys.exit(1 if F else 0)
