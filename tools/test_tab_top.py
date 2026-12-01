#!/usr/bin/env python3
"""タブを押したら、そのタブのトップを開く（街=広場、ステータス=勇者、ヘルプ=最初）。ダンジョンは最後に開いたタブを保つ"""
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
    pg.evaluate("() => { G.tutorial = { done: true }; G._charSelectOpen = false; G.run = null; __rogue.renderAll(); }")
    nav = lambda v: (pg.click(f'#nav-{v}'), pg.wait_for_timeout(150))
    st = lambda: pg.evaluate("() => [G.view, G.townView, G.statusTab, G.helpTab, G.dgTab]")
    # 街: 店に入ったまま別タブへ行って戻る → 広場
    pg.evaluate("() => { G.view = 'town'; G.townView = 'smith'; __rogue.renderAll(); }")
    nav('status'); nav('town')
    check('店に入ったまま別タブへ行って街に戻ると広場', st()[:2] == ['town', 'plaza'], st())
    # 店の中で街タブを押す → 広場（従来どおり）
    pg.evaluate("() => { G.townView = 'shop'; __rogue.renderAll(); }"); nav('town')
    check('店の中で街タブを押すと広場', st()[1] == 'plaza', st())
    # ステータス: 別のサブタブ → 他タブ → 戻る → 勇者
    nav('status'); pg.evaluate("() => { G.statusTab = 'gear'; __rogue.renderAll(); }"); nav('help'); nav('status')
    check('ステータスは戻ると「勇者」タブ', st()[:3] == ['status', 'plaza', 'hero'], st())
    pg.evaluate("() => { G.statusTab = 'skill'; __rogue.renderAll(); }"); nav('status')
    check('ステータスの中でステータスタブを押しても「勇者」タブ', st()[2] == 'hero', st())
    # ヘルプ
    nav('help'); pg.evaluate("() => { G.helpTab = 'skill'; __rogue.renderAll(); }"); nav('town'); nav('help')
    check('ヘルプは戻ると最初のタブ', st()[3] == 'intro', st())
    # ダンジョン: 最後に開いたタブを保つ
    nav('dungeon'); pg.click('[data-act=dgTab][data-tab=weekly]'); nav('status'); nav('dungeon')
    check('ダンジョンは最後に開いたタブ（週課）で開く', st()[4] == 'weekly' and 'weekly' in pg.evaluate("() => document.querySelector('.dg-tabs .seg-b.on').dataset.tab"), st())
    # スクロールはトップへ
    pg.evaluate("() => { G.view = 'status'; __rogue.renderAll(); document.body.style.minHeight = '3000px'; window.scrollTo(0, 800); }"); pg.wait_for_timeout(100)
    nav('town')
    check('タブを押すと上までスクロールが戻る', pg.evaluate("() => window.scrollY") == 0)
    check('ページエラーなし', not errs, errs)
print('RESULT: OK' if F == 0 else f'RESULT: FAIL({F})')
