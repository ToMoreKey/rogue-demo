#!/usr/bin/env python3
"""構え系バフ（gen）は同時に1つだけ: 効果中は別の構え系を使わない／重ねがけは自分のみ／装備時の警告"""
import os, sys, subprocess
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
out = '/tmp/claude-0/dev_genx.html'
subprocess.run([sys.executable, ROOT + '/tools/build.py', out, '--variant', 'dev'], check=True, capture_output=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + out + '?notitle'); pg.wait_for_timeout(600)
    ev = lambda js: pg.evaluate(js)
    ev("() => { G.tutorial = { done: true }; }")
    ev("() => { const p = G.p; p.skills.shadowStep = 1; p.skills.stackStance = 1; p.skills.mightStance = 1; p.mp = 9999; }")
    ev("() => { G.p.equippedSkills.splice(0, 3, 'shadowStep', 'stackStance', null); }")
    ev("() => { G.run = { skillCt: {}, gen: null }; }")
    R = "__rogue"
    check('効果なしなら使える', ev("() => __rogue.canUse('shadowStep') && __rogue.canUse('stackStance')"))
    ev("() => { G.run.gen = { turns: 3, defMult: 2, nm: '影走り' }; }")
    check('構え系の効果中は別の構え系が使えない', ev("() => !__rogue.canUse('stackStance')"))
    check('効果中は自分自身（重ねなし）も使えない', ev("() => !__rogue.canUse('shadowStep')"))
    ev("() => { G.run.gen = { turns: 3, atkMult: 1.25, recast: { per: .25, max: 4 }, nm: '重ね構え' }; }")
    check('重ねがけ型は自分だけ撃ち直せる', ev("() => __rogue.canUse('stackStance') && !__rogue.canUse('shadowStep')"))
    ev("() => { G.run.gen = null; }")
    check('切れたらまた使える', ev("() => __rogue.canUse('shadowStep')"))
    check('2つ装備で競合の名前が出る', ev("() => __rogue.genConflictNames(G.p).length") == 2)
    ev("() => { G.p.equippedSkills.splice(0, 3, 'shadowStep', null, null); }")
    check('1つなら競合なし', ev("() => __rogue.genConflictNames(G.p).length") == 0)
    ev("() => { G.p.equippedSkills.splice(0, 3, 'shadowStep', 'stackStance', null); }")
    check('スキル画面に警告が出る', '同時に使えません' in ev("() => __rogue.renderSkillSlots(G.p)"))
    ev("() => { G.p.equippedSkills.splice(0, 3, 'shadowStep', null, null); G._skPick = { slot: 2, cat: 'buff' }; }")
    h = ev("() => __rogue.skillPickHtml()")
    check('選択画面: 競合する構え系に警告', '「影走り」と同時に使えません' in h)
    ev("() => { G.p.equippedSkills.splice(0, 3, 'shadowStep', null, null); G._skPick = { slot: 0, cat: 'buff' }; }")
    check('選択画面: 入れ替え対象は警告しない', '同時に使えません' not in ev("() => __rogue.skillPickHtml()"))
    check('JSエラーなし', not errs, str(errs))
    b.close()
print('ALL PASS' if F == 0 else f'{F} FAIL'); sys.exit(1 if F else 0)
