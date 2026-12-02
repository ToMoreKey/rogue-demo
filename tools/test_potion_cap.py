#!/usr/bin/env python3
"""薬の所持上限: 薬ごとに5個。購入・ドロップとも5個まで、既存の超過分は持ったまま"""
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
    r = pg.evaluate("""() => { const R = window.__rogue, p = G.p; G.tutorial = { done: true }; p.gold = 1e6; p.potions = { hp: 0, mp: 0 };
      const o = { cap: R.POTION_CAP };
      for (let i = 0; i < 9; i++) { R.buyShopItem('hp'); R.buyShopItem('mp'); }
      o.hp = p.potions.hp; o.mp = p.potions.mp; o.gold = p.gold;
      p.potions.hp = 7; const g0 = p.gold; R.buyShopItem('hp'); o.keep = p.potions.hp === 7 && p.gold === g0;
      p.potions.hp = 4; R.buyShopItem('hp'); o.to5 = p.potions.hp === 5;
      return o; }""")
    check('上限は5', r['cap'] == 5, r)
    check('購入は薬ごとに5個まで（生命・魔力それぞれ）', r['hp'] == 5 and r['mp'] == 5, r)
    check('5個を超える所持（既存データ）はそのまま持てて、追加購入はできず、お金も減らない', r['keep'] and r['to5'], r)
    pg.evaluate("() => { G.p.gold = 1e6; G.p.potions = { hp: 3, mp: 5 }; window.__rogue.ACTS.nav({ v: 'town' }); window.__rogue.ACTS.townEnter({ v: 'shop' }); }"); pg.wait_for_timeout(300)
    t = pg.inner_text('#view-town')
    check('ショップに「所持: n / 5」が出て、満タンの薬は購入ボタンが押せない', '/ 5' in t and pg.locator('[data-act="buyShop"][data-id="mp"][disabled]').count() == 1 and pg.locator('[data-act="buyShop"][data-id="hp"][disabled]').count() == 0, t[:200])
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: OK' if F == 0 else f'RESULT: NG ({F})')
raise SystemExit(1 if F else 0)
