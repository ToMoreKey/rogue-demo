# 3本目ルート（ステラ闘気/ルビー魔力循環/シリア加護/クロエ奇襲）の仕組みテスト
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
      const setup = (cid, tree, rt) => { G.tutorial = null; G.p = R.newPlayer(); const p = G.p; p.skin = cid; R.syncActiveCharState(p); p.ending = true; p.sp = 999; p.lv = 60;
        R.ACTS.spAlloc({ tree, amount: 15 }); R.ACTS.spAlloc({ tree: tree + '_' + rt, amount: 15 });
        G.run = { enemy: { hp: 1e12, maxHp: 1e12, def: 0, atk: 1 }, skillCt: {}, potions: { hp: 0, mp: 0 }, gen: null, turn: 0 }; p.hp = R.maxHp(p); p.mp = R.maxMp(p); return p; };
      // ステラ: 当てるたび層
      let p = setup('stella', 'sword', 'c'); o.sLearn = !!p.skills.fightSlash;
      R.useSkillEffect('spiritStance'); const m0 = R.genBuffMult(G.run, 'atk'); p.equippedSkills = ['spiritStance', null, null]; R.playerAct(); R.playerAct(); o.sStk = G.run.gen && G.run.gen.stk; o.sUp = R.genBuffMult(G.run, 'atk') > m0;
      // ルビー: MP回復とMP割合
      p = setup('ruby', 'magic', 'c'); o.rLearn = !!p.skills.overflowMana;
      R.useSkillEffect('manaSpring'); p.mp = 0; p.equippedSkills = ['manaSpring', null, null]; R.playerAct(); o.rMp = p.mp > 0;
      // シリア: 回復で層
      p = setup('silia', 'life', 'c'); o.liLearn = !!p.skills.prayerGrace;
      R.useSkillEffect('prayerGrace'); p.hp = Math.floor(R.maxHp(p) * 0.5); R.useSkillEffect('heal'); R.useSkillEffect('heal'); o.liStk = G.run.gen && G.run.gen.stk;
      // クロエ: 会心率
      p = setup('chloe', 'sword', 'c'); o.cLearn = !!p.skills.assassinFlash;
      R.useSkillEffect('creepingShadow'); o.cCrit = G.run.gen && G.run.gen.critAdd;
      return o; }""")
    check('ステラ闘気: 習得・当てるたび層が増える', r['sLearn'] and (r['sStk'] or 0) >= 1 and r['sUp'], r)
    check('ルビー魔力循環: 習得・毎ターンMP回復', r['rLearn'] and r['rMp'], r)
    check('シリア加護: 習得・回復で層が増える', r['liLearn'] and r['liStk'] == 2, r)
    check('クロエ奇襲: 習得・会心率が乗る', r['cLearn'] and r['cCrit'] == 0.3, r)
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: ' + ('FAIL' if fails else 'OK'))
