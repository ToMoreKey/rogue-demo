# D2: ステラ追加6ルート（連剣・重ね構え・剣気／剛連・剛重ね・剣神）と新仕組み（回数増・重ねがけ・使うたび層）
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
      const mk = () => { G.tutorial = null; G.p = R.newPlayer(); const p = G.p; p.skin = 'stella'; R.syncActiveCharState(p); p.ending = true; p.sp = 999; p.lv = 60; return p; };
      let p = mk(); o.n = R.getCharTrees('stella').length;
      const learn = (base, rt, amt, skill) => { p = mk(); R.ACTS.spAlloc({ tree: 'sword', amount: 15 }); if (base === 'warrior') { R.ACTS.spAlloc({ tree: 'sword_a', amount: 15 }); R.ACTS.spAlloc({ tree: 'warrior', amount: 10 }); } else {} R.ACTS.spAlloc({ tree: base + '_' + rt, amount: amt }); return !!p.skills[skill]; };
      o.l = [learn('sword','d',15,'thousandBlades'), learn('sword','e',15,'swordSaint'), learn('sword','f',15,'swordAuraBurst'), learn('warrior','d',20,'manySwords'), learn('warrior','e',20,'warGodPeak'), learn('warrior','f',20,'heavenSwordBurst')];
      const fresh = (def) => { G.run = { enemy: { hp: 1e12, maxHp: 1e12, def: def || 0, atk: 1, name: 'x' }, skillCt: {}, potions: { hp: 0, mp: 0 }, gen: null, turn: 0 }; p.hp = R.maxHp(p); p.mp = 99999; };
      const dmg = (id, n) => { let t = 0; for (let i = 0; i < (n || 30); i++) { const g = G.run && G.run.gen; fresh(); G.run.gen = g || null; const h0 = G.run.enemy.hp; p.skills[id] = true; p.equippedSkills = [id, null, null]; R.playerAct(); t += h0 - G.run.enemy.hp; } return t / (n || 30); };
      p = mk();
      // 回数増: 乱れ斬りが +1 回で 4→5 回
      fresh(); const h4 = (() => { p.skills.midnightSlash = true; p.equippedSkills = ['midnightSlash', null, null]; R.playerAct(); return G.run.enemy.hp; })(); const a4 = 1e12 - h4;
      fresh(); R.useSkillEffect('swordAuraCycle'); p.skills.midnightSlash = true; p.equippedSkills = ['midnightSlash', null, null]; R.playerAct(); const a5 = 1e12 - G.run.enemy.hp; o.hits = a5 / a4;
      // 重ねがけ: 重ね構えを撃ち直すと rcs が増え、上限4
      fresh(); for (let i = 0; i < 6; i++) { delete G.run.skillCt.stackStance; R.useSkillEffect('stackStance'); } o.rcs = G.run.gen.rcs; o.atkM = R.genBuffMult(G.run, 'atk');
      // 剣聖の極み: 重なり数×2.5倍 → 全消費
      fresh(); R.useSkillEffect('stackStance'); delete G.run.skillCt.stackStance; R.useSkillEffect('stackStance'); o.rcs1 = G.run.gen.rcs; p.skills.swordSaint = true; p.equippedSkills = ['swordSaint', null, null]; R.playerAct(); o.rcsAfter = G.run.gen && G.run.gen.rcs;
      // 使うたび層: 剣気の目覚め中に攻撃スキルを使うと層が増える（通常攻撃は増えない）
      fresh(); R.useSkillEffect('auraAwaken'); p.skills.strike = true; p.equippedSkills = ['strike', null, null]; R.playerAct(); o.stk1 = G.run.gen.stk; delete G.run.skillCt.strike; R.playerAct(); o.stk2 = G.run.gen.stk;
      // 剣気斬: 層を使い切る
      p.skills.auraSlash = true; p.equippedSkills = ['auraSlash', null, null]; R.playerAct(); o.stkAfter = G.run.gen && G.run.gen.stk;
      return o; }""")
    check('ステラのツリーが9本→15本', r['n'] == 15, r)
    check('新6ルートが取れる', all(r['l']), r['l'])
    check('剣気循環で攻撃スキルの回数+1（4→5回）', 1.15 < r['hits'] < 1.35, r)
    check('重ね構えは撃ち直すたび重なり、上限4', r['rcs'] == 4 and abs(r['atkM'] - 1.25 * 2.0) < 0.01, r)
    check('剣聖の極みで重なりを使い切る', r['rcs1'] == 1 and r['rcsAfter'] == 0, r)
    check('剣気は攻撃スキルを使うたび溜まり、剣気斬で使い切る', r['stk1'] == 1 and r['stk2'] == 2 and r['stkAfter'] == 0, r)
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: ' + ('FAIL' if fails else 'OK'))
