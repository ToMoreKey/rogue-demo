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
    d = pg.evaluate("""() => { const R = window.__rogue, out = { missing: [], dup: [] };
      for (const c of R.CHAR_IDS) for (const slot of ['weapon', 'armor']) { const seen = new Set();
        for (let s = 1; s <= 9; s++) { const t = R.gearDesc(slot, s, c); if (!t || t.length < 12) out.missing.push([c, slot, s]); if (seen.has(t)) out.dup.push([c, slot, s]); seen.add(t); } }
      out.rubyW1 = R.gearDesc('weapon', 1, 'ruby'); out.stellaW1 = R.gearDesc('weapon', 1, 'stella'); out.dainA5 = R.gearDesc('armor', 5, 'dain');
      out.iconOk = typeof R.ITEM_ICON_CHAR === 'object'; return out; }""")
    check('説明文: 全キャラ・全★に説明がある（空なし・同キャラ内の重複なし）', not d['missing'] and not d['dup'], (d['missing'][:3], d['dup'][:3]))
    check('説明文: ルビィは杖の文／ステラは従来文／ダイン★5防具は既存文', d['rubyW1'].startswith('魔法学校') and d['stellaW1'].startswith('駆け出し') and d['dainA5'].startswith('仲間の前に立つ者'), d)
    check('キャラ別アイコン表が存在する（画像が無ければ共通アイコン）', d['iconOk'])
    ic = pg.evaluate("""() => { const R = window.__rogue, I = R.ITEM_ICON_CHAR, out = { w: {}, fall: null, own: null };
      for (const c of ['ruby', 'silia', 'chloe', 'dain', 'rio']) out.w[c] = I[c] && I[c].weapon ? I[c].weapon.filter(x => x && x.startsWith('data:image/webp')).length : 0;
      const p = G.p; p.skin = 'silia'; R.syncActiveCharState(p); const it = R.mkItem(p, { slot: 'weapon', star: 5, rarity: 0, roll: 1 }), ar = R.mkItem(p, { slot: 'armor', star: 5, rarity: 0, roll: 1 });
      out.own = document.createElement('div'); out.own = (new DOMParser()).parseFromString(itemIcon(it), 'text/html').querySelector('img').src === I.silia.weapon[5];
      out.fall = (new DOMParser()).parseFromString(itemIcon(ar), 'text/html').querySelector('img').src === I.silia.armor[5]; out.a = {}; for (const c of ['ruby', 'silia', 'chloe', 'dain', 'rio']) out.a[c] = I[c] && I[c].armor ? I[c].armor.filter(x => x && x.startsWith('data:image/webp')).length : 0;
      return out; }""".replace('itemIcon(', 'window.__rogue.itemIcon('))
    check('武器アイコン: ルビィ・シリア・クロエ・ダイン・リオ各9枚', all(v == 9 for v in ic['w'].values()), ic['w'])
    check('防具アイコン: 5キャラ各9枚', all(v == 9 for v in ic['a'].values()), ic['a'])
    check('今のキャラの武器・防具はキャラ別アイコン', ic['own'] and ic['fall'], ic)
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: OK' if F == 0 else f'RESULT: NG ({F})')
raise SystemExit(1 if F else 0)
