#!/usr/bin/env python3
"""ヘッダー: ゲーム名を出さない／G・預金は街（広場・お店）で出る／SPはHP・MPの横に枠つきで常に出る"""
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(500)
    def go(view, fac='plaza'):
        pg.evaluate("([v, f]) => { G.tutorial = { done: true }; G._charSelectOpen = false; G.run = null; G.view = v; G.townView = f; __rogue.renderAll(); }", [view, fac]); pg.wait_for_timeout(120)
    vis = lambda sel: pg.evaluate("(s) => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'; }", sel)
    go('town')
    check('ゲーム名が画面に出ない（読み上げ用の非表示のみ）', pg.evaluate("() => { const h = document.querySelector('.hud h1'); const r = h.getBoundingClientRect(); return r.width <= 1 && r.height <= 1 && !document.querySelector('.brand'); }"))
    check('街の広場でもG・預金が出る', vis('#h-gold') and vis('#h-bank'))
    check('HP → MP → SP が同じ段で左から並び、預金・Gはその下の段', pg.evaluate("() => { const cw = x => { const c = document.querySelector(x === bk ? '#h-bank' : '#h-gold').closest('.chip').getBoundingClientRect(); return c.width; }, r = s => document.querySelector(s).getBoundingClientRect(), hp = r('#h-hp'), mp = r('#h-mp'), sp = r('#h-sp'), bk = r('#h-bank'), g = r('#h-gold'); return hp.right <= mp.left + 1 && mp.right <= sp.left + 1 && Math.abs(hp.top - mp.top) < 6 && Math.abs(sp.bottom - mp.bottom) < 30 && bk.top > hp.bottom && bk.right <= g.left && cw(bk) > (innerWidth - 32) / 2 - 12 && cw(g) > (innerWidth - 32) / 2 - 12 && g.right <= innerWidth && sp.right <= innerWidth; }"))
    check('SPは枠つき（chip）で出る', vis('#h-sp') and pg.evaluate("() => document.querySelector('#h-sp').parentElement.classList.contains('chip')"))
    for fac in ('inn', 'shop', 'smith', 'bank'):
        go('town', fac)
        check(f'お店（{fac}）ではG・預金が出る', vis('#h-gold') and vis('#h-bank'))
    for v in ('status', 'dungeon', 'help'):
        go(v)
        check(f'{v}タブではG・預金が出ず、SPは出る', not vis('#h-gold') and not vis('#h-bank') and vis('#h-sp'))
    check('ページエラーなし', not errs, errs)
print('RESULT: OK' if F == 0 else f'RESULT: FAIL({F})')
