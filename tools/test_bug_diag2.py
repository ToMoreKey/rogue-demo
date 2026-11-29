# 不具合報告の診断情報: 端末情報・セーブデータの概要が載り、ニックネームやIDは載らない
from playwright.sync_api import sync_playwright
import os
HTML = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'index.html'))
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name, '' if ok else info)
    if not ok: fails.append(name)
UA = 'Mozilla/5.0 (Linux; Android 14; SM-S911B Build/UP1A) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.6723.58 Mobile Safari/537.36'
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 394, 'height': 853}, user_agent=UA); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + HTML + '?notitle'); pg.wait_for_timeout(900)
    d = pg.evaluate("""() => { const R = __rogue, G = R.G; G.p.gold = 1234; G.p.lv = 17; G.p.nickname = 'SecretNick123'; G.p.skin = 'dain';
      G.opts.rankNick = 'SecretNick123'; R.save(); return R.buildBugDiag(); }""")
    kv = dict(x.split('=', 1) for x in d.split('; ') if '=' in x)
    check('端末情報: OS・機種・ブラウザ・画面・言語が入る', kv.get('os') == 'Android 14' and kv.get('model') == 'SM-S911B' and kv.get('br', '').startswith('Chrome 130') and 'x' in kv.get('scr', '') and kv.get('lang'), d)
    check('セーブ概要: 版・Lv・所持金・ヒーロー・自動設定が入る', kv.get('savev') and kv.get('lv') == '17' and kv.get('gold') == '1234' and kv.get('hero') == 'dain' and kv.get('auto') == '80/off/off/50', d)
    check('既存キーは残る', all(k in kv for k in ('build', 'ver', 'vp', 'ua', 'dg', 'fl', 'view', 'err')), d)
    check('ニックネームは入らない', 'SecretNick123' not in d, d)
    check('値に区切り文字が混ざらない（全キーが読み取れる）', all(kv.get(k) for k in ('uafull', 'savesz', 'bag', 'pot', 'twr')), d)
    check('同意文に端末情報・セーブ概要を明記', pg.evaluate("() => { __rogue.openBugReportModal && __rogue.openBugReportModal(); return document.body.textContent.includes('端末情報・セーブデータの概要'); }"), '')
    check('JSエラーなし', not errs, errs)
    b.close()
print('RESULT: OK' if not fails else 'RESULT: FAIL ' + str(fails))
