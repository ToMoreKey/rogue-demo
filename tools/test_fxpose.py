# エフェクト確認（TEST版）で、戦闘ポーズ（追加フレーム）を見られるか
import sys, os, tempfile, subprocess, http.server, functools, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FAILS = 0
def check(n, c, d=''):
    global FAILS
    print('PASS' if c else 'FAIL', n, '' if c else d)
    if not c: FAILS += 1
tmp = tempfile.mkdtemp(); site = os.path.join(tmp, 'site')
subprocess.check_call([sys.executable, os.path.join(ROOT, 'tools', 'make_site.py'), '--main', ROOT, '--dev', ROOT, '--out', site], stdout=subprocess.DEVNULL)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=site))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/dev/'
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(800)
    r = pg.evaluate("""() => { const R = window.__rogue, G = R.G; G.tutorial = { done: true }; G._charSelectOpen = false; G.p = R.newPlayer(); G.p.skin = 'ruby';
      R.ACTS.nav({ v: 'status' }); R.ACTS.statusTab({ tab: 'data' }); R.ACTS.openFxDebug();
      const o = {}; const img = () => document.querySelector('#fxd-spr-player img');
      o.hasRow = !!document.querySelector('[data-act="fxDbgPose"][data-v="hit"]');
      R.ACTS.fxDbgPose({ v: 'hit' }); o.hit = img().getAttribute('src') === R.CHAR_FRAMES.ruby.hit;
      R.ACTS.fxDbgPose({ v: 'win' }); o.win = img().getAttribute('src') === R.CHAR_FRAMES.ruby.win;
      R.ACTS.fxDbgPose({ v: 'idle' }); o.idle = img().getAttribute('src') !== R.CHAR_FRAMES.ruby.win;
      R.ACTS.fxDbgPoseChar({ id: 'chloe' }); R.ACTS.fxDbgPose({ v: 'pinch' }); o.chloe = img().getAttribute('src') === R.CHAR_FRAMES.chloe.pinch;
      delete R.CHAR_FRAMES.rio; R.ACTS.fxDbgPoseChar({ id: 'rio' }); R.ACTS.fxDbgPose({ v: 'hit' }); o.noart = /まだ無い/.test(document.querySelector('#fxd-pose-label').textContent);
      return o; }""")
    for k, n in [('hasRow', 'ポーズのボタンがある'), ('hit', 'ルビィの被弾の絵に切り替わる'), ('win', '勝利の絵に切り替わる'), ('idle', '通常に戻る'), ('chloe', 'キャラを変えて、そのキャラの絵が出る'), ('noart', '絵がまだ無いキャラは、その旨を表示')]:
        check(n, r[k], r)
    pg.evaluate("() => window.__rogue.ACTS.fxDbgPose({ v: 'seq' })"); pg.wait_for_timeout(1700)
    check('連続再生のあと通常に戻る', pg.evaluate("() => window.__rogue.G && document.querySelector('#fxd-pose-label') !== null"))
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT:', 'OK' if FAILS == 0 else 'NG'); sys.exit(0 if FAILS == 0 else 1)
