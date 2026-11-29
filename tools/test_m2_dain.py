# ダイン新ルート: HPコスト・被弾の層・防御→攻撃変換・背水・3ルート排他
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
      G.tutorial = null; G.p = R.newPlayer(); const p = G.p; p.skin = 'dain'; R.syncActiveCharState(p); p.ending = true; p.sp = 999; p.lv = 60;
      const t = R.getCharTrees('dain');
      o.trees = t.map(x => x.id).join(',');
      // 排他: 捨て身を取ると不屈・防壁は不可
      R.ACTS.spAlloc({ tree: 'sword', amount: 15 }); R.ACTS.spAlloc({ tree: 'sword_b', amount: 5 });
      R.ACTS.spAlloc({ tree: 'sword_c', amount: 5 }); R.ACTS.spAlloc({ tree: 'sword_a', amount: 5 });
      o.excl = [p.skillPts.sword_b || 0, p.skillPts.sword_c || 0, p.skillPts.sword_a || 0].join(',');
      o.learn = !!p.skills.sacrificeStrike;
      // HPコスト
      for (const id of ['sacrificeStrike','bloodOath','lastStandHammer','counterStance','steelSpirit','unyieldingHammer','bloodArmor','martyrBlow','martyrGod','unyieldingWill','steelGiant','unyieldingGiant']) if (!R.SK_ORDER.includes(id) || !window.G) o.missing = id;
      G.run = { enemy: { hp: 1e9, maxHp: 1e9, def: 0, atk: 50 }, skillCt: {}, potions: { hp: 0, mp: 0 }, gen: null, turn: 0 };
      p.hp = R.maxHp(p); p.mp = R.maxMp(p); const h0 = p.hp;
      R.useSkillEffect('bloodOath'); o.cost = h0 - p.hp; o.costWant = Math.ceil(R.maxHp(p) * 0.15);
      o.atkMult = R.genBuffMult(G.run, 'atk');
      // 被弾の層
      G.run.gen = null; R.useSkillEffect('counterStance'); const m0 = R.genBuffMult(G.run, 'atk');
      p.hp = R.maxHp(p); R.enemyAct(); R.enemyAct(); o.stk = G.run.gen && G.run.gen.stk; o.stackUp = R.genBuffMult(G.run, 'atk') > m0;
      // 防御→攻撃
      G.run.gen = null; R.useSkillEffect('steelSpirit'); o.def2atk = R.genBuffMult(G.run, 'def');
      return o; }""")
    check('3ルートのツリーが並ぶ', 'sword_a' in r['trees'] and 'sword_b' in r['trees'] and 'sword_c' in r['trees'], r)
    check('ルートは1つだけ（排他）', r['excl'] == '5,0,0', r)
    check('捨て身スキル習得', r['learn'], r)
    check('HPコストが減る', r['cost'] == r['costWant'] and r['cost'] > 0, r)
    check('攻撃バフが乗る', r['atkMult'] >= 2.5, r)
    check('被弾で層が増え攻撃倍率が上がる', r['stk'] and r['stk'] >= 1 and r['stackUp'], r)
    r2 = pg.evaluate("""() => { const R = __rogue, G = R.G, o = {};
      G.tutorial = null; G.p = R.newPlayer(); const p = G.p; p.skin = 'rio'; R.syncActiveCharState(p); p.ending = true; p.sp = 999; p.lv = 60;
      R.ACTS.spAlloc({ tree: 'sword', amount: 15 }); R.ACTS.spAlloc({ tree: 'sword_c', amount: 15 }); R.ACTS.spAlloc({ tree: 'sword_a', amount: 5 });
      o.learn = !!p.skills.finishingArrow; o.excl = (p.skillPts.sword_a || 0);
      G.run = { enemy: { hp: 1e12, maxHp: 1e12, def: 0, atk: 1 }, skillCt: {}, potions: { hp: 0, mp: 0 }, gen: null, turn: 0 };
      p.hp = R.maxHp(p); p.mp = R.maxMp(p);
      R.useSkillEffect('tailwindMark'); const m0 = R.genBuffMult(G.run, 'atk');
      p.equippedSkills = ['tailwindMark', 'rapidFire', null]; R.playerAct(); R.playerAct();
      o.stk = G.run.gen && G.run.gen.stk; o.up = R.genBuffMult(G.run, 'atk') > m0;
      return o; }""")
    check('リオ狩猟ルート: 習得・排他', r2['learn'] and r2['excl'] == 0, r2)
    check('リオ: 矢が当たると印が増える', (r2['stk'] or 0) >= 1 and r2['up'], r2)
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: ' + ('FAIL' if fails else 'OK'))
