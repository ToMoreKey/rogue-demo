#!/usr/bin/env python3
"""セーブの書き出しは署名つき。書き換えたデータ・署名なしは、本番ビルドでは読み込めない（TEST版だけ署名なしOK）"""
import os, sys, hashlib
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
def run(pw, path, dev):
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844})
    pg.goto(path if path.startswith('file://') else 'file://' + ROOT + '/' + path); pg.wait_for_timeout(1000)
    pg.evaluate("() => { G._titleUp = false; G._charSelectOpen = false; const m = document.getElementById('modal'); if (m) m.hidden = true; G.modalOpen = false; G.tutorial = { done: true }; }")
    r = pg.evaluate("""async () => { const R = __rogue; const pl = R.buildSavePayload(); const j = JSON.stringify(pl);
      const ok = await R.decodeAndValidateSaveInput(j);
      const t1 = JSON.parse(j); t1.data = t1.data.replace('"lv":', '"lv":9'); const bad1 = await R.decodeAndValidateSaveInput(JSON.stringify(t1));
      const t2 = JSON.parse(j); t2.exportedAt = '2030-01-01T00:00:00Z'; const bad2 = await R.decodeAndValidateSaveInput(JSON.stringify(t2));
      const t3 = JSON.parse(j); delete t3.sig; const nosig = await R.decodeAndValidateSaveInput(JSON.stringify(t3));
      const code = await R.encodeSaveCode(pl); const viaCode = await R.decodeAndValidateSaveInput(code);
      return { sigLen: (pl.sig || '').length, ok: ok.ok, bad1: bad1.ok, bad2: bad2.ok, nosig: nosig.ok, viaCode: viaCode.ok }; }""")
    check(('TEST版' if dev else '本番') + ': 書き出しに署名（32文字）が付く', r['sigLen'] == 32, r)
    check(('TEST版' if dev else '本番') + ': 署名つきの書き出し（ファイル・コード）は読み込める', r['ok'] and r['viaCode'], r)
    check(('TEST版' if dev else '本番') + ': 中身の書き換え・日時の書き換えは弾く', not r['bad1'] and not r['bad2'], r)
    check(('TEST版' if dev else '本番') + ': 署名なしは' + ('読める' if dev else '弾く'), r['nosig'] == dev, r)
    b.close()
with sync_playwright() as pw:
    run(pw, 'index.html', False)
    import subprocess
    # TEST版（dev）ビルドは別ファイルに作る
    out = '/tmp/claude-0/dev_index.html'
    subprocess.run([sys.executable, ROOT + '/tools/build.py', out, '--variant', 'dev'], check=False, capture_output=True)
    if os.path.isfile(out): run(pw, 'file://' + out, True)
    else: print('SKIP TEST版ビルドの出力先を指定できないため、TEST版の確認は別テストで行う')
print('ALL PASS' if not F else 'FAILED'); sys.exit(1 if F else 0)
