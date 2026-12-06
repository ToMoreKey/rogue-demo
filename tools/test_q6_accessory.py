#!/usr/bin/env python3
"""アクセサリー: 生成・効果・装備2枠・保存・鍛冶屋・UI"""
import os, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
_dev = os.path.join(tempfile.mkdtemp(), 'index.html')
subprocess.check_call([sys.executable, ROOT + '/tools/build.py', _dev, '--variant', 'dev'], stdout=subprocess.DEVNULL)
BASE = 'file://' + _dev
R = '__rogue.'
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE); pg.wait_for_timeout(400)
    pg.evaluate("() => { localStorage.setItem('rogue_tut_done_v1','1'); G.p.lv = 20; __rogue.save(); }")
    pg.goto(BASE); pg.wait_for_timeout(700)
    pg.evaluate("() => { G._titleUp = false; }")
    # 生成の比率
    r = pg.evaluate("""() => { const R = __rogue, n = {weapon:0, armor:0, acc:0}, kinds = {};
      for (let i = 0; i < 3000; i++) { const it = R.genItem(R.DIFFS[1], false, null, 5); n[it.slot]++; if (it.slot === 'acc') { kinds[it.kind] = (kinds[it.kind]||0)+1; if (!R.ACC_KINDS[it.kind] || it.star < 1 || it.star > 5) return 'bad'; } }
      return { n, kinds }; }""")
    check('ドロップ比率 武器40/防具40/アクセ20 付近', r != 'bad' and 0.15 < r['n']['acc'] / 3000 < 0.25 and 0.35 < r['n']['weapon'] / 3000 < 0.45, r)
    check('5種類すべて出る', r != 'bad' and len(r['kinds']) == 5, r)
    # 効果
    r = pg.evaluate("""() => { const R = __rogue, p = G.p, base = [R.maxHp(p), R.maxMp(p)];
      const mk = (kind, star, rarity, roll, props) => ({ id: 900 + star, slot: 'acc', kind, star, rarity, roll, prop: null, props: props || [], locked: false });
      p.accs = [mk('hp', 5, 0, 1), null];
      const hp1 = R.maxHp(p); const v = R.accVal(p.accs[0]);
      p.accs = [mk('hp', 9, 4, 1, ['bless']), mk('hp', 9, 4, 1, ['bless'])];
      const capHp = R.accBonus(p).hp;
      p.accs = [mk('gold', 9, 4, 1, ['bless']), mk('gold', 9, 4, 1, ['bless'])];
      const capG = R.accBonus(p).gold;
      p.accs = [mk('mp', 1, 0, 1, ['vital']), null];
      const vit = R.maxHp(p);
      p.accs = [null, null];
      return { base, hp1, v, capHp, capG, vit, name: R.itemName(mk('drop', 3, 2, 1)) }; }""")
    check('最大HPが主効果ぶん増える', abs(r['hp1'] / r['base'][0] - 1.08) < 0.02 and abs(r['v'] - 0.08) < 1e-9, r)
    check('上限（HP100%・ゴールド20%）', abs(r['capHp'] - 1.0) < 1e-9 and abs(r['capG'] - 0.2) < 1e-9, r)
    check('特性「活力」で最大HP+3%', r['vit'] > r['base'][0], r)
    check('名前', r['name'] == '名工の銀の幸運のお守り', r['name'])
    # 装備・自動装備・最強装備
    r = pg.evaluate("""() => { const R = __rogue, p = G.p; p.accs = [null, null]; p.bag = [];
      const mk = (kind, star) => ({ id: p.nextId++, slot: 'acc', kind, star, rarity: 0, roll: 1, prop: null, props: [], locked: false });
      G.opts.autoEquip = false; const a = mk('hp', 2); R.receiveItem(a);
      const manual = [p.accs[0], p.accs[1], p.bag.length];
      R.ACTS.equip({ id: a.id, si: 1 });
      const e1 = [p.accs[0], p.accs[1] && p.accs[1].id === a.id, p.bag.length];
      const b = mk('mp', 4), c = mk('exp', 9); p.bag.push(b, c);
      const n = R.equipBest();
      const best = p.accs.map(x => x && x.kind).sort();
      const n2 = R.equipBest();
      const total = p.accs.filter(Boolean).length + p.bag.filter(x => x.slot === 'acc').length;
      return { manual, e1, n, best, n2, total }; }""")
    check('手動装備: 自動では付かずバッグへ', r['manual'] == [None, None, 1], r['manual'])
    check('枠2に装備できる', r['e1'] == [None, True, 0], r['e1'])
    check('最強装備: スコア上位2つ（mp★4 と exp★9 → hp★2は外れる）', r['n'] == 1 and r['best'] == ['exp', 'mp'] and r['n2'] == 0 and r['total'] == 3, r)
    # 撃破報酬（ゴールド/EXP）
    r = pg.evaluate("""() => { const R = __rogue, p = G.p; const mk = (kind) => ({ id: p.nextId++, slot: 'acc', kind, star: 9, rarity: 4, roll: 1, prop: null, props: [], locked: false });
      p.accs = [mk('gold'), mk('exp')]; return [R.accBonus(p).gold, R.accBonus(p).exp]; }""")
    check('ゴールド/EXPボーナスが計算される', r[0] > 0.1 and r[1] > 0.1, r)
    # 重複しない（同じ種類は強い1個だけ有効）・上限20%
    r = pg.evaluate("""() => { const R = __rogue, p = G.p; const mk = (kind, star) => ({ id: p.nextId++, slot: 'acc', kind, star, rarity: 4, roll: 1, prop: null, props: [], locked: false });
      const keep = p.accs; const a = mk('exp', 9), b = mk('exp', 5); p.accs = [a, b]; const two = R.accBonus(p).exp; p.accs = [a, null]; const one = R.accBonus(p).exp; p.accs = keep;
      return { two, one }; }""")
    check('EXPアクセは重複せず上限+20%', abs(r['two'] - r['one']) < 1e-9 and r['one'] <= 0.2 + 1e-9 and r['one'] > 0.1, r)
    # 保存・読み込み
    r = pg.evaluate("""() => { const R = __rogue, p = G.p; R.save(); const raw = JSON.parse(localStorage.getItem(R.SAVE_KEY));
      return [raw.p.accs.map(x => x && x.kind), raw.p.accs.map(x => x && x.slot)]; }""")
    check('セーブにアクセサリーが入る', r == [['gold', 'exp'], ['acc', 'acc']], r)
    pg.goto(BASE); pg.wait_for_timeout(700)
    r = pg.evaluate("() => [G.p.accs.map(x => x && x.kind), __rogue.accBonus(G.p).gold > 0.1, new Set(__rogue.allGear(G.p).map(x => x.id)).size === __rogue.allGear(G.p).length]")
    check('ロード後も復元・IDが重複しない', r == [['gold', 'exp'], True, True], r)
    # 旧セーブ（accsなし）
    r = pg.evaluate("""() => { const R = __rogue, raw = JSON.parse(localStorage.getItem(R.SAVE_KEY)); delete raw.p.accs; localStorage.setItem(R.SAVE_KEY, JSON.stringify(raw)); return 1; }""")
    pg.goto(BASE); pg.wait_for_timeout(700)
    check('旧セーブ（accsなし）でも読める', pg.evaluate("() => Array.isArray(G.p.accs) && G.p.accs.length === 2"))
    # 鍛冶屋
    r = pg.evaluate("""() => { const R = __rogue, p = G.p; const it = { id: p.nextId++, slot: 'acc', kind: 'hp', star: 3, rarity: 1, roll: 0.9, prop: null, props: [], locked: false };
      p.bag.push(it); p.gold = 1e6; for (let k = 0; k < 60 && it.star < 4; k++) { it.star = 3; p.stones.stone_nov = 1; R.smithUpgrade(it.id); } const up = it.star;  // 強化には失敗確率があるので成功するまで繰り返す
      const it9 = { id: p.nextId++, slot: 'acc', kind: 'hp', star: 9, rarity: 4, roll: 1, prop: null, props: [], locked: false }; p.bag.push(it9);
      const g0 = p.gold; R.smithReforge(it9.id); return [up, it9.props.length, p.gold === g0]; }""")
    check('鍛冶屋で★強化できる・再鍛造は不可', r == [4, 0, True], r)
    # 自動売却: 空き枠・違う種類は売らない／同じ種類で弱いものだけ売る
    r = pg.evaluate("""() => { const R = __rogue, p = G.p; G.autoSellRarity = 4; G.opts.autoEquip = false;
      const mk = (kind, star, rarity) => ({ id: p.nextId++, slot: 'acc', kind, star, rarity, roll: 0.6, prop: null, props: [], locked: false });
      p.bag = []; p.accs = [null, null];
      const o1 = R.receiveItem(mk('hp', 1, 0));
      p.accs = [mk('hp', 6, 2), mk('gold', 6, 2)];
      const o2 = R.receiveItem(mk('mp', 1, 0));
      const o3 = R.receiveItem(mk('hp', 1, 0));
      const o4 = R.receiveItem(mk('hp', 8, 3));
      G.autoSellRarity = -1; return [o1, o2, o3, o4]; }""")
    check('自動売却: 空き枠・違う種類は売らず、同種で弱いものだけ売る', r == ['bag', 'bag', 'sold', 'bag'], r)
    # 一時停止
    r = pg.evaluate("""() => { const R = __rogue; G.p.bag = []; G.view = 'dungeon'; R.startRun('A', 'novice'); const f0 = G.run.floor; const btn = document.querySelector('#btn-pause');
      R.ACTS.pause(); const on = [G.paused, btn.getAttribute('aria-label')]; const t0 = G.run.phase; for (let i = 0; i < 5; i++) R.tick(); const same = G.run.phase === t0 && G.run.floor === f0;
      R.ACTS.pause(); return { on, same, off: [G.paused, btn.getAttribute('aria-label')] }; }""")
    check('一時停止でtickが進まず、再開できる', r['on'] == [True, '再開'] and r['same'] and r['off'] == [False, '一時停止'], r)
    # ダンジョン別ドロップ一覧
    r = pg.evaluate("""() => { const R = __rogue; G.run = null; G.p.dex.drops = {}; G.p.dex.gear = {}; G.p.bag = []; G.view = 'dungeon'; R.renderAll();
      const btn = !!document.querySelector('[data-act="dgDrops"][data-d="A"]');
      R.openDgDrops('A'); const t0 = document.querySelector('#m-sheet').innerText;
      const unk0 = document.querySelectorAll('#m-sheet .dd-cell.unk').length, all = document.querySelectorAll('#m-sheet .dd-cell').length;
      R.closeModal(); R.startRun('A', 'novice'); R.receiveItem({ id: 9999, slot: 'weapon', star: 2, rarity: 0, roll: 1, prop: null, props: [], locked: false });
      const d = G.p.dex.drops; G.run = null; R.openDgDrops('A'); const unk1 = document.querySelectorAll('#m-sheet .dd-cell.unk').length, t1 = document.querySelector('#m-sheet').innerText;
      R.openDgDrops('B'); const bUnk = document.querySelectorAll('#m-sheet .dd-cell.unk').length, bAll = document.querySelectorAll('#m-sheet .dd-cell').length;
      return { btn, unk0, all, unk1, rec: d && d.A && d.A.weapon_2, hasName: t1.includes('樫の杖'), q: t0.includes('？？？'), bUnk, bAll }; }""")
    check('ドロップ一覧: 未入手は？？？・入手すると名前が出る・装備は他のダンジョンでも共通で埋まる', r['btn'] and r['q'] and r['unk0'] == r['all'] and r['unk1'] == r['all'] - 1 and r['rec'] and r['hasName'] and r['bUnk'] == r['bAll'] - 1, r)
    pg.evaluate("() => { __rogue.closeModal(); }")
    # 装備の説明画面
    r = pg.evaluate("""() => { const R = __rogue; G.p.dex.gear = {}; G.p.dex.drops = { A: { weapon_2: true, acc_3: true } }; R.openDgDrops('A');
      const cell = document.querySelector('#m-sheet .dd-cell.tap'); cell.click(); const t = document.querySelector('#m-sheet').innerText;
      const w = t.includes('樫の杖') && t.includes('効果のしくみ') && t.includes('コモン') && t.includes('狂気');
      document.querySelector('[data-act="gearInfoClose"]').click(); const back = document.querySelector('#m-sheet').innerText.includes('のドロップ');
      document.querySelector('#m-sheet [data-act="gearInfo"][data-slot="acc"]').click(); const a = document.querySelector('#m-sheet').innerText;
      const ai = a.includes('生命の指輪') && a.includes('上限');
      document.querySelector('[data-act="gearInfoClose"]').click(); R.closeModal();
      return { w, back, ai, p: ['weapon','armor'].every(s => [1,2,3,4,5,6,7,8,9].every(n => R.gearInfoHtml(s, n, 'hp').length > 200)) }; }""")
    check('装備の説明: ドロップ一覧から開き、戻れる。全★に説明がある', r['w'] and r['back'] and r['ai'] and r['p'], r)
    # 入手した装備は全ダンジョン共通でドロップ一覧が埋まる
    r = pg.evaluate("""() => { const R = __rogue; G.run = null; G.p.dex.drops = {}; G.p.dex.gear = {}; G.p.bag = [];
      const cnt = id => { R.openDgDrops(id); const n = document.querySelectorAll('#m-sheet .dd-cell:not(.unk)').length; R.closeModal(); return n; };
      const b0 = [cnt('A'), cnt('B')];
      const wi = R.genItem(R.DIFFS[1], false, 'weapon', 3), ai = R.genItem(R.DIFFS[1], false, 'acc', 2); G.p.bag.push(wi, ai); window.__k = ['weapon_' + wi.star, 'acc_' + ai.star];
      const b1 = [cnt('A'), cnt('B'), cnt('C')]; R.save(); return { b0, b1, saved: JSON.parse(localStorage.getItem(R.SAVE_KEY)).p.dex.gear, k: window.__k }; }""")
    check('入手した装備がA・B・Cすべてのドロップ一覧に反映される', r['b0'] == [0, 0] and all(x >= 2 for x in r['b1']) and r['saved'].get(r['k'][0]) and r['saved'].get(r['k'][1]), r)
    pg.goto(BASE); pg.wait_for_timeout(700)
    check('再読み込み後も入手済みが残る', pg.evaluate("() => !!(G.p.dex.gear && Object.keys(G.p.dex.gear).length >= 2)"))
    # UI
    pg.evaluate("() => { G.run = null; G.paused = false; G.p.bag.push({ id: G.p.nextId++, slot: 'acc', kind: 'hp', star: 3, rarity: 1, roll: 0.9, prop: null, props: [], locked: false }); G.view = 'status'; G.statusTab = 'gear'; G.gearSlot = 'acc'; G.p.accs = [null, null]; __rogue.renderAll(); }")
    pg.wait_for_timeout(200)
    h = pg.evaluate("() => document.body.innerText")
    check('装備画面にアクセサリー枠が出る', 'アクセ' in h and '枠1' in h and '枠2' in h and 'に装備' in h, h[:200])
    pg.evaluate("() => { G.view = 'town'; G.townView = 'smith'; G.townFac = 'smith'; __rogue.renderAll(); }")
    check('JSエラーなし', not errs, errs)
    b.close()
print('RESULT: OK' if F == 0 else f'RESULT: {F} FAIL')
sys.exit(1 if F else 0)
