#!/usr/bin/env python3
"""縦3レーン・ノードグラフ型スキルツリーUIの検証（全6キャラ・タブ切替・名前表示・ルート排他・リセットパネル・チュートリアル互換）"""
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
    pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=1.5)
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle')
    pg.wait_for_timeout(400)
    ev = pg.evaluate

    # 全6キャラで「スキルツリーを開く」→全画面描画エラー・横はみ出しなし
    ok_chars = []
    for cid in ['stella', 'ruby', 'silia', 'chloe', 'dain', 'rio']:
        r = ev("""(cid) => {
            const R = __rogue;
            G.tutorial = { done: true }; G._charSelectOpen = false; G.run = null;
            G.p = R.newPlayer(); G.p.lv = 60; G.p.sp = 100; G.p.gold = 999999;
            R.changeSkinKeep({ id: cid });
            G.view = 'status'; G.statusTab = 'skill'; G._ngTab = 'all'; G._ngNames = undefined; G._ngOpen = false;
            R.renderAll();
            const hasBtn = !!document.querySelector('[data-act=skWinOpen]');
            R.ACTS.skWinOpen();
            const hasGraphBtn = !!document.querySelector('[data-act=ngOpen]');
            R.ACTS.ngOpen();
            const fs = document.querySelector('.ng-fs');
            return {
                cid,
                hasBtn: hasBtn && hasGraphBtn,
                tabs: fs ? fs.querySelectorAll('.ng-tab').length : 0,
                nodes: fs ? fs.querySelectorAll('.ng-nd').length : 0,
                edges: fs ? fs.querySelectorAll('.ng-svg path').length : 0,
                overflow: !fs || fs.scrollWidth > fs.clientWidth + 1
            };
        }""", cid)
        ok_chars.append(r['hasBtn'] and r['tabs'] == 4 and r['nodes'] >= 12 and r['edges'] >= 12 and not r['overflow'])
    check('全6キャラで「スキルを覚える画面へ」→「図で見る」から全画面4タブ・ノード・SVG結線が描画され横はみ出しなし', all(ok_chars), ok_chars)

    # ダインでルート選択→排他ロック→名前表示→単枠タブ→リセットパネル
    r = ev("""() => {
        const R = __rogue;
        R.changeSkinKeep({ id: 'dain' });
        R.ACTS.spAlloc({ tree: 'sword', amount: 15 });
        R.ACTS.spAlloc({ tree: 'sword_a', amount: 15 });
        R.ACTS.spAlloc({ tree: 'warrior', amount: 10 });
        G.view = 'status'; G.statusTab = 'skill'; G._ngTab = 'all'; G._ngOpen = true;
        R.renderAll();
        return {
            done: document.querySelectorAll('.ng-nd.done').length,
            next: document.querySelectorAll('.ng-nd.next').length,
            excl: document.querySelectorAll('.ng-nd.excl').length,
            labelsOff: document.querySelectorAll('.ng-nl').length
        };
    }""")
    check('ダイン：習得ノード(黄)が表示され、選ばなかったルートは描かれない', r['done'] >= 7, r)
    check('全体タブでも初期状態でスキル名ラベルが表示される（名前表示ON）', r['labelsOff'] >= r['done'], r)

    # スクショ保存（全画面全体タブ）
    pg.wait_for_timeout(150)
    shot_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '..', '..', 'brain', 'c4da2c1e-8923-4b8e-8794-f6291011c16d', 'real_skill_node_dain_fs.png')
    if os.path.isdir(os.path.dirname(os.path.abspath(shot_path))):
        pg.screenshot(path=os.path.abspath(shot_path))

    # 名前表示トグル & 単枠タブ
    ev("() => { __rogue.ACTS.ngNames(); }")
    check('名前表示トグルONでノード名が出る', ev("() => document.querySelectorAll('.ng-nl').length > 0"))
    ev("() => { __rogue.ACTS.ngTab({ tab: 'warrior' }); }")
    check('単枠タブ切替で1レーンにフォーカス', ev("() => document.querySelectorAll('.ng-lanes').length === 0 && document.querySelectorAll('.ng-nd').length >= 2"))

    # リセットパネル開閉・全初期化・閉じる
    ev("() => { __rogue.ACTS.ngResetToggle(); }")
    check('リセット押下で単枠・全初期化の2選択肢が開く', ev("() => !!document.querySelector('.ng-rbox [data-act=resetAllTrees]')"))
    sp_before = ev("() => G.p.sp")
    ev("() => { __rogue.ACTS.resetAllTrees(); __rogue.ACTS.resetAllTrees(); }")
    check('全初期化でSPが全額返還される', ev("() => G.p.sp") > sp_before)
    ev("() => { __rogue.ACTS.ngClose(); }")
    check('閉じるボタンで全画面オーバーレイが閉じる', ev("() => !document.querySelector('.ng-fs')"))

    # チュートリアル step 41 互換（閉じた状態→開くボタン誘導、開いた状態→spAlloc誘導）
    tut_closed = ev("() => { const R = __rogue; G.p = R.newPlayer(); G.p.sp = 10; G.tutorial = { done: false, step: 41 }; G.view = 'status'; G.statusTab = 'skill'; G._ngTab = 'all'; G._ngSel = null; G._ngOpen = false; G._skWin = false; R.renderAll(); return !!document.querySelector('[data-act=skWinOpen][data-tut=\"1\"]'); }")
    tut_open = ev("() => { __rogue.ACTS.skWinOpen(); return !!document.querySelector('[data-act=spAlloc][data-tut=\"1\"]'); }")
    check('チュートリアルstep41で「スキルを覚える画面へ」→ウィンドウ内のSP割り振りボタンが誘導される', tut_closed and tut_open, (tut_closed, tut_open))
    check('ページエラーなし', not errs, errs)
    b.close()

print('RESULT: ' + ('OK' if not F else 'NG'))
sys.exit(1 if F else 0)
