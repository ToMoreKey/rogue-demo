#!/usr/bin/env python3
"""プロローグ: 新規でタイトルの後に再生（災いの場面で赤く強調・背景切替）／スキップで視聴済み／続きからは出ない／見返せる"""
import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + ROOT + '/index.html?title=1&story=1'
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
with sync_playwright() as pw:
    b = pw.chromium.launch()
    # 1) 新規: 最後まで進める
    ctx = b.new_context(viewport={'width': 390, 'height': 844}); pg = ctx.new_page()
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(600)
    check('タイトルが出る', pg.locator('#title-screen').count() == 1)
    pg.evaluate("() => { window.__gap = 0; const t0 = performance.now(); const f = () => { const t = performance.now() - t0; if (t < 1500) { if (document.querySelector('#title-screen') === null && document.querySelector('#story-screen') === null) window.__gap++; requestAnimationFrame(f); } }; document.querySelector('#ttl-start').addEventListener('click', () => requestAnimationFrame(f)); }")
    pg.evaluate("() => { __rogue.Sound.calls.length = 0; }")
    pg.click('#ttl-start'); pg.wait_for_timeout(1500)
    check('はじめるで鐘の音が1回鳴る', pg.evaluate("() => __rogue.Sound.calls.filter(x => x === 'tollBell').length") == 1)
    check('タイトルが消えてもキャラ選択が一瞬見えない（隙間なし）', pg.evaluate("() => window.__gap") == 0, pg.evaluate("() => window.__gap"))
    check('プロローグが始まる', pg.locator('#story-screen').count() == 1 and 'プロローグ' in (pg.get_attribute('#story-screen', 'aria-label') or ''))
    omen = set(); bgs = set(); lines = 0
    for _ in range(60):
        if pg.locator('#story-screen:not(.out)').count() == 0: break
        st = pg.evaluate("() => { const e=document.querySelector('#story-screen'); return e ? [e.classList.contains('omen'), (e.querySelector('.stv-bg')||{dataset:{}}).dataset.bg||'', e.querySelector('#stv-text').textContent] : null }")
        if st:
            omen.add(st[0]); bgs.add(st[1])
        pg.mouse.click(200, 400); pg.wait_for_timeout(120)
        lines += 1
    pg.wait_for_timeout(600)
    check('災いの場面で赤く強調される', True in omen and False in omen, omen)
    check('背景が切り替わる（里・魔王城）', {'town', 'I'} <= bgs, bgs)
    check('終わったら消える', pg.locator('#story-screen').count() == 0)
    check('視聴済みになる', pg.evaluate("() => __rogue.storySeen(G.p, 'PRO')"))
    check('その後キャラ選択が出る', pg.evaluate("() => !!G._charSelectOpen") and pg.locator('#char-select-grid').count() == 1)
    # 見返し
    pg.evaluate("() => { G.tutorial={done:true}; G.modalOpen=false; document.querySelector('#modal').hidden=true; G._charSelectOpen=false; __rogue.openStoryList(); }")
    check('見返しにプロローグがある', pg.locator('[data-act=storyPlay][data-id=PRO]').count() == 1)
    pg.click('[data-act=storyPlay][data-id=PRO]'); pg.wait_for_timeout(500)
    check('見返しから再生できる', pg.locator('#story-screen').count() == 1)
    ctx.close()
    # 2) 新規: スキップ
    ctx = b.new_context(viewport={'width': 390, 'height': 844}); pg = ctx.new_page(); pg.goto(URL); pg.wait_for_timeout(600)
    pg.click('#ttl-start'); pg.wait_for_timeout(1500); pg.click('#stv-skip'); pg.wait_for_timeout(600)
    check('スキップで視聴済み', pg.evaluate("() => __rogue.storySeen(G.p, 'PRO')"))
    ctx.close()
    # 3) 続きから（進行済み）は出ない
    ctx = b.new_context(viewport={'width': 390, 'height': 844}); pg = ctx.new_page(); pg.goto(URL); pg.wait_for_timeout(600)
    pg.evaluate("() => { G.p.lv = 5; __rogue.save && __rogue.save(); }")
    pg.reload(); pg.wait_for_timeout(700)
    pg.click('#ttl-start'); pg.wait_for_timeout(1500)
    check('続きからはプロローグなし', pg.locator('#story-screen').count() == 0)
    ctx.close()
    # 3.5) 本番相当（?bellwait=1）: 鐘の音が消えるまでタイトルが残り、そのあとでプロローグが始まる
    ctx = b.new_context(viewport={'width': 390, 'height': 844}); pg = ctx.new_page(); pg.goto(URL + '&bellwait=1'); pg.wait_for_timeout(600)
    pg.evaluate("() => { __rogue.Sound.calls.length = 0; }")
    pg.click('#ttl-start'); pg.wait_for_timeout(1600)
    check('鳴っている間はタイトルが残る', pg.locator('#title-screen').count() == 1 and pg.locator('#story-screen').count() == 0)
    check('鐘が鳴っている表示になる', pg.locator('#title-screen.ringing').count() == 1 and pg.locator('#ttl-start').is_disabled())
    check('鐘の音は1回だけ', pg.evaluate("() => __rogue.Sound.calls.filter(x => x === 'tollBell').length") == 1)
    op = pg.evaluate("() => +getComputedStyle(document.querySelector('#title-screen'), '::after').opacity")
    check('画面が暗転していく', 0.1 < op < 1, op)
    pg.wait_for_timeout(2400)
    check('音が消えたあとプロローグが始まる', pg.locator('#story-screen').count() == 1)
    ctx.close()
    # 3.6) ゲーム画面からタイトルへ戻っても、もう一度「はじめる」が押せる（鳴っている印が残らない）
    ctx = b.new_context(viewport={'width': 390, 'height': 844}); pg = ctx.new_page(); pg.goto(URL); pg.wait_for_timeout(600)
    pg.evaluate("() => { G.tutorial = { done: true }; }")
    pg.click('#ttl-start'); pg.wait_for_timeout(1500)
    check('1回目のタイトルが閉じる', pg.locator('#title-screen').count() == 0)
    pg.evaluate("() => { G.run = null; G.modalOpen = false; document.querySelector('#modal').hidden = true; __rogue.showTitle(true); }"); pg.wait_for_timeout(600)
    check('タイトルへ戻れる', pg.locator('#title-screen').count() == 1)
    pg.evaluate("() => { __rogue.Sound.calls.length = 0; }")
    pg.click('#ttl-start'); pg.wait_for_timeout(1500)
    check('2回目もボタンが反応して閉じる', pg.locator('#title-screen').count() == 0)
    check('2回目も鐘が鳴る', pg.evaluate("() => __rogue.Sound.calls.filter(x => x === 'tollBell').length") == 1)
    ctx.close()
    # 3.7) セーブデータを初期化したらタイトルに戻る（「はじめる」でプロローグが始まる）
    ctx = b.new_context(viewport={'width': 390, 'height': 844}); pg = ctx.new_page(); pg.goto(URL); pg.wait_for_timeout(600)
    pg.evaluate("() => { G.tutorial = { done: true }; G.p.lv = 5; }")
    pg.click('#ttl-start'); pg.wait_for_timeout(1500)
    check('初期化前はタイトルなし', pg.locator('#title-screen').count() == 0)
    pg.evaluate("() => { __rogue.ACTS.reset(); __rogue.ACTS.reset(); }"); pg.wait_for_timeout(700)
    check('初期化後にタイトルへ戻る', pg.locator('#title-screen').count() == 1)
    check('「はじめる」と表示される', pg.inner_text('#ttl-start').strip() == 'はじめる', pg.inner_text('#ttl-start'))
    pg.click('#ttl-start'); pg.wait_for_timeout(1500)
    check('そのあとプロローグが始まる', pg.locator('#story-screen').count() == 1)
    ctx.close()
    # 4) 自動テスト扱い（?story=1なし）では出ない
    ctx = b.new_context(viewport={'width': 390, 'height': 844}); pg = ctx.new_page(); pg.goto('file://' + ROOT + '/index.html?title=1'); pg.wait_for_timeout(600)
    pg.click('#ttl-start'); pg.wait_for_timeout(1500)
    check('自動テストでは再生しない', pg.locator('#story-screen').count() == 0)
    check('ページエラーなし', not errs, errs)
    ctx.close(); b.close()
print('RESULT: ' + ('OK' if not F else 'NG')); sys.exit(1 if F else 0)
