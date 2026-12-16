#!/usr/bin/env python3
"""斬撃エフェクト v2（61_fx_slash2.js）: 強撃・通常攻撃（剣）の表示、片付け、連打、OFF・reduced-motion・キャラ限定"""
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html'); pg.wait_for_timeout(400); ev = pg.evaluate
    ev("() => { G.tutorial={done:true}; G._charSelectOpen=false; G.p.skin='stella'; G.p.lv=30; G.p.hp=__rogue.maxHp(G.p); __rogue.startRun('A','novice'); G.view='dungeon'; __rogue.renderAll(); G.opts.fx=true; G._forceReducedMotion=false; }")
    for _ in range(3): ev("() => __rogue.tick()")
    ev("() => { G.run.introUntil=Date.now()+600000; G.run.enemy.hp=G.run.enemy.maxHp=999999; __rogue.renderAll(); }")
    n = "() => document.getElementById('fx-layer').children.length"
    ev("() => __rogue.playSkillFx('strike',1)"); pg.wait_for_timeout(60)
    check('強撃: キャンバス・斬撃・閃光・衝撃の輪の4要素', ev(n) == 4 and ev("() => !!document.querySelector('#fx-layer canvas.fx2-canvas')"), ev(n))
    pg.wait_for_timeout(250)
    check('強撃: 当たった瞬間に敵が光って揺れる', ev("() => { const c=document.getElementById('f-enemy').classList; return c.contains('fx-hit-white') && c.contains('fx-shake-big'); }"))
    pg.wait_for_timeout(500)
    check('強撃: 終わったら片付く', ev(n) == 0, ev(n))
    for _ in range(6): ev("() => __rogue.playSkillFx('strike',1)")
    check('連打しても溜まらない', ev(n) <= 4, ev(n))
    pg.wait_for_timeout(700)
    ev("() => __rogue.playAttackFx()"); pg.wait_for_timeout(40)
    check('通常攻撃（ステラ）: 3要素（輪なし）', ev(n) == 3, ev(n))
    pg.wait_for_timeout(450); check('通常攻撃: 終わったら片付く', ev(n) == 0, ev(n))
    for ch in ['ruby','silia','chloe','dain','rio']:
        ev(f"() => {{ G.p.skin='{ch}'; __rogue.playAttackFx(); }}"); pg.wait_for_timeout(120)
        c = ev(n)
        check(f'通常攻撃（{ch}）: 出る・12要素以内', 1 <= c <= 12, c)
        if ch == 'dain':
            check('通常攻撃（鎚）: 当たると大きく揺れる', ev("() => document.getElementById('f-enemy').classList.contains('fx-shake-big')"))
        pg.wait_for_timeout(700)
        check(f'通常攻撃（{ch}）: 終わったら片付く', ev(n) == 0, ev(n))
    ev("() => { G.p.skin='chloe'; __rogue.playAttackFx(); __rogue.clearSkillFxLayer(); }")
    check('通常攻撃（短剣）: clearSkillFxLayer で消える', ev(n) == 0, ev(n))
    ev("() => { G.p.skin='ruby'; for(let i=0;i<6;i++) __rogue.playAttackFx(); }")
    check('通常攻撃（杖）: 連打しても溜まらない', ev(n) <= 12, ev(n))
    pg.wait_for_timeout(700)
    ev("() => { G.p.skin='rio'; G.opts.fx=false; __rogue.playAttackFx(); G.p.skin='stella'; __rogue.playAttackFx(); }"); pg.wait_for_timeout(40)
    check('演出OFFでは出さない', ev(n) == 0, ev(n))
    ev("() => { G.opts.fx=true; G._forceReducedMotion=true; __rogue.playAttackFx(); G.p.skin='dain'; __rogue.playAttackFx(); G.p.skin='stella'; __rogue.playSkillFx('strike',1); }"); pg.wait_for_timeout(40)
    check('reduced-motion では v2/v3 を使わない', ev("() => !document.querySelector('#fx-layer canvas.fx2-canvas') && !document.querySelector('#fx-layer .fx3-full')"))
    ev("() => { G._forceReducedMotion=false; G.opts.speed=4; window.__r = __rogue.fx2Play({ layer: document.getElementById('fx-layer'), fe: document.getElementById('f-enemy'), speed: 4 }, 'strike'); }")
    check('速度4xで短くなる（最短150ms）', ev("() => window.__r.totalMs") == 150, ev("() => window.__r"))
    ev("() => { G.opts.speed=1; __rogue.clearSkillFxLayer(); }")
    check('clearSkillFxLayer で即座に消える', ev(n) == 0, ev(n))
    check('エラーなし', not errs, errs)
    b.close()
print('RESULT: OK' if F == 0 else f'RESULT: NG ({F})')
