#!/usr/bin/env python3
"""解除コード（テスターへのお礼：4倍速）。make_codes.py の出力が JS 側で検証でき、誤りは拒否・連続失敗でロックされる"""
import os, subprocess, sys, tempfile, hashlib
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
sys.path.insert(0, ROOT + '/tools')
import make_codes as MC
codes = MC.make(MC.DEV_SECRET, 4); other = MC.make('another-secret-value-xyz', 1)[0]
_dev = os.path.join(tempfile.mkdtemp(), 'index.html')
subprocess.check_call([sys.executable, ROOT + '/tools/build.py', _dev, '--variant', 'dev'], stdout=subprocess.DEVNULL)
BASE = 'file://' + _dev; BASE_PROD = 'file://' + ROOT + '/index.html'
def boot(pw, q='', base=None):
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(base or BASE); pg.wait_for_timeout(400)
    pg.evaluate("() => { localStorage.setItem('rogue_tut_done_v1','1'); localStorage.removeItem('rogue_redeem_fail_v1'); G.p.lv = 5; __rogue.save(); }")
    pg.goto((base or BASE) + q); pg.wait_for_timeout(700); pg.evaluate("() => { G._titleUp = false; }")
    return b, pg, errs
with sync_playwright() as pw:
    # 純JSのSHA-256が標準と一致する
    b, pg, errs = boot(pw, '?monet=mock')
    for s in ['', 'abc', 'dev-test-secret:ABCDE', 'x' * 100]:
        js = pg.evaluate("s => __rogue.sha256Bytes(s)", s)
        check(f'SHA-256 が標準と一致 ({len(s)}文字)', bytes(js) == hashlib.sha256(s.encode()).digest())
    # Python で作ったコードを JS が検証できる／誤りは拒否
    check('発行したコードを検証できる', all(pg.evaluate("c => __rogue.redeemVerify(c)", c) for c in codes))
    check('小文字・ハイフンなし・空白入りでも通る', pg.evaluate("c => __rogue.redeemVerify(c)", codes[0].lower().replace('-', ' ')) and pg.evaluate("c => __rogue.redeemVerify(c)", codes[0].replace('-', '')))
    check('別の秘密で作ったコードは拒否', not pg.evaluate("c => __rogue.redeemVerify(c)", other))
    bad = codes[0][:-1] + ('2' if codes[0][-1] != '2' else '3')
    check('1文字違いは拒否', not pg.evaluate("c => __rogue.redeemVerify(c)", bad))
    check('短い・空は拒否', not pg.evaluate("() => __rogue.redeemVerify('ABCDE') || __rogue.redeemVerify('')"))
    # 使うと4倍速が解除される
    check('最初は×4がロック', pg.evaluate("() => __rogue.speedLocked(4)") is True)
    check('正しいコード → ok', pg.evaluate("c => __rogue.redeemTry(c)", codes[1]) == 'ok')
    check('×4のロックが外れる', pg.evaluate("() => __rogue.speedLocked(4)") is False)
    check('解除済みで再入力 → owned', pg.evaluate("c => __rogue.redeemTry(c)", codes[1]) == 'owned')
    pg.evaluate("() => { __rogue.save(); }"); pg.reload(); pg.wait_for_timeout(700)
    check('再読み込みしても解除が残る', pg.evaluate("() => __rogue.speedLocked(4)") is False)
    # 連続失敗でロック
    pg.evaluate("() => { G.p.iap.speed4 = false; __rogue.save(); localStorage.removeItem('rogue_redeem_fail_v1'); }")
    rs = [pg.evaluate("() => __rogue.redeemTry('AAAAA-BBBBB')") for _ in range(5)]
    check('5回目の失敗でロック', rs == ['bad', 'bad', 'bad', 'bad', 'locked'], rs)
    check('ロック中は正しいコードも通らない', pg.evaluate("c => __rogue.redeemTry(c)", codes[2]) == 'locked')
    check('ロックは再読み込み後も残る', (pg.reload(), pg.wait_for_timeout(700), pg.evaluate("c => __rogue.redeemTry(c)", codes[2]))[2] == 'locked')
    check('60秒後にはロックが解ける', pg.evaluate("c => __rogue.redeemTry(c, Date.now() + 61000)", codes[2]) == 'ok')
    # 画面: データタブに入力欄、ボタンで解除
    pg.evaluate("() => { G.p.iap.speed4 = false; __rogue.save(); localStorage.removeItem('rogue_redeem_fail_v1'); G.view='status'; G.statusTab='data'; __rogue.renderAll(); }")
    check('データタブにコード入力欄が出る', pg.evaluate("() => !!document.querySelector('#redeem-input')"))
    pg.evaluate("c => { document.querySelector('#redeem-input').value = c; __rogue.ACTS.redeemSubmit(); }", codes[3])
    check('画面から入力して解除できる', pg.evaluate("() => __rogue.speedLocked(4)") is False)
    check('JSエラーなし', not errs, errs); b.close()
    # ウェブ版（?monet なし）は入力欄なし・コード無効
    b, pg, errs = boot(pw)
    check('ウェブ版: コード機能は無効', pg.evaluate("() => [__rogue.redeemEnabled(), __rogue.redeemTry('X')]") == [False, 'off'])
    b.close()
    # 本番ビルド（秘密が未置換）は、native 相当でも拒否する
    b, pg, errs = boot(pw, '', BASE_PROD)
    check('本番ビルド: 秘密が未置換なら無効（コードは全部拒否）', pg.evaluate("c => [__rogue.redeemEnabled(), __rogue.redeemVerify(c)]", codes[0]) == [False, False])
    b.close()
print('RESULT:', 'OK' if F == 0 else f'{F} FAIL'); sys.exit(1 if F else 0)
