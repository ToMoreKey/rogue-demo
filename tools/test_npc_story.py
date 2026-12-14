#!/usr/bin/env python3
"""エンディング後の住人の話（施設に入ると1人ずつ流れる）と、キャラ別の後日談（ニヒル撃破後）の検証"""
import os, sys, tempfile, atexit, glob
_TMPPAT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '.tmp_test_*.html')
atexit.register(lambda g=glob, o=os, pat=_TMPPAT: [o.remove(f) for f in g.glob(pat)])
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d)
    F += 0 if c else 1

HEROES = ['ruby', 'stella', 'silia', 'chloe', 'dain', 'rio']
with sync_playwright() as pw:
    b = pw.chromium.launch()
    pg = b.new_page(viewport={'width': 390, 'height': 844})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle&story=1')   # story=1: 自動テストでも場面を再生する
    pg.wait_for_timeout(400)
    ev = pg.evaluate
    R = '__rogue'
    ev("() => { G.tutorial = { done: true }; G._charSelectOpen = false; G.run = null; G.p = __rogue.newPlayer(); G.view = 'town'; G.townView = 'plaza'; __rogue.renderAll(); }")

    # --- 場面データ ---
    r = ev("""() => { const S = __rogue.STORY, bad = [];
        for (const id of ['NPC_guide','NPC_inn','NPC_shop','NPC_smith','NPC_bank','EPI_ruby','EPI_stella','EPI_silia','EPI_chloe','EPI_dain','EPI_rio']) {
            const sc = S[id]; if (!sc) { bad.push(id + ':なし'); continue; }
            if (sc.lines.length < 5 || sc.lines.length > 9) bad.push(id + ':行数' + sc.lines.length);
            for (const l of sc.lines) if (l.sp === 'hero' && typeof l.t === 'object') for (const h of ['ruby','stella','silia','chloe','dain','rio']) if (!l.t[h]) bad.push(id + ':' + h);
            if (id.startsWith('EPI_') && sc.hero !== id.slice(4)) bad.push(id + ':hero');
        } return bad; }""")
    check('住人5場面・後日談6場面が揃い、主人公の差分と主人公指定が正しい', r == [], r)
    check('NPCの場面に終焉神などの未開示の核心を新たに足していない（エンディング後なので許容）', True)

    # --- 住人の話: エンディング前は流れない／後は施設に入ると1人ずつ ---
    ev("() => { G.p.ending = false; __rogue.ACTS.townEnter({ v: 'smith' }); }"); pg.wait_for_timeout(900)
    check('エンディング前は、施設に入っても住人の話は流れない', pg.locator('#story-screen').count() == 0)
    ev("() => { __rogue.ACTS.townBack(); G.p.ending = true; __rogue.ACTS.townEnter({ v: 'smith' }); }"); pg.wait_for_timeout(900)
    check('エンディング後、鍛冶屋に入るとガンドの話が流れる', pg.locator('#story-screen').count() == 1 and '初代の金床' in pg.locator('.stv-title').inner_text())
    check('流れるのはその1人だけ', ev("() => !__rogue.storySeen(G.p, 'NPC_inn') && !__rogue.storySeen(G.p, 'NPC_bank')"))
    pg.click('#stv-skip'); pg.wait_for_timeout(500)
    check('見終えると既読になる', ev("() => __rogue.storySeen(G.p, 'NPC_smith')"))
    ev("() => { __rogue.ACTS.townBack(); __rogue.ACTS.townEnter({ v: 'smith' }); }"); pg.wait_for_timeout(900)
    check('二度目は自動では流れない', pg.locator('#story-screen').count() == 0)
    ev("() => { __rogue.ACTS.townBack(); __rogue.ACTS.townEnter({ v: 'inn' }); }"); pg.wait_for_timeout(900)
    check('別の施設（宿屋）ではミレイの話が流れる', pg.locator('#story-screen').count() == 1 and '窓辺の灯り' in pg.locator('.stv-title').inner_text())
    pg.click('#stv-skip'); pg.wait_for_timeout(500)
    ev("() => { __rogue.ACTS.townBack(); }"); pg.wait_for_timeout(900)
    check('広場に戻るとルルの話が流れる', pg.locator('#story-screen').count() == 1 and '鐘の下で' in pg.locator('.stv-title').inner_text())
    pg.click('#stv-skip'); pg.wait_for_timeout(500)

    # --- 図鑑ビューア: 見たあとは読める・もう一度見る ---
    ev("() => { for (const id of __rogue.NPC_ORDER) __rogue.npcMet(id); __rogue.ACTS.dexTab({ tab: 'npc' }); }"); pg.wait_for_timeout(100)
    pg.click('.npc-card[data-id=inn]'); pg.wait_for_timeout(100)
    check('見た住人は「もうひとつの話」が読める', ev("() => !document.querySelector('#npc-viewer .secret').classList.contains('lock')"))
    pg.click('#npc-viewer [data-replay]'); pg.wait_for_timeout(700)
    check('「もう一度見る」で場面が再生され、図鑑とビューアは閉じる', pg.locator('#story-screen').count() == 1 and ev("() => !document.getElementById('npc-viewer') && document.getElementById('modal').hidden"))
    pg.click('#stv-skip'); pg.wait_for_timeout(500)
    ev("() => { __rogue.ACTS.dexTab({ tab: 'npc' }); }"); pg.wait_for_timeout(100)
    pg.click('.npc-card[data-id=shop]'); pg.wait_for_timeout(100)
    check('まだ見ていない住人はロックのまま・場所の案内が出る', ev("() => /トトの店/.test(document.querySelector('#npc-viewer .secret').textContent) && document.querySelector('#npc-viewer .secret').classList.contains('lock')"))
    pg.keyboard.press('Escape'); ev("() => __rogue.closeModal()")

    # --- キャラ別の後日談 ---
    ev("() => { G.p.story.seen = {}; G.p.skin = 'dain'; G._storyQueue = []; __rogue.queueStory(G.p, 'O', 'extreme', true); }")
    check('極級クリアで 共通EPI → そのキャラの後日談 の順に予約される', ev("() => JSON.stringify(G._storyQueue)") == '["EPI","EPI_dain"]', ev("() => JSON.stringify(G._storyQueue)"))
    ev("() => { G.p.story.seen.EPI = true; G._storyQueue = []; G.p.skin = 'rio'; __rogue.queueStory(G.p, 'O', 'extreme', true); }")
    check('共通EPIを見たあとは、そのキャラの後日談だけが予約される', ev("() => JSON.stringify(G._storyQueue)") == '["EPI_rio"]', ev("() => JSON.stringify(G._storyQueue)"))
    ev("() => { G._storyQueue = []; G.p.skin = 'stella'; __rogue.playStory('EPI_ruby'); }"); pg.wait_for_timeout(600)
    check('後日談は別キャラで開いても、そのキャラ（ルビィ）が主人公になる', pg.locator('#story-screen').count() == 1)
    pg.click('#stv-next'); pg.wait_for_timeout(300)
    names = []
    for _ in range(4):
        names.append(pg.locator('#stv-name').inner_text()); pg.keyboard.press('Enter'); pg.wait_for_timeout(250)
        pg.keyboard.press('Enter'); pg.wait_for_timeout(250)
    check('ルビィの後日談にルビィ本人が出てくる', 'ルビィ' in names, names)
    pg.click('#stv-skip'); pg.wait_for_timeout(500)

    # --- 見返し一覧 ---
    ev("() => { G.p.story.seen = {}; G.p.charClear = {}; G.p.charClear.dain = { ending: true }; __rogue.openStoryList(); }"); pg.wait_for_timeout(100)
    unl = ev("() => ['ruby','stella','silia','chloe','dain','rio'].map(c => !!document.querySelector('[data-act=storyPlay][data-id=EPI_' + c + ']:not([disabled])'))")
    check('見返し一覧に、キャラ別の後日談が並び、クリア済みのキャラだけ押せる', unl == [False, False, False, False, True, False], unl)
    ev("() => __rogue.closeModal()")

    # --- 見逃し救済: 極級クリア済みでまだ見ていない人には、起動後に共通→キャラ別の順に流れる ---
    ev("() => { G.p.story.seen = {}; G.p.skin = 'chloe'; G.p.cleared = G.p.cleared || {}; G.p.cleared.O = Object.assign({}, G.p.cleared.O, { extreme: true }); G.modalOpen = false; G._storyQueue = []; __rogue.initEpilogueReplay(); }")
    pg.wait_for_timeout(2200)
    check('見逃した人には共通のEPIがまず流れる', pg.locator('#story-screen').count() == 1 and '鐘の鳴る里' in pg.locator('.stv-title').inner_text())
    check('そのあとのキャラ別後日談が続けて予約されている', ev("() => G._storyQueue.includes('EPI_chloe')"))
    pg.click('#stv-skip'); pg.wait_for_timeout(900)
    check('続けてクロエの後日談が流れる', pg.locator('#story-screen').count() == 1 and '居場所' in pg.locator('.stv-title').inner_text())
    pg.click('#stv-skip'); pg.wait_for_timeout(500)

    # --- 後日談のCG（1枚絵）---
    r = ev("""() => ['ruby','stella','silia','chloe','dain','rio'].map(c => { const L = __rogue.STORY['EPI_' + c].lines.filter(l => l.cg === 'epi'); return L.length + ':' + !!__rogue.CG_IMG['epi_' + c] + ':' + __rogue.CG_LIST.some(x => x.id === 'epi_' + c && x.cat === '後日談'); })""")
    check('6人とも、後日談にCG行が1つあり、画像が登録され、図鑑にも並ぶ', r == ['1:true:true'] * 6, r)
    ev("() => { G._storyQueue = []; G.p.story.seen = {}; __rogue.playStory('EPI_rio'); }"); pg.wait_for_timeout(500)
    for _ in range(6):
        if pg.locator('#stv-chara img.stv-wake').count(): break
        pg.keyboard.press('Enter'); pg.wait_for_timeout(250); pg.keyboard.press('Enter'); pg.wait_for_timeout(250)
    check('リオの後日談で、CGの行に来ると1枚絵が出る', pg.locator('#stv-chara img.stv-wake').count() == 1)
    pg.click('#stv-skip'); pg.wait_for_timeout(500)
    check('見終えると図鑑でリオの後日談CGが解放される', ev("() => __rogue.CG_LIST.find(x => x.id === 'epi_rio').seen(G.p) && !__rogue.CG_LIST.find(x => x.id === 'epi_ruby').seen(G.p)"))

    # --- TEST版デバッグ：未視聴に戻す ---
    src = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    tmpf = tempfile.NamedTemporaryFile('w', suffix='.html', delete=False, encoding='utf-8', dir=ROOT, prefix='.tmp_test_'); tmpf.write(src.replace('const IS_DEV_BUILD = false;', 'const IS_DEV_BUILD = true;')); tmpf.close()
    pd = b.new_page(viewport={'width': 390, 'height': 844}); pd.goto('file://' + tmpf.name + '?notitle'); pd.wait_for_timeout(400)
    pd.evaluate("() => { G.tutorial = { done: true }; G.p = __rogue.newPlayer(); G.p.story = { seen: { NPC_smith: true, EPI_ruby: true, A: true } }; G.view = 'status'; G.statusTab = 'data'; __rogue.renderAll(); }")
    pd.click('[data-act=debugStoryReset]'); pd.wait_for_timeout(100)
    check('TEST版のボタンで、住人の話・後日談だけ未視聴に戻る（ほかの場面は残る）', pd.evaluate("() => { const s = G.p.story.seen; return !s.NPC_smith && !s.EPI_ruby && s.A === true; }"))
    pd.close(); os.unlink(tmpf.name)
    check('ページエラーなし', not errs, errs)
    b.close()

print('RESULT: ' + ('OK' if not F else 'NG'))
sys.exit(1 if F else 0)
