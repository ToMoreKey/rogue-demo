#!/usr/bin/env python3
"""探索中に衣装を変えたら、戦闘画面の立ち絵もすぐ着替える（キャラ・防具★・おまけ装備が同じでも描き直す）"""
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
with sync_playwright() as pw:
    b = pw.chromium.launch(); errs = []
    pg = b.new_page(viewport={'width': 390, 'height': 844}); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(500)
    pg.evaluate("() => { const R = window.__rogue; G.tutorial = { done: true }; R.setHeadless(false); R.noTimer(true); const g = R.ensureGacha(G.p); g.owned['outfit:o_ruby_swim'] = true; g.owned['outfit:o_ruby_3'] = true; R.startRun('A','novice'); R.renderAll(); document.querySelector('#modal').hidden = true; G.modalOpen = false; }")
    pg.wait_for_timeout(300)
    src = lambda: pg.evaluate("() => { const i = document.querySelector('#spr-player img.sprite-img'); return i ? i.getAttribute('src') : null; }")
    s0 = src()
    check('基本の装いで立ち絵が出ている', bool(s0))
    for t, lbl in [('swim', '特別衣装(水着)'), (3, '★3の装い'), (0, '基本の装い')]:
        pg.evaluate("t => { window.__rogue.ACTS.lookOutfit({ tier: String(t) }); window.__rogue.renderBattle(); }", t)
        pg.wait_for_timeout(100)
        want = pg.evaluate("t => { const R = window.__rogue, sk = R.CHAR_SKINS.find(s => s.id === 'ruby'); const f = R.skinFrames(sk); return f.img; }", t)
        got = src()
        if got != want and pg.evaluate("(a) => { const M = window.__rogue.GIF_MOTION, k = a[0], s = a[1]; return !!(M[k] && (M[k].idle || []).includes(s)); }", [{'swim': 'swim_ruby', 3: 't3_ruby', 0: 'ruby'}[t], got]): want = got   # 待機でGIFの待機コマを回す衣装は、そのコマでもよい
        check(f'{lbl}に変えると戦闘画面の立ち絵も変わる', got == want, [got and got[:60], want and want[:60]])
    ok0 = pg.evaluate("s => { const R = window.__rogue, i = R.GIF_MOTION.ruby.idle || [], f = R.skinFrames(R.CHAR_SKINS.find(x => x.id === 'ruby')); return s === f.img || i.includes(s); }", src())   # 基本衣装は待機でGIFの待機コマを回す（立ち絵か待機コマのどちらか）
    check('基本に戻すと基本の立ち絵（または基本衣装の待機コマ）に戻る', src() == s0 or ok0)
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: OK' if F == 0 else f'RESULT: NG ({F})')
raise SystemExit(1 if F else 0)
