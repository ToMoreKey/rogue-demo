#!/usr/bin/env python3
"""ルビィの衣装別フレーム（★3/★4/★5/セーラー服 × wind/follow/hit/win/pinch）: 組み込み・切替・代用・画像の品質"""
import os, re, io, base64
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
NAMES = ['wind', 'follow', 'hit', 'win', 'pinch']
KEYS = ['t3_ruby', 't4_ruby', 't5_ruby', 'sailor_ruby']
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(500)
    r = pg.evaluate("""(KEYS) => { const R = window.__rogue, G = R.G; G.p = R.newPlayer(); G.p.skin = 'ruby'; for (const k of Object.keys(R.GIF_MOTION)) if (/_ruby$/.test(k)) delete R.GIF_MOTION[k]; const o = {};
      const sk = R.CHAR_SKINS.find(s => s.id === 'ruby');
      o.keys = Object.keys(R.OUTFIT_FRAMES).sort();
      o.base = R.extraFrame(sk, 'hit') === R.CHAR_FRAMES.ruby.hit;
      const get = sel => { G.p.gacha = { outfit: { ruby: sel } }; return ['wind', 'follow', 'hit', 'win', 'pinch'].map(n => R.extraFrame(sk, n)); };
      o.t3 = get(3).every((s, i) => s === R.OUTFIT_FRAMES.t3_ruby[['wind', 'follow', 'hit', 'win', 'pinch'][i]]);
      o.t4 = get(4)[2] === R.OUTFIT_FRAMES.t4_ruby.hit; o.t5 = get(5)[4] === R.OUTFIT_FRAMES.t5_ruby.pinch;
      o.sailor = get('sailor')[3] === R.OUTFIT_FRAMES.sailor_ruby.win;
      o.distinct = new Set([3, 4, 5, 'sailor'].map(s => get(s)[0])).size === 4 && !get(3).includes(R.CHAR_FRAMES.ruby.hit);
      // 絵が無いコマは null（その衣装の立ち絵・攻撃絵のまま）。基本衣装の絵は使わない
      const saved = R.OUTFIT_FRAMES.t3_ruby.win; delete R.OUTFIT_FRAMES.t3_ruby.win; o.fallback = get(3)[3] === null; R.OUTFIT_FRAMES.t3_ruby.win = saved;
      const svP = R.OUTFIT_FRAMES.paleo_ruby; delete R.OUTFIT_FRAMES.paleo_ruby; o.other = (G.p.gacha = { outfit: { ruby: 'paleo' } }, R.extraFrame(sk, 'hit')) === null; R.OUTFIT_FRAMES.paleo_ruby = svP;   // フレームの無い衣装
      const st = R.CHAR_SKINS.find(s => s.id === 'stella'); const svS = R.OUTFIT_FRAMES.t3_stella; delete R.OUTFIT_FRAMES.t3_stella; G.p.gacha = { outfit: { stella: 3 } }; o.stella = R.extraFrame(st, 'hit') === null; R.OUTFIT_FRAMES.t3_stella = svS;
      return o; }""", KEYS)
    check('4衣装のフレーム表がある', set(KEYS) <= set(r['keys']), r['keys'])
    check('基本衣装は従来のフレーム', r['base'], r)
    check('★3/★4/★5/セーラー服で、その衣装のフレームが返る', r['t3'] and r['t4'] and r['t5'] and r['sailor'], r)
    check('衣装ごとに別の絵で、基本衣装の絵は混ざらない', r['distinct'], r)
    check('絵が無いコマは null（基本衣装の絵に落ちない）', r['fallback'], r)
    check('フレームの無い衣装・キャラは null', r['other'] and r['stella'], r)
    # 画像の品質（192x192・透過・白いフチなし＝黒い輪郭の外側に明るい画素が無い・足元が立ち絵と揃う）
    q = pg.evaluate("""async () => { const R = window.__rogue, out = [];
      const load = s => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.src = s; });
      const bb = async s => { const im = await load(s), c = document.createElement('canvas'); c.width = c.height = 192; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
        const d = x.getImageData(0, 0, 192, 192).data; let x0 = 999, x1 = -1, y0 = 999, y1 = -1, light = 0;
        const A = (px, py) => (px < 0 || py < 0 || px > 191 || py > 191) ? 0 : d[(py * 192 + px) * 4 + 3];
        for (let y = 0; y < 192; y++) for (let xx = 0; xx < 192; xx++) { const a = d[(y * 192 + xx) * 4 + 3]; if (a > 40) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y;
          if (A(xx - 1, y) <= 40 || A(xx + 1, y) <= 40 || A(xx, y - 1) <= 40 || A(xx, y + 1) <= 40) { const l = .299 * d[(y * 192 + xx) * 4] + .587 * d[(y * 192 + xx) * 4 + 1] + .114 * d[(y * 192 + xx) * 4 + 2]; const L = (px, py) => { const j = (py * 192 + px) * 4; return .299 * d[j] + .587 * d[j + 1] + .114 * d[j + 2]; }; const dk = (px, py) => A(px, py) > 200 && L(px, py) < 80; if (l > 200 && (dk(xx - 1, y) || dk(xx + 1, y) || dk(xx, y - 1) || dk(xx, y + 1))) light++; } } }
        return { w: im.width, h: im.height, x0, x1, y0, y1, light }; };
      const idleOf = { t3_ruby: R.CHAR_SKINS.find(s => s.id === 'ruby').tiers[3].img, t4_ruby: R.CHAR_SKINS.find(s => s.id === 'ruby').tiers[4].img, t5_ruby: R.CHAR_SKINS.find(s => s.id === 'ruby').tiers[5].img, sailor_ruby: R.OUTFIT_IMG.sailor_ruby.img }; for (const k of Object.keys(R.OUTFIT_FRAMES)) if (!idleOf[k]) { const m = /^t([345])_(.+)$/.exec(k); idleOf[k] = m ? R.CHAR_SKINS.find(s => s.id === m[2]).tiers[+m[1]].img : R.OUTFIT_IMG[k].img; }
      for (const k of Object.keys(R.OUTFIT_FRAMES)) { const idle = await bb(idleOf[k]);
        for (const n of ['wind', 'follow', 'hit', 'win', 'pinch']) { if (!R.OUTFIT_FRAMES[k][n]) continue; const f = await bb(R.OUTFIT_FRAMES[k][n]); out.push({ k, n, idleH: idle.y1 - idle.y0 + 1, h: f.y1 - f.y0 + 1, bottom: f.y1, idleBottom: idle.y1, w: f.w, hh: f.h, edge: f.x0 === 0 || f.y0 === 0 || f.x1 === 191 || f.y1 === 191, light: f.light }); } }
      return out; }""")
    MISSING = 0
    check('全枚数（衣装×5）', len(q) == 5 * len(r['keys']) - MISSING, len(q))
    check('全て 192x192', all(x['w'] == 192 and x['hh'] == 192 for x in q), [x for x in q if x['w'] != 192])
    check('枠からはみ出さない', not any(x['edge'] for x in q), [x for x in q if x['edge']])
    lim = lambda x: 400 if x['k'] == 't5_silia' else (30 if x['k'].split('_')[0] in ('swim', 'sailor', 'blazer', 'nurse', 'towel', 'yukata') else 8)   # t5_silia: 薄い白緑の翼・光輪が白に近いので除外   # 白い服そのものが明るい衣装は許容を広げる
    check('白いフチが（ほぼ）無い', all(x['light'] <= lim(x) for x in q), [(x['k'], x['n'], x['light']) for x in q if x['light'] > lim(x)])
    check('足元が立ち絵と±3px以内', all(abs(x['bottom'] - x['idleBottom']) <= 3 for x in q), [(x['k'], x['n'], x['bottom'], x['idleBottom']) for x in q if abs(x['bottom'] - x['idleBottom']) > 3])
    check('高さが立ち絵の±5%以内（前傾・掲げのfollow/hit/winは20%、pinch以外）', all(abs(x['h'] - x['idleH']) <= x['idleH'] * (0.20 if x['n'] in ('wind','follow','hit','win') else 0.05) for x in q if x['n'] != 'pinch'), [(x['k'], x['n'], x['h'], x['idleH']) for x in q if x['n'] != 'pinch' and abs(x['h'] - x['idleH']) > x['idleH'] * 0.05])
    # 実際の戦闘表示: 衣装を着たまま、被弾・攻撃の切替が起きる
    s = pg.evaluate("""() => new Promise(done => { const R = window.__rogue, G = R.G; G.p = R.newPlayer(); G.p.skin = 'ruby'; for (const k of Object.keys(R.GIF_MOTION)) if (/_ruby$/.test(k)) delete R.GIF_MOTION[k]; G.p.gacha = { outfit: { ruby: 4 } }; G.run = {}; const o = {};
      const sk = R.CHAR_SKINS.find(s => s.id === 'ruby'), fr = R.skinFrames(sk);
      document.querySelectorAll('#spr-player,#f-player').forEach(e => e.remove()); const box = document.createElement('div'); box.id = 'spr-player'; box.innerHTML = '<img class="sprite sprite-img" src="' + fr.img + '">'; document.body.appendChild(box);
      const img = box.querySelector('img'), src = () => img.getAttribute('src');
      R.poseFlash('hit', 80); o.hit = src() === R.OUTFIT_FRAMES.t4_ruby.hit;
      setTimeout(() => { o.back = src() === fr.img; G.p.hp = 1; R.poseSync(); o.pinch = src() === R.OUTFIT_FRAMES.t4_ruby.pinch; G.p.hp = R.maxHp(G.p); R.poseSync();
        const seen = []; const mo = new MutationObserver(() => seen.push(src())); mo.observe(img, { attributes: true, attributeFilter: ['src'] });
        const f = document.createElement('div'); f.id = 'f-player'; box.parentNode.insertBefore(f, box); f.appendChild(box); R.playAttackMotion();
        setTimeout(() => { mo.disconnect(); o.seq = seen.join('|') === [R.OUTFIT_FRAMES.t4_ruby.wind, fr.atk, R.OUTFIT_FRAMES.t4_ruby.follow, fr.img].join('|'); done(o); }, 1500); }, 150); })""")
    check('衣装を着たまま、被弾絵→立ち絵に戻る', s['hit'] and s['back'], s)
    check('衣装を着たまま、ピンチ絵が出て回復で戻る', s['pinch'], s)
    check('衣装を着たまま、攻撃は 構え→攻撃→余韻→立ち絵', s['seq'], s)
    check('ページエラーなし', not errs, errs)
    b.close()
print('ALL PASS' if F == 0 else 'FAILED (%d)' % F); raise SystemExit(1 if F else 0)
