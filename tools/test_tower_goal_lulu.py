#!/usr/bin/env python3
"""塔：次の目標の表示、150F称号・150F/200F実績コイン、節目ボス初撃破のルルのひと言（初回のみ）"""
import os, sys, subprocess
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
out = '/tmp/claude-0/dev_tgl.html'
subprocess.run([sys.executable, ROOT + '/tools/build.py', out, '--variant', 'dev'], check=True, capture_output=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + out + '?notitle'); pg.wait_for_timeout(600)
    ev = lambda js: pg.evaluate(js)
    ev("() => { G.tutorial = { done: true }; }")
    g = lambda best: ev(f"() => __rogue.towerNextGoal({best})")
    check('0F→10F', g(0)['floor'] == 10 and g(0)['label'] == '次の目標')
    check('100F→150F 称号+コイン', g(100)['floor'] == 150 and '雲を裂く者' in g(100)['reward'] and '150枚' in g(100)['reward'], str(g(100)))
    check('150F→160F 称号', g(150)['floor'] == 160 and '雲海を渡る者' in g(150)['reward'], str(g(150)))
    check('160F→180F 称号', g(160)['floor'] == 180 and '天蓋の深層の住人' in g(160)['reward'], str(g(160)))
    check('180F→200F 称号+コイン', g(180)['floor'] == 200 and '天蓋の果てを見た者' in g(180)['reward'] and '250枚' in g(180)['reward'], str(g(180)))
    check('200F以降は50F刻みの次の節目', g(200) == {'floor': 250, 'label': '次の節目', 'reward': ''} or (g(200)['floor'] == 250 and g(200)['label'] == '次の節目'), str(g(200)))
    check('172F→180F／181F→200F', g(172)['floor'] == 180 and g(181)['floor'] == 200)
    check('225F→250F', g(225)['floor'] == 250 and g(250)['floor'] == 300)
    # 称号・実績
    ev("() => { const p = G.p; p.ending = true; p.tower.best = 150; p.tower.coins = 0; }")
    ev("() => __rogue.checkAchievements('run', true)")
    r = ev("() => ({ coins: G.p.tower.coins, ach150: !!G.p.ach.tw_150, ach200: !!G.p.ach.tw_200 })")
    check('150F実績でコイン150（200Fはまだ）', r['ach150'] and not r['ach200'] and r['coins'] >= 150, str(r))
    ev("() => { G.p.tower.best = 200; }"); c0 = ev("() => G.p.tower.coins")
    ev("() => __rogue.checkAchievements('run', true)")
    r = ev("() => ({ d: G.p.tower.coins, t: G.p.tower.titles.filter(x => /t_f200/.test(x)) })")
    check('200F実績でコイン250', r['d'] - c0 == 250, str(r) + ' c0=' + str(c0))
    ev("() => { G.p.tower.titles = G.p.tower.titles.filter(x => x !== 't_f200'); G.p.tower.best = 199; }")
    ev("() => { G.run = null; __rogue.startTowerRun(); G.run.floor = 200; __rogue.finishRun('clear'); }")
    check('200F到達で称号「天蓋の果てを見た者」を獲得', ev("() => G.p.tower.titles.includes('t_f200')"))
    ev("() => { G.run = null; closeModal && 0; }") if False else None
    # ルルのひと言
    ev("() => { G.p.ending = true; G.p.tower.lulu = {}; __rogue.startTowerRun(); }"); pg.wait_for_timeout(200)
    def kill(floor):
        ev(f"() => {{ const run = G.run; run.floor = {floor}; __rogue.spawnEnemy(true); run.enemy.hp = 0; __rogue.onKill(); }}"); pg.wait_for_timeout(1000)
    kill(10)
    t = pg.inner_text('#lulu-say') if pg.locator('#lulu-say').count() else ''
    check('10Fボス初撃破でルルが出る（改行付き）', 'ここが塔の入口' in t and 'まだまだ続くよ' in t, t)
    check('改行が保たれる(pre-line)', ev("() => getComputedStyle(document.querySelector('#lulu-say .tut-text')).whiteSpace") == 'pre-line')
    check('既読フラグが立つ', ev("() => !!G.p.tower.lulu[10]"))
    pg.click('#lulu-say'); pg.wait_for_timeout(100)
    ev("() => { G.run.phase = 'pause'; document.getElementById('modal').hidden = true; G.modalOpen = false; G.run.tower.pendingChoice = null; }")
    kill(10)
    check('2回目は出ない', pg.locator('#lulu-say').count() == 0)
    ev("() => { G.run.phase = 'pause'; G.run.tower.pendingChoice = null; }")
    kill(10 + 10)
    check('節目以外(20F)は出ない', pg.locator('#lulu-say').count() == 0)
    # セーブ往復で既読フラグが残る
    ev("() => __rogue.save()"); 
    ev("() => __rogue.load()")
    check('セーブ後も既読が残る', ev("() => !!G.p.tower.lulu[10] && !G.p.tower.lulu[50]"))
    check('JSエラーなし', not errs, str(errs))
    b.close()
print('ALL PASS' if not F else 'FAILED'); sys.exit(1 if F else 0)
