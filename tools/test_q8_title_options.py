#!/usr/bin/env python3
"""街からタイトルへ戻る／タイトルの歯車（オプション: 音量・クレジット）"""
import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html'); pg.wait_for_timeout(500)
    pg.evaluate("() => { localStorage.setItem('rogue_tut_done_v1','1'); G.p.lv = 5; __rogue.save(); }")
    pg.goto('file://' + ROOT + '/index.html'); pg.wait_for_timeout(800)
    pg.evaluate("() => { G.view = 'town'; G.townView = 'plaza'; __rogue.renderAll(); }")
    check('街の広場に「タイトルへもどる」ボタンがある', pg.locator('[data-act="toTitle"]').count() == 1)
    pg.locator('[data-act="toTitle"]').click(); pg.wait_for_timeout(1500)
    check('タイトル画面が出る', pg.locator('#title-screen').count() == 1 and pg.evaluate('() => G._titleUp') is True)
    check('歯車ボタンがある', pg.locator('#ttl-gear').count() == 1)
    pg.locator('#ttl-gear').click(); pg.wait_for_timeout(300)
    check('オプションが開き、タイトルは閉じない', pg.locator('#options-screen').count() == 1 and pg.evaluate('() => G._titleUp') is True)
    t = pg.inner_text('#options-screen')
    check('音量（効果音・BGM）とクレジットが並ぶ', '効果音' in t and 'BGM' in t and 'クレジット' in t, t)
    before = pg.evaluate('() => G.opts.se !== false')
    pg.locator('#options-screen [data-act="seToggle"]').click(); pg.wait_for_timeout(200)
    after = pg.evaluate('() => G.opts.se !== false')
    check('効果音のON/OFFが切り替わり、表示も更新される', before != after and ('効果音：' + ('ON' if after else 'OFF')) in pg.inner_text('#options-screen'), pg.inner_text('#options-screen')[:120])
    pg.locator('#options-screen [data-act="bgmVolSet"][data-v="2"]').click(); pg.wait_for_timeout(200)
    check('BGM音量を変えられる', pg.evaluate('() => G.opts.bgmVol') == 2)
    pg.locator('#opt-credit').click(); pg.wait_for_timeout(200)
    check('クレジットが開く（オプションの上）', pg.locator('#credits-screen').count() == 1 and 'ToMoreKey' in pg.inner_text('#credits-screen'))
    pg.locator('#cr-close').click(); pg.wait_for_timeout(200)
    pg.locator('#opt-close').click(); pg.wait_for_timeout(200)
    check('閉じるとタイトルに戻る', pg.locator('#options-screen').count() == 0 and pg.locator('#title-screen').count() == 1)
    pg.locator('#ttl-start').click(); pg.wait_for_timeout(900)
    check('「つづきから」で街に戻れる', pg.locator('#title-screen').count() == 0 and pg.evaluate('() => G.view') == 'town')
    # 探索中は戻れない
    pg.evaluate("() => { G.view = 'dungeon'; __rogue.startRun('A','novice'); }")
    pg.evaluate("() => __rogue.ACTS.toTitle()")
    check('探索中はタイトルに戻れない', pg.locator('#title-screen').count() == 0)
    check('JSエラーなし', not errs, errs)
    b.close()
print('RESULT: OK' if F == 0 else f'RESULT: {F} FAIL'); sys.exit(1 if F else 0)
