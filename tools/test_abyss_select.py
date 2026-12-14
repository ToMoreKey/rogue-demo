#!/usr/bin/env python3
"""深淵ダンジョンの難度ボタンを押したとき、タブを切り替えなくてもその場で表示が切り替わる"""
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
    r = pg.evaluate("""async () => { const R = window.__rogue; G.p = R.newPlayer(); const o = {};
      // 全ダンジョンの極級をクリア済みにして深淵を解放し、難度1〜6を解放済みにする
      G.p.cleared = {}; for (const d of R.DUNGEONS) { G.p.cleared[d.id] = {}; for (const df of R.DIFFS) G.p.cleared[d.id][df.id] = true; }
      G.p.abyss = { best: 6, cleared: { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true } }; G.abyssLv = 1;
      G.tutorial = { done: true, step: 0 }; G._charSelectOpen = false; document.getElementById('modal').hidden = true; G.modalOpen = false; G.view = 'dungeon'; R.renderAll();
      const sel = () => { const on = document.querySelector('#dg-list .pill.on[data-act="abyssSel"]'); return on ? on.dataset.lv : null; };
      o.before = sel(); const btn = document.querySelector('#dg-list [data-act="abyssSel"][data-lv="6"]'); o.hasBtn = !!btn && !btn.disabled;
      return o; }""")
    pg.click('#dg-list [data-act="abyssSel"][data-lv="6"]'); pg.wait_for_timeout(100)
    r.update(pg.evaluate("""() => { const on = document.querySelector('#dg-list .pill.on[data-act="abyssSel"]'); return { after: on ? on.dataset.lv : null, lvState: G.abyssLv }; }"""))
    check('深淵難度6を押すと、その場で6が選択表示になる（街タブへ行かなくてよい）', r['hasBtn'] and r['before'] == '1' and r['after'] == '6' and r['lvState'] == 6, r)
    check('ページエラーなし', not errs, errs); b.close()
print('RESULT:', 'OK' if F == 0 else 'NG (%d)' % F); raise SystemExit(1 if F else 0)
