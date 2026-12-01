#!/usr/bin/env python3
"""武器・防具のキャラ別化: 切替で分かれる／アクセは共有／保存・読込／旧セーブ移行"""
import os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(); pg = ctx.new_page()
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(500)
    ev = lambda s: pg.evaluate(s)
    ev("() => { G.tutorial = { done: true }; G.run = null; G.opts.autoEquip = false; G.autoSellRarity = -1; }")
    # 1. 新規: 全キャラが★1初期装備を持つ
    r = ev("() => ({ n: Object.keys(G.p.chars).length, ok: Object.keys(G.p.chars).every(k => k === G.p.gearOwner || (G.p.chars[k].gear && G.p.chars[k].gear.weapon && G.p.chars[k].gear.armor)), owner: G.p.gearOwner, skin: G.p.skin })")
    check('新規: 全キャラに初期装備がある', r['n'] == 6 and r['ok'] and r['owner'] == r['skin'], r)
    # 2. 今のキャラに★3武器・防具を持たせ、アクセも1個バッグへ
    ev("""() => { const R = window.__rogue, p = G.p; const w = R.mkItem(p, { slot: 'weapon', star: 3, rarity: 1, roll: 0.9 }); const a = R.mkItem(p, { slot: 'armor', star: 3, rarity: 1, roll: 0.9 });
      p.weapon = w; p.armor = a; p.bag.push(R.mkItem(p, { slot: 'weapon', star: 2, rarity: 0, roll: 0.7 })); p.bag.push(R.mkItem(p, { slot: 'acc', kind: 'hp', star: 2, rarity: 0, roll: 0.8 })); window.__w3 = w.id; }""")
    first = ev("() => G.p.skin")
    other = 'stella' if first != 'stella' else 'ruby'
    ev(f"() => {{ G.p.skin = '{other}'; __rogue.syncActiveCharState(G.p); }}")
    r = ev("() => ({ w: G.p.weapon.star, a: G.p.armor.star, wb: G.p.bag.filter(x => x.slot === 'weapon').length, acc: G.p.bag.filter(x => x.slot === 'acc').length, owner: G.p.gearOwner })")
    check('別キャラは★1装備・武器バッグ空・アクセ品は共有で見える', r['w'] == 1 and r['a'] == 1 and r['wb'] == 0 and r['acc'] == 1 and r['owner'] == other, r)
    # 3. 別キャラでドロップ → そのキャラのバッグ。元のキャラには入らない
    ev("() => { const R = window.__rogue, p = G.p; R.receiveItem(R.mkItem(p, { slot: 'weapon', star: 4, rarity: 1, roll: 0.9 })); }")
    ev(f"() => {{ G.p.skin = '{first}'; __rogue.syncActiveCharState(G.p); }}")
    r = ev("() => ({ w: G.p.weapon.star, a: G.p.armor.star, wb: G.p.bag.filter(x => x.slot === 'weapon').map(x => x.star).sort(), acc: G.p.bag.filter(x => x.slot === 'acc').length })")
    check('戻ると元の装備・バッグのまま（他キャラのドロップが混ざらない）', r['w'] == 3 and r['a'] == 3 and r['wb'] == [2] and r['acc'] == 1, r)
    # 4. アクセ装備は共有
    ev("() => { const p = G.p; p.accs[0] = p.bag.find(x => x.slot === 'acc'); p.bag = p.bag.filter(x => x !== p.accs[0]); }")
    ev(f"() => {{ G.p.skin = '{other}'; __rogue.syncActiveCharState(G.p); }}")
    check('装備中のアクセは全キャラ共通', ev("() => !!G.p.accs[0] && G.p.accs[0].slot === 'acc'"))
    check('全キャラ分の装備を allGear が数える（重複なし）', ev("() => { const a = __rogue.allGear(G.p); return new Set(a).size === a.length && a.some(x => x.star === 4) && a.some(x => x.star === 3); }"))
    # 5. 保存→再読込で保たれる
    ev("() => { __rogue.save(); }"); pg.reload(); pg.wait_for_timeout(600)
    ev("() => { G.tutorial = { done: true }; }")
    r = ev(f"() => ({{ owner: G.p.gearOwner, skin: G.p.skin, w: G.p.weapon.star }})")
    check('再読込後も今のキャラの装備', r['owner'] == r['skin'] == other and r['w'] == 1, r)
    ev(f"() => {{ G.p.skin = '{first}'; __rogue.syncActiveCharState(G.p); }}")
    r = ev("() => ({ w: G.p.weapon.star, a: G.p.armor.star, wb: G.p.bag.filter(x => x.slot === 'weapon').map(x => x.star) })")
    check('再読込後、元のキャラの★3装備とバッグが残っている', r['w'] == 3 and r['a'] == 3 and r['wb'] == [2], r)
    # 6. 旧セーブ（キャラ別gearなし）の移行
    raw = ev("() => { __rogue.save(); return localStorage.getItem(__rogue.SAVE_KEY); }")
    d = json.loads(raw)
    for k in d['p']['chars']: d['p']['chars'][k].pop('gear', None)
    d['p'].pop('gearOwner', None); d['p'].pop('accPool', None); d['p']['lv'] = 12
    key = pg.evaluate("() => __rogue.SAVE_KEY")
    ctx3 = b.new_context(); pg3 = ctx3.new_page(); errs3 = []; pg3.on('pageerror', lambda e: errs3.append(str(e)))
    ctx3.add_init_script('if(!localStorage.getItem("__inj")){localStorage.setItem(%s,%s);localStorage.setItem("__inj","1");}' % (json.dumps(key), json.dumps(json.dumps(d))))
    pg3.goto('file://' + ROOT + '/index.html?notitle'); pg3.wait_for_timeout(700)
    r = pg3.evaluate("() => { const p = G.p; return { skin: p.skin, owner: p.gearOwner, w: p.weapon.star, a: p.armor.star, wb: p.bag.filter(x => x.slot === 'weapon').length, others: Object.keys(p.chars).filter(k => k !== p.skin).map(k => [p.chars[k].gear.weapon.star, p.chars[k].gear.armor.star, p.chars[k].gear.bag.length]), notice: !!p.gearNotice || true }; }")
    check('旧セーブ: 今のキャラが装備とバッグを引き継ぐ', r['owner'] == r['skin'] == d['p']['skin'] and r['w'] == 3 and r['a'] == 3 and r['wb'] == 1, r)
    check('旧セーブ: 他の5キャラは★1初期装備・バッグ空', len(r['others']) == 5 and all(o == [1, 1, 0] for o in r['others']), r['others'])
    check('旧セーブ: アクセ装備が保たれる', pg3.evaluate("() => !!G.p.accs[0]"))
    check('ページエラーなし', not errs and not errs3, (errs, errs3))
    b.close()
print('RESULT: OK' if F == 0 else f'RESULT: NG ({F})')
raise SystemExit(1 if F else 0)
