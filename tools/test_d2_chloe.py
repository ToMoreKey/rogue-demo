# D2: クロエ追加6ルート（会心連鎖・影の回避・毒の刃／神速連鎖・無影・麻痺毒）と新仕組み（会心連鎖・回避・毒・スタン）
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
      const mk = () => { G.tutorial = null; G.p = R.newPlayer(); const p = G.p; p.skin = 'chloe'; R.syncActiveCharState(p); p.ending = true; p.sp = 999; p.lv = 60; return p; };
      let p = mk(); o.n = R.getCharTrees('chloe').length;
      const learn = (base, rt, amt, skill) => { p = mk(); R.ACTS.spAlloc({ tree: 'sword', amount: 15 }); if (base === 'warrior') { R.ACTS.spAlloc({ tree: 'sword_a', amount: 15 }); R.ACTS.spAlloc({ tree: 'warrior', amount: 10 }); } R.ACTS.spAlloc({ tree: base + '_' + rt, amount: amt }); return !!p.skills[skill]; };
      o.l = [learn('sword','d',15,'critStorm'), learn('sword','e',15,'phantomDance'), learn('sword','f',15,'deathVenom'), learn('warrior','d',20,'shadowThousand'), learn('warrior','e',20,'voidBlade'), learn('warrior','f',20,'shadowBind')];
      p = mk();
      const fresh = (boss) => { G.run = { enemy: { hp: 1e12, maxHp: 1e12, def: 0, atk: 20, name: 'x', boss: !!boss }, skillCt: {}, potions: { hp: 0, mp: 0 }, gen: null, turn: 0 }; p.hp = R.maxHp(p); p.mp = 99999; };
      const act = (id) => { p.skills[id] = true; p.equippedSkills = [id, null, null]; R.playerAct(); };
      // 毒: 猛毒の一閃のあと、敵の手番で毒ダメージ。ボスは半減
      fresh(); act('venomSlash'); const e0 = G.run.enemy.hp; R.enemyAct(); o.poison = e0 - G.run.enemy.hp; fresh(true); act('venomSlash'); const e1 = G.run.enemy.hp; R.enemyAct(); o.poisonBoss = e1 - G.run.enemy.hp;
      // スタン: 影縫いの終撃(60%)を多数回 → 敵の行動が飛ぶ回数 ≒ 60%、ボスは ≒ 30%
      const stunRate = (boss) => { let n = 0; for (let i = 0; i < 300; i++) { fresh(boss); act('shadowBind'); if (G.run.frozen > 0) n++; } return n / 300; };
      o.stun = stunRate(false); o.stunBoss = stunRate(true);
      // 回避: 影歩き(30%)で敵の攻撃がHPを減らさない割合
      let dodged = 0; for (let i = 0; i < 400; i++) { fresh(); R.useSkillEffect('shadowDodge'); const h = p.hp; R.enemyAct(); if (p.hp === h) dodged++; } o.dodge = dodged / 400;
      // 会心連鎖: 研ぎ澄まし中、会心が続くと cc が増え、外れると0に戻る
      fresh(); R.useSkillEffect('sharpenFocus'); G.run.gen.critChain.per = 0; let ccMax = 0; for (let i = 0; i < 30; i++) { delete G.run.skillCt.chainBlade; act('chainBlade'); ccMax = Math.max(ccMax, G.run.gen.cc || 0); } o.ccMax = ccMax;
      return o; }""")
    check('クロエのツリーが9本→15本', r['n'] == 15, r)
    check('新6ルートが取れる', all(r['l']), r['l'])
    check('毒：敵の手番で毒ダメージが入る（ボスは半減）', r['poison'] > 0 and 0.4 < r['poisonBoss'] / r['poison'] < 0.6, r)
    check('スタン：確率どおり敵の行動が飛ぶ（ボスは半減）', 0.5 < r['stun'] < 0.7 and 0.2 < r['stunBoss'] < 0.4, r)
    check('回避：影歩きで約30%かわす', 0.2 < r['dodge'] < 0.4, r)
    check('会心連鎖：連鎖数が溜まる', r['ccMax'] >= 1, r)
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: ' + ('FAIL' if fails else 'OK'))
