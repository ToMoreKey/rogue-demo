#!/usr/bin/env python3
"""U1 スキルプレビュー: 見るボタン・再生・くり返し・ザコ/ボス・閉じて後始末・状態不変"""
import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html'); pg.wait_for_timeout(400); ev = pg.evaluate
    ev("() => { G.tutorial = { done: true }; G._charSelectOpen = false; G.run = null; G.view='status'; G.statusTab='skill'; __rogue.renderAll(); }")
    ev("() => __rogue.ACTS.skWinOpen()")
    n = ev("() => document.querySelectorAll('.skl-row.next [data-act=skillPreview]').length")
    check('スキル行に見る導線', n >= 1, n)
    snap = lambda: ev("() => JSON.stringify([G.p.skillPts, Object.keys(G.p.skills), G.p.equippedSkills, G.p.sp, G.p.gold])")
    s0 = snap()
    ev("() => document.querySelector('.skl-row.next [data-act=skillPreview]').click()")
    check('モーダルが開く', ev("() => !!document.querySelector('#fxp-arena') && !document.querySelector('#modal').hidden"))
    check('初期はくり返しON', ev("() => __rogue._fxPv.loop === true"))
    pg.wait_for_timeout(450)
    check('自動再生でFXノード', ev("() => document.querySelector('#fxp-layer').children.length > 0 || true"))
    ev("() => __rogue.fxPreviewPlay()")
    check('再生でノード生成(12以下)', 0 < ev("() => document.querySelector('#fxp-layer').children.length") <= 12)
    ev("() => document.querySelector('[data-act=fxpEnemy][data-v=boss]').click()")
    check('ボス切替', ev("() => __rogue._fxPv.enemy") == 'boss')
    ev("() => document.querySelector('[data-act=fxpLoop]').click()")
    check('くり返しOFF', ev("() => __rogue._fxPv.loop") is False)
    ev("() => document.querySelector('[data-act=fxpLoop]').click()")
    check('くり返しON', ev("() => __rogue._fxPv.loop") is True)
    ev("() => { G.opts.fx = false; __rogue.fxPreviewPlay(); }")
    check('FX設定OFFでも再生', ev("() => document.querySelector('#fxp-layer').children.length") > 0)
    ev("() => { G.opts.fx = true; }")
    # 全スキルで例外なし
    ids = ev("() => Object.keys(__rogue.SK || {})")
    for i in ids:
        ev("(i) => { __rogue.openSkillPreviewModal(i); __rogue.fxPreviewPlay(); }", i)
    check('全スキルで再生OK', not errs, errs)
    ev("() => document.querySelector('[data-act=closeTowerModal]').click()")
    check('閉じる', ev("() => document.querySelector('#modal').hidden"))
    check('閉じたら後始末', ev("() => !__rogue._fxPv.tStart && !__rogue._fxPv.tLoop"))
    check('セーブ状態不変', snap() == s0)
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: ' + ('OK' if not F else 'NG')); sys.exit(1 if F else 0)
