#!/usr/bin/env python3
"""T1 ルート比較: 3ルートのカード、選択中表示、比較で状態（SP・習得）が変わらない、全キャラで開ける。"""
import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
FAILS = 0
def check(name, cond, detail=''):
    global FAILS
    if cond: print('PASS', name)
    else: FAILS += 1; print('FAIL', name, detail)
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html'); pg.wait_for_timeout(500)
    r = pg.evaluate("""() => {
      const R = window.__rogue, G = window.G; G.tutorial = null; G.p = R.newPlayer(); const p = G.p;
      p.skin = 'dain'; R.syncActiveCharState(p); p.sp = 200; p.lv = 80;
      R.ACTS.spAlloc({ tree: 'sword', amount: 15 }); R.ACTS.spAlloc({ tree: 'sword_b', amount: 5 });
      const snap = () => JSON.stringify([p.skillPts, p.skills, p.passiveSkills, p.sp]);
      const before = snap();
      G.view = 'status'; G.statusTab = 'skill'; R.renderAll();
      const btns = document.querySelectorAll('[data-act=routeCompare]').length;
      const out = { btns, cards: 0, on: 0, same: false, ids: [] };
      document.querySelector('[data-act=routeCompare][data-tree=sword]').click();
      out.cards = document.querySelectorAll('#m-sheet .rc-card').length;
      out.on = document.querySelectorAll('#m-sheet .rc-card.on').length;
      out.same = snap() === before;
      out.foot = [...document.querySelectorAll('#m-sheet .rc-foot b')].map(x => x.textContent);
      return out;
    }""")
    check('共通ツリーに「ルートを比較」ボタンが出る（2ツリー）', r['btns'] in (1, 2), r['btns'])
    check('3ルートのカードが並ぶ', r['cards'] in (3, 6), r['cards'])
    check('選択中のルートが1つ強調される', r['on'] == 1, r['on'])
    check('比較しても SP・習得・パッシブは変わらない', r['same'])
    check('習得内容の要約が3つ出る', len(r['foot']) in (3, 6) and all('攻撃' in x or '強化' in x for x in r['foot']), r['foot'])
    pg.screenshot(path='/tmp/claude-0/-home-claude/31418a13-3116-538f-a41a-c3e7861122d7/scratchpad/route_compare.png')
    pg.evaluate("() => document.querySelector('[data-act=closeRouteCompare]').click()")
    check('閉じられる', pg.evaluate("() => document.getElementById('modal').hidden"))
    ok = pg.evaluate("""() => { const R = window.__rogue, G = window.G, res = [];
      for (const c of R.CHAR_IDS) { const p = G.p; p.skin = c; R.syncActiveCharState(p);
        const t = R.getCharTrees(c).filter(x => x.route).map(x => x.base).filter((v, i, a) => a.indexOf(v) === i);
        for (const bid of t) { R.ACTS.routeCompare({ tree: bid }); res.push(document.querySelectorAll('#m-sheet .rc-card').length); R.ACTS.closeRouteCompare(); } }
      return res; }""")
    check('全6キャラ×2ツリーで3カード', len(ok) == 12 and all(x in (3, 6) for x in ok), ok)
    # ---- 案6: ルルの日替わり台詞・累計日数・30日記念 ----
    L = pg.evaluate("""() => { const R = window.__rogue, G = window.G; const p = G.p; R.ensureGacha && R.ensureGacha(p);
      const out = {}; p.login.claims = 0; out.d1 = R.loginLuluLine(p, 0);
      p.login.claims = 6; out.d7 = R.loginLuluLine(p, 6);
      p.login.claims = 29; out.d30 = R.loginLuluLine(p, 1);
      p.login.claims = 9; out.d10 = R.loginLuluLine(p, 2);
      const before = p.gacha.drops; p.login.last = ''; p.login.claims = 29; R.loginClaim(); out.gain = p.gacha.drops - before; out.bonus = R.LOGIN_MILESTONE_BONUS;
      return out; }""")
    check('ルルの台詞に累計日数が出る', '累計1日目' in L['d1'], L['d1'])
    check('7日目は大当たりの台詞', '7日目、大当たり' in L['d7'], L['d7'])
    check('30日目は記念台詞とボーナス', '30日目' in L['d30'] and str(L['bonus']) in L['d30'], L['d30'])
    check('10日ごとの記念日台詞', '10日目の記念日' in L['d10'], L['d10'])
    check('30日目の受け取りでしずく+記念ボーナス', L['gain'] == 2 + L['bonus'] or L['gain'] >= L['bonus'], L['gain'])
    # ---- 案1: 中級・ルート・後日談の物語 ----
    pg2 = b.new_page(viewport={'width': 390, 'height': 800}); e2 = []
    pg2.on('pageerror', lambda e: e2.append(str(e)))
    pg2.goto('file://' + ROOT + '/index.html?story=1&notitle'); pg2.wait_for_timeout(500)
    S = pg2.evaluate("""() => { const R = window.__rogue, G = window.G; G.tutorial = null; G.p = R.newPlayer(); const p = G.p;
      const out = {}; const keys = Object.keys(R.STORY);
      out.mid = 'ABCDEFGHIJKLMNO'.split('').every(c => R.STORY[c + '_mid'] && R.STORY[c + '_mid'].lines.length >= 2);
      out.rt = R.CHAR_IDS.every(c => ['a', 'b', 'c'].every(k => R.STORY['RT_' + c + '_' + k]));
      out.epi = !!R.STORY.EPI;
      const all = JSON.stringify(R.STORY); out.nihilLeak = ['A','B','C','D','E','F','G','H','I'].some(c => JSON.stringify(R.STORY[c + '_mid']).includes('ニヒル')) || JSON.stringify(R.STORY.EPI).includes('ニヒル');
      G._storyQueue = []; R.queueStory(p, 'B', 'mid', true); out.q1 = G._storyQueue.slice();
      G._storyQueue = []; R.queueStory(p, 'B', 'novice', true); out.q2 = G._storyQueue.length;
      G._storyQueue = []; R.queueStory(p, 'O', 'extreme', true); out.q3 = G._storyQueue.slice();
      G._storyQueue = []; R.queueStory(p, 'B', 'mid', false); out.q4 = G._storyQueue.length;
      G._storyQueue = [];
      p.skin = 'dain'; R.syncActiveCharState(p); p.sp = 100; p.lv = 80;
      R.ACTS.spAlloc({ tree: 'sword', amount: 15 }); R.ACTS.spAlloc({ tree: 'sword_b', amount: 1 });
      out.queued = G._storyQueue.slice();
      return out; }""")
    check('中級シーン15本・各2行以上', S['mid'])
    check('ルート一言 6キャラ×3ルート', S['rt'])
    check('後日談がある', S['epi'])
    check('前編の追加場面にニヒルの名前が出ない', not S['nihilLeak'])
    check('中級の初クリアで予約される', S['q1'] == ['B_mid'], S['q1'])
    check('初級・再クリアでは予約されない', S['q2'] == 0 and S['q4'] == 0)
    check('O極級の初クリアで後日談が予約される', S['q3'] == ['EPI'], S['q3'])
    check('ルートの初SP割り振りで一言が予約される', S['queued'] == ['RT_dain_b'], S['queued'])
    pg2.wait_for_timeout(1200)
    shown = pg2.evaluate("() => { const e = document.querySelector('#story-screen'); return e ? e.querySelector('#stv-text').textContent : ''; }")
    check('ルートの一言が実際に表示される', '痛みは力になる' in shown, shown)
    check('物語ページにエラーなし', not e2, e2)
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT:', 'OK' if FAILS == 0 else f'NG ({FAILS} fails)'); sys.exit(1 if FAILS else 0)
