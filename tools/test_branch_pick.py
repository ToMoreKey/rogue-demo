#!/usr/bin/env python3
"""分岐スキル選択モーダル（案C）の検証"""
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
      p.lv=60; p.sp=100; p.gold=999999; R.ACTS.changeSkin({id:'chloe'}); R.ACTS.spAlloc({tree:'sword',amount:15});
      G.view='status'; G.statusTab='skill'; G._ngTab='all'; G._ngOpen=true; R.renderAll(); }""")
    check('分岐ボタン(ready)が出る', ev("() => !!document.querySelector('.ng-fork.ready')"))
    ev("() => document.querySelector('.ng-fork.ready').click()")
    r = ev("""() => ({ t: document.querySelector('#m-title')?.textContent, dots: document.querySelectorAll('.br-dot').length,
      sk: document.querySelectorAll('.br-sk').length, go: !!document.querySelector('[data-act=brGo]'), note: document.querySelector('.br-note').textContent })""")
    check('タイトルと6ドット・3スキル・決定ボタン', r['t'] == 'あなたの選ぶ道を選択してください' and r['dots'] == 6 and r['sk'] == 3 and r['go'], r)
    check('リセットはゴールド消費と表示', 'リセット（ゴールド消費）' in r['note'], r)
    n0 = ev("() => document.querySelector('.br-nm').textContent")
    ev("() => __rogue.ACTS.brMove({d:1})")
    n1 = ev("() => document.querySelector('.br-nm').textContent")
    ev("() => __rogue.ACTS.brMove({d:-1})")
    check('矢印で切替・戻れる', n0 != n1 and ev("() => document.querySelector('.br-nm').textContent") == n0)
    ev("() => __rogue.ACTS.brSel({i:3})")
    check('ドットで選択', ev("() => document.querySelector('.br-dot.on') === document.querySelectorAll('.br-dot')[3]"))
    sp0 = ev("() => G.p.sp")
    ev("() => document.querySelector('[data-act=brGo]').click()")
    r = ev("""() => { const p=G.p; const rt=__rogue.getCharTrees('chloe').filter(t=>t.route&&p.skillPts[t.id]>0); return { n: rt.length, pts: rt[0]&&p.skillPts[rt[0].id], sp: p.sp, hidden: document.getElementById('modal').hidden }; }""")
    check('先頭スキルまで習得しSPが減る', r['n'] == 1 and r['pts'] == 5 and sp0 - r['sp'] == 5 and r['hidden'], r)
    ev("() => document.querySelector('[data-act=ngBranch]').click()")
    r = ev("() => ({ dis: [...document.querySelectorAll('#m-sheet .act .btn.primary')].map(b => [b.disabled, b.textContent]), mine: document.querySelectorAll('.br-dot.mine').length })")
    check('選択後は見るだけ（選択中の道・mine 1つ）', r['mine'] == 1 and r['dis'][0][0] and '選択中' in r['dis'][0][1], r)
    ev("() => __rogue.ACTS.brMove({d:1})")
    check('他の道は選べない表示', ev("() => document.querySelector('#m-sheet .act .btn.primary').textContent") == 'この道は選べません')
    ev("() => document.querySelector('.br-pv').click()")
    check('スキル試し見が開く', ev("() => !!document.querySelector('#fxp-arena')"))
    ev("() => __rogue.ACTS.closeTowerModal()")
    check('試し見を閉じると分岐画面に戻る', ev("() => !!document.querySelector('#br-car')"))
    ev("() => __rogue.ACTS.closeTowerModal()")
    check('閉じられる', ev("() => document.getElementById('modal').hidden && !G._brPick"))
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: ' + ('OK' if F == 0 else 'NG'))
