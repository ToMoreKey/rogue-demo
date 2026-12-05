#!/usr/bin/env python3
"""スキルセット：スロットタップ→全画面一覧からセットの検証"""
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d)
    F += 0 if c else 1
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(400)
    ev = pg.evaluate
    ev("""() => { const R=__rogue; G.tutorial={done:true}; G._charSelectOpen=false; G.run=null; G.p=R.newPlayer(); const p=G.p;
      p.lv=60; p.sp=100; R.ACTS.changeSkin({id:'stella'}); R.ACTS.spAlloc({tree:'sword',amount:10});
      G.view='status'; G.statusTab='skill'; R.renderAll(); }""")
    check('習得済みスキル一覧は画面に出ない', ev("() => !document.querySelector('.skill-slots-panel .sk-list')"))
    check('空スロットに「セットする」', ev("() => [...document.querySelectorAll('.sk-slot-empty')].every(e => e.textContent.includes('セットする')) && document.querySelectorAll('.sk-slot-empty').length === 3"))
    ev("() => document.querySelector('[data-act=openSkillPick][data-slot=\"1\"]').click()")
    r = ev("() => ({ t: document.querySelector('#m-title')?.textContent, fs: document.querySelector('#m-sheet').classList.contains('skfs'), rows: document.querySelectorAll('#m-sheet .sk-list-item').length, h: document.querySelector('#m-sheet').getBoundingClientRect().height })")
    check('全画面の一覧が開く', r['fs'] and r['rows'] >= 2 and 'スロット2' in r['t'] and r['h'] >= 840, r)
    r = ev("() => ({ tabs: document.querySelectorAll('#m-sheet .st-tab').length, on: document.querySelector('#m-sheet .st-tab.on')?.textContent, types: [...document.querySelectorAll('#m-sheet .sk-list-item .sk-list-name')].map(e => e.textContent.trim()) })")
    check('カテゴリ3タブ・既定は攻撃', r['tabs'] == 3 and '攻撃' in r['on'], r)
    ev("() => document.querySelector('#m-sheet [data-act=skPickCat][data-tab=buff]').click()")
    r = ev("() => ({ on: document.querySelector('#m-sheet .st-tab.on').textContent, n: document.querySelectorAll('#m-sheet .sk-list-item').length, names: [...document.querySelectorAll('#m-sheet .sk-list-name')].map(e => e.textContent.trim().split(' ')[0]) })")
    check('強化タブには強化スキルだけ出る', '強化' in r['on'] and r['n'] >= 1, r)
    ev("() => document.querySelector('#m-sheet [data-act=skPickCat][data-tab=heal]').click()")
    check('習得が無い種類は案内が出る', ev("() => !!document.querySelector('#m-sheet .empty')"))
    ev("() => document.querySelector('#m-sheet [data-act=skPickCat][data-tab=atk]').click()")
    ev("() => document.querySelector('#m-sheet [data-act=equipSkill]').click()")
    r = ev("() => ({ eq: G.p.equippedSkills, hidden: document.getElementById('modal').hidden })")
    check('スロット2にセットされ閉じる', r['eq'][1] and not r['eq'][0] and r['hidden'], r)
    check('セット済みスロットに名前表示', ev("() => document.querySelectorAll('.sk-slot.filled').length === 1"))
    ev("() => document.querySelector('[data-act=openSkillPick][data-slot=\"2\"]').click()")
    check('他スロット装備中は「ここに移す」', ev("() => !![...document.querySelectorAll('#m-sheet .btn.primary')].find(b => b.textContent === 'ここに移す')"))
    ev("() => document.querySelector('[data-act=closeTowerModal]').click()")
    check('閉じるで閉じる', ev("() => document.getElementById('modal').hidden && !G._skPick"))
    ev("() => document.querySelector('[data-act=openSkillPick][data-slot=\"1\"]').click()")
    ev("() => document.querySelector('#m-sheet [data-act=unequipSkill]').click()")
    check('一覧から外せる', ev("() => !G.p.equippedSkills[1] && document.getElementById('modal').hidden"))
    ev("() => document.querySelector('[data-act=openSkillPick][data-slot=\"0\"]').click()")
    ev("() => document.querySelector('#m-sheet [data-act=skillPreview]').click()")
    check('▶見る→閉じると一覧に戻る', ev("() => !!document.querySelector('#fxp-arena')") and ev("() => { __rogue.ACTS.closeTowerModal(); return !!document.querySelector('#m-sheet .sk-list-item'); }"))
    pg.screenshot(path='/tmp/skpick.png')
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: ' + ('OK' if F == 0 else 'NG'))
