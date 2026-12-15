#!/usr/bin/env python3
"""セーブのファイル書き出し: アプリ版（native）は共有の画面へ／失敗時はコード書き出しに切り替え／ウェブ版は従来のダウンロード。表示の「この端末／このブラウザ」"""
import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(accept_downloads=True); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(600)
    ev = pg.evaluate
    ev("() => { G.tutorial = { done: true }; G._charSelectOpen = false; document.getElementById('modal').hidden = true; G.modalOpen = false; G.view = 'status'; G.statusTab = 'data'; __rogue.renderAll(); }")
    check('ウェブ版は「このブラウザ」', ev("() => __rogue.saveWhere()") == 'このブラウザ')
    # ウェブ版: ダウンロード
    with pg.expect_download(timeout=5000) as dl:
        ev("() => __rogue.ACTS.exportSaveFile()")
    check('ウェブ版はファイルをダウンロード', dl.value.suggested_filename.startswith('rogue-save-') and dl.value.suggested_filename.endswith('.json'), dl.value.suggested_filename)
    # アプリ版（共有）: 成功
    r = ev("""async () => { let got = null; G._forceShareExport = (f, j) => { got = [f, JSON.parse(j).app || JSON.parse(j).data ? 1 : 0]; return 'ok'; };
      localStorage.removeItem('rogue_backup_meta_v1'); await __rogue.ACTS.exportSaveFile(); return got; }""")
    check('アプリ版は共有へファイル名と中身を渡す', r and r[0].startswith('rogue-save-'), str(r))
    # 失敗 → コード書き出しへ
    r2 = ev("""async () => { let code = false; const orig = __rogue.ACTS.exportSaveCode; __rogue.ACTS.exportSaveCode = async () => { code = true; };
      G._forceShareExport = () => 'fail'; await __rogue.ACTS.exportSaveFile(); __rogue.ACTS.exportSaveCode = orig; return code; }""")
    check('共有に失敗したらコード書き出しへ切り替える', r2)
    r3 = ev("""async () => { let code = false; const orig = __rogue.ACTS.exportSaveCode; __rogue.ACTS.exportSaveCode = async () => { code = true; };
      G._forceShareExport = () => 'cancel'; await __rogue.ACTS.exportSaveFile(); __rogue.ACTS.exportSaveCode = orig; G._forceShareExport = null; return code; }""")
    check('利用者が閉じたときはコード書き出しにしない', r3 is False)
    check('ページエラーなし', not errs, str(errs))
print('RESULT: OK' if F == 0 else f'RESULT: NG ({F})'); sys.exit(1 if F else 0)
