#!/usr/bin/env python3
"""装備リロール: 品質リロール（確定即反映・2回押し確認・武器防具のみ）／特性リロール（防具にも拡張・アクセ対象外）"""
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + ROOT + '/index.html?notitle'
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(600)
    pg.evaluate("() => { G.tutorial = { done: true }; G.view = 'town'; document.getElementById('tut-overlay').style.display = 'none'; }")
    # 費用
    r = pg.evaluate("""() => { const R = __rogue, p = G.p; const mk = (slot, star, rarity) => ({ id: 9000 + star, slot, star, rarity, roll: 0.66 });
      return [R.rerollQualityCost(mk('weapon', 9, 3)), R.reforgeCost(mk('weapon', 9, 3)), R.rerollQualityCost(mk('armor', 1, 0))]; }""")
    check('費用: ★9レジェンド品質35721 / 特性64297、★1コモン品質は下限50', r == [35721, 64297, 50], r)
    # 品質リロール（武器・防具）
    for slot in ('weapon', 'armor'):
        r = pg.evaluate("""(slot) => { const R = __rogue, p = G.p; p.gold = 100000; const it = R.G.p[slot]; it.roll = 0.5; const id = it.id, cost = R.rerollQualityCost(it);
          R.smithRerollQuality(id); return [p.gold === 100000 - cost, it.roll >= 0.5 && it.roll <= 1, it.roll]; }""", slot)
        check(f'品質リロール {slot}: 費用が引かれ、品質が 0.50〜1.00 になる', r[0] and r[1], r)
    # 結果がそのまま反映される（rngを固定して下がるケース）
    r = pg.evaluate("""() => { const R = __rogue, p = G.p; p.gold = 100000; const it = p.weapon; it.roll = 0.95; R.setRng(() => 0); R.smithRerollQuality(it.id); const v = it.roll; R.setRng(null); return v; }""")
    check('結果はそのまま反映（0.95 → 0.50 に下がる）', r == 0.5, r)
    # 所持金不足
    r = pg.evaluate("""() => { const R = __rogue, p = G.p; const it = p.weapon; it.roll = 0.7; p.gold = 0; R.smithRerollQuality(it.id); return [p.gold, it.roll]; }""")
    check('所持金が足りないと振り直せない', r == [0, 0.7], r)
    # アクセは対象外
    r = pg.evaluate("""() => { const R = __rogue, p = G.p; p.gold = 999999; const it = R.mkItem ? null : null; const acc = { id: 9100, slot: 'acc', kind: 'hp', star: 3, rarity: 1, roll: 0.6, props: [] }; p.bag.push(acc);
      const g0 = p.gold; R.smithRerollQuality(9100); R.smithReforge(9100); return [p.gold === g0, acc.roll === 0.6, acc.props.length]; }""")
    check('アクセサリーは品質・特性とも振り直せない', r == [True, True, 0], r)
    # 特性リロール: 通常の防具（50%）
    r = pg.evaluate("""() => { const R = __rogue, p = G.p; p.gold = 999999; const it = p.armor; it.rarity = 1; it.star = 3; it.prop = null; it.props = [];
      R.setRng(() => 0.1); R.smithReforge(it.id); const a = [it.prop, it.props.length];
      R.setRng(() => 0.9); R.smithReforge(it.id); const b = [it.prop, it.props.length]; R.setRng(null); return [a, b, !!R.ARMOR_PROPS]; }""")
    ok = r[0][0] is not None and r[0][1] == 1 and r[1][0] is None and r[1][1] == 0
    check('通常の防具の特性リロール: 低い乱数で特性が付き、高い乱数で付かない（50%）', ok, r)
    # UI: 鍛冶屋にボタン、アクセには出ない、2回押し確認
    pg.evaluate("() => { const R = __rogue; G.p.gold = 999999; G.view = 'town'; G.townView = 'smith'; G.p.weapon.roll = 0.6; R.renderAll(); }")
    pg.wait_for_timeout(300)
    n_q = pg.locator('[data-act=smithRerollQuality]').count(); n_t = pg.locator('[data-act=smithReforge]').count()
    check('鍛冶屋の武器・防具カードにボタンが出る', n_q >= 2 and n_t >= 2, [n_q, n_t])
    pg.evaluate("() => { const p = G.p; p.gold = 999999; }")
    g0 = pg.evaluate("() => G.p.gold"); wid = pg.evaluate("() => G.p.weapon.id")
    pg.click(f'[data-act=smithRerollQuality][data-id="{wid}"]'); pg.wait_for_timeout(200)
    check('1回目は確認表示だけで実行されない', pg.evaluate("() => G.p.gold") == g0 and '品質' in pg.inner_text(f'[data-act=smithRerollQuality][data-id="{wid}"]') and 'もう一度' in pg.inner_text(f'[data-act=smithRerollQuality][data-id="{wid}"]'))
    pg.click(f'[data-act=smithRerollQuality][data-id="{wid}"]'); pg.wait_for_timeout(200)
    check('2回目で実行され、ゴールドが減る', pg.evaluate("() => G.p.gold") < g0)
    check('ページエラーなし', not errs, errs)
print('RESULT: OK' if F == 0 else f'RESULT: FAIL({F})')
