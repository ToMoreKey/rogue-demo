#!/usr/bin/env python3
"""塔の敵EXP: 50階までは S に比例（従来どおり）、51階以降は S0×(S/S0)^0.6 で連続して抑える"""
import os, sys, subprocess
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
out = '/tmp/claude-0/dev_texp.html'
subprocess.run([sys.executable, ROOT + '/tools/build.py', out, '--variant', 'dev'], check=True, capture_output=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + out + '?notitle'); pg.wait_for_timeout(600)
    r = pg.evaluate("""() => { const R = __rogue; G.tutorial = { done: true }; G.p.ending = true; G.run = null; R.startTowerRun(); const run = G.run;
      const f = x => { run.floor = x; return [R.scaleOf(run, x), R.expScaleOf(run, R.scaleOf(run, x))]; };
      const a = f(30), b = f(50), c = f(51), d = f(100), e = f(180);
      return { a, b, c, d, e, k: R.TOWER_CFG.expCurve }; }""")
    check('設定は from=50, k=0.6', r['k'] == {'from': 50, 'k': 0.6}, str(r['k']))
    check('30階・50階は S のまま', r['a'][0] == r['a'][1] and r['b'][0] == r['b'][1])
    s0 = r['b'][0]
    check('51階は 50階より下がらない（連続）', r['c'][1] >= r['b'][1] and r['c'][1] / r['b'][1] < 1.1, str(r['c']))
    import math
    for key, name in [('d', '100階'), ('e', '180階')]:
        S, X = r[key]
        check(name + ': S0×(S/S0)^0.6', abs(X / (s0 * (S / s0) ** 0.6) - 1) < 1e-9, str(r[key]))
    check('180階は従来よりずっと小さい', r['e'][1] < r['e'][0] / 10, str(r['e']))
    check('ページエラーなし', not errs, str(errs))
print('RESULT: OK' if F == 0 else f'RESULT: NG ({F})'); sys.exit(1 if F else 0)
