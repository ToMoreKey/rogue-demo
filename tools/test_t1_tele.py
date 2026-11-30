#!/usr/bin/env python3
"""T1 ボス予兆: 3ターン周期（通常→溜め→強攻撃×1.6）、防御効果で軽減、通常敵・塔・深淵は対象外。"""
import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
FAILS = 0
def check(name, cond, detail=''):
    global FAILS
    if cond: print('PASS', name)
    else: FAILS += 1; print('FAIL', name, detail)

JS = """() => {
  const R = window.__rogue, G = window.G; R.setHeadless(true); R.noTimer(true);
  let s = 7; R.setRng(() => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; });
  G.tutorial = null; G.p = R.newPlayer(); const p = G.p; p.lv = 80;
  const out = {};
  const seq = (boss, guard) => {
    R.startRun('A', 'novice'); R.nextFloor && R.nextFloor(); const run = G.run; const en = run.enemy;
    en.boss = boss; en.miniboss = false; en.atk = 100;
    const d = []; for (let i = 0; i < 6; i++) {
      p.hp = R.maxHp(p); if (guard && i === 1) run.guard = 5;
      const b = p.hp; R.enemyAct(); d.push(b - p.hp); if (guard) run.guard = i >= 1 ? 5 : 0;
    }
    G.run = null; return d;
  };
  out.normal = seq(false, false);
  out.boss = seq(true, false);
  out.bossGuard = seq(true, true);
  R.BOSS_TELE.on = false; out.off = seq(true, false); R.BOSS_TELE.on = true;
  return out;
}"""
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html'); pg.wait_for_timeout(500)
    r = pg.evaluate(JS)
    n, bs, bg, off = r['normal'], r['boss'], r['bossGuard'], r['off']
    check('通常敵は毎ターン攻撃（予兆なし）', all(x > 0 for x in n) and max(n) < min(n) * 1.5, n)
    check('ボスは3ターン周期: 通常→溜め(0)→強攻撃', bs[1] == 0 and bs[4] == 0 and bs[0] > 0 and bs[2] > 0, bs)
    check('強攻撃は通常の約1.6倍', 1.45 < bs[2] / bs[0] < 1.75, bs)
    check('防御効果があると強攻撃は通常並み', bg[2] <= bg[0] * 1.1 + 1, bg)
    check('予兆オフなら毎ターン攻撃', all(x > 0 for x in off), off)
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT:', 'OK' if FAILS == 0 else f'NG ({FAILS} fails)'); sys.exit(1 if FAILS else 0)
