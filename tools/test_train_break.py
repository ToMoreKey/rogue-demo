#!/usr/bin/env python3
"""鍛錬（HP+5%/ATK・DEF+10%・Lv15）と上限解放（140→180）: 購入・効果・保存・キャラ別・EXP上限"""
import os, sys, subprocess
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
out = '/tmp/claude-0/dev_train.html'
subprocess.run([sys.executable, ROOT + '/tools/build.py', out, '--variant', 'dev'], check=True, capture_output=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + out + '?notitle'); pg.wait_for_timeout(600)
    ev = pg.evaluate
    ev("() => { G.tutorial = { done: true }; const p = G.p; p.ending = true; p.lv = 100; p.tower.coins = 10000000; }")
    A = "__rogue.ACTS"
    a0, d0, h0 = ev("() => [__rogue.playerAtk(G.p), __rogue.playerDef(G.p), __rogue.maxHp(G.p)]")
    check('鍛錬の価格合計（Lv1-15）= 566,000', ev("() => __rogue.TRAIN_CFG.prices.reduce((a, b) => a + b, 0)") == 566000)
    for k in ['atk', 'def', 'hp']:
        for i in range(16): ev(f"() => {A}.buyTrain({{ id: '{k}' }})")
    check('鍛錬は各Lv15まで', ev("() => [G.p.tower.trAtk, G.p.tower.trDef, G.p.tower.trHp]") == [15, 15, 15])
    check('コイン消費 = 566,000×3', ev("() => G.p.tower.coins") == 10000000 - 566000 * 3)
    a1, d1, h1 = ev("() => [__rogue.playerAtk(G.p), __rogue.playerDef(G.p), __rogue.maxHp(G.p)]")
    check('ATK +10%', abs(a1 / a0 - 1.10) < 0.01, f'{a0}->{a1}')
    check('DEF +10%', abs(d1 / d0 - 1.10) < 0.01, f'{d0}->{d1}')
    check('HP +5%', abs(h1 / h0 - 1.05) < 0.01, f'{h0}->{h1}')
    # 上限解放
    ev("() => { G.p.lv = 139; G.p.exp = 0; }"); ev(f"() => {A}.buyLvBreak()")
    check('Lv140未満では解放できない', ev("() => G.p.tower.lvBrk || 0") == 0)
    ev("() => { G.p.lv = 140; }")
    ev("() => { G.run = null; }")
    c0 = ev("() => G.p.tower.coins")
    ev(f"() => {A}.buyLvBreak()")
    check('Lv140で解放→上限150（20,000枚）', ev("() => [G.p.tower.lvBrk, __rogue.lvCapOf(G.p)]") == [1, 150] and ev("() => G.p.tower.coins") == c0 - 20000)
    ev(f"() => {A}.buyLvBreak()")
    check('Lv150未満では次は解放できない', ev("() => G.p.tower.lvBrk") == 1)
    ev("() => { G.p.lv = 150; }")
    for i in range(5): ev("() => { G.p.lv = __rogue.lvCapOf(G.p); }"); ev(f"() => {A}.buyLvBreak()")
    check('最大180・合計240,000枚', ev("() => __rogue.lvCapOf(G.p)") == 180 and ev("() => G.p.tower.coins") == c0 - 240000)
    # EXP: 上限まで上がる
    ev("() => { G.p.lv = 179; G.p.exp = 0; G.run = { sp: 0, phase: 'pause', log: [], floor: 1 }; }")
    ev("() => __rogue.gainExp(1e9)")
    check('Lv180で止まる', ev("() => G.p.lv") == 180, str(ev("() => G.p.lv")))
    ev("() => { G.run = null; }")
    # 保存
    ev("() => { G.p.tower.trHp = 7; }"); ev("() => __rogue.save()"); ev("() => __rogue.load()")
    check('保存後も鍛錬・上限解放が残る', ev("() => [G.p.tower.trHp, G.p.tower.lvBrk, G.p.lv]") == [7, 4, 180], str(ev("() => [G.p.tower.trHp, G.p.tower.lvBrk, G.p.lv]")))
    # キャラ別
    other = ev("() => (G.p.skin === 'stella') ? 'ruby' : 'stella'")
    ev(f"() => __rogue.ACTS.changeSkin({{ id: '{other}' }})")
    check('別キャラは鍛錬・上限が別', ev("() => [G.p.tower.trHp, G.p.tower.trAtk, G.p.tower.lvBrk || 0]") == [0, 0, 0], str(ev("() => [G.p.tower.trHp, G.p.tower.trAtk, G.p.tower.lvBrk]")))
    # 追いつき補正: 上限解放ぶん（141〜180）は基準に数えない
    gap = ev("""() => { const R = __rogue, p = G.p, me = p.skin; const o = R.CHAR_SKINS.find(s => s.id !== me).id;
      p.chars = p.chars || {}; p.chars[o] = Object.assign(p.chars[o] || {}, { lv: 180 }); const keep = p.lv;
      p.lv = 140; const a = R.expCatchup(p); p.lv = 120; const b = R.expCatchup(p); p.lv = 100; const c = R.expCatchup(p); p.lv = keep; return [a, b, c]; }""")
    check('追いつき補正は140を基準（180のキャラがいても）', gap == [1, 2, 3], str(gap))
    # クリア前は買えない
    ev("() => { G.p.ending = false; G.p.tower.coins = 99999999; }"); ev(f"() => {A}.buyTrain({{ id: 'atk' }})")
    check('本編クリア前は買えない', ev("() => G.p.tower.trAtk || 0") == 0)
    ev("() => { G.p.ending = true; }"); ev("() => __rogue.ACTS.towerShop()")
    check('ページエラーなし', not errs, str(errs))
    pg.close()
print('RESULT: OK' if F == 0 else f'RESULT: NG ({F})'); sys.exit(1 if F else 0)
