#!/usr/bin/env python3
"""キャラ別 Lv/EXP/SP/塔コイン/最高階 と 追いつき補正の検証"""
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d)
    F += 0 if c else 1
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(400)
    ev = pg.evaluate
    ev("() => { const R=__rogue; G.tutorial={done:true}; G._charSelectOpen=false; G.run=null; G.p=R.newPlayer(); }")
    r = ev("""() => { const R=__rogue,p=G.p;
      p.lv=50;p.exp=7;p.sp=20;p.tower.coins=33;p.tower.best=12;
      R.ACTS.changeSkin({id:'stella'});
      const s={lv:p.lv,sp:p.sp,coins:p.tower.coins,best:p.tower.best};
      p.lv=5;p.tower.coins=4;
      R.ACTS.changeSkin({id:'ruby'});
      return {s, back:{lv:p.lv,exp:p.exp,sp:p.sp,coins:p.tower.coins,best:p.tower.best}, max:R.maxLvAll(p), tb:R.towerBestAll(p)}; }""")
    check('別キャラは独立(Lv1/コイン0)で開始', r['s']['lv'] == 1 and r['s']['coins'] == 0 and r['s']['best'] == 0, r)
    check('戻ると元の値が復元', r['back'] == {'lv':50,'exp':7,'sp':20,'coins':33,'best':12}, r)
    check('maxLvAll/towerBestAll', r['max'] == 50 and r['tb'] == 12, r)
    r = ev("""() => { const R=__rogue,p=G.p,f=g=>{p.chars.stella.lv=140;p.lv=140-g;return R.expCatchup(p)}; return [f(0),f(9),f(10),f(19),f(20),f(39),f(40),f(69)]; }""")
    check('倍率テーブル', r == [1,1,1.5,1.5,2,2,3,3], r)
    r = ev("""() => { const R=__rogue,p=G.p; p.lv=140-70; p.chars.ruby.lv=140; p.statOwner='stella'; return R.expCatchup(p); }""")
    check('差70で×4', r == 4, r)
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT:', 'OK' if F == 0 else 'NG (%d)' % F)
