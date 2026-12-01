#!/usr/bin/env python3
"""装備図鑑: 入手済みの装備をタップすると説明が開き、戻ると図鑑に戻る。未入手はヒントのまま"""
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(500)
    pg.evaluate("() => { const R = window.__rogue; G.tutorial = { done: true }; G.p.skin = 'silia'; R.syncActiveCharState(G.p); G.p.dex.items.weapon_5 = true; delete G.p.dex.items.armor_7; R.ACTS.openDex(); R.ACTS.dexTab({ tab: 'items' }); }")
    pg.wait_for_timeout(300)
    got = pg.locator('.dex-icard[data-act="dexGear"]'); unk = pg.locator('.dex-icard[data-act="dexHint"]')
    check('入手済みは「説明」、未入手は「ヒント」の動作', got.count() >= 1 and unk.count() >= 1, (got.count(), unk.count()))
    pg.locator('.dex-icard[data-act="dexGear"][data-slot="weapon"][data-star="5"]').click(); pg.wait_for_timeout(200)
    t = pg.inner_text('#m-sheet')
    check('説明画面に今のキャラの名前と説明文が出る', '聖女の錫杖' in t and '聖女が祈りの旅に携える錫杖' in t, t[:120])
    pg.click('[data-act="gearInfoClose"]'); pg.wait_for_timeout(200)
    check('戻ると装備図鑑に戻る', '装備図鑑' in pg.inner_text('#m-sheet') and pg.evaluate("() => G.dexTab") == 'items')
    unk.first.click(); pg.wait_for_timeout(100)
    check('未入手をタップするとヒントが出る（説明画面は開かない）', '説明' not in pg.inner_text('#m-title') and len(pg.inner_text('#dex-hint-box')) > 10)
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: OK' if F == 0 else f'RESULT: NG ({F})')
raise SystemExit(1 if F else 0)
