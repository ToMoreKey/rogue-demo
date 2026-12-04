# D1: ダイン追加6ルート（砕甲/鉄誓/再生・破城/反転/不朽）と防御無視の仕組み
from playwright.sync_api import sync_playwright
import os
HTML = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'index.html'))
fails = []
def check(n, ok, i=''):
    print(('PASS ' if ok else 'FAIL ') + n, '' if ok else i)
    if not ok: fails.append(n)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + HTML + '?notitle'); pg.wait_for_timeout(800)
    r = pg.evaluate("""() => { const R = __rogue, G = R.G, o = {};
      const mk = () => { G.tutorial = null; G.p = R.newPlayer(); const p = G.p; p.skin = 'dain'; R.syncActiveCharState(p); p.ending = true; p.sp = 999; p.lv = 60; return p; };
      let p = mk(); const ids = R.getCharTrees('dain').map(t => t.id); o.n = ids.length; o.ids = ids.join(',');
      // 6ルート（主ツリー3→6本）が全部取れて、排他になる
      const learn = (base, rt, amt, skill) => { p = mk(); if (base === 'warrior') { R.ACTS.spAlloc({ tree: 'sword', amount: 15 }); R.ACTS.spAlloc({ tree: 'sword_a', amount: 15 }); } R.ACTS.spAlloc({ tree: base, amount: base === 'sword' ? 15 : 10 }); R.ACTS.spAlloc({ tree: base + '_' + rt, amount: amt }); return !!p.skills[skill]; };
      o.l = ['d','e','f'].map((k, i) => learn('sword', k, 15, ['castleSmasher','bastionBreaker','retaliationHammer'][i])).concat(['d','e','f'].map((k, i) => learn('warrior', k, 20, ['skyCollapse','absoluteRampart','eternalGuardian'][i])));
      p = mk(); R.ACTS.spAlloc({ tree: 'sword', amount: 15 }); R.ACTS.spAlloc({ tree: 'sword_d', amount: 5 }); const before = p.sp; R.ACTS.spAlloc({ tree: 'sword_e', amount: 5 }); o.excl = p.sp === before;
      // 防御無視: 敵防御200で、無視ありのほうが大きく入る
      const dmg = (skillId, boss) => { let tot = 0; for (let i = 0; i < 40; i++) { G.run = { enemy: { hp: 1e12, maxHp: 1e12, def: 200, atk: 1, boss: !!boss }, skillCt: {}, potions: { hp: 0, mp: 0 }, gen: null, turn: 0 }; p.hp = R.maxHp(p); p.mp = R.maxMp(p); const h0 = G.run.enemy.hp; p.skills[skillId] = true; p.equippedSkills = [skillId, null, null]; R.playerAct(); tot += h0 - G.run.enemy.hp; } return tot / 40; };
      p = mk(); p.lv = 60; const base = dmg('crushBlow'), ig = dmg('crushArmor');
      o.base = base; o.ig = ig; o.igOk = ig > base * 1.3;
      const igB = dmg('crushArmor', true), igN = ig; o.bossHalf = igB < igN;
      // バフの防御無視
      G.run = { enemy: { hp: 1e12, maxHp: 1e12, def: 200, atk: 1 }, skillCt: {}, potions: { hp: 0, mp: 0 }, gen: null, turn: 0 }; R.useSkillEffect('siegeStance'); o.gen = G.run.gen && G.run.gen.ignoreDef;
      // 反撃: 被弾のたび防御×係数のダメージを敵に返す。防御バフ中のみ
      p = mk(); G.run = { enemy: { hp: 1e12, maxHp: 1e12, def: 0, atk: 50, name: 'x' }, skillCt: {}, potions: { hp: 0, mp: 0 }, gen: null, turn: 0 }; p.hp = R.maxHp(p); p.mp = R.maxMp(p);
      const e0 = G.run.enemy.hp; R.enemyAct(); o.noCounter = G.run.enemy.hp === e0;
      R.useSkillEffect('counterShield'); const e1 = G.run.enemy.hp; R.enemyAct(); o.counter = e1 - G.run.enemy.hp; o.expect = R.playerDef(p) * 0.8;
      // 防御加算の攻撃: defAdd あり＞なし
      const dm = (id) => { let t = 0; for (let i = 0; i < 30; i++) { G.run = { enemy: { hp: 1e12, maxHp: 1e12, def: 0, atk: 1 }, skillCt: {}, potions: { hp: 0, mp: 0 }, gen: null, turn: 0 }; p.hp = R.maxHp(p); p.mp = R.maxMp(p); const h0 = G.run.enemy.hp; p.skills[id] = true; p.equippedSkills = [id, null, null]; R.playerAct(); t += h0 - G.run.enemy.hp; } return t / 30; };
      o.dA = dm('retaliationHammer'); o.dB = dm('earthBreaker') ; 
      return o; }""")
    check('ダインのツリーが9本→15本', r['n'] == 15, r)
    check('新6ルートが取れる', all(r['l']), r['l'])
    check('新ルートも他ルートと排他', r['excl'], r)
    check('防御無視：防御が高い敵に大きく入る', r['igOk'], r)
    check('防御無視：ボスには半減', r['bossHalf'], r)
    check('防御無視バフが乗る', r['gen'] == 0.4, r)
    check('反撃：被弾のたび防御×係数を返す（バフ中のみ）', r['noCounter'] and r['counter'] > r['expect'] * 0.8 and r['counter'] < r['expect'] * 1.2, r)
    check('防御加算の攻撃が効く', r['dA'] > 0 and r['dB'] > 0, r)
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: ' + ('FAIL' if fails else 'OK'))
