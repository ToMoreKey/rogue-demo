#!/usr/bin/env python3
"""塔の交換所: 補給パック・祝福の予約・護符・追加称号（コインはキャラ別）と、戦闘中のバフ残りターン表示"""
import os, sys, subprocess
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
out = '/tmp/claude-0/dev_tshop.html'
subprocess.run([sys.executable, ROOT + '/tools/build.py', out, '--variant', 'dev'], check=True, capture_output=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + out + '?notitle'); pg.wait_for_timeout(600)
    ev = lambda js: pg.evaluate(js)
    ev("() => { G.tutorial = { done: true }; const p = G.p; p.ending = true; p.tower.coins = 20000; p.tower.packs = 0; p.tower.book = 0; p.tower.amDef = 0; p.tower.amAtk = 0; }")
    # 補給パック
    for i in range(4): ev("() => __rogue.ACTS.buyTowerPrep({ id: 'pack' })")
    check('補給パックは3個まで（100枚×3）', ev("() => G.p.tower.packs") == 3 and ev("() => G.p.tower.coins") == 20000 - 300)
    ev("() => __rogue.ACTS.buyTowerPrep({ id: 'book' })"); ev("() => __rogue.ACTS.buyTowerPrep({ id: 'book' })")
    check('祝福の予約は1個まで（250枚）', ev("() => G.p.tower.book") == 1 and ev("() => G.p.tower.coins") == 20000 - 300 - 250)
    # 護符（Lv1〜5・合計6500）
    c0 = ev("() => G.p.tower.coins")
    for i in range(7): ev("() => __rogue.ACTS.buyTowerAmulet({ id: 'def' })")
    check('守りの護符はLv5まで・合計6,500枚', ev("() => G.p.tower.amDef") == 5 and ev("() => G.p.tower.coins") == c0 - 6500, str(ev("() => [G.p.tower.amDef, G.p.tower.coins]")))
    ev("() => __rogue.ACTS.buyTowerAmulet({ id: 'atk' })"); ev("() => __rogue.ACTS.buyTowerAmulet({ id: 'atk' })")
    check('力の護符Lv2（400+700）', ev("() => G.p.tower.amAtk") == 2)
    r = ev("() => { const e = __rogue.towerEff({ floor: 1, tower: { blessings: [] } }); return [e.takenMult, e.dmgMult]; }")
    check('護符の効果: 被ダメ×0.90・与ダメ×1.06', abs(r[0] - 0.90) < 1e-9 and abs(r[1] - 1.06) < 1e-9, str(r))
    # コイン不足
    ev("() => { G.p.tower.coins = 50; G.p.tower.packs = 0; }"); ev("() => __rogue.ACTS.buyTowerPrep({ id: 'pack' })")
    check('コイン不足では買えない', ev("() => G.p.tower.packs") == 0 and ev("() => G.p.tower.coins") == 50)
    # 保存の往復（護符・ストック）
    ev("() => { G.p.tower.coins = 5000; G.p.tower.packs = 2; G.p.tower.book = 1; }"); ev("() => __rogue.save()"); ev("() => __rogue.load()")
    check('保存後も護符・ストックが残る', ev("() => [G.p.tower.amDef, G.p.tower.amAtk, G.p.tower.packs, G.p.tower.book]") == [5, 2, 2, 1], str(ev("() => [G.p.tower.amDef, G.p.tower.amAtk, G.p.tower.packs, G.p.tower.book]")))
    # キャラ別（切り替えると別の持ち分）
    other = ev("() => (G.p.skin === 'stella') ? 'ruby' : 'stella'")
    ev(f"() => __rogue.ACTS.changeSkin({{ id: '{other}' }})")
    check('別キャラは護符・ストック・コインが別', ev("() => [G.p.tower.amDef, G.p.tower.amAtk, G.p.tower.packs, G.p.tower.book]") == [0, 0, 0, 0], str(ev("() => [G.p.tower.amDef, G.p.tower.packs, G.p.tower.coins]")))
    ev("() => { const p = G.p; p.tower.coins = 0; }")
    ev(f"() => __rogue.ACTS.changeSkin({{ id: '{ev('() => (G.p.skin === \"stella\") ? \"ruby\" : \"stella\"')}' }})")
    check('戻すと元の持ち分が残る', ev("() => [G.p.tower.amDef, G.p.tower.amAtk, G.p.tower.packs, G.p.tower.book, G.p.tower.coins]") == [5, 2, 2, 1, 5000], str(ev("() => [G.p.tower.amDef, G.p.tower.amAtk, G.p.tower.packs, G.p.tower.book, G.p.tower.coins]")))
    # 塔の開始で使う
    ev("() => { G.run = null; G.view = 'town'; __rogue.startTowerRun(); }")
    r = ev("() => ({ hp: G.run.tower.supply.hp, mp: G.run.tower.supply.mp, packs: G.p.tower.packs, book: G.p.tower.book, ph: G.run.phase, ch: (G.run.tower.pendingChoice || []).length })")
    check('開始で補給パック2個＝生命+16・魔力+8', r['hp'] == 16 and r['mp'] == 8 and r['packs'] == 0, str(r))
    check('祝福の予約＝開始時に3択', r['book'] == 0 and r['ph'] == 'bless' and r['ch'] == 3, str(r))
    ev("() => { __rogue.pickBlessing(G.run.tower.pendingChoice[0].id); }")
    check('選ぶと祝福が1つ入って進行できる', ev("() => G.run.tower.blessings.length") == 1 and ev("() => G.run.phase") == 'next')
    # 追加称号
    check('追加称号が定義されている', ev("() => ['t_f160', 't_f180', 't_c7', 't_c8', 't_c9'].every(i => __rogue.TOWER_TITLES.some(t => t.id === i))"))
    ev("() => { G.run = null; G.view = 'town'; G.p.tower.best = 180; G.p.tower.titles = []; G.p.tower.coins = 3500; }")
    ev("() => __rogue.ACTS.buyTowerTitle({ id: 't_c7' })")
    check('称号 t_c7 を3,500枚で買える', ev("() => G.p.tower.titles.includes('t_c7') && G.p.tower.coins === 0"))
    # 戦闘中のバフ表示
    ev("() => { G.run = null; G.view = 'town'; __rogue.startTowerRun(); G.run.guard = 3; G.run.warGod = 5; G.run.gen = { turns: 4, nm: 'テスト構え', atkMult: 1.5 }; G.run.barrier = 2; __rogue.renderAll(); }")
    pg.wait_for_timeout(300)
    t = ev("() => document.querySelector('#buff-row').innerText")
    check('バフの名前と残りターンが出る', all(x in t.replace('\n', ' ') for x in ['鉄壁 3 ターン', '鬼神の構え 5 ターン', 'テスト構え 4 ターン', 'バリア 2 回']), t)
    ev("() => { G.run.guard = 0; G.run.warGod = 0; G.run.gen = null; G.run.barrier = 0; __rogue.renderAll(); }")
    pg.wait_for_timeout(200)
    check('バフが切れると表示も消える', '鉄壁' not in ev("() => document.querySelector('#buff-row').innerText"))
    check('JSエラーなし', not errs, str(errs))
    b.close()
print('ALL PASS' if not F else 'FAILED'); sys.exit(1 if F else 0)
