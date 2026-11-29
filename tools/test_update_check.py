# 新バージョン検知: 版の比較・バナー表示・同版では出さない
from playwright.sync_api import sync_playwright
import os, http.server, threading, functools
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
fails = []
def check(n, ok, i=''):
    print(('PASS ' if ok else 'FAIL ') + n, '' if ok else i)
    if not ok: fails.append(n)
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT))
srv.RequestHandlerClass.log_message = lambda *a, **k: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/index.html?notitle' % srv.server_address[1]
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_context(service_workers='block').new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(800)
    r = pg.evaluate("""() => { const R = __rogue;
      return { p: R.parseSwVersion("const CACHE = 'rogue-v200';"), n1: R.isNewerVersion('rogue-v200', 'rogue-v185'), n2: R.isNewerVersion('rogue-v185', 'rogue-v185'), n3: R.isNewerVersion('rogue-v180', 'rogue-v185'), n4: R.isNewerVersion('rogue-v186', 'rogue-dev-v185'), n5: R.isNewerVersion('', 'rogue-v185') }; }""")
    check('版の解析・比較', r['p'] == 'rogue-v200' and r['n1'] and not r['n2'] and not r['n3'] and r['n4'] and not r['n5'], r)
    # 同じ版: バナーなし
    res = pg.evaluate("() => __rogue.checkForUpdate(true)")
    check('同じ版ではバナーを出さない', res.get('newer') is False and pg.locator('#upd-banner').count() == 0, res)
    # 新しい版をサーバが返す想定
    pg.route('**/sw.js*', lambda route: route.fulfill(status=200, content_type='application/javascript', body="const CACHE = 'rogue-v9999';"))
    res = pg.evaluate("() => __rogue.checkForUpdate(true)")
    check('新しい版でバナーが出る', res.get('newer') is True and pg.locator('#upd-banner').count() == 1, res)
    pg.evaluate("() => { G.tutorial = null; }"); pg.evaluate("() => document.querySelector('[data-act=updClose]').click()"); pg.wait_for_timeout(200)
    check('✕で閉じられる', pg.locator('#upd-banner').count() == 0)
    check('ページエラーなし', not errs, errs)
    b.close()
srv.shutdown()
print('RESULT: ' + ('FAIL' if fails else 'OK'))
