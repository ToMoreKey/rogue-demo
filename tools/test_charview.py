#!/usr/bin/env python3
"""図鑑「キャラ」ビューア: 持っている衣装だけ・コマ送り・再生・閉じる・戻るボタン・全衣装に絵がある・360pxで収まる"""
import os, sys, subprocess
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
out = '/tmp/claude-0/dev_chv.html'
subprocess.run([sys.executable, ROOT + '/tools/build.py', out, '--variant', 'dev'], check=True, capture_output=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 360, 'height': 740}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + out + '?notitle'); pg.wait_for_timeout(600)
    ev = pg.evaluate
    ev("() => { G.tutorial = { done: true }; G.modalOpen = false; document.getElementById('modal').hidden = true; G._charSelectOpen = false; }")
    # 全キャラ・全衣装に、待機の絵と攻撃の絵がある
    bad = ev("""() => { const R = __rogue, bad = []; for (const sk of R.CHAR_SKINS) { const vals = [0]; [3,4,5].forEach(t => sk.tiers && sk.tiers[t] && vals.push(t)); R.OUTFIT_SPECIAL.forEach(x => R.OUTFIT_IMG[x.key + '_' + sk.id] && vals.push(x.key));
      for (const v of vals) { const f = R.chrFrames(sk, v); if (!f || !f.poses.idle.length || !f.poses.atk.length || !f.poses.idle[0]) bad.push(sk.id + ':' + v); } } return bad; }""")
    check('全キャラ・全衣装に待機と攻撃の絵がある', not bad, str(bad))
    # 持っている衣装だけ
    ev("() => { G.p.gacha = G.p.gacha || {}; G.p.gacha.owned = {}; }")
    n0 = ev("() => __rogue.chrOutfits(__rogue.CHAR_SKINS[0], G.p).length")
    check('何も持っていなければ基本だけ', n0 == 1, str(n0))
    o = ev("() => __rogue.OUTFITS.find(x => x.skin === __rogue.CHAR_SKINS[0].id).id")
    ev(f"() => {{ G.p.gacha.owned['outfit:{o}'] = 1; }}")
    check('持っている衣装が増える', ev("() => __rogue.chrOutfits(__rogue.CHAR_SKINS[0], G.p).length") == 2)
    check('持っていない衣装は出ない', ev("() => __rogue.chrOutfits(__rogue.CHAR_SKINS[1], G.p).length") == 1)
    # 図鑑タブ
    ev("() => __rogue.ACTS.dexTab({ tab: 'chr' })"); pg.wait_for_timeout(100)
    check('図鑑に「キャラ」タブとカード6枚', ev("() => document.querySelectorAll('[data-act=chrView]').length") == 6 and ev("() => !!document.querySelector('[data-act=dexTab][data-tab=chr]')"))
    pg.click('[data-act=chrView]'); pg.wait_for_timeout(150)
    pg.wait_for_timeout(400)
    check('ステラのカードは中央寄せ（左寄りを補正）', ev("() => { const t = document.getElementById('chc-stella').style.transform; return /translateX\\(\\d/.test(t) && parseFloat(t.slice(11)) > 5; }"))
    check('ビューアが開く', ev("() => !!document.getElementById('chr-viewer')"))
    check('衣装チップ2つ', ev("() => document.querySelectorAll('#chv-outs .chip').length") == 2)
    check('胸ゆれの重ね絵がある', ev("() => !!document.querySelector('#chv-stage .cw-ov')"))
    src0 = ev("() => document.getElementById('chv-img').getAttribute('src')")
    cnt = ev("() => document.getElementById('chv-cnt').textContent")
    pg.click('[data-step="1"]'); pg.wait_for_timeout(50)
    src1 = ev("() => document.getElementById('chv-img').getAttribute('src')")
    check('▶で次のコマ', src1 != src0 and ev("() => document.getElementById('chv-cnt').textContent.startsWith('2 /')"), cnt)
    pg.click('[data-step="-1"]'); pg.wait_for_timeout(50)
    check('◀で前のコマに戻る', ev("() => document.getElementById('chv-img').getAttribute('src')") == src0)
    # 動きの切り替え
    pg.click('[data-pose="atk"]'); pg.wait_for_timeout(50)
    check('攻撃に切り替え', ev("() => document.getElementById('chv-pose').textContent") == '攻撃')
    # 再生
    pg.click('#chv-play'); pg.wait_for_timeout(1200)
    check('再生中は「停止」表示でコマが進む', ev("() => document.getElementById('chv-play').textContent") == '■ 停止' and ev("() => document.getElementById('chv-cnt').textContent") != '1 / 1')
    seen = set()
    for i in range(12):
        seen.add(ev("() => document.getElementById('chv-img').getAttribute('src').slice(-30)")); pg.wait_for_timeout(150)
    check('再生でいくつかのコマを回る', len(seen) >= 2, str(len(seen)))
    pg.click('#chv-play'); pg.wait_for_timeout(50)
    a = ev("() => document.getElementById('chv-img').getAttribute('src')"); pg.wait_for_timeout(700)
    check('停止するとコマが止まる', ev("() => document.getElementById('chv-img').getAttribute('src')") == a and ev("() => document.getElementById('chv-play').textContent") == '▶ 再生')
    # 単独の絵は再生できない
    pg.click('[data-pose="hit"]'); pg.wait_for_timeout(50)
    check('1コマの動きは再生ボタンが無効', ev("() => document.getElementById('chv-play').disabled"))
    # 1コマで▶ → 次の動き
    pg.click('[data-step="1"]'); pg.wait_for_timeout(50)
    check('1コマのときの▶は次の動きへ', ev("() => document.getElementById('chv-pose').textContent") == '勝利')
    # キー
    pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(50)
    check('→キーで次へ', ev("() => document.getElementById('chv-pose').textContent") == 'ピンチ')
    # 衣装切り替え
    pg.click('[data-o="1"]'); pg.wait_for_timeout(100)
    check('衣装を切り替えると待機の1コマ目に戻る', ev("() => document.getElementById('chv-pose').textContent") == '待機' and ev("() => document.querySelectorAll('#chv-outs .chip.on').length") == 1)
    # 画面に収まる
    r = ev("() => { const e = document.querySelector('.chv-in').getBoundingClientRect(); return [e.left, e.right, innerWidth, document.documentElement.scrollWidth]; }")
    check('360pxで横にはみ出さない', r[0] >= 0 and r[1] <= r[2] and r[3] <= r[2], str(r))
    # 戻るボタンで閉じる・タイマー停止
    pg.click('#chv-play'); pg.wait_for_timeout(100)
    ev("() => __rogue.handleBack()"); pg.wait_for_timeout(100)
    check('戻るボタンでビューアだけ閉じる', ev("() => !document.getElementById('chr-viewer')") and ev("() => !!document.getElementById('modal') && !document.getElementById('modal').hidden"))
    check('Escで閉じる', (pg.click('[data-act=chrView]'), pg.wait_for_timeout(100), pg.keyboard.press('Escape'), pg.wait_for_timeout(100), ev("() => !document.getElementById('chr-viewer')"))[-1])
    check('ページエラーなし', not errs, str(errs))
print('RESULT: OK' if F == 0 else f'RESULT: NG ({F})'); sys.exit(1 if F else 0)
