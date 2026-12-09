#!/usr/bin/env python3
"""通常ダンジョンD〜Oは敵ゴールドが底上げされ、A〜C・塔・深淵では変わらない"""
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
JS = """(id) => { const R = window.__rogue; G.tutorial = { done: true }; R.setHeadless(true); R.noTimer(true);
  G.p.cleared = {}; for (const d of R.DUNGEONS) { G.p.cleared[d.id] = { novice: true, mid: true, high: true, super: true, extreme: true }; }
  G.run = null; R.startRun(id, "high"); const run = G.run; let s = 0, n = 40;
  for (let i = 0; i < n; i++) { run.floor = 3; R.spawnEnemy(false, false); s += run.enemy.gold; }
  return [G.run.d.id, s / n]; }"""
with sync_playwright() as pw:
    b = pw.chromium.launch(); errs = []
    pg = b.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(500)
    mult = pg.evaluate("() => window.__rogue.DUNGEON_GOLD_MULT")
    check('倍率表がD〜Oにある', mult and set(mult) == set('DEFGHIJKLMNO'), mult)
    check('A〜Cは対象外', not any(k in mult for k in 'ABC'))
    for id in 'CDJ':
        rid, v = pg.evaluate(JS, id)
        check(f'{id}の探索が実際に始まっている', rid == id, rid)
        print(id, round(v, 1))
        if id == 'C': check('Cは従来どおり(8〜20G)', 8 <= v <= 20, v)
        else: check(f'{id}は底上げ後(8G以上)', v >= 8, v)
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: OK' if F == 0 else f'RESULT: NG ({F})')
raise SystemExit(1 if F else 0)
