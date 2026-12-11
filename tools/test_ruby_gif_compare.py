#!/usr/bin/env python3
"""TEST版: ルビィ攻撃モーションの見比べ（既存 / GIF版）。本番ビルドでは出ない・効かない"""
import os, sys, tempfile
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
        t = tempfile.NamedTemporaryFile('w', suffix='.html', delete=False, encoding='utf-8')
        t.write(src.replace('const IS_DEV_BUILD = false;', 'const IS_DEV_BUILD = true;') if dev else src); t.close()
        pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('file://' + t.name + '?notitle'); pg.wait_for_timeout(400)
        pg.evaluate("() => { G.tutorial = { done: true }; G.run = null; G.p = __rogue.newPlayer(); G.p.skin = 'ruby'; G.view = 'status'; G.statusTab = 'data'; __rogue.renderAll(); }")
        return pg, t.name, errs
    pg, fn, errs = mk(True)
    check('ボタンが2つある', pg.locator('[data-act=rubyGifCompare]').count() == 1 and pg.locator('[data-act=debugRubyGif]').count() == 1)
    pg.click('[data-act=rubyGifCompare]'); pg.wait_for_timeout(100)
    check('見比べ画面が開き、既存とGIF版の2つのステージと8コマの一覧が出る', pg.locator('#rgc .rgc-stage').count() == 2 and pg.locator('#rgc .rgc-strip img').count() == 8)
    s0 = pg.evaluate("() => [document.getElementById('rgc-a').src.length, document.getElementById('rgc-b').src.length]")
    seen = set()
    for _ in range(12):
        pg.wait_for_timeout(150); seen.add(pg.evaluate("() => document.getElementById('rgc-b').src.slice(-40)"))
    check('GIF版のステージが切り替わり続ける（アニメしている）', len(seen) >= 3, len(seen))
    pg.click('#rgc [data-close]'); pg.wait_for_timeout(50)
    check('閉じるで閉じる', pg.locator('#rgc').count() == 0)
    # 戦闘への反映
    pg.click('[data-act=debugRubyGif]'); pg.wait_for_timeout(50)
    r = pg.evaluate("() => { const sk = __rogue.CHAR_SKINS.find(s => s.id === 'ruby'); return __rogue.extraFrame(sk, 'wind') === __rogue.RUBY_GIF_TEST.wind; }")
    check('ONで、戦闘の構えがGIF版になる', r)
    pg.click('[data-act=debugRubyGif]'); pg.wait_for_timeout(50)
    r = pg.evaluate("() => { const sk = __rogue.CHAR_SKINS.find(s => s.id === 'ruby'); return __rogue.extraFrame(sk, 'wind') !== __rogue.RUBY_GIF_TEST.wind; }")
    check('OFFで既存に戻る', r)
    check('ページエラーなし', not errs, errs); pg.close(); os.unlink(fn)
    pg, fn, errs = mk(False)
    pg.evaluate("() => { G.rubyGif = true; }")
    r = pg.evaluate("() => { const sk = __rogue.CHAR_SKINS.find(s => s.id === 'ruby'); return __rogue.extraFrame(sk, 'wind') !== __rogue.RUBY_GIF_TEST.wind; }")
    check('本番ビルドではフラグを立てても既存のまま', r)
    check('本番ビルドにはボタンが出ない', pg.locator('[data-act=rubyGifCompare]').count() == 0)
    pg.close(); os.unlink(fn); b.close()
print('RESULT: ' + ('OK' if not F else 'NG')); sys.exit(1 if F else 0)
