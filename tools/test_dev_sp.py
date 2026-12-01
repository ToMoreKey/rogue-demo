#!/usr/bin/env python3
"""テスト版のみ「テスト用：SPを+100」が出る（本番ビルドでは出ず、実行しても何も起きない）"""
import os, sys, subprocess, tempfile
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
dev = os.path.join(tempfile.mkdtemp(), 'dev.html')
subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'build.py'), '--variant', 'dev', dev], check=True, capture_output=True)
JS = "() => { G.tutorial={done:true}; G._charSelectOpen=false; G.run=null; G.view='status'; G.statusTab='skill'; __rogue.renderAll(); const b=document.querySelector('[data-act=debugSp]'), s0=G.p.sp; if(b) b.click(); return [!!b, s0, G.p.sp]; }"
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + dev); pg.wait_for_timeout(400)
    has, s0, s1 = pg.evaluate(JS)
    check('テスト版: ボタンがありSP+100', has and s1 == s0 + 100, (has, s0, s1))
    pg.goto('file://' + ROOT + '/index.html'); pg.wait_for_timeout(400)
    has, s0, s1 = pg.evaluate(JS)
    check('本番: ボタンなし', not has and s1 == s0, (has, s0, s1))
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: ' + ('OK' if not F else 'NG')); sys.exit(1 if F else 0)
