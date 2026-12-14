#!/usr/bin/env python3
"""TEST版のデバッグ「CG全開放」: ON で全CG解放、OFF で戻る。本番ビルドでは効かない"""
import os, sys, tempfile, atexit, glob
_TMPPAT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '.tmp_test_*.html')
atexit.register(lambda g=glob, o=os, pat=_TMPPAT: [o.remove(f) for f in g.glob(pat)])
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
src = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
with sync_playwright() as pw:
    b = pw.chromium.launch()
    def mk(dev):
        t = tempfile.NamedTemporaryFile('w', suffix='.html', delete=False, encoding='utf-8', dir=ROOT, prefix='.tmp_test_')
        t.write(src.replace('const IS_DEV_BUILD = false;', 'const IS_DEV_BUILD = true;') if dev else src); t.close()
        pg = b.new_page(viewport={'width': 390, 'height': 844}); pg.goto('file://' + t.name + '?notitle'); pg.wait_for_timeout(400)
        pg.evaluate("() => { G.tutorial = { done: true }; G.run = null; G.p = __rogue.newPlayer(); G.view = 'status'; G.statusTab = 'data'; __rogue.renderAll(); }")
        return pg, t.name
    pg, fn = mk(True)
    cnt = "() => __rogue.CG_LIST.filter(c => c.seen(G.p)).length"
    tot = pg.evaluate("() => __rogue.CG_LIST.length")
    check('初期は全開放ではない', pg.evaluate(cnt) < tot)
    pg.click('[data-act=debugCgAll]'); pg.wait_for_timeout(100)
    check('ONで全CGが解放済みになる', pg.evaluate(cnt) == tot, pg.evaluate(cnt))
    check('ボタン表示がON→OFFに変わる', 'ON→OFF' in pg.inner_text('[data-act=debugCgAll]'))
    pg.evaluate("() => __rogue.ACTS.openDex(); __rogue.ACTS.dexTab({ tab: 'cg' })"); pg.wait_for_timeout(100)
    check('図鑑CGタブが 全数/全数 表示', ('CG（%d/%d）' % (tot, tot)) in pg.inner_text('.dex-tabs'))
    pg.evaluate("() => { __rogue.closeModal(); __rogue.ACTS.debugCgAll(); }")
    check('OFFで元に戻る', pg.evaluate(cnt) < tot)
    pg.click('[data-act=debugEpiAll]'); pg.wait_for_timeout(100)
    pg.evaluate("() => __rogue.openStoryList()"); pg.wait_for_timeout(100)
    n = pg.evaluate("() => ['ruby','stella','silia','chloe','dain','rio'].filter(c => document.querySelector('[data-act=storyPlay][data-id=EPI_' + c + ']:not([disabled])')).length")
    check('後日談の全解放ONで、見返し一覧の6本が全部押せる', n == 6, n)
    pg.close(); os.unlink(fn)
    pg, fn = mk(False)
    pg.evaluate("() => { G.cgAll = true; }")
    check('本番ビルドではフラグを立てても解放されない', pg.evaluate(cnt) < tot)
    pg.close(); os.unlink(fn); b.close()
print('RESULT: ' + ('OK' if not F else 'NG')); sys.exit(1 if F else 0)
