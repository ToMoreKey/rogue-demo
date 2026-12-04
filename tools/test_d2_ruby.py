# D2: ルビィ追加6ルート（MP障壁・全放出・吸収／大障壁・極限放出・逆流）と新仕組み（MP肩代わり・MP全消費・MP吸収・MP消費軽減）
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
      const mk = () => { G.tutorial = null; G.p = R.newPlayer(); const p = G.p; p.skin = 'ruby'; R.syncActiveCharState(p); p.ending = true; p.sp = 999; p.lv = 60; return p; };
      let p = mk(); o.n = R.getCharTrees('ruby').length;
      const learn = (base, rt, amt, skill) => { p = mk(); R.ACTS.spAlloc({ tree: 'magic', amount: 15 }); if (base === 'mage') { R.ACTS.spAlloc({ tree: 'magic_a', amount: 15 }); R.ACTS.spAlloc({ tree: 'mage', amount: 10 }); } R.ACTS.spAlloc({ tree: base + '_' + rt, amount: amt }); return !!p.skills[skill]; };
      o.l = [learn('magic','d',15,'azureBarrier'), learn('magic','e',15,'starSea'), learn('magic','f',15,'manaBackflow'), learn('mage','d',20,'absoluteWard'), learn('mage','e',20,'endMagicCannon'), learn('mage','f',20,'manaTide')];
      p = mk();
      const fresh = (mpRatio) => { G.run = { enemy: { hp: 1e12, maxHp: 1e12, def: 0, atk: 300, name: 'x' }, skillCt: {}, potions: { hp: 0, mp: 0 }, gen: null, turn: 0 }; p.hp = R.maxHp(p); p.mp = Math.round(R.maxMp(p) * (mpRatio === undefined ? 1 : mpRatio)); };
      const act = (id) => { p.skills[id] = true; p.equippedSkills = [id, null, null]; R.playerAct(); };
      // MP肩代わり: 魔力の障壁中は同じ被弾でHPの減りが小さく、MPが減る
      fresh(); const h0 = p.hp; R.enemyAct(); const base = h0 - p.hp;
      fresh(); R.useSkillEffect('manaBarrier'); const m0 = p.mp, h1 = p.hp; R.enemyAct(); o.shield = (h1 - p.hp) / base; o.mpPaid = m0 - p.mp;
      // MPが無ければ肩代わりできない
      fresh(0); R.useSkillEffect('manaBarrier'); p.mp = 0; const h2 = p.hp; R.enemyAct(); o.noMp = (h2 - p.hp) / base;
      // 全放出: MP満タンと半分で倍率が比例（MPは0になる）
      const dm = (id, ratio) => { let t = 0; for (let i = 0; i < 20; i++) { fresh(ratio); const e0 = G.run.enemy.hp; act(id); t += e0 - G.run.enemy.hp; o.mpAfter = p.mp; } return t / 20; };
      const full = dm('manaRelease', 1), half = dm('manaRelease', 0.5); o.allRatio = half / full; o.mpAfter0 = o.mpAfter;
      // 魔力の逆流: MP満タンなら×1.5
      const bf = dm('manaBackflow', 1), bh = dm('manaBackflow', 0.9); o.back = bf / bh;
      // 吸魔の矢: 当てるたびMP回復
      fresh(0.5); const mb = p.mp; act('drainArrow'); o.drain = p.mp - mb;
      // MP消費軽減
      fresh(); const c0 = R.skillMpCost(p, R.SK.drainBarrage); R.useSkillEffect('mageSurge'); o.cost = R.skillMpCost(p, R.SK.drainBarrage) / c0;
      return o; }""")
    check('ルビィのツリーが9本→15本', r['n'] == 15, r)
    check('新6ルートが取れる', all(r['l']), r['l'])
    check('MP障壁: 被ダメの約6割をMPが肩代わり', 0.3 < r['shield'] < 0.5 and r['mpPaid'] > 0, r)
    check('MP障壁: MPが無ければ肩代わりしない', r['noMp'] > 0.95, r)
    check('全放出: 倍率はMP量に比例しMPは0になる', 0.4 < r['allRatio'] < 0.6 and r['mpAfter0'] == 0, r)
    check('魔力の逆流: MP満タンで×1.5', 1.3 < r['back'] < 1.7, r)
    check('吸収: 当てるたびMPが回復', r['drain'] > 0, r)
    check('魔導の昂り: MP消費が70%', 0.65 < r['cost'] < 0.75, r)
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: ' + ('FAIL' if fails else 'OK'))
