#!/usr/bin/env python3
"""胸ゆれ: 対応衣装の立ち絵に重ね絵が付く／攻撃絵に切り替わると追従／ステラ・クロエの攻撃絵はゆらさない／おまけ装備のレイヤーが立ち絵の後ろに残る"""
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(500)
    r = pg.evaluate("""() => { const R = window.__rogue, G = R.G; G.p = R.newPlayer(); const o = {};
      const all = ['ruby', 'stella', 'silia', 'chloe'], keys = ['swim', 'nurse', 'sailor', 'blazer', 'towel'];
      o.idle = all.every(id => keys.filter(k => id !== 'stella' || /^(swim|nurse)$/.test(k)).every(k => R.chestFor(R.OUTFIT_IMG[k + '_' + id].img)));   // ステラの sailor/blazer/towel は si:0（立ち絵は揺らさない設定）
      o.atk = { ruby: !!R.chestFor(R.OUTFIT_IMG.swim_ruby.atk), silia: !!R.chestFor(R.OUTFIT_IMG.swim_silia.atk), stella: !!R.chestFor(R.OUTFIT_IMG.swim_stella.atk), chloe: !!R.chestFor(R.OUTFIT_IMG.swim_chloe.atk) };
      const sk = R.CHAR_SKINS.find(s => s.id === 'ruby'); G.p.gacha = { outfit: { ruby: 'swim' }, eq: { back: 'c_back_wing' } };
      const d = document.createElement('div'); d.className = 'cos-stage'; d.style.cssText = 'width:100px;height:100px'; d.innerHTML = R.skinArt(sk, 'width:100px;height:100px') + R.cosOverlayHtml(G.p); document.body.appendChild(d);
      const cw = d.querySelector('.cw'), ov = d.querySelector('.cw-ov'), base = d.querySelector('.cw-base'), cos = d.querySelector('.cos-ov');
      o.z = cw ? +getComputedStyle(cw).zIndex : -1; o.zc = cos ? +getComputedStyle(cos).zIndex : -1;
      o.gif = ['ruby','stella','silia','chloe'].every(id => ['wind','atk','follow'].every(n => R.chestFor(R.GIF_MOTION[id][n]))) && !!R.chestFor(R.GIF_MOTION.sailor_ruby.atk) && !!R.chestFor(R.GIF_MOTION.t3_chloe.atk) && !R.chestFor(R.GIF_MOTION.dain.atk);
      base.src = R.OUTFIT_IMG.swim_ruby.atk; return new Promise(res => setTimeout(() => { o.follow = ov.getAttribute('src') === R.OUTFIT_IMG.swim_ruby.atk && ov.classList.contains('cw-atk'); res(o); }, 60)); }""")
    check('4キャラ×5衣装の立ち絵に胸ゆれの領域がある', r['idle'], r)
    check('攻撃絵: ルビィ・シリアは胸ゆれあり、ステラ・クロエはなし', r['atk']['ruby'] and r['atk']['silia'] and not r['atk']['stella'] and not r['atk']['chloe'], r)
    check('GIF由来の構え・攻撃・余韻のコマにも、立ち絵と同じ胸ゆれの領域が付く（ダイン・リオは対象外）', r['gif'], r)
    check('攻撃絵に切り替わると重ね絵も追従して右ゆれが始まる', r['follow'], r)
    check('おまけ装備のレイヤー（翼など）は立ち絵の後ろ（立ち絵のz-indexが上）', r['z'] > r['zc'], r)
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT:', 'OK' if F == 0 else 'NG (%d)' % F); raise SystemExit(1 if F else 0)
