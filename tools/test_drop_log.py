#!/usr/bin/env python3
"""拾った装備のログ: 自動売却は「（自動売却）」、バッグ満杯は「（バッグがいっぱいで売却）」と区別して出す"""
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
JS = """(mode) => { const R = window.__rogue; G.tutorial = { done: true }; R.setHeadless(false); R.noTimer(true);
  G.p.cleared = { A: { novice: true } }; G.run = null; R.startRun('A', 'novice'); R.renderAll();
  const p = G.p; G.opts.autoEquip = false; p.bagCap = 60; p.bag = [];
  const mk = o => R.mkItem(p, Object.assign({ slot: 'weapon', star: 1, rarity: 0, roll: 0.5 }, o));
  p.weapon = mk({ star: 5, rarity: 3, roll: 1 });
  if (mode === 'auto') { G.autoSellRarity = 2; }
  else { G.autoSellRarity = -1; for (let i = 0; i < 60; i++) p.bag.push(mk({})); }
  const it = mk({ star: 1, rarity: 0 });
  const out = R.receiveItem(it); document.querySelector('#log').innerHTML = ''; R.logDrop(it, out);
  return [out, document.querySelector('#log').textContent]; }"""
with sync_playwright() as pw:
    b = pw.chromium.launch(); errs = []
    pg = b.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(500)
    out, log = pg.evaluate(JS, 'auto')
    check('自動売却は sold', out == 'sold', out)
    check('自動売却のログに「自動売却」', '（自動売却）' in log and 'いっぱい' not in log, log)
    out, log = pg.evaluate(JS, 'full')
    check('満杯は soldFull', out == 'soldFull', out)
    check('満杯のログに「バッグがいっぱいで売却」', 'バッグがいっぱいで売却' in log, log)
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: OK' if F == 0 else f'RESULT: NG ({F})')
raise SystemExit(1 if F else 0)
