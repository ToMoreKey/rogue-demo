#!/usr/bin/env python3
"""広告のしずく報酬のあと、ルルの吹き出しが出る（?monet=mock、TEST版ビルド）"""
import os, sys, subprocess
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
out = '/tmp/claude-0/dev_lulu.html'
subprocess.run([sys.executable, ROOT + '/tools/build.py', out, '--variant', 'dev'], check=True, capture_output=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844})
    pg.goto('file://' + out + '?monet=mock&notitle'); pg.wait_for_timeout(600)
    pg.evaluate("() => { G.tutorial = { done: true }; G.p.iap = {}; }")
    d0 = pg.evaluate("() => ((G.p.gacha||{}).drops||0)")
    pg.evaluate("() => __rogue.monetReward('drops')"); pg.wait_for_timeout(1500)
    t = pg.inner_text('#lulu-say') if pg.locator('#lulu-say').count() else ''
    check('しずくが増える', pg.evaluate("() => ((G.p.gacha||{}).drops||0)") > d0)
    check('ルルの吹き出しが出る', 'ルル' in t and 'しずく' in t and '増えた' in t, t)
    pg.click('#lulu-say'); pg.wait_for_timeout(100)
    check('タップで消える', pg.locator('#lulu-say').count() == 0)
    pg.evaluate("() => { G.p.ads.drops = 2; __rogue.ACTS.debugAdReset(); }")
    check('TEST版は広告回数をリセットできる', pg.evaluate("() => __rogue.adLeft('drops')") == 3)
    b.close()
print('ALL PASS' if not F else 'FAILED'); sys.exit(1 if F else 0)
