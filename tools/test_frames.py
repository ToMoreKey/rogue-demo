#!/usr/bin/env python3
"""戦闘の追加フレーム: 絵が無ければ現行どおり／被弾・ピンチ・勝利・構え→攻撃→余韻の切替／衣装を着ているときは使わない"""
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
    r = pg.evaluate("""() => new Promise(done => { const R = window.__rogue, G = R.G; G.p = R.newPlayer(); G.p.skin = 'ruby'; delete R.GIF_MOTION.ruby; G.run = {}; const o = {};
      const px = c => 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7#' + c;
      const sk = R.CHAR_SKINS.find(s => s.id === 'ruby'), fr = R.skinFrames(sk);
      document.querySelectorAll('#spr-player,#f-player').forEach(e => e.remove()); const box = document.createElement('div'); box.id = 'spr-player'; box.innerHTML = '<img class="sprite sprite-img" src="' + fr.img + '">'; document.body.appendChild(box);
      const img = box.querySelector('img'), src = () => img.getAttribute('src');
      delete R.CHAR_FRAMES.ruby; o.none = R.extraFrame(sk, 'hit') === null; R.poseFlash('hit', 100); o.noneSame = src() === fr.img;
      R.CHAR_FRAMES.ruby = { wind: px('w'), follow: px('f'), hit: px('h'), win: px('v'), pinch: px('p') };
      o.has = R.extraFrame(sk, 'hit') === px('h');
      R.poseFlash('hit', 80); o.hit = src() === px('h');
      setTimeout(() => { o.hitBack = src() === fr.img;
        G.p.hp = 1; R.poseSync(); o.pinch = src() === px('p');
        G.p.hp = R.maxHp(G.p); R.poseSync(); o.pinchOff = src() === fr.img;
        const seen = []; const mo = new MutationObserver(() => seen.push(src())); mo.observe(img, { attributes: true, attributeFilter: ['src'] });
        const f = document.createElement('div'); f.id = 'f-player'; box.parentNode.insertBefore(f, box); f.appendChild(box);
        R.playAttackMotion();
        setTimeout(() => { mo.disconnect(); o.seq = seen.join('|') === [px('w'), fr.atk, px('f'), fr.img].join('|'); o.seqRaw = seen.map(x => x.slice(-3));
          const svP = R.OUTFIT_FRAMES.paleo_ruby; delete R.OUTFIT_FRAMES.paleo_ruby; G.p.gacha = { outfit: { ruby: 'paleo' } }; o.outfit = R.extraFrame(sk, 'hit') === null; R.OUTFIT_FRAMES.paleo_ruby = svP;
          done(o); }, 1500);
      }, 150); })""")
    check('絵が無いときは null・見た目は現行のまま', r['none'] and r['noneSame'], r)
    check('被弾絵に切り替わり、時間が来たら立ち絵に戻る', r['has'] and r['hit'] and r['hitBack'], r)
    check('HP30%以下でピンチ絵、回復すると立ち絵', r['pinch'] and r['pinchOff'], r)
    check('攻撃は 構え→攻撃→余韻→立ち絵 の順', r['seq'], r)
    check('衣装を着ていて、その衣装のフレームが無いときは基本衣装の絵を使わない', r['outfit'], r)
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT:', 'OK' if F == 0 else 'NG (%d)' % F); raise SystemExit(1 if F else 0)
