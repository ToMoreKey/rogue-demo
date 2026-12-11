#!/usr/bin/env python3
"""CG閲覧: 海辺・夏祭り・放課後にセリフが出る／戻る操作はCGだけを先に閉じる（図鑑は残る）"""
import os, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
_dev = os.path.join(tempfile.mkdtemp(), 'index.html')
subprocess.check_call([sys.executable, ROOT + '/tools/build.py', _dev, '--variant', 'dev'], stdout=subprocess.DEVNULL)
BASE = 'file://' + _dev
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--disable-dev-shm-usage']); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE); pg.wait_for_timeout(400)
    pg.evaluate("() => { localStorage.setItem('rogue_tut_done_v1','1'); __rogue.save(); }")
    pg.goto(BASE); pg.wait_for_timeout(700)
    pg.evaluate("""() => { G._titleUp = false; G.run = null; G.tutorial = { done: true }; G._charSelectOpen = false; __rogue.closeModal();
      const g = __rogue.ensureGacha(G.p); for (const k of ['swim', 'paleo', 'yukata', 'sailor']) g.owned['outfit:o_ruby_' + k] = true; for (const k of ['swim', 'jinbei', 'gakuran']) g.owned['outfit:o_dain_' + k] = true; }""")
    # 全CGで、物語つきのCGにはセリフ（一言）が出る
    r = pg.evaluate("""() => { const out = []; for (const c of __rogue.CG_LIST) if (c.story) out.push([c.id, typeof c.line === 'function' ? c.line() : null]); return out; }""")
    check('海辺・夏祭り・放課後・後日談の全キャラ分で、セリフが空でない', len(r) == 24 and all(l and len(l) > 3 for _, l in r), [x for x in r if not x[1]][:3])
    # 開いて見る: セリフが表示される
    pg.evaluate("() => { G.view = 'dex'; G.dexTab = 'cg'; __rogue.renderAll(); }")
    pg.evaluate("() => __rogue.openCgViewer ? __rogue.openCgViewer('sea_ruby') : __rogue.ACTS.cgView({ id: 'sea_ruby' })"); pg.wait_for_timeout(150)
    t = pg.evaluate("() => { const v = document.getElementById('cg-viewer'); return v ? v.querySelector('.cg-cap p') && v.querySelector('.cg-cap p').textContent : null; }")
    check('海辺のCGにセリフが出る（ルビィ）', bool(t) and '海' in t, t)
    pg.evaluate("() => document.getElementById('cg-viewer').click()")
    pg.evaluate("() => __rogue.ACTS.cgView({ id: 'fest_dain' })"); pg.wait_for_timeout(100)
    t = pg.evaluate("() => { const v = document.getElementById('cg-viewer'); return v ? v.querySelector('.cg-cap p') && v.querySelector('.cg-cap p').textContent : null; }")
    check('夏祭りのCGにセリフが出る（ダイン）', bool(t), t)
    # 戻る操作: CGだけが閉じて、図鑑（モーダルや画面）は残る
    pg.evaluate("() => { const v = document.getElementById('cg-viewer'); if (v) v.click(); G.modalOpen = true; __rogue.ACTS.cgView({ id: 'sea_ruby' }); }"); pg.wait_for_timeout(100)
    r = pg.evaluate("() => { const had = !!document.getElementById('cg-viewer'), view0 = G.view, modal0 = G.modalOpen; const res = __rogue.handleBack(); return { had, res, cg: !!document.getElementById('cg-viewer'), view: G.view === view0, modal: G.modalOpen === modal0 }; }")
    check('戻る操作でCGが閉じる', r['had'] and not r['cg'] and r['res'] == 'ok', r)
    check('図鑑（画面・モーダル）は先に閉じない', r['view'] and r['modal'], r)
    check('ページエラーなし', not errs, errs[:2])
    b.close()
print('ALL PASS' if F == 0 else 'FAILED'); sys.exit(1 if F else 0)
