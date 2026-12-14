#!/usr/bin/env python3
"""絵のデータの分割（art/）: index.html が軽い・参照するファイルが全部ある・sw.js の ART と一致・後読みの絵も入る"""
import os, re, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
sw = open(os.path.join(ROOT, 'sw.js'), encoding='utf-8').read()
check('index.html は 4MB 未満', len(html.encode()) < 4_000_000, str(len(html.encode())))
check('index.html に base64 の大きな絵が残っていない', html.count('data:image/webp;base64') < 400, str(html.count('data:image/webp;base64')))
sync = re.findall(r'<script src="(art/[^"]+)"></script>', html)
lazy = re.findall(r"\['[A-Z_]+', '(art/[^']+)', ", html)
check('先読み6・後読み2', len(sync) == 6 and len(lazy) == 2, str((sync, lazy)))
files = sorted(os.listdir(os.path.join(ROOT, 'art')))
check('art/ のファイルは参照されているものだけ', sorted(os.path.basename(x) for x in sync + lazy) == files, str(files))
m = re.search(r"^const ART = \[([^\n]*)\];$", sw, re.M)
art = re.findall(r"'\./(art/[^']+)'", m.group(1)) if m else []
check('sw.js の ART が今のビルドと一致', sorted(art) == sorted(sync + lazy), str(art))
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(2000)
    n = pg.evaluate("() => [Object.keys(__rogue.GIF_MOTION).length, Object.keys(__rogue.FIN_ART).length, Object.keys(__rogue.CG_IMG).length, Object.keys(__rogue.ENEMY_IMG || {}).length]")
    check('先読みの絵（モーション）がある', n[0] > 0, str(n))
    check('後読みの絵（トドメ演出・CG）が入る', n[1] > 0 and n[2] > 0, str(n))
    check('ページエラーなし', not errs, str(errs))
print('RESULT: OK' if F == 0 else f'RESULT: NG ({F})'); sys.exit(1 if F else 0)
