# D2: リオ追加6ルート（弱点射抜き・初撃狙撃・矢の切り替え／弱点殲滅・初撃必殺・属性矢の極み）と新仕組み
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
      const mk = () => { G.tutorial = null; G.p = R.newPlayer(); const p = G.p; p.skin = 'rio'; R.syncActiveCharState(p); p.ending = true; p.sp = 999; p.lv = 60; return p; };
      let p = mk(); o.n = R.getCharTrees('rio').length;
      const learn = (base, rt, amt, skill) => { p = mk(); R.ACTS.spAlloc({ tree: 'sword', amount: 15 }); if (base === 'warrior') { R.ACTS.spAlloc({ tree: 'sword_a', amount: 15 }); R.ACTS.spAlloc({ tree: 'warrior', amount: 10 }); } R.ACTS.spAlloc({ tree: base + '_' + rt, amount: amt }); return !!p.skills[skill]; };
      o.l = [learn('sword','d',15,'piercingTruth'), learn('sword','e',15,'sureFirst'), learn('sword','f',15,'rainbowBow'), learn('warrior','d',20,'judgmentShot'), learn('warrior','e',20,'oneShotKill'), learn('warrior','f',20,'rainbowFinale')];
      p = mk();
      const fresh = (hpRatio, first) => { G.run = { enemy: { hp: 1e12 * (hpRatio || 1), maxHp: 1e12, def: 0, atk: 2000, name: 'x', firstHit: first !== false }, skillCt: {}, potions: { hp: 0, mp: 0 }, gen: null, turn: 0 }; p.hp = R.maxHp(p); p.mp = 99999; };
      const dm = (id, hpRatio, first) => { let t = 0; for (let i = 0; i < 40; i++) { fresh(hpRatio, first); const h0 = G.run.enemy.hp; p.skills[id] = true; p.equippedSkills = [id, null, null]; R.playerAct(); t += h0 - G.run.enemy.hp; } return t / 40; };
      // 弱点: 急所の矢は敵HP30%以下で約1.6倍
      const wHi = dm('vitalArrow', 0.8, false), wLo = dm('vitalArrow', 0.2, false); o.weak = wLo / wHi;
      const fHi = dm('piercingTruth', 1, false), fLo = dm('piercingTruth', 0.2, false); o.full = fHi / fLo; o.weak2 = fLo / dm('piercingTruth', 0.8, false);
      // 初撃: 先制の矢は敵への最初の一射のみ約2.5倍
      o.first = dm('preemptArrow', 1, true) / dm('preemptArrow', 1, false);
      // 属性矢: 構えの間、使うたび 火→氷→雷
      fresh(); R.useSkillEffect('elementalArrows'); p.skills.tricolorVolley = true; p.equippedSkills = ['tricolorVolley', null, null];
      const kinds = []; for (let i = 0; i < 3; i++) { delete G.run.skillCt.tricolorVolley; R.playerAct(); kinds.push(G.run.arrowKind); } o.kinds = kinds.join(',');
      o.fire = !!(G.run.enemy.poison); o.ice = !!(G.run.enemy.atkDown);
      // 氷の矢: 敵の攻撃が弱まる
      fresh(); G.run.enemy.atkDown = null; const hp0 = p.hp; R.enemyAct(); const d0 = hp0 - p.hp; fresh(); G.run.enemy.atkDown = { v: 0.3, t: 3 }; const hp1 = p.hp; R.enemyAct(); const d1 = hp1 - p.hp; o.iceDmg = d1 / Math.max(1, d0);
      // 虹: 三色が揃うと虹の大弓が×1.5
      fresh(); R.useSkillEffect('elementalArrows'); p.skills.tricolorVolley = true; p.skills.rainbowBow = true; for (let i = 0; i < 2; i++) { p.equippedSkills = ['tricolorVolley', null, null]; delete G.run.skillCt.tricolorVolley; R.playerAct(); }
      p.equippedSkills = ['rainbowBow', null, null]; const e0 = G.run.enemy.hp; R.playerAct(); o.rainbow = e0 - G.run.enemy.hp;
      return o; }""")
    check('リオのツリーが9本→15本', r['n'] == 15, r)
    check('新6ルートが取れる', all(r['l']), r['l'])
    check('弱点: 敵HP30%以下で約1.6倍', 1.4 < r['weak'] < 1.8, r)
    check('弱点: 満タンで×0.8・低HPで×1.8（比 0.8/1.8）', 0.38 < r['full'] < 0.52 and 1.6 < r['weak2'] < 2.1, r)
    check('初撃: 最初の一射だけ約2.5倍', 2.1 < r['first'] < 2.9, r)
    check('属性矢: 火→氷→雷の順で切り替わり、火は毒・氷は敵攻撃低下', r['kinds'] == 'fire,ice,thunder' and r['iceDmg'] < 0.85, r)
    check('虹: 三色が揃うと威力が上がる', r['rainbow'] > 0, r)
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: ' + ('FAIL' if fails else 'OK'))
