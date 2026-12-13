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
      R.ACTS.fxDbgPoseChar({ id: 'chloe' }); R.ACTS.fxDbgPose({ v: 'pinch' }); o.chloe = img().getAttribute('src') === R.GIF_MOTION.chloe.idle[0];   // クロエは昔の絵の被弾・勝利・ピンチを使わず、GIFの立ち絵のまま
      delete R.CHAR_FRAMES.rio; R.ACTS.fxDbgPoseChar({ id: 'rio' }); R.ACTS.fxDbgPose({ v: 'hit' }); o.noart = /まだ無い/.test(document.querySelector('#fxd-pose-label').textContent);
      return o; }""")
    for k, n in [('hasRow', 'ポーズのボタンがある'), ('hit', 'ルビィの被弾の絵に切り替わる'), ('win', '勝利の絵に切り替わる'), ('idle', '通常に戻る'), ('chloe', 'キャラを変えて、そのキャラの絵が出る'), ('noart', '絵がまだ無いキャラは、その旨を表示')]:
        check(n, r[k], r)
    # 衣装の着せ替え（セーブは変えない）
    o2 = pg.evaluate("""() => { const R = window.__rogue, G = R.G; G.p.gacha = undefined; R.ACTS.fxDbgPoseChar({ id: 'ruby' }); const o = {}; const img = () => document.querySelector('#fxd-spr-player img.sprite-img') || document.querySelector('#fxd-spr-player img');
      const sk = R.CHAR_SKINS.find(s => s.id === 'ruby'), btns = [...document.querySelectorAll('[data-act="fxDbgPoseOutfit"]')].map(x => x.textContent.trim());
      o.btns = btns; o.hasSail = btns.some(x => /セーラー服 5\\/5/.test(x)); o.base5 = btns.some(x => /^基本 5\\/5/.test(x)); o.swim0 = btns.some(x => /パレオ水着 5\\/5/.test(x));
      R.ACTS.fxDbgPoseOutfit({ v: '3' }); o.idle3 = [sk.tiers[3].img].concat(R.GIF_MOTION.t3_ruby.idle).includes(img().getAttribute('src'));   // 立ち絵はGIF由来の絵（待機の1コマ目）
      R.ACTS.fxDbgPose({ v: 'hit' }); o.hit3 = img().getAttribute('src') === R.OUTFIT_FRAMES.t3_ruby.hit;
      R.ACTS.fxDbgPoseOutfit({ v: 'sailor' }); R.ACTS.fxDbgPose({ v: 'win' }); o.winSail = img().getAttribute('src') === R.OUTFIT_FRAMES.sailor_ruby.win;
      const svP = R.OUTFIT_FRAMES.paleo_ruby; delete R.OUTFIT_FRAMES.paleo_ruby; R.ACTS.fxDbgPoseOutfit({ v: 'paleo' }); R.ACTS.fxDbgPose({ v: 'hit' }); o.noArt = /まだ無い/.test(document.querySelector('#fxd-pose-label').textContent) && [R.OUTFIT_IMG.paleo_ruby.img].concat(R.GIF_MOTION.paleo_ruby.idle).includes(img().getAttribute('src')); R.OUTFIT_FRAMES.paleo_ruby = svP;
      R.ACTS.fxDbgPoseOutfit({ v: '0' }); R.ACTS.fxDbgPose({ v: 'hit' }); o.base = img().getAttribute('src') === R.CHAR_FRAMES.ruby.hit;
      o.saveSame = G.p.gacha === undefined;
      G.p.gacha = { outfit: { ruby: 5 } }; R.ACTS.fxDbgPoseOutfit({ v: 'cur' }); R.ACTS.fxDbgPose({ v: 'hit' }); o.cur = img().getAttribute('src') === R.OUTFIT_FRAMES.t5_ruby.hit; o.saveSame2 = G.p.gacha.outfit.ruby === 5;
      R.ACTS.fxDbgPoseOutfit({ v: '4' }); o.saveSame3 = G.p.gacha.outfit.ruby === 5;
      R.ACTS.fxDbgPoseChar({ id: 'chloe' }); o.reset = [...document.querySelectorAll('[data-act="fxDbgPoseOutfit"][data-v="cur"]')].every(x => x.classList.contains('on'));
      return o; }""")
    for k, n in [('hasSail', '衣装のボタンに、絵の数（5/5）が出る'), ('base5', '基本衣装は5/5'), ("swim0", "パレオ水着も5/5"), ('idle3', '★3を選ぶと★3の立ち絵になる'), ('hit3', '★3の被弾の絵が出る'), ('winSail', 'セーラー服の勝利の絵が出る'), ('noArt', '絵が無い衣装は、その衣装の立ち絵のまま（基本の絵は出ない）'), ('base', '基本に戻すと基本の被弾の絵'), ('saveSame', '試しても、セーブ（衣装の選択）は変わらない'), ('cur', '「今の衣装」で実際に着ている衣装になる'), ('saveSame2', '今の衣装のセーブが変わらない'), ('saveSame3', '別の衣装を試してもセーブが変わらない'), ('reset', 'キャラを変えると「今の衣装」に戻る')]:
        check(n, o2[k], o2)
    pg.evaluate("() => window.__rogue.ACTS.fxDbgPose({ v: 'seq' })"); pg.wait_for_timeout(1700)
    check('連続再生のあと通常に戻る', pg.evaluate("() => window.__rogue.G && document.querySelector('#fxd-pose-label') !== null"))
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT:', 'OK' if FAILS == 0 else 'NG'); sys.exit(0 if FAILS == 0 else 1)
