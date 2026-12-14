#!/usr/bin/env python3
"""ストアレビューのお願い（ダンジョンC上級クリアで一度だけ・アプリ版のみ）と、問い合わせに添える利用者情報（匿名ID・購入状況・本体の版）"""
import os, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
_dev = os.path.join(tempfile.mkdtemp(), 'index.html')
subprocess.check_call([sys.executable, ROOT + '/tools/build.py', _dev, '--variant', 'dev'], stdout=subprocess.DEVNULL)
DEV = 'file://' + _dev; PROD = 'file://' + ROOT + '/index.html'
def boot(pw, url):
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(DEV); pg.wait_for_timeout(400)
    pg.evaluate("() => { localStorage.setItem('rogue_tut_done_v1','1'); G.p.lv = 5; __rogue.save(); }")
    pg.goto(url); pg.wait_for_timeout(700); pg.evaluate("() => { G._titleUp = false; localStorage.removeItem('rogue_review_asked_v1'); }")
    return b, pg, errs
with sync_playwright() as pw:
    b, pg, errs = boot(pw, DEV + '?monet=mock')
    r = pg.evaluate("""async () => { const R = window.__rogue, o = {};
      const run = (d, f) => ({ d: { id: d }, df: { id: f } });
      o.c_high = R.reviewEligible(run('C', 'high')); o.c_mid = R.reviewEligible(run('C', 'mid')); o.b_high = R.reviewEligible(run('B', 'high'));
      o.first = await R.reviewRequest(); o.asked = R.reviewAsked(); o.again = await R.reviewRequest(); o.elig_after = R.reviewEligible(run('C', 'high'));
      localStorage.removeItem('rogue_review_asked_v1');
      // 実際のクリアで「出す予約」が立つか（Cの上級）／Bでは立たない
      const all = { novice: true, mid: true }; G.p.cleared = { A: { ...all, high: true }, B: { ...all }, C: { ...all } }; R.startRun('B', 'high'); o.run_b = !!G.run; R.noTimer(true); R.finishRun('clear'); o.pend_b = !!G._reviewPending; G.modalOpen = false;
      R.startRun('C', 'high'); o.run_c = !!G.run; R.finishRun('clear'); o.pend_c = !!G._reviewPending;
      G.modalOpen = false; G._storyUp = false; R.reviewTry(0); await new Promise(r => setTimeout(r, 50)); o.after_try = { pend: !!G._reviewPending, asked: R.reviewAsked() };
      // 2回目のクリアでは予約が立たない
      G.modalOpen = false; R.startRun('C', 'high'); R.finishRun('clear'); o.pend_again = !!G._reviewPending;
      o.diag = R.bugUserInfo();
      return o; }""")
    check('ダンジョンCの上級だけが対象（中級・Bは対象外）', r['c_high'] and not r['c_mid'] and not r['b_high'], r)
    check('依頼は一度だけ（2回目は出さない・記録される）', r['first'] and r['asked'] and not r['again'] and not r['elig_after'], r)
    check('Bの上級クリアでは予約が立たず、Cの上級クリアで立つ', not r['pend_b'] and r['pend_c'], r)
    check('結果画面を閉じたあと（操作できる状態）で依頼が出て、予約は消える', (not r['after_try']['pend']) and r['after_try']['asked'], r)
    check('依頼後のクリアでは、もう予約が立たない', not r['pend_again'], r)
    check('問い合わせの診断に匿名ID・本体の版・購入状況が入る（ニックネームは入らない）', 'uid=' in r['diag'] and 'appv=' in r['diag'] and 'iap=s4:' in r['diag'], r)
    d = pg.evaluate("() => { __rogue.ACTS.openBugReport(); return { t: document.getElementById('br-diag').value, mail: !!document.querySelector('[data-act=mailInquiry]') }; }")
    check('不具合送信画面の診断情報に利用者情報が入り、メール問い合わせボタンがある', 'uid=' in d['t'] and d['mail'], d)
    check('ページエラーなし', not errs, errs); b.close()
    # 本番ビルド（ウェブ版）では出さない
    b, pg, errs = boot(pw, PROD)
    w = pg.evaluate("""async () => { const R = window.__rogue; return { elig: R.reviewEligible({ d: { id: 'C' }, df: { id: 'high' } }), req: await R.reviewRequest() }; }""")
    check('ウェブ版（本番ビルド）ではレビュー依頼を出さない', (not w['elig']) and (not w['req']), w)
    b.close()
print('RESULT:', 'OK' if F == 0 else 'NG (%d)' % F); raise SystemExit(1 if F else 0)
