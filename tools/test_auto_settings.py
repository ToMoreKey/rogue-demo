# 自動設定: 回復スキルのHP・薬の自動使用・HPを払うスキルの下限
from playwright.sync_api import sync_playwright
import os
HTML = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'index.html'))
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name, '' if ok else info)
    if not ok: fails.append(name)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 400, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + HTML + '?notitle'); pg.wait_for_timeout(900)
    r = pg.evaluate("""() => { const R = window.__rogue, G = R.G, o = {};
      G.tutorial = null; const p = G.p; p.potions = { hp: 3, mp: 3 }; G.run = { enemy: { hp: 10, def: 0, atk: 1 }, skillCt: {}, potions: { hp: 0, mp: 0 } };
      const a = R.autoCfg();
      o.def = JSON.stringify(a);
      // 既定は薬OFF → 使われない
      p.hp = Math.floor(R.maxHp(p) * 0.2); R.autoPotions(); o.offKeep = p.potions.hp === 3;
      // HP薬ON: 40%未満で使う / 40%以上は使わない
      a.potHp.on = true; a.potHp.at = 40; R.autoPotions(); o.hpUsed = p.potions.hp === 2;
      p.hp = Math.floor(R.maxHp(p) * 0.6); R.autoPotions(); o.hpNo = p.potions.hp === 2;
      // MP薬
      a.potMp.on = true; a.potMp.at = 20; p.mp = Math.floor(R.maxMp(p) * 0.1); R.autoPotions(); o.mpUsed = p.potions.mp === 2;
      p.mp = R.maxMp(p); R.autoPotions(); o.mpFull = p.potions.mp === 2;
      // 薬が無ければ何も起きない
      p.potions.hp = 0; p.hp = 1; R.autoPotions(); o.zero = p.potions.hp === 0;
      // チュートリアル中は使わない
      p.potions.hp = 3; G.tutorial = { done: false, step: 2 }; R.autoPotions(); o.tut = p.potions.hp === 3; G.tutorial = null;
      // 保存値の整頓
      const s = R.autoSanitize({ healAt: 5, potHp: { on: 1, at: 95 }, minHp: 33 }); o.san = [s.healAt, s.potHp.at, s.potHp.on, s.minHp, s.potMp.at].join(',');
      // HPを払うスキルの下限
      R.SK.__t = { id: '__t', name: 't', type: 'atk', hits: 1, mult: 1, mp: 0, ct: 1, hpCost: 0.2, desc: '' };
      a.minHp = 50; p.hp = Math.floor(R.maxHp(p) * 0.4); o.sacLow = R.sacrificeOk('__t') === false;
      p.hp = R.maxHp(p); o.sacHigh = R.sacrificeOk('__t') === true; a.minHp = 90; p.hp = Math.floor(R.maxHp(p) * 0.8); o.sacLimit = R.sacrificeOk('__t') === false;
      delete R.SK.__t; G.run = null;
      // 設定画面: +/−で10%刻み、上下限
      R.openAutoModal(); a.healAt = 80; R.ACTS.autoSet({ k: 'healAt', d: '10' }); const h1 = a.healAt; R.ACTS.autoSet({ k: 'healAt', d: '10' }); R.ACTS.autoSet({ k: 'healAt', d: '10' }); o.step = [h1, a.healAt].join(',');
      R.ACTS.autoTog({ k: 'potMp' }); o.tog = a.potMp.on === false;
      o.ui = document.querySelector('#m-sheet').textContent.includes('自動設定') && document.querySelector('#m-sheet .auto-panel').textContent.includes('90%');
      // データタブ（ステータス）にも同じ設定がある
      R.closeModal(); G.view = 'status'; R.renderAll(); const ap = document.querySelectorAll('#view-status .auto-panel, .auto-panel'); o.dataTab = ap.length > 0 && ap[0].textContent.includes('回復スキルを使うHP');
      const before = R.autoCfg().minHp; R.ACTS.autoSet({ k: 'minHp', d: '-10' }); o.dataSync = R.autoCfg().minHp === before - 10 && ap[0].textContent.includes((before - 10) + '%');
      // タイトルのオプションにもある
      R.showOptions(); o.title = !!document.querySelector('#options-screen .auto-panel') && document.querySelector('#options-screen').textContent.includes('自動設定');
      R.ACTS.autoTog({ k: 'potHp' }); o.titleTog = document.querySelector('#options-screen .auto-panel').textContent.includes('生命の薬を自動で使う：OFF');
      return o; }""")
    print(r)
    check('既定は薬OFF・回復80%・下限50%', r['def'] == '{"healAt":80,"potHp":{"on":false,"at":40},"potMp":{"on":false,"at":20},"minHp":50}', r['def'])
    check('薬OFFなら使われない', r['offKeep'])
    check('HP薬: 下回ったら使い、以上なら使わない', r['hpUsed'] and r['hpNo'], r)
    check('MP薬: 下回ったら使い、満タンなら使わない', r['mpUsed'] and r['mpFull'], r)
    check('薬が0・チュートリアル中は使わない', r['zero'] and r['tut'], r)
    check('保存値は10%刻み・10〜90%に整う', r['san'] == '10,90,true,30,20', r['san'])
    check('HPを払うスキル: 下限未満では使わない', r['sacLow'] and r['sacHigh'] and r['sacLimit'], r)
    check('設定画面: 10%刻みで上限90%・ON/OFF', r['step'] == '90,90' and r['tog'] and r['ui'], r)
    check('データタブにも自動設定があり、操作が反映される', r['dataTab'] and r['dataSync'], r)
    check('タイトルのオプションにも自動設定があり、操作が反映される', r['title'] and r['titleTog'], r)
    check('JSエラーなし', not errs, errs)
    b.close()
print('RESULT: OK' if not fails else 'RESULT: FAIL ' + str(fails))
