#!/usr/bin/env python3
"""キャラ別の武器・防具名（★1〜9×6キャラ）が定義どおりに表示される"""
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(500)
    r = pg.evaluate("""() => { const R = window.__rogue, out = { bad: [], dupW: [], names: {} };
      for (const c of R.CHAR_IDS) {
        for (const slot of ['weapon', 'armor']) {
          const arr = [];
          for (let s = 1; s <= 9; s++) {
            const it = R.mkItem(G.p, { slot, star: s, rarity: 0, roll: 1 });
            const nm = R.itemName(it, c); arr.push(nm);
            if (!nm || nm.includes('undefined') || nm !== R.gearBaseName(slot, s, c)) out.bad.push([c, slot, s, nm]);
          }
          if (new Set(arr).size !== 9) out.dupW.push([c, slot]);
          out.names[c + ':' + slot] = arr;
        }
      }
      const mk = (slot, s, sk) => R.itemName(Object.assign(R.mkItem(G.p, { slot, star: s, rarity: 4, roll: 1 })), sk);
      out.myth = [mk('weapon', 8, 'dain'), mk('armor', 8, 'silia')];
      return out; }""")
    check('全キャラ・全★の名前が定義どおり（空・undefinedなし）', not r['bad'], r['bad'][:3])
    check('各キャラの★1〜9は重複しない', not r['dupW'], r['dupW'])
    check('ダインの★8神話=神話の魔王殺しの神斧／シリアの★8防具=神話の機神の法衣', r['myth'] == ['神話の魔王殺しの神斧', '神話の機神の法衣'], r['myth'])
    check('ルビィ★1武器=見習いの杖／リオ★9武器=創世の弓／クロエ★5防具=影縫いの忍装束', r['names']['ruby:weapon'][0] == '見習いの杖' and r['names']['rio:weapon'][8] == '創世の弓' and r['names']['chloe:armor'][4] == '影縫いの忍装束', r['names'])
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: OK' if F == 0 else f'RESULT: NG ({F})')
raise SystemExit(1 if F else 0)
