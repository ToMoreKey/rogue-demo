#!/usr/bin/env python3
"""深淵の援護枠: ほかのキャラが覚えたスキルを1つ、深淵の中だけ使える"""
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(500); ev = pg.evaluate
    ev("""() => { const R = __rogue; G.tutorial = { done: true }; G._charSelectOpen = false; const p = G.p = R.newPlayer(); p.skin = 'stella'; R.syncActiveCharState(p); p.lv = 130; p.ending = true;
      for (const d of R.DUNGEONS) p.cleared[d.id] = { novice: true, mid: true, high: true, super: true, extreme: true };
      p.abyss = { best: 3, cleared: { 1: true, 2: true, 3: true } }; R.noTimer(true); G.view = 'dungeon'; R.renderAll(); }""")
    check('ほかのキャラが何も覚えていなければ、選べるスキルはない', ev("() => __rogue.abyssSupOptions(G.p).length") == 0)
    ev("() => { const R = __rogue, p = G.p; const c = p.chars.silia; for (const t of R.getCharTrees('silia')) c.skillPts[t.id] = t.maxSp; }")
    r = ev("""() => { const R = __rogue, p = G.p; const o = R.abyssSupOptions(p); const own = new Set(); for (const t of R.getCharTrees('stella')) for (const ms of t.milestones) if (ms.id) own.add(ms.id);
      return { n: o.length, allSilia: o.every(x => x.from === 'silia'), noOwn: o.every(x => !own.has(x.id)), hasHeal: o.some(x => x.id === 'heal') }; }""")
    check('シリアを育てると、シリアのスキルが選べる（ステラ自身が覚えられるものは除く）', r['n'] > 0 and r['allSilia'] and r['noOwn'] and r['hasHeal'], r)
    ev("() => { const c = G.p.chars.ruby; c.skillPts[__rogue.getCharTrees('ruby')[0].id] = 3; }")
    check('少しだけ育てたキャラは、覚えた分だけ', ev("() => __rogue.abyssSupOptions(G.p).filter(o => o.from === 'ruby').length") >= 1 and ev("() => __rogue.abyssSupOptions(G.p).filter(o => o.from === 'ruby').length") < 5)
    pg.click('[data-act=abyssSupPick]'); pg.wait_for_timeout(150)
    check('選ぶ画面が開く', ev("() => !document.getElementById('modal').hidden && !!document.querySelector('[data-act=abyssSupSet][data-id=heal]')"))
    pg.click('[data-act=abyssSupSet][data-id=heal]'); pg.wait_for_timeout(150)
    check('ヒールをセットすると、キャラごとに保存される', ev("() => G.p.chars.stella.abyssSup") == 'heal' and ev("() => (__rogue.abyssSupOf(G.p) || {}).from") == 'silia')
    check('深淵の画面に援護スキルの名前が出る', 'ヒール' in ev("() => (document.querySelector('.ab-sup') || {}).innerText || ''"))
    ev("() => { __rogue.save(); delete G.p.chars.stella.abyssSup; __rogue.load(); }")
    check('セーブ・ロードで残る', ev("() => G.p.chars.stella.abyssSup") == 'heal')
    ev("() => { __rogue.startAbyssRun(1); }")
    check('深淵に入ると、援護スキルが使える', ev("() => G.run.abyss.sup") == 'heal' and ev("() => __rogue.runSupId(G.run)") == 'heal')
    check('援護スキルは消費MP0', ev("() => __rogue.skillMpCost(G.p, __rogue.SK.heal)") == 0)
    ev("() => { G.p.hp = 10; G.p.mp = 0; G.run.skillCt = {}; }")
    check('MPが0でも援護スキルは使える', ev("() => __rogue.chooseAction()") == 'heal')
    ev("() => { G.p.hp = 10; G.p.mp = 999; G.run.skillCt = {}; }")
    check('HPが減ると、援護枠の回復スキルを自動で使う', ev("() => __rogue.chooseAction()") == 'heal')
    ev("() => { G.run.skKey = ''; __rogue.renderAll(); }")
    check('戦闘画面に4つめの枠（援）が出る', ev("() => document.querySelectorAll('#skill-row .skill').length") == 4 and ev("() => !!document.querySelector('#skill-row .skill.sup')"))
    ev("() => { __rogue.useSkillEffect('heal'); }")
    check('使うとCTが入る', (ev("() => G.run.skillCt.heal") or 0) >= 1, ev("() => G.run.skillCt.heal"))
    ev("() => { G.run = null; G.view = 'dungeon'; __rogue.startRun('A', 'novice'); G.p.hp = 10; G.p.mp = 999; G.run.skillCt = {}; }")
    check('深淵以外ではMPを消費する', ev("() => __rogue.skillMpCost(G.p, __rogue.SK.heal)") > 0)
    check('深淵以外では援護スキルは使えない', ev("() => !__rogue.runSupId(G.run) && __rogue.chooseAction() !== 'heal'"))
    ev("() => { G.run = null; const c = G.p.chars.silia; for (const t of __rogue.getCharTrees('silia')) c.skillPts[t.id] = 0; __rogue.renderAll(); }")
    check('持ち主が覚えていない状態になったら、援護スキルは無効', ev("() => __rogue.abyssSupOf(G.p)") is None)
    ev("() => { G.p.chars.stella.abyssSup = 'no_such_skill'; __rogue.syncActiveCharState(G.p); }")
    check('おかしな値は読み込み時に消す', ev("() => G.p.chars.stella.abyssSup") is None)
    check('ページエラーなし', not errs, errs[:3])
    b.close()
print('RESULT: OK' if F == 0 else f'RESULT: NG ({F})')
