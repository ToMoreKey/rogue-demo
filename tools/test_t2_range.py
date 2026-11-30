#!/usr/bin/env python3
"""T2 演習場: 測定が状態を変えない・再現性・防御順・目標ボスの数値が実際と一致・アニメ再生と結果表示。"""
import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SHOT = '/tmp/claude-0/-home-claude/31418a13-3116-538f-a41a-c3e7861122d7/scratchpad/'
FAILS = 0
def check(name, cond, detail=''):
    global FAILS
    if cond: print('PASS', name)
    else: FAILS += 1; print('FAIL', name, detail)
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(500)
    r = pg.evaluate("""() => {
      const R = window.__rogue, G = window.G; R.noTimer(true); G.tutorial = null; G.p = R.newPlayer(); const p = G.p;
      p.skin = 'stella'; R.syncActiveCharState(p); p.sp = 80; p.lv = 60;
      R.ACTS.spAlloc({ tree: 'sword', amount: 15 }); R.ACTS.spAlloc({ tree: 'sword_a', amount: 10 });
      const out = {};
      const ids = Object.keys(p.skills).filter(k => p.skills[k]); out.skills = ids;
      p.equippedSkills = ids.slice(0, 3); p.hp = Math.round(R.maxHp(p) * 0.7); p.mp = 5;
      const snap = () => JSON.stringify([p, G.run, G.headless, G._arena]);
      const before = snap();
      const a = R.rangeMeasure('std'), a2 = R.rangeMeasure('std');
      out.same = snap() === before;
      out.repro = a.max.d === a2.max.d && Math.abs(a.avg - a2.avg) < 1e-9;
      out.avg = [R.rangeMeasure('zero').avg, a.avg, R.rangeMeasure('high').avg];
      out.max = a.max; out.curveLen = a.curve.length; out.surv = a.surv; out.heal = a.heal; out.crit = a.crit;
      // 通常攻撃のみ・防御0: 平均 ≒ 攻撃力 ×(1+会心率×0.5)
      p.equippedSkills = []; const z = R.rangeMeasure('zero'); out.atkOnly = z.avg; out.atkExp = R.playerAtk(p) * (1 + 0.5 * z.crit);
      // 目標ボスの数値が spawnEnemy と一致
      G.run = null; p.cleared = p.cleared || {}; const g = R.rangeGoal(p), st = R.rangeBossStats(g);
      R.startRun(g.d.id, g.df.id); G.run.floor = G.run.floors; R.spawnEnemy(true); const e = G.run.enemy; out.boss = [st.hp, e.hp, st.atk, e.atk, st.def, e.def]; G.run = null;
      return out; }""")
    check('測定の前後で状態が変わらない', r['same'])
    check('同じ条件で同じ結果（再現性）', r['repro'])
    check('防御0 ≥ 標準 ≥ 高防御', r['avg'][0] >= r['avg'][1] >= r['avg'][2] and r['avg'][0] > r['avg'][2], r['avg'])
    check('通常攻撃のみ・防御0の平均が攻撃力×会心補正に近い', abs(r['atkOnly'] - r['atkExp']) / r['atkExp'] < 0.06, (r['atkOnly'], r['atkExp']))
    check('目標ボスの数値が実際の生成と一致', r['boss'][0] == r['boss'][1] and r['boss'][2] == r['boss'][3] and r['boss'][4] == r['boss'][5], r['boss'])
    check('最大・グラフ・耐久・回復・会心が出る', r['max']['d'] > 0 and r['curveLen'] == 20 and r['surv'] > 0 and r['heal'] >= 0 and r['crit'] >= 0.1, r)
    # 画面
    pg.evaluate("() => { const R = window.__rogue, G = window.G; G.view = 'town'; G.townView = 'plaza'; R.renderAll(); }")
    check('広場に演習場の入口がある', pg.locator('[data-act=townEnter][data-v=range]').count() == 1)
    pg.locator('[data-act=townEnter][data-v=range]').click(); pg.wait_for_timeout(300)
    check('演習場にアリーナと開始ボタンがある', pg.locator('#rng-arena').count() == 1 and pg.locator('[data-act=rangeStart]').count() == 1)
    pg.locator('[data-act=rangeSpeed][data-v="4"]').click(); pg.wait_for_timeout(100)
    pg.locator('[data-act=rangeStart]').click(); pg.wait_for_timeout(900)
    st = pg.locator('#rng-status').inner_text()
    check('再生中は進行（ターン・累計）が出る', '/ 20' in st and '累計' in st, st)
    pg.screenshot(path=SHOT + 'range_run.png')
    pg.wait_for_timeout(5500)
    check('再生後に結果カード8枚と表が出る', pg.locator('.rng-card').count() == 8 and pg.locator('.rng-tb tbody tr').count() >= 1 and pg.locator('.rng-bars').count() == 1, pg.locator('.rng-card').count())
    pg.screenshot(path=SHOT + 'range_result.png', full_page=True)
    check('結果の後に再測定ボタンになる', 'もう一度' in pg.locator('[data-act=rangeStart]').inner_text())
    # 攻略中は不可
    pg.evaluate("() => { window.G.run = { }; }")
    pg.evaluate("() => { window.__rogue.ACTS.rangeStart(); }")
    check('攻略中は測定を開始しない', pg.evaluate("() => window.G.range.phase") != 'run')
    pg.evaluate("() => { window.G.run = null; }")
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT:', 'OK' if FAILS == 0 else f'NG ({FAILS} fails)'); sys.exit(1 if FAILS else 0)
