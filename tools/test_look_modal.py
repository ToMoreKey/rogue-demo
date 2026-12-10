#!/usr/bin/env python3
"""勇者タブの「見た目の着せ替え」: 衣装・おまけ装備・図鑑の飾り・トドメ演出を入手済みから付け替えられる"""
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
with sync_playwright() as pw:
    b = pw.chromium.launch(); errs = []
    pg = b.new_page(viewport={'width': 390, 'height': 800}); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(600)
    pg.evaluate("""() => { G.tutorial = { done: true }; const g = __rogue.ensureGacha(G.p); G.p.skin = 'ruby';
      g.owned['fin:fin_ruby_2'] = 1; g.owned['fin:fin_stella_2'] = 1; g.owned['frame:f_wood'] = 1;
      const c = __rogue.COSMETICS[0]; g.owned['cos:' + c.id] = 1; window.__c = c; __rogue.ACTS.nav({ v: 'status' }); }""")
    pg.wait_for_timeout(300)
    check('図鑑ボタンの下にボタンがある', pg.locator('.hero-btns2 [data-act="openLookModal"]').count() == 1)
    pg.locator('[data-act="openLookModal"]').click(); pg.wait_for_timeout(300)
    check('4つのタブが出る', pg.locator('.gc-tabs .seg-b').count() == 4)
    pg.locator('[data-act="lmTab"][data-tab="fin"]').click(); pg.wait_for_timeout(200)
    names = pg.locator('.gc-body .gc-card .gc-n').all_inner_texts()
    check('トドメ演出タブ: 基本と、入手済みの自キャラ分だけが並ぶ', len(names) == 2 and '流星' in names[1], names)
    pg.locator('[data-act="lmFin"][data-id="fin_ruby_2"]').click(); pg.wait_for_timeout(200)
    check('トドメ演出を付け替えられる', pg.evaluate("() => G.p.gacha.fin.ruby") == 'fin_ruby_2')
    pg.locator('[data-act="lmFin"][data-id=""]').click(); pg.wait_for_timeout(200)
    check('基本に戻せる', pg.evaluate("() => G.p.gacha.fin.ruby") is None)
    pg.locator('[data-act="lmTab"][data-tab="cos"]').click(); pg.wait_for_timeout(200)
    cid = pg.evaluate("() => window.__c.id"); slot = pg.evaluate("() => window.__c.slot")
    pg.locator(f'[data-act="lmCos"][data-id="{cid}"]').click(); pg.wait_for_timeout(200)
    check('おまけ装備を付け替えられる', pg.evaluate("() => G.p.gacha.eq['%s']" % slot) == cid)
    pg.locator('[data-act="lmTab"][data-tab="frame"]').click(); pg.wait_for_timeout(200)
    pg.locator('[data-act="lmFrame"][data-id="f_wood"]').click(); pg.wait_for_timeout(200)
    check('図鑑の飾りを付け替えられる', pg.evaluate("() => G.p.gacha.frame") == 'f_wood')
    pg.locator('[data-act="lmTab"][data-tab="outfit"]').click(); pg.wait_for_timeout(200)
    check('衣装タブに基本の装いがある', pg.locator('[data-act="lmOutfit"][data-tier="0"]').count() == 1)
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: OK' if F == 0 else f'RESULT: NG ({F})')
raise SystemExit(1 if F else 0)
