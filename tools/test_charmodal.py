#!/usr/bin/env python3
"""勇者タブの「キャラ変更」「称号変更」ボタン（別ウィンドウ）: 開く／選ぶと説明と確認が出る／変更で閉じる／攻略中は変更不可／称号の装備と解除／勇者タブにパネルが残らない"""
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 780}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(500)
    pg.evaluate("""() => { const R = window.__rogue, G = R.G; G.p = R.newPlayer(); G.p.skin = 'stella'; G.tutorial = { done: true }; G.p.tower = { best: 0, coins: 0, totalCoins: 0, title: null, titles: ['a_lv100'] };
      document.querySelector('#modal').hidden = true; G.modalOpen = false; G.view = 'status'; G.statusTab = 'hero'; R.renderAll(); const o = document.getElementById('tut-overlay'); if (o) o.hidden = true; }""")
    hs = pg.evaluate("() => [...document.querySelectorAll('#view-status .panel h2')].map(h => h.textContent)")
    check('勇者タブに称号・外見変更のパネルが無い', not any(h.startswith(('称号', '外見変更')) for h in hs), hs)
    pg.click('[data-act="openCharModal"]')
    check('キャラ変更ウィンドウが開き、6キャラのカードと説明がある', pg.evaluate("() => !document.querySelector('#modal').hidden && document.querySelectorAll('#m-sheet .skin-card').length === 6 && !!document.querySelector('#m-sheet #char-desc-box')"))
    pg.click('#m-sheet [data-act="skinPick"][data-id="rio"]')
    r = pg.evaluate("() => ({ conf: !!document.querySelector('#m-sheet .skin-confirm'), desc: document.querySelector('#m-sheet #char-desc-box').innerText.includes('リオ'), skin: G.p.skin })")
    check('カードを押すと確認と選んだキャラの説明が出る（まだ変更しない）', r['conf'] and r['desc'] and r['skin'] == 'stella', r)
    pg.click('#m-sheet [data-act="changeSkin"][data-id="rio"]')
    r = pg.evaluate("() => ({ skin: G.p.skin, hidden: document.querySelector('#modal').hidden })")
    check('「変更する」でキャラが変わりウィンドウが閉じる', r['skin'] == 'rio' and r['hidden'], r)
    pg.click('[data-act="openCharModal"]'); pg.click('#m-sheet [data-act="skinPick"][data-id="ruby"]'); pg.click('#m-sheet [data-act="skinPickCancel"]')
    check('「やめる」で確認が消える', pg.evaluate("() => !document.querySelector('#m-sheet .skin-confirm') && G.p.skin === 'rio'"))
    pg.click('#m-sheet [data-act="closeTowerModal"]')
    pg.click('[data-act="openTitleModal"]'); pg.click('#m-sheet [data-act="equipStatusTitle"][data-id="a_lv100"]')
    check('称号を装備できる（ウィンドウは開いたまま）', pg.evaluate("() => G.p.tower.title === 'a_lv100' && !document.querySelector('#modal').hidden && document.querySelector('#m-sheet .pill.on')"))
    pg.click('#m-sheet [data-act="equipStatusTitle"][data-id="a_lv100"]')
    check('もう一度押すと外れる', pg.evaluate("() => G.p.tower.title === null"))
    pg.click('#m-sheet [data-act="closeTowerModal"]')
    r = pg.evaluate("""() => { const R = window.__rogue; R.startRun('A', 'novice'); R.noTimer(true); R.ACTS.openCharModal(); const d = [...document.querySelectorAll('#m-sheet [data-act="skinPick"]')].every(x => x.disabled); R.ACTS.changeSkin({ id: 'silia' }); const s = G.p.skin; R.finishRun('retreat'); return { d, s }; }""")
    check('ダンジョン攻略中はカードが押せず変更されない', r['d'] and r['s'] == 'rio', r)
    pg.set_viewport_size({'width': 360, 'height': 700})
    pg.evaluate("() => { const R = window.__rogue; R.ACTS.closeTowerModal(); R.ACTS.openCharModal(); }")
    check('360pxで横スクロールなし', pg.evaluate("() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('#m-sheet').scrollWidth <= document.querySelector('#m-sheet').clientWidth + 1"))
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT:', 'OK' if F == 0 else 'NG (%d)' % F); raise SystemExit(1 if F else 0)
