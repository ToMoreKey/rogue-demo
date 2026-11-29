# M1: 男キャラ（ダイン=重戦士・リオ=弓使い）の追加が6人体制で壊れていないか
from playwright.sync_api import sync_playwright
import os, json
HTML = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'index.html'))
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name, '' if ok else info)
    if not ok: fails.append(name)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 400, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + HTML + '?notitle'); pg.wait_for_timeout(900)
    r = pg.evaluate("""() => { const R = window.__rogue, out = {};
      out.ids = R.CHAR_IDS.slice();
      for (const c of ['dain', 'rio']) {
        const trees = R.getCharTrees(c), bad = [], ids = new Set();
        for (const t of trees) for (const m of t.milestones) { if (m.id) { ids.add(m.id); if (!R.SK[m.id]) bad.push('nosk:' + m.id); else if (!R.SK_ORDER.includes(m.id)) bad.push('noorder:' + m.id); if (!R.SKILL_FX_MAP[m.id]) bad.push('nofx:' + m.id); } }
        const sk = CHAR_SKINS_FIND(c);
        out[c] = { trees: trees.length, bad, skills: ids.size, skin: !!sk, imgs: sk ? [!!sk.img, !!sk.atk, [3, 4, 5].every(t => sk.tiers[t] && sk.tiers[t].img && sk.tiers[t].atk)] : null,
          meta: !!R.CHAR_CLASS_META[c], tut: R.getCharTutorialTarget(c).skillId, chars: !!G.p.chars[c], star5: R.ARMOR_STAR5_NAMES ? R.ARMOR_STAR5_NAMES[c] : 'n/a' };
      }
      function CHAR_SKINS_FIND(c) { return (window.__rogue.CHAR_SKINS || []).find(s => s.id === c); }
      return out; }""")
    check('CHAR_IDSが6人', r['ids'] == ['stella', 'ruby', 'silia', 'chloe', 'dain', 'rio'], r['ids'])
    for c in ('dain', 'rio'):
        d = r[c]
        check(f'{c}: ツリー7本(ダイン・リオは3ルートで9本)・メタ・チュートリアル目標・保存枠', d['trees'] == (9 if c in ('dain', 'rio') else 7) and d['meta'] and d['chars'] and d['tut'] in ('shieldBash', 'aimShot'), d)
        check(f'{c}: ツリーのスキルが全て定義済み・順序表・演出つき', not d['bad'] and d['skills'] >= 20, d)
    # 選択→ダンジョン開始→戦闘が回る（各キャラで数ティック）
    for c in ('dain', 'rio'):
        res = pg.evaluate("""(c) => { const R = window.__rogue; R.setHeadless(true); R.noTimer(true); G.tutorial = { done: true }; G._charSelectOpen = false;
          G.p = R.newPlayer(); G.p.skin = c; R.syncActiveCharState && R.syncActiveCharState(G.p);
          G.p.sp = 99; const trees = R.getCharTrees(c); const first = trees[0];
          const m = first.milestones.find(x => x.id && x.sp <= 3); G.p.skillPts[first.id] = 3; G.p.skills[m.id] = true; G.p.equippedSkills[0] = m.id;
          R.startRun('A', 'novice'); R.nextFloor(); for (let i = 0; i < 60 && G.run; i++) R.tick(); return { ok: !!G.run || !!G.last, skill: m.id }; }""", c)
        check(f'{c}: 戦闘が数十ティック動く', res['ok'], res)
    # セーブ→ロードで男キャラのデータが残る
    sv = pg.evaluate("""() => { const R = window.__rogue; G.p = R.newPlayer(); G.p.skin = 'rio'; G.p.chars.rio.skillPts.sword = 5; R.save(); const raw = localStorage.getItem(R.SAVE_KEY || 'rogue_test_save_v1'); R.load && R.load(); return { skin: G.p.skin, pts: G.p.chars.rio.skillPts.sword, dain: !!G.p.chars.dain }; }""")
    check('セーブ→ロード後もrioの振り分け・dain枠が残る', sv['skin'] == 'rio' and sv['pts'] == 5 and sv['dain'], sv)
    check('ページエラーなし', not errs, errs[:3])
    b.close()
print('RESULT: OK' if not fails else 'RESULT: FAIL ' + ','.join(fails))
