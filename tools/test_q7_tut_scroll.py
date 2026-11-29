#!/usr/bin/env python3
"""チュートリアル: 低い画面（アプリ版）でも「挑戦」ボタンが下のナビバーに隠れない"""
import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
def retreat_test(pw):
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844})
    pg.goto('file://' + ROOT + '/index.html'); pg.wait_for_timeout(1000)
    pg.evaluate("() => { G._titleUp = false; G._charSelectOpen = false; const m = document.getElementById('modal'); if (m) m.hidden = true; G.modalOpen = false; G.tutorial = { step: 2, done: false }; G.view = 'dungeon'; __rogue.startRun('A', 'novice'); __rogue.renderAll(); }")
    pg.wait_for_timeout(300)
    pg.evaluate("() => { document.querySelector('[data-act=\"retreat\"]').click(); }"); pg.wait_for_timeout(300)
    check('チュートリアル戦闘中（step2）は撤退ボタンを押しても撤退しない', pg.evaluate('() => !!G.run'))
    pg.evaluate("() => { __rogue.ACTS.retreat(); }")
    check('撤退の処理を直接呼んでも撤退しない', pg.evaluate('() => !!G.run'))
    pg.evaluate("() => { G.tutorial = { step: 3, done: false }; __rogue.renderAll(); }"); pg.wait_for_timeout(300)
    pg.evaluate("() => { document.querySelector('[data-act=\"retreat\"]').click(); }"); pg.wait_for_timeout(500)
    check('ルルの指示（step3）になれば撤退できる', pg.evaluate('() => !G.run'))
    b.close()
def redo_test(pw):
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844})
    pg.goto('file://' + ROOT + '/index.html'); pg.wait_for_timeout(1000)
    # 強いキャラでチュートリアルをやり直す → 3階で撤退を促し、ボスまで進めない
    r = pg.evaluate("""() => { G._titleUp = false; G._charSelectOpen = false; const m = document.getElementById('modal'); if (m) m.hidden = true; G.modalOpen = false;
      G.p.lv = 60; G.p.hp = __rogue.maxHp(G.p); G.tutorial = { step: 2, done: false }; G.view = 'dungeon'; __rogue.startRun('A', 'novice');
      let n = 0; while (G.run && G.tutorial.step === 2 && n++ < 4000) { __rogue.tick(); }
      return { step: G.tutorial.step, floor: G.run && G.run.floor, run: !!G.run, byHp: G.tutorial.byHp }; }""")
    check('やり直しで強くても、3階までに撤退の指示が出る（ボスを倒せない）', r['step'] == 3 and r['run'] and r['floor'] <= 3, r)
    # 覚え済み/セット済みなら、SP振り・スキルセットをやらせない
    r = pg.evaluate("""() => { const R = __rogue; const tt = (typeof getCharTutorialTarget === 'function') ? getCharTutorialTarget(G.p.skin) : null; return !!tt; }""") if False else None
    r = pg.evaluate("""() => { const R = __rogue, p = G.p; G.run = null; G.noTimer = false; const sid = R.tutSkillId(p.skin);
      p.skills[sid] = 1; p.equippedSkills = [sid, null, null]; const sp0 = p.sp;
      G.tutorial = { step: 4, done: false }; G.view = 'town'; R.ACTS.nav({ v: 'status' });
      return { sid, sp0 }; }""")
    pg.wait_for_timeout(700)
    r2 = pg.evaluate("() => ({ step: G.tutorial.step, sp: G.p.sp })")
    check('覚え済み＋セット済みならスキルの手順を飛ばして最後へ（SPも増えない）', r2['step'] == 6 and r2['sp'] == r['sp0'], r2)
    r = pg.evaluate("""() => { const R = __rogue, p = G.p; p.equippedSkills = [null, null, null]; G.tutorial = { step: 4, done: false }; G.view = 'town'; R.ACTS.nav({ v: 'status' }); return 1; }""")
    pg.wait_for_timeout(700)
    check('覚え済みでも未セットなら、スキルセットの手順だけ行う', pg.evaluate('() => G.tutorial.step') == 5)
    b.close()
with sync_playwright() as pw:
    retreat_test(pw)
    redo_test(pw)
    b = pw.chromium.launch()
    for (w, h) in [(360, 520), (396, 640), (412, 780)]:
        pg = b.new_page(viewport={'width': w, 'height': h}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('file://' + ROOT + '/index.html'); pg.wait_for_timeout(1200)
        pg.evaluate("() => { document.querySelectorAll('[data-act=\"pickChar\"], .char-pick .btn').forEach(()=>{}); }")
        # キャラ選択を済ませ、チュートリアルを step 1（ダンジョンA「挑戦」）へ
        r = pg.evaluate("""() => { G._titleUp = false; G._charSelectOpen = false;
          const m = document.getElementById('modal'); if (m) m.hidden = true; G.modalOpen = false;
          G.tutorial = { step: 0, done: false }; G.view = 'dungeon'; __rogue.renderAll(); return 1; }""")
        pg.evaluate("() => { __rogue.tutStep(1); }")
        pg.wait_for_timeout(1200)
        r = pg.evaluate("""() => { const go = document.querySelector('[data-act="go"][data-d="A"]'); const nav = document.querySelector('.nav');
          if (!go) return null; const g = go.getBoundingClientRect(), n = nav.getBoundingClientRect(); return { step: G.tutorial && G.tutorial.step, goBottom: Math.round(g.bottom), goTop: Math.round(g.top), navTop: Math.round(n.top) }; }""")
        check(f'{w}x{h}: 挑戦ボタンがナビの上に見えている', r and r['step'] == 1 and r['goBottom'] <= r['navTop'] and r['goTop'] >= 0, r)
        check(f'{w}x{h}: JSエラーなし', not errs, errs)
        pg.close()
    b.close()
print('RESULT: OK' if F == 0 else f'RESULT: {F} FAIL'); sys.exit(1 if F else 0)
