#!/usr/bin/env python3
"""全スキルの新エフェクト（61_fx_all.js）: 全スキルが新しい演出で出る・要素数と粒の上限・片付け・連打・敵の反応・OFF/減らす設定"""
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
    ids = ev("() => Object.keys(__rogue.FX_ALL_MAP)")
    allsk = ev("() => Object.keys(__rogue.SK).filter(k => ['atk','heal','buff'].includes(__rogue.SK[k].type))")
    check('攻撃・回復・強化のスキルすべてに割り当てがある（強撃は別演出）', sorted(set(allsk) - set(ids)) == ['strike'], sorted(set(allsk) - set(ids)))
    bad = []; mx = 0
    for sid in ids:
        ev(f"() => __rogue.playSkillFx('{sid}', (__rogue.SK['{sid}'].hits||1))"); pg.wait_for_timeout(90)
        r = ev("() => { const l=document.getElementById('fx-layer'); return { c: l.children.length, sig: l.dataset.sig, dur: parseInt(l.style.getPropertyValue('--fx-dur'))||0 }; }")
        mx = max(mx, r['c'])
        if not (1 <= r['c'] <= 10 and (r['sig'] or '').startswith('v3:') and 150 <= r['dur'] <= 1200): bad.append((sid, r))
    check(f'全{len(ids)}スキル: 新演出で出る・要素10個以内・長さ150〜1200ms', not bad, bad[:8])
    pg.wait_for_timeout(1300)
    check('最後の演出が終わったら片付く', ev(n) == 0, ev(n))
    ev("() => __rogue.playSkillFx('thousandCuts', 8)"); pg.wait_for_timeout(450)
    check('多段攻撃: 敵が光る', ev("() => document.getElementById('f-enemy').classList.contains('fx-hit-white')"))
    ev("() => __rogue.playSkillFx('giantCrush', 1)"); pg.wait_for_timeout(700)
    check('鎚の大技: 大きく揺れる', ev("() => document.getElementById('f-enemy').classList.contains('fx-shake-big')"))
    pg.wait_for_timeout(700)
    ev("() => __rogue.playSkillFx('ultima', 1)"); pg.wait_for_timeout(60)
    check('大技は大技の型（アルテマ＝闇の収束）', ev("() => document.getElementById('fx-layer').dataset.sig") == 'v3:ult_void')
    for _ in range(30):
        ev("() => { const ks=Object.keys(__rogue.FX_ALL_MAP); __rogue.playSkillFx(ks[Math.floor(Math.random()*ks.length)], 6); }")
    check('連打しても溜まらない', ev(n) <= 10, ev(n))
    pg.wait_for_timeout(1400)
    check('連打のあとも片付く', ev(n) == 0, ev(n))
    ev("() => { G.p.skin='ruby'; __rogue.playSkillFx('meteor',1); __rogue.clearSkillFxLayer(); }")
    check('clearSkillFxLayer で即座に消える', ev(n) == 0, ev(n))
    ev("() => { G.opts.fx=false; __rogue.playSkillFx('meteor',1); }"); pg.wait_for_timeout(60)
    check('演出OFFでは出さない', ev(n) == 0, ev(n))
    ev("() => { G.opts.fx=true; G._forceReducedMotion=true; __rogue.playSkillFx('meteor',1); }"); pg.wait_for_timeout(60)
    check('減らす設定では新演出を使わない', not (ev("() => document.getElementById('fx-layer').dataset.sig") or '').startswith('v3:'))
    ev("() => { G._forceReducedMotion=false; G.opts.speed=4; __rogue.playSkillFx('heroAdvent',1); }"); pg.wait_for_timeout(30)
    check('速度4xで短くなる', ev("() => parseInt(document.getElementById('fx-layer').style.getPropertyValue('--fx-dur'))") <= 300)
    ev("() => { G.opts.speed=1; __rogue.clearSkillFxLayer(); }")
    # 軽量版: 入れ替え前の演出（新演出・v2斬撃・通常攻撃エフェクトを使わない）
    ev("() => { __rogue.ACTS.fxMode({ v: 'lite' }); __rogue.playSkillFx('meteor', 1); }"); pg.wait_for_timeout(60)
    r = ev("() => { const l=document.getElementById('fx-layer'); return { sig: l.dataset.sig, n: l.children.length }; }")
    check('軽量版: 旧演出で出る', r['n'] > 0 and not (r['sig'] or '').startswith('v3:'), r)
    ev("() => { __rogue.playSkillFx('strike', 1); }"); pg.wait_for_timeout(60)
    check('軽量版: 強撃もv2を使わない', ev("() => !document.querySelector('#fx-layer canvas')"))
    ev("() => { __rogue.clearSkillFxLayer(); G.p.skin='stella'; __rogue.playAttackFx(); }"); pg.wait_for_timeout(60)
    check('軽量版: 通常攻撃エフェクトは出さない', ev(n) == 0, ev(n))
    ev("() => { __rogue.save(); G.opts.fxLite=false; __rogue.load(); }")
    check('軽量版: セーブに残る', ev("() => __rogue.fxModeOf()") == 'lite')
    ev("() => { __rogue.ACTS.nav({ v: 'status' }); __rogue.ACTS.statusTab({ tab: 'data' }); }")
    check('設定画面: 3つのボタンで軽量版が選ばれている', ev("() => Array.from(document.querySelectorAll('[data-act=fxMode]')).map(b => b.innerText + (b.classList.contains('on') ? '*' : '')).join(',')") == 'なし,軽量版*,通常版')
    ev("() => __rogue.ACTS.fxMode({ v: 'off' })")
    check('なし: 演出OFF', ev("() => __rogue.fxModeOf()") == 'off' and ev("() => G.opts.fx") is False)
    ev("() => __rogue.ACTS.fxMode({ v: 'full' })")
    check('通常版に戻せる', ev("() => __rogue.fxModeOf()") == 'full' and ev("() => G.opts.fxLite") is None)
    check('エラーなし', not errs, errs[:3])
    b.close()
print('RESULT: OK' if F == 0 else f'RESULT: NG ({F})')
