#!/usr/bin/env python3
"""図鑑「住人」タブ: 初めて話したら解放／立ち絵の表情切替／プロフィール／エンディング後の「もうひとつの話」／保存・旧セーブ移行／ネタバレ制御"""
import os, sys, json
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
    ev("""() => { const R = __rogue; G.tutorial = { done: true }; G._charSelectOpen = false; G.run = null; G.p = R.newPlayer(); R.renderAll(); }""")

    ev("() => __rogue.ACTS.openDex()")
    check('図鑑に「住人」タブがある（0/5）', ev("() => /住人（0\\/5）/.test(document.querySelector('.dex-tabs').textContent)"))
    pg.click('[data-act=dexTab][data-tab=npc]'); pg.wait_for_timeout(100)
    check('最初は5人とも未解放（？？？・押せない）', ev("() => document.querySelectorAll('.npc-card.lock').length") == 5 and ev("() => [...document.querySelectorAll('.npc-card b')].every(e => e.textContent === '？？？')"))
    check('未解放カードに会い方の案内が出る', ev("() => /話しかけると会えます|ゲームを始めると/.test(document.querySelector('.npc-card.lock small').textContent)"))
    check('タブが横にはみ出さない', ev("() => { const s = document.querySelector('#m-sheet'); return s.scrollWidth <= s.clientWidth + 1; }"))
    ev("() => __rogue.closeModal()")

    # 初めて話したら解放
    ev("() => { __rogue.npcSay('smith'); }")
    check('施設NPCと話すと解放される（ガンド）', ev("() => !!G.p.dex.npcs.smith && !G.p.dex.npcs.inn"))
    ev("() => { __rogue.tutRenderBubble(null, { ex: 'normal', body: 'テスト' }); }")
    check('ルルの吹き出し（チュートリアル）で解放される', ev("() => !!G.p.dex.npcs.guide"))
    ev("() => { __rogue.ACTS.dexTab({ tab: 'npc' }); }"); pg.wait_for_timeout(100)
    check('解放した住人の名前と肩書きが出る', ev("() => /ガンド/.test(document.body.textContent) && /鍛冶屋/.test(document.querySelector('.npc-grid').textContent)"))
    check('解放数がタブと進捗に反映（2/5）', ev("() => /住人（2\\/5）/.test(document.querySelector('.dex-tabs').textContent)"))

    # ビューア
    pg.click('.npc-card:not(.lock)'); pg.wait_for_timeout(100)
    check('タップで立ち絵ビューアが開く', ev("() => !!document.querySelector('#npc-viewer #npcv-img')"))
    check('プロフィール・いる場所・口ぐせが出る', ev("() => { const t = document.querySelector('#npc-viewer').textContent; return /プロフィール/.test(t) && /いる場所/.test(t) && /口ぐせ/.test(t); }"))
    src0 = ev("() => document.getElementById('npcv-img').src")
    pg.click('#npc-viewer [data-ex=joy]'); src1 = ev("() => document.getElementById('npcv-img').src")
    pg.click('#npc-viewer [data-ex=surprise]'); src2 = ev("() => document.getElementById('npcv-img').src")
    check('表情ボタンで立ち絵が切り替わる（通常/喜び/驚き）', len({src0, src1, src2}) == 3)
    check('エンディング前は「もうひとつの話」がロック表示', ev("() => /エンディングを見ると読めます/.test(document.querySelector('#npc-viewer .secret').textContent)"))
    pg.click('#npc-viewer .npcv-close'); pg.wait_for_timeout(50)
    check('閉じるボタンでビューアが閉じる', ev("() => !document.getElementById('npc-viewer')"))
    ev("() => { G.p.ending = true; }")
    pg.click('.npc-card:not(.lock)'); pg.wait_for_timeout(100)
    check('エンディング後でも、シーンを見るまでは場所の案内つきでロック', ev("() => { const s = document.querySelector('#npc-viewer .secret'); return s.classList.contains('lock') && /訪ねてみよう/.test(s.textContent); }"))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(50)
    ev("() => { G.p.story = G.p.story || { seen: {} }; G.p.story.seen.NPC_guide = true; }")
    pg.click('.npc-card:not(.lock)'); pg.wait_for_timeout(100)
    check('シーンを見たあとは「もうひとつの話」が読める（もう一度見るボタンつき）', ev("() => { const s = document.querySelector('#npc-viewer .secret'); return !s.classList.contains('lock') && s.textContent.length > 60 && !!s.querySelector('[data-replay]'); }"))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(50)
    check('Escで閉じる', ev("() => !document.getElementById('npc-viewer')"))
    ev("() => { G.p.ending = false; }")

    # 戻るボタン：ビューアだけが閉じ、図鑑は残る（図鑑が裏で閉じない）
    pg.click('.npc-card:not(.lock)'); pg.wait_for_timeout(80)
    r = ev("() => { const res = __rogue.handleBack(); return { res, viewer: !!document.getElementById('npc-viewer'), dex: !!document.querySelector('.dxf') && __rogue.G.modalOpen, tab: G.dexTab }; }")
    check('戻るボタンで立ち絵ビューアだけが閉じる', r['res'] == 'ok' and not r['viewer'], r)
    check('戻るボタンのあとも図鑑（住人タブ）は開いたまま', r['dex'] and r['tab'] == 'npc', r)
    ev("() => __rogue.handleBack()")
    check('もう一度戻るで図鑑が閉じる', ev("() => document.getElementById('modal').hidden"))
    ev("() => { __rogue.ACTS.dexTab({ tab: 'npc' }); }"); pg.wait_for_timeout(80)

    # TEST版のデバッグ：エンディング後の状態を切り替えられる（データ・設定画面）。TEST版判定だけ true にした一時コピーで確認
    import tempfile, atexit
    src = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    assert 'const IS_DEV_BUILD = false;' in src
    tmpf = tempfile.NamedTemporaryFile('w', suffix='.html', delete=False, encoding='utf-8', dir=ROOT, prefix='.tmp_test_'); tmpf.write(src.replace('const IS_DEV_BUILD = false;', 'const IS_DEV_BUILD = true;')); tmpf.close()
    atexit.register(lambda o=os, n=tmpf.name: o.path.exists(n) and o.remove(n))
    pd = b.new_page(viewport={'width': 390, 'height': 844}); pd.goto('file://' + tmpf.name + '?notitle'); pd.wait_for_timeout(400)
    pd.evaluate("() => { G.tutorial = { done: true }; G._charSelectOpen = false; G.run = null; G.p = __rogue.newPlayer(); G.view = 'status'; G.statusTab = 'data'; __rogue.renderAll(); }")
    check('TEST版にエンディング後の状態ボタンと後日談ボタンがある', pd.evaluate("() => !!document.querySelector('[data-act=debugEnding]') && !!document.querySelector('[data-act=debugEpilogue]')"))
    pd.click('[data-act=debugEnding]'); pd.wait_for_timeout(100)
    check('ボタンでエンディング後の状態になる', pd.evaluate("() => G.p.ending === true && /ON/.test(document.querySelector('[data-act=debugEnding]').textContent)"))
    pd.click('[data-act=debugEnding]'); pd.wait_for_timeout(100)
    check('もう一度押すとエンディング前に戻る', pd.evaluate("() => G.p.ending === false && /OFF/.test(document.querySelector('[data-act=debugEnding]').textContent)"))
    pd.click('[data-act=debugEpilogue]'); pd.wait_for_timeout(300)
    check('後日談ボタンでストーリーが再生される', pd.evaluate("() => !!G._storyUp || !!document.getElementById('story-view') || !!document.querySelector('.stv')"))
    pd.close(); os.unlink(tmpf.name)
    check('本番ビルドにはデバッグボタンが出ない', ev("() => { G.view = 'status'; G.statusTab = 'data'; __rogue.renderAll(); return !document.querySelector('[data-act=debugEnding]') && !document.querySelector('[data-act=debugEpilogue]'); }"))

    # 保存
    ev("() => __rogue.save()")
    pg.reload(); pg.wait_for_timeout(600)
    check('解放状況がセーブに残る', ev("() => !!(G.p.dex.npcs && G.p.dex.npcs.smith && G.p.dex.npcs.guide && !G.p.dex.npcs.bank)"))

    # 旧セーブ移行：進行済み（Lv>1）で npcs が無い → 全員解放／Lv1・未出撃は解放なし（起動前に保存データを差し込む）
    raw = ev("() => { __rogue.save(); return localStorage.getItem('rogue_test_save_v1'); }")
    def boot_with(lv, runs):
        d = json.loads(raw); d['p']['dex'].pop('npcs', None); d['p']['lv'] = lv
        d['p']['stats'] = dict(d['p'].get('stats') or {}, runs=runs)
        pg2 = b.new_page(viewport={'width': 390, 'height': 844})
        pg2.add_init_script("localStorage.setItem('rogue_test_save_v1', %s);" % json.dumps(json.dumps(d)))
        pg2.goto('file://' + ROOT + '/index.html?notitle'); pg2.wait_for_timeout(600)
        r = pg2.evaluate("() => JSON.stringify(G.p.dex.npcs)"); pg2.close(); return json.loads(r)
    check('進行済みの旧セーブは5人とも解放', len(boot_with(5, 3)) == 5)
    check('Lv1・未出撃の旧セーブは施設の住人を解放しない（ルルは起動時の導入で会う）', set(boot_with(1, 0)) <= {'guide'})

    # ネタバレ制御：エンディング前に読めるテキストに終焉神・ニヒルを出さない
    leak = ev("""() => { const bad = /ニヒル|終焉|封印の中身|真の黒幕/; const out = []; for (const id of __rogue.NPC_ORDER) { const p = __rogue.NPC_PROFILE[id]; for (const t of [p.place, p.hint, p.profile, ...p.quote]) if (bad.test(t)) out.push(id + ':' + t.slice(0, 20)); } return out; }""")
    check('エンディング前に読めるテキストにネタバレ語がない', not leak, leak)
    check('5人ぶんの立ち絵3種・プロフィール・秘話が揃っている', ev("""() => __rogue.NPC_ORDER.every(id => { const p = __rogue.NPC_PROFILE[id], png = __rogue.NPC_PNG[id]; return p.profile.length > 30 && p.secret.title && p.secret.text.length > 60 && png.normal && png.joy && png.surprise; })"""))
    check('ページエラーなし', not errs, errs)
    b.close()

print('RESULT: ' + ('OK' if not F else 'NG'))
sys.exit(1 if F else 0)
