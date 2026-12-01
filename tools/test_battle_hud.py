#!/usr/bin/env python3
"""探索中: 上の帯（HUD）は出さず、HP/MP/EXP/SP/戦闘力が戦闘枠の中に収まる。探索後は帯が戻る"""
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
with sync_playwright() as pw:
    b = pw.chromium.launch()
    errs = []
    for (w, h) in [(320, 568), (390, 844), (844, 390)]:
        pg = b.new_page(viewport={'width': w, 'height': h}); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(500)
        pg.evaluate("() => { const R = window.__rogue; G.tutorial = { done: true }; R.setHeadless(false); R.noTimer(true); R.startRun('A','novice'); R.renderAll(); document.querySelector('#modal').hidden = true; G.modalOpen = false; }")
        pg.wait_for_timeout(300)
        t = f'{w}x{h}'
        check(f'{t} 探索中は上の帯が非表示', pg.evaluate("() => getComputedStyle(document.querySelector('.hud')).display") == 'none')
        r = pg.evaluate("""() => { const a = document.getElementById('arena').getBoundingClientRect();
          const ids = ['b-pg','b-pmp','b-pxp','b-pwv','b-pmpn','b-pxpn'];
          const out = {}; for (const i of ids) { let n = document.getElementById(i); if (i === 'b-pmp' || i === 'b-pxp') n = n.parentElement; const e = n.getBoundingClientRect(); out[i] = e.width > 0 && e.height > 0 && e.left >= a.left - 1 && e.right <= a.right + 1 && e.top >= a.top - 1 && e.bottom <= a.bottom + 1; }
          return { out, hs: document.documentElement.scrollWidth - document.documentElement.clientWidth }; }""")
        check(f'{t} HP/MP/EXP/戦闘力が枠内に収まる', all(r['out'].values()), r['out'])
        check(f'{t} 横スクロールなし', r['hs'] <= 0, r['hs'])
        al = pg.evaluate("""() => { const t = i => document.getElementById(i).getBoundingClientRect().top; return [t('b-pg') - t('b-eg'), document.querySelector('#f-player .fname').getBoundingClientRect().top - document.querySelector('#f-enemy .fname').getBoundingClientRect().top]; }""")
        check(f'{t} 自分と敵のHPゲージ・名前の高さが揃う', abs(al[0]) <= 1, al)
        check(f'{t} 戦闘枠にSP表示がない', pg.evaluate("() => !document.querySelector('#arena .b-sp') && !document.getElementById('b-spv')"))
        pg.evaluate("() => { G.p.mp = 5; G.p.exp = 3; G.p.sp = 7; window.__rogue.renderAll(); }")
        v = pg.evaluate("() => ['b-pmpn','b-pxpn'].map(i => document.getElementById(i).textContent)")
        check(f'{t} MP/EXPの値が反映される', v[0].startswith('5/') and v[1].startswith('3/'), v)
        pg.evaluate("() => { G.run = null; window.__rogue.renderAll(); }")
        check(f'{t} 探索後は上の帯が戻る', pg.evaluate("() => getComputedStyle(document.querySelector('.hud')).display") != 'none')
        pg.close()
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: OK' if F == 0 else f'RESULT: NG ({F})')
raise SystemExit(1 if F else 0)
