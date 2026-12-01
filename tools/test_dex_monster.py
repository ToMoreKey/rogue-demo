#!/usr/bin/env python3
"""モンスター図鑑: 説明文94種、発見済みのみ詳細が開く、モーション再生、戻ると敵タブ"""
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
    r = pg.evaluate("() => { const R = window.__rogue, D = R.MONSTER_DESC, ids = Object.keys(R.ENEMY_IMG || {}); return { n: Object.keys(D).length, missing: ids.filter(i => !D[i]), uniq: new Set(Object.values(D)).size }; }")
    check('説明文94種・欠けなし・重複なし', r['n'] == 94 and not r['missing'] and r['uniq'] == 94, r)
    pg.evaluate("() => { const R = window.__rogue; G.tutorial = { done: true }; const p = G.p; p.dex.enemies = p.dex.enemies || {}; delete p.dex.enemies.a_boss; R.ACTS.openDex(); R.ACTS.dexTab({ tab: 'enemies' }); }")
    pg.wait_for_timeout(300)
    ids = pg.evaluate("() => { const g = document.querySelector('.dex-card'); return null }")
    pg.evaluate("() => { const R = window.__rogue; const p = G.p; const id = Object.keys(R.MONSTER_DESC)[0]; p.dex.enemies[id] = Object.assign({ seen: true, kills: 3 }, p.dex.enemies[id]); R.ACTS.dexTab({ tab: 'enemies' }); G._tid = id; }")
    pg.wait_for_timeout(200)
    tid = pg.evaluate("() => G._tid")
    card = pg.locator(f'.dex-card[data-act="dexEnemy"][data-id="{tid}"]')
    check('発見済みの敵カードはタップ可能', card.count() == 1)
    check('未発見カードはタップ不可（dexEnemyなし）', pg.locator('.dex-card:not([data-act])').count() >= 1)
    card.click(); pg.wait_for_timeout(200)
    t = pg.inner_text('#m-sheet')
    desc = pg.evaluate("(i) => window.__rogue.MONSTER_DESC[i]", tid)
    check('詳細に説明文が出る', desc[:12] in t, t[:100])
    pg.click('[data-m="atk"]'); pg.wait_for_timeout(100)
    check('攻撃モーションでクラスが付く', 'm-atk' in pg.get_attribute('#ei-spr', 'class'))
    pg.click('[data-m="dead"]'); pg.wait_for_timeout(100)
    check('撃破モーションでクラスが付く', 'm-dead' in pg.get_attribute('#ei-spr', 'class'))
    pg.click('[data-act="enemyInfoClose"]'); pg.wait_for_timeout(200)
    check('戻ると敵図鑑に戻る', pg.evaluate("() => G.dexTab") == 'enemies' and pg.locator('.dex-card').count() > 0)
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: OK' if F == 0 else f'RESULT: NG ({F})')
raise SystemExit(1 if F else 0)
