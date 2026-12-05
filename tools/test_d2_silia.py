# D2: シリア追加6ルート（鏡の守り・加護の盾・破盾の裁き／聖鏡・聖盾・裁きの盾砕き）と新仕組み（反射・バリア補充・破盾）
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
      const mk = () => { G.tutorial = null; G.p = R.newPlayer(); const p = G.p; p.skin = 'silia'; R.syncActiveCharState(p); p.ending = true; p.sp = 999; p.lv = 60; return p; };
      let p = mk(); o.n = R.getCharTrees('silia').length;
      const learn = (base, rt, amt, skill) => { p = mk(); R.ACTS.spAlloc({ tree: 'life', amount: 15 }); if (base === 'cleric') { R.ACTS.spAlloc({ tree: 'life_a', amount: 15 }); R.ACTS.spAlloc({ tree: 'cleric', amount: 10 }); } R.ACTS.spAlloc({ tree: base + '_' + rt, amount: amt }); return !!p.skills[skill]; };
      o.l = [learn('life','d',15,'holyMirrorJudgment'), learn('life','e',15,'holyShieldGuard'), learn('life','f',15,'sanctuaryHammer'), learn('cleric','d',20,'divineMirrorRetribution'), learn('cleric','e',20,'godShieldMiracle'), learn('cleric','f',20,'holyVerdictHammer')];
      p = mk();
      const fresh = () => { G.run = { enemy: { hp: 1e12, maxHp: 1e12, def: 0, atk: 300, name: 'x' }, skillCt: {}, potions: { hp: 0, mp: 0 }, gen: null, turn: 0, barrier: 0 }; p.hp = R.maxHp(p); p.mp = 99999; };
      const act = (id) => { p.skills[id] = true; p.equippedSkills = [id, null, null]; R.playerAct(); };
      // 反射: 反射の加護中は、被弾のたび敵が約40%返しを受ける
      fresh(); R.useSkillEffect('reflectBless'); const e0 = G.run.enemy.hp, h0 = p.hp; R.enemyAct(); const taken = h0 - p.hp; o.reflect = (e0 - G.run.enemy.hp) / Math.max(1, taken);
      // 聖鏡の裁き: 攻撃後に反射が付く
      fresh(); act('holyMirrorJudgment'); const e1 = G.run.enemy.hp, h1 = p.hp; R.enemyAct(); o.reflectX = (e1 - G.run.enemy.hp) / Math.max(1, h1 - p.hp);
      // バリア補充・回復/攻撃でバリア+1
      fresh(); R.useSkillEffect('guardPrayer'); o.b0 = G.run.barrier; p.hp = Math.floor(R.maxHp(p) * 0.5); p.skills.heal = true; R.useSkillEffect('heal'); o.b1 = G.run.barrier; act('strike'); o.b2 = G.run.barrier;
      fresh(); R.useSkillEffect('blessChain'); R.playerAct(); R.playerAct(); o.refill = G.run.barrier;
      // 破盾: バリアが多いほど強く、使い切る
      const dm = (bar) => { let t = 0; for (let i = 0; i < 20; i++) { fresh(); G.run.barrier = bar; const e = G.run.enemy.hp; act('judgmentShield'); t += e - G.run.enemy.hp; o.barAfter = G.run.barrier; } return t / 20; };
      const d0 = dm(0), d5 = dm(5); o.breakRatio = d5 / d0; o.barAfterBreak = o.barAfter;
      return o; }""")
    check('シリアのツリーが9本→15本', r['n'] == 15, r)
    check('新6ルートが取れる', all(r['l']), r['l'])
    check('反射: 反射の加護中、被ダメの約40%を敵に返す', 0.3 < r['reflect'] < 0.5, r)
    check('反射: 聖鏡の裁きの後、被ダメの約60%を返す', 0.5 < r['reflectX'] < 0.7, r)
    check('護りの祈り: バリア3回、回復や攻撃のたび+1', r['b0'] == 3 and r['b1'] >= 4 and r['b2'] >= 5, r)
    check('加護の連唱: 毎ターンバリアが補充される', r['refill'] >= 2, r)
    check('破盾: バリア5で約2倍（5倍→10倍）、バリアは使い切る', 1.6 < r['breakRatio'] < 2.4 and r['barAfterBreak'] == 0, r)
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: ' + ('FAIL' if fails else 'OK'))
