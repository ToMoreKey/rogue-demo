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
    # Play版の更新案内（app_version.json の versionCode と比べる）
    check('ウェブ版はPlay版扱いしない', pg.evaluate("() => __rogue.isPlayBuild()") is False)
    res = pg.evaluate("() => __rogue.checkPlayUpdate(true)")
    check('ウェブ版ではPlay版の案内を出さない', res.get('skipped') == 'notPlay' and pg.locator('#play-upd-banner').count() == 0, res)
    res = pg.evaluate("() => __rogue.checkPlayUpdate(true, { build: 5, latest: 5 })")
    check('同じversionCodeでは出さない', res.get('newer') is False and pg.locator('#play-upd-banner').count() == 0, res)
    res = pg.evaluate("() => __rogue.checkPlayUpdate(true, { build: 5, latest: 6 })")
    check('新しいversionCodeで案内が出る', res.get('newer') is True and pg.locator('#play-upd-banner').count() == 1 and 'Google Play' in pg.locator('#play-upd-banner').inner_text(), res)
    check('ストアのURL', pg.evaluate("() => __rogue.PLAY_UPDATE.storeUrl") == 'https://play.google.com/store/apps/details?id=io.github.tomorekey.kanenari')
    pg.evaluate("() => document.querySelector('[data-act=playUpdLater]').click()"); pg.wait_for_timeout(200)
    check('「あとで」で閉じて当日は出さない', pg.locator('#play-upd-banner').count() == 0 and pg.evaluate("() => __rogue.checkPlayUpdate(false, { build: 5, latest: 6 })").get('skipped') == 'snoozed')
    import json as _json
    av = _json.load(open(os.path.join(ROOT, 'app_version.json')))
    check('app_version.json に versionCode がある', isinstance(av.get('versionCode'), int) and av['versionCode'] >= 5, av)
    check('ページエラーなし', not errs, errs)
    b.close()
srv.shutdown()
print('RESULT: ' + ('FAIL' if fails else 'OK'))
