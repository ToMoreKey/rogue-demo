#!/usr/bin/env python3
"""基本衣装の攻撃モーション（GIF由来）: 登録済みキャラは構え・攻撃・余韻がGIF版、衣装を着ていれば従来のまま"""
import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(400)
    pg.evaluate("() => { G.tutorial = { done: true }; G.run = null; G.p = __rogue.newPlayer(); }")
    ids = pg.evaluate("() => Object.keys(__rogue.GIF_MOTION)")
    check('ルビィとステラが登録されている', 'ruby' in ids and 'stella' in ids, ids)
    r = pg.evaluate("""() => __rogue.CHAR_SKINS.filter(s => __rogue.GIF_MOTION[s.id]).map(s => { const m = __rogue.GIF_MOTION[s.id];
        return [m.wind, m.atk, m.follow].every(x => /^data:image\\/webp;base64,/.test(x) && x.length > 2000) && __rogue.extraFrame(s, 'wind') === m.wind && __rogue.extraFrame(s, 'follow') === m.follow; })""")
    check('登録キャラは基本衣装で構え・余韻がGIF版になる', r and all(r), r)
    r = pg.evaluate("""() => { const s = __rogue.CHAR_SKINS.find(x => x.id === 'silia'); return !__rogue.GIF_MOTION.silia && __rogue.extraFrame(s, 'wind') === __rogue.CHAR_FRAMES.silia.wind; }""")
    check('未登録キャラは従来の絵のまま', r)
    r = pg.evaluate("""() => { G.p.skin = 'stella'; const s = __rogue.CHAR_SKINS.find(x => x.id === 'stella'); G.p.gacha = G.p.gacha || {}; const g = __rogue.ensureGacha(G.p); g.outfit = { stella: 3 };
        const w = __rogue.extraFrame(s, 'wind'); g.outfit = {}; return w !== __rogue.GIF_MOTION.stella.wind; }""")
    check('衣装を着ているときは、基本衣装のGIF版を使わない', r)
    check('ページエラーなし', not errs, errs); b.close()
print('RESULT: ' + ('OK' if not F else 'NG')); sys.exit(1 if F else 0)
