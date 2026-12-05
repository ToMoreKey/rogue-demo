#!/usr/bin/env python3
"""挑戦前の確認の速さ切替: 購入前の×4は🔒でショップが開く／購入済みなら×4にできる（?monet=mock＝アプリ版相当、TEST版ビルドで確認）"""
import os, sys, subprocess
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
out = '/tmp/claude-0/dev_launch.html'
subprocess.run([sys.executable, ROOT + '/tools/build.py', out, '--variant', 'dev'], check=True, capture_output=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844})
    pg.goto('file://' + out + '?monet=mock&notitle'); pg.wait_for_timeout(600)
    pg.evaluate("() => { G.tutorial = { done: true }; G.opts.skipLaunchConfirm = false; G.opts.speed = 1; G.p.iap = {}; __rogue.ACTS.nav({ v: 'dungeon' }); }"); pg.wait_for_timeout(300)
    pg.locator('[data-act=go][data-d=A]').first.click(); pg.wait_for_timeout(300)
    check('購入前の×4は🔒', '🔒×4' in pg.inner_text('#m-sheet'))
    pg.click('[data-act="launchSpeed"][data-v="2"]'); pg.wait_for_timeout(100)
    check('×2は無料で切り替えられる', pg.evaluate("() => G.opts.speed === 2"))
    pg.click('[data-act="launchSpeed"][data-v="4"]'); pg.wait_for_timeout(150)
    check('購入前の×4を押すとショップが開き、速さは変わらない', 'ショップ' in pg.inner_text('#m-sheet') and pg.evaluate("() => G.opts.speed === 2"))
    pg.evaluate("() => { __rogue.closeModal(); G.p.iap = { speed4: true }; }")
    pg.locator('[data-act=go][data-d=A]').first.click(); pg.wait_for_timeout(300)
    check('購入済みは🔒なし', '🔒' not in pg.inner_text('#m-sheet'))
    pg.click('[data-act="launchSpeed"][data-v="4"]'); pg.wait_for_timeout(100)
    check('購入済みなら×4にできる', pg.evaluate("() => G.opts.speed === 4"))
    b.close()
print('ALL PASS' if not F else 'FAILED'); sys.exit(1 if F else 0)
