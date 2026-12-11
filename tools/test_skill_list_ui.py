#!/usr/bin/env python3
"""スキルツリー 一覧式UIの検証: 「スキルを覚える画面へ」ボタン→ウィンドウ、NEXT行の展開・行タップ・枠タブ・次に取れるもの・ビルド折りたたみ・図で見る"""
import os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d)
    F += 0 if c else 1

with sync_playwright() as pw:
    b = pw.chromium.launch()
    pg = b.new_page(viewport={'width': 390, 'height': 844})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle')
    pg.wait_for_timeout(400)
    ev = pg.evaluate
    ev("""() => { const R = __rogue; G.tutorial = { done: true }; G._charSelectOpen = false; G.run = null;
        G.p = R.newPlayer(); G.p.lv = 60; G.p.sp = 24; G.p.gold = 999999; G.view = 'status'; G.statusTab = 'skill';
        G._ngOpen = false; G._ngSel = null; G._skLane = null; G._bdOpen = false; R.renderAll(); }""")
    pg.wait_for_timeout(150)

    check('閉じているときはボタンと「次に取れるもの」だけ（一覧は出ない）', ev("() => !document.querySelector('.skl-fs') && !document.querySelector('.skl-tabs') && !!document.querySelector('.skl-go') && /スキルを覚える画面へ/.test(document.querySelector('.skl-go').textContent) && !!document.querySelector('.skl-nx')"))
    check('取れるスキルがあるとボタンに「取得可 n」の印が付く', ev("() => /取得可 \\d/.test(document.querySelector('.skl-go').textContent)"))
    pg.click('.skl-go'); pg.wait_for_timeout(150)
    check('ボタンで全画面ウィンドウが開き、一覧が出る', ev("() => !!document.querySelector('.skl-fs') && !!document.querySelector('.skl-tabs')"))
    check('枠タブが3つ（魔法・魔術師・英雄）', ev("() => document.querySelectorAll('.skl-tab').length") == 3)
    check('未開放の枠に🔒未開放が出る', ev("() => [...document.querySelectorAll('.skl-tab.lk')].every(t => /未開放/.test(t.textContent)) && document.querySelectorAll('.skl-tab.lk').length >= 1"))
    check('パネルの「次に取れるもの」に魔法枠のNEXTが出る', ev("() => /魔法/.test(document.querySelector('.skl-next').textContent)"))
    check('NEXT行は最初から開いている（説明全文・MP・CT・習得ボタン）', ev("""() => { const r = document.querySelector('.skl-row.next'); return !!r && r.classList.contains('open') && !!r.querySelector('.skl-chips') && !!r.querySelector('[data-act=spAlloc]') && !!r.querySelector('[data-act=skillPreview]'); }"""))
    check('NEXT以外の行は説明が2行表示で閉じている', ev("() => { const r = document.querySelector('.skl-row.lock'); return !!r && !r.classList.contains('open') && !!r.querySelector('.skl-desc') && !r.querySelector('.skl-chips'); }"))
    pg.click('.skl-row.lock .skl-hd'); pg.wait_for_timeout(100)
    check('行タップで全文が開く（NEXT行も開いたまま）', ev("() => document.querySelectorAll('.skl-row.open').length") == 2 and ev("() => !!document.querySelector('.skl-row.lock.open .skl-chips')"))
    check('未取得行に取れない理由が出る', ev("() => /先に/.test(document.querySelector('.skl-row.lock.open').textContent)"))
    pg.click('.skl-row.lock.open .skl-hd'); pg.wait_for_timeout(100)
    check('もう一度タップで閉じる', ev("() => document.querySelectorAll('.skl-row.open').length") == 1)

    # ルート選択（分岐）カード
    check('分岐の行に「ここで道を選ぶ（1つだけ）」比較カードが出る', ev("() => /道を選ぶ（1つだけ）/.test(document.querySelector('.skl-fork').textContent) && document.querySelectorAll('.skl-rts > div').length >= 2"))

    # SP割り振り → NEXTが次へ進む
    sp0 = ev("() => G.p.sp")
    pg.click('.skl-row.next [data-act=spAlloc].primary'); pg.wait_for_timeout(150)
    check('習得するでSPが減り、次のスキルがNEXTになる', ev("() => G.p.sp") < sp0 and ev("() => !!document.querySelector('.skl-row.done') && !!document.querySelector('.skl-row.next')"))
    ev("() => { G._ngSel = null; const d = document.querySelector('.skl-row.done'); }")
    check('習得済みの行をタップするとセットボタンが出る', (pg.click('.skl-row.done .skl-hd') or True) and ev("() => !!document.querySelector('.skl-row.done.open [data-act=equipSkill]')"))

    # 他枠タブ（未開放）
    pg.click('.skl-tab:nth-child(2)'); pg.wait_for_timeout(100)
    check('未開放の枠を開くと開放条件が出る', ev("() => !!document.querySelector('.skl-lockbox')"))

    # 他枠が開放済みで取れる場合（ルビィ：魔法枠10SPで魔術師枠が開放）
    ev("() => { G.p.skillPts.magic = 10; G.p.sp = 30; G._skLane = 'magic'; G._ngSel = null; G._skWin = false; __rogue.renderAll(); }")
    check('次に取れるものが2枠分並ぶ', ev("() => document.querySelectorAll('.skl-nx').length") == 2)
    pg.click('.skl-nx:nth-of-type(2)'); pg.wait_for_timeout(100)
    check('開放された枠のタブに取得可/NEXT印が付く', ev("() => document.querySelectorAll('.skl-tab:not(.lk) .skl-okb, .skl-tab:not(.lk) .skl-nxb').length") >= 2)
    check('「次に取れるもの」タップでウィンドウがその枠で開き、NEXTが開いている', ev("() => document.querySelector('.skl-tab.on').dataset.id") == 'mage' and ev("() => !!document.querySelector('.skl-row.next.open')"))

    # チュートリアル中：ウィンドウを開いたあと、強調の穴が習得ボタンに合っている（ずれ回帰）
    ev("""() => { const R = __rogue; G.p = R.newPlayer(); G.p.sp = 3; G.tutorial = { done: false, step: 41 }; G._skWin = false; G._ngOpen = false; G._ngSel = null; G._skLane = null; G.view = 'status'; G.statusTab = 'skill'; R.renderAll(); }""")
    pg.wait_for_timeout(500)
    pg.click('[data-act=skWinOpen][data-tut="1"]'); pg.wait_for_timeout(700)
    aligned = ev("""() => { const h = document.getElementById('tut-hole'), t = document.querySelector('.tut-target'); if (!t) return 'no-target'; const r = t.getBoundingClientRect(), hr = h.getBoundingClientRect(); return Math.abs(hr.left - (r.left - 6)) < 2 && Math.abs(hr.top - (r.top - 6)) < 2 && t.dataset.act === 'spAlloc'; }""")
    check('チュートリアル：ウィンドウを開くと穴が習得ボタンへ移る', aligned is True, aligned)
    ev("() => { G.tutorial = { done: true }; __rogue.ACTS.skWinClose(); }")

    # 画面が低い端末でも行が縮まず、NEXT行のボタンが切れない（スクロールで見える）
    pg.set_viewport_size({'width': 390, 'height': 520})
    ev("() => { G.tutorial = { done: true }; G.p.sp = 24; __rogue.ACTS.skWinClose(); __rogue.ACTS.skWinOpen(); }")
    pg.wait_for_timeout(150)
    clipped = ev("() => { const r = document.querySelector('.skl-row.next'); return r.scrollHeight - r.clientHeight; }")
    check('低い画面でもNEXT行が縮まずボタンが切れない', clipped <= 1, clipped)
    check('低い画面では一覧がスクロールできる', ev("() => { const c = document.querySelector('.skl-scroll'); return c.scrollHeight > c.clientHeight; }"))
    ev("() => __rogue.ACTS.skWinClose()")
    pg.set_viewport_size({'width': 390, 'height': 844})

    # ビルド枠は折りたたみ（ウィンドウの外のパネルにある）
    ev("() => __rogue.ACTS.skWinClose()")
    check('ビルド枠は初期状態で折りたたまれている', ev("() => !document.querySelector('.bd-tabs') && !!document.querySelector('.bd-head')"))
    pg.click('.bd-head'); pg.wait_for_timeout(100)
    check('ビルド枠を開くと切り替え・名前変更が出る', ev("() => !!document.querySelector('.bd-tabs') && !!document.querySelector('#build-name')"))
    pg.click('.bd-head'); pg.wait_for_timeout(100)

    # 図で見る（ウィンドウ内のボタンから）
    pg.click('.skl-go'); pg.wait_for_timeout(100)
    pg.click('[data-act=ngOpen]'); pg.wait_for_timeout(150)
    check('「図で見る」で全画面ツリーが開き、一覧は隠れる', ev("() => !!document.querySelector('.ng-fs') && !document.querySelector('.skl-tabs')"))
    check('図に凡例が出る', ev("() => !!document.querySelector('.skl-legend')"))
    check('図のノードに名前とSPが出る', ev("() => [...document.querySelectorAll('.ng-nl')].some(e => /SP\\d+/.test(e.textContent))"))
    check('図に NEXT 印が出る', ev("() => !!document.querySelector('.ng-nx')"))
    ev("() => __rogue.ACTS.ngClose()")
    check('図を閉じると一覧ウィンドウに戻る', ev("() => !document.querySelector('.ng-fs') && !!document.querySelector('.skl-tabs')"))
    pg.click('[data-act=skWinClose]'); pg.wait_for_timeout(100)
    check('✕で閉じるとパネルに戻る', ev("() => !document.querySelector('.skl-fs') && !!document.querySelector('.skl-go')"))

    # 横はみ出しなし
    check('横スクロールが出ない', ev("() => document.documentElement.scrollWidth <= window.innerWidth + 1"))
    check('ページエラーなし', not errs, errs)
    b.close()

print('RESULT: ' + ('OK' if not F else 'NG'))
sys.exit(1 if F else 0)
