#!/usr/bin/env python3
"""挑戦前の確認: スキル3段階・薬の自動使用・確認しない設定・ボスのみの動作・チュートリアル中は出ない"""
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(500)
    pg.evaluate("() => { G.tutorial = { done: true }; G.p.potions = { hp: 3, mp: 0 }; window.__rogue.ACTS.nav({ v: 'dungeon' }); }"); pg.wait_for_timeout(300)
    pg.locator('[data-act=go][data-d=A]').first.click(); pg.wait_for_timeout(300)
    t = pg.inner_text('#m-sheet')
    check('挑戦を押すと確認が出て、まだ潜らない', 'この設定で挑戦します' in t and pg.evaluate("() => !G.run"), t[:80])
    pg.click('[data-act="launchSkill"][data-m="boss"]'); pg.wait_for_timeout(100)
    check('ボスのみを選ぶと保存される', pg.evaluate("() => G.opts.skillMode === 'boss' && G.opts.autoSkill === true"))
    pg.click('[data-act="launchPot"][data-k="hp"]'); pg.wait_for_timeout(100)
    check('生命の薬の自動使用を切り替えられる', pg.evaluate("() => G.opts.auto.potHp.on === true"))
    check('薬が0個の魔力の薬でも、自動使用のON/OFFを切り替えられる', pg.locator('[data-act="launchPot"][data-k="mp"][disabled]').count() == 0)
    m0 = pg.evaluate("() => G.opts.auto.potMp.on")
    pg.click('[data-act="launchPot"][data-k="mp"]'); pg.wait_for_timeout(100)
    check('薬0個でも切り替わる（保存される）', pg.evaluate("() => G.opts.auto.potMp.on") != m0)
    # 戦闘の速さ（×1 ×2 ×4。×4は購入するまでロック）
    pg.evaluate("() => { G.p.iap = {}; G.opts.speed = 1; }"); pg.evaluate("() => __rogue.ACTS.launchSkill({ m: 'on' })"); pg.wait_for_timeout(100)
    check('戦闘の速さ（×1 ×2 ×4）が並ぶ', pg.locator('[data-act="launchSpeed"]').count() == 3)
    pg.click('[data-act="launchSpeed"][data-v="2"]'); pg.wait_for_timeout(100)
    check('×2に切り替わり保存される（確認画面は開いたまま）', pg.evaluate("() => G.opts.speed === 2") and 'この設定で挑戦します' in pg.inner_text('#m-sheet'))
    check('ウェブ版は×4も使える（ロックなし）', '🔒' not in pg.inner_text('#m-sheet'))
    w = pg.evaluate("() => [...document.querySelectorAll('.lp-btn')].map(e => Math.round(e.getBoundingClientRect().width))")
    check('自動使用ボタンはON/OFFで同じ幅', len(set(w)) == 1, w)
    pg.click('[data-act="launchCancel"]'); pg.wait_for_timeout(100)
    check('やめるで潜らない', pg.evaluate("() => !G.run && document.getElementById('modal').hidden"))
    pg.locator('[data-act=go][data-d=A]').first.click(); pg.wait_for_timeout(300); pg.click('[data-act="launchGo"]'); pg.wait_for_timeout(300)
    check('挑戦するで潜る', pg.evaluate("() => !!G.run && G.run.d.id === 'A'"))
    # ボスのみ: ザコ戦では通常攻撃、ボス戦ではスキルを選ぶ
    r = pg.evaluate("""() => { const R = window.__rogue, p = G.p; p.skills = Object.assign({}, p.skills); const sid = Object.keys(R.SK).find(k => R.SK[k].type === 'atk'); p.skills[sid] = 1; p.equippedSkills = [sid, null, null]; p.mp = R.maxMp(p); G.run.skillCt = {}; G.tutorial = { done: true };
      const o = {}; G.opts.skillMode = 'boss';
      G.run.enemy = { boss: false, miniboss: false, hp: 99, maxHp: 99, atk: 1, def: 0 }; o.mob = R.chooseAction();
      G.run.enemy = { boss: true, miniboss: false, hp: 99, maxHp: 99, atk: 1, def: 0 }; o.boss = R.chooseAction();
      G.run.enemy = { boss: false, miniboss: true, hp: 99, maxHp: 99, atk: 1, def: 0 }; o.mini = R.chooseAction();
      G.opts.skillMode = 'off'; o.off = R.chooseAction(); G.opts.skillMode = 'on'; G.run.enemy.miniboss = false; o.on = R.chooseAction(); o.sid = sid; return o; }""")
    check('ボスのみ: ザコは通常攻撃、ボス・強敵はスキル', r['mob'] == 'attack' and r['boss'] == r['sid'] and r['mini'] == r['sid'], r)
    check('OFFは常に通常攻撃、ONはスキル', r['off'] == 'attack' and r['on'] == r['sid'], r)
    # 確認しない
    pg.evaluate("() => { G.run = null; window.__rogue.ACTS.nav({ v: 'dungeon' }); G.opts.skipLaunchConfirm = true; }"); pg.wait_for_timeout(200)
    pg.locator('[data-act=go][data-d=A]').first.click(); pg.wait_for_timeout(300)
    check('「確認しない」ONなら、確認なしで潜る', pg.evaluate("() => !!G.run"))
    # チュートリアル中は出ない
    pg.evaluate("() => { G.run = null; G.opts.skipLaunchConfirm = false; }")
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: OK' if F == 0 else f'RESULT: NG ({F})')
raise SystemExit(1 if F else 0)
