#!/usr/bin/env python3
"""基本衣装の攻撃モーション（GIF由来）: 登録済みキャラは構え・攻撃・余韻がGIF版、衣装を着ていれば従来のまま"""
import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html?notitle'); pg.wait_for_timeout(400)
    pg.evaluate("() => { G.tutorial = { done: true }; G.run = null; G.p = __rogue.newPlayer(); }")
    ids = pg.evaluate("() => Object.keys(__rogue.GIF_MOTION)")
    check('6キャラとも登録されている', all(c in ids for c in ['ruby','stella','silia','chloe','dain','rio']), ids)
    r = pg.evaluate("""() => __rogue.CHAR_SKINS.filter(s => __rogue.GIF_MOTION[s.id]).map(s => { const m = __rogue.GIF_MOTION[s.id];
        return [m.wind, m.atk, m.follow].every(x => /^data:image\\/webp;base64,/.test(x) && x.length > 2000) && __rogue.extraFrame(s, 'wind') === m.wind && __rogue.extraFrame(s, 'follow') === m.follow; })""")
    r = pg.evaluate("() => ['ruby','stella','silia','chloe','dain','rio'].map(c => { const m = __rogue.GIF_MOTION[c]; return !!m && m.seq && m.seq.length === 6; })")
    check('基本衣装6キャラとも6枚版', all(r), r)
    check('登録キャラは基本衣装で構え・余韻がGIF版になる', r and all(r), r)
    r = pg.evaluate("""() => { G.p.skin = 'stella'; const s = __rogue.CHAR_SKINS.find(x => x.id === 'stella'); G.p.gacha = G.p.gacha || {}; const g = __rogue.ensureGacha(G.p); g.outfit = { stella: 3 };
        const w = __rogue.extraFrame(s, 'wind'); g.outfit = {}; return w !== __rogue.GIF_MOTION.stella.wind; }""")
    check('衣装を着ているときは、基本衣装のGIF版を使わない', r)
    r = pg.evaluate("""() => { const s = __rogue.CHAR_SKINS.find(x => x.id === 'ruby'), g = __rogue.ensureGacha(G.p), ks = ['t3','t4','t5','sailor','blazer','nurse','swim','towel','paleo','yukata'], res = [];
        for (const k of ks) { g.outfit = { ruby: /^t\\d$/.test(k) ? Number(k[1]) : k }; const m = __rogue.GIF_MOTION[k + '_ruby']; res.push(!!m && m.seq && m.seq.length === 6 && __rogue.extraFrame(s, 'wind') === m.wind && __rogue.extraFrame(s, 'follow') === m.follow); }
        g.outfit = {}; return res; }""")
    check('ルビィの衣装10種が、それぞれのGIF版（6枚）の構え・余韻になる', r and len(r) == 10 and all(r), r)
    r = pg.evaluate("""() => { const s = __rogue.CHAR_SKINS.find(x => x.id === 'stella'), g = __rogue.ensureGacha(G.p), ks = ['t3','t4','t5','sailor','blazer','nurse','swim','towel','paleo','yukata'], res = [];
        for (const k of ks) { g.outfit = { stella: /^t\\d$/.test(k) ? Number(k[1]) : k }; const m = __rogue.GIF_MOTION[k + '_stella']; res.push(!!m && m.seq && m.seq.length === 6 && __rogue.extraFrame(s, 'wind') === m.wind && __rogue.extraFrame(s, 'follow') === m.follow); }
        g.outfit = {}; return res; }""")
    check('ステラの衣装10種が、それぞれのGIF版（6枚）の構え・余韻になる', r and len(r) == 10 and all(r), r)
    r = pg.evaluate("""() => { const s = __rogue.CHAR_SKINS.find(x => x.id === 'silia'), g = __rogue.ensureGacha(G.p), ks = ['t3','t4','t5','sailor','blazer','nurse','swim','towel','paleo','yukata'], res = [];
        for (const k of ks) { g.outfit = { silia: /^t\\d$/.test(k) ? Number(k[1]) : k }; const m = __rogue.GIF_MOTION[k + '_silia']; res.push(!!m && m.seq && m.seq.length === 6 && __rogue.extraFrame(s, 'wind') === m.wind && __rogue.extraFrame(s, 'follow') === m.follow); }
        g.outfit = {}; return res; }""")
    check('シリアの衣装10種が、それぞれのGIF版（6枚）の構え・余韻になる', r and len(r) == 10 and all(r), r)
    r = pg.evaluate("""() => { const s = __rogue.CHAR_SKINS.find(x => x.id === 'chloe'), g = __rogue.ensureGacha(G.p), ks = ['t3','t4','t5','sailor','blazer','nurse','swim','towel','paleo','yukata'], res = [];
        for (const k of ks) { g.outfit = { chloe: /^t\\d$/.test(k) ? Number(k[1]) : k }; const m = __rogue.GIF_MOTION[k + '_chloe']; res.push(!!m && m.seq && m.seq.length === 6 && __rogue.extraFrame(s, 'wind') === m.wind && __rogue.extraFrame(s, 'follow') === m.follow); }
        g.outfit = {}; return res; }""")
    check('クロエの衣装10種が、それぞれのGIF版（6枚）の構え・余韻になる', r and len(r) == 10 and all(r), r)
    r = pg.evaluate("""() => { const s = __rogue.CHAR_SKINS.find(x => x.id === 'dain'), g = __rogue.ensureGacha(G.p), ks = ['t3','t4','t5','swim','gakuran','jinbei'], res = [];
        for (const k of ks) { g.outfit = { dain: /^t\\d$/.test(k) ? Number(k[1]) : k }; const m = __rogue.GIF_MOTION[k + '_dain']; res.push(!!m && m.seq && m.seq.length === 6 && __rogue.extraFrame(s, 'wind') === m.wind && __rogue.extraFrame(s, 'follow') === m.follow); }
        g.outfit = {}; return res; }""")
    check('ダインの衣装6種が、それぞれのGIF版（6枚）の構え・余韻になる', r and len(r) == 6 and all(r), r)
    r = pg.evaluate("""() => { const s = __rogue.CHAR_SKINS.find(x => x.id === 'rio'), g = __rogue.ensureGacha(G.p), ks = ['t3','t4','t5','swim','gakuran','jinbei'], res = [];
        for (const k of ks) { g.outfit = { rio: /^t\\d$/.test(k) ? Number(k[1]) : k }; const m = __rogue.GIF_MOTION[k + '_rio']; res.push(!!m && m.seq && m.seq.length === 6 && __rogue.extraFrame(s, 'wind') === m.wind && __rogue.extraFrame(s, 'follow') === m.follow); }
        g.outfit = {}; return res; }""")
    check('リオの衣装6種が、それぞれのGIF版（6枚）の構え・余韻になる', r and len(r) == 6 and all(r), r)
    r = pg.evaluate("""() => new Promise(done => { const R = window.__rogue; G.p = R.newPlayer(); G.p.skin = 'ruby'; G.run = {}; const sk = R.CHAR_SKINS.find(s => s.id === 'ruby'), gm = R.GIF_MOTION.ruby, fr = R.skinFrames(sk);
      document.querySelectorAll('#spr-player,#f-player').forEach(e => e.remove()); const box = document.createElement('div'); box.id = 'spr-player'; box.innerHTML = '<img class="sprite sprite-img" src="' + fr.img + '">'; document.body.appendChild(box);
      const img = box.querySelector('img'), seen = []; new MutationObserver(() => seen.push(img.getAttribute('src'))).observe(img, { attributes: true, attributeFilter: ['src'] });
      const f = document.createElement('div'); f.id = 'f-player'; box.parentNode.insertBefore(f, box); f.appendChild(box); img._until = Date.now() + 3000; R.playAttackMotion();   // 待機コマのタイマーは止めておく
      setTimeout(() => done([gm.seq.length, seen.length, gm.seq.every((q, i) => seen[i] === q[0]), seen[seen.length - 1] === fr.img]), 1800); })""")
    check('ルビィの基本衣装は、6枚のコマを順に再生してから立ち絵に戻る', r == [6, 7, True, True], r)
    r = pg.evaluate("""() => { const R = __rogue, G = R.G; G.p = R.newPlayer(); G.p.skin = 'ruby'; G.headless = false; document.querySelectorAll('#spr-player,#f-player').forEach(e => e.remove());
      const sk = R.CHAR_SKINS.find(x => x.id === 'ruby'), d = document.createElement('div'); d.id = 'spr-player'; d.innerHTML = '<img class="sprite-img" src="' + sk.img + '">'; document.body.appendChild(d);
      const img = d.querySelector('img'), idle = R.GIF_MOTION.ruby.idle, seen = new Set(); R.poseIdle(img, sk);
      for (let i = 0; i < 12; i++) { R.gifIdleTick(); seen.add(img.getAttribute('src')); }
      const o = { n: idle && idle.length, seen: seen.size, allIdle: [...seen].every(s => idle.includes(s)), flag: img._gifIdle };
      img._until = Date.now() + 5000; const before = img.getAttribute('src'); R.gifIdleTick(); o.pauseKeep = img.getAttribute('src') === before && !img._gifIdle;
      img._until = 0; G.p.skin = 'dain'; delete R.GIF_MOTION.dain.idle; const img2 = d.querySelector('img'); R.gifIdleTick(); o.other = !img2._gifIdle; return o; }""")
    check('ルビィの基本衣装は、戦闘中の待機でGIFの待機コマを順に回す（被弾などの一時絵の間は止まる・他キャラは回さない）', r['n'] == 10 and r['seen'] == 6 and r['allIdle'] and r['flag'] and r['pauseKeep'] and r['other'], r)
    r = pg.evaluate("""() => { const R = __rogue, G = R.G; G.p = R.newPlayer(); G.p.skin = 'ruby'; G.headless = false; document.querySelectorAll('#spr-player,#f-player').forEach(e => e.remove());
      const sk = R.CHAR_SKINS.find(x => x.id === 'ruby'), idle = R.GIF_MOTION.ruby.idle, o = {};
      const mk = (id, cls) => { const d = document.createElement('div'); if (id) d.id = id; if (cls) d.className = cls; d.innerHTML = '<img class="sprite-img" src="' + R.skinFrames(sk).img + '">'; document.body.appendChild(d); return d.querySelector('img'); };
      const rng = mk('rng-spr-player'), top = document.createElement('div'); top.className = 'gc-top'; top.innerHTML = '<div class="gc-stage"><img class="sprite-img" src="' + R.skinFrames(sk).img + '"></div>'; document.body.appendChild(top);
      const gc = top.querySelector('img'), seen = [new Set(), new Set()];
      for (let i = 0; i < 12; i++) { R.gifIdleTick(); seen[0].add(rng.getAttribute('src')); seen[1].add(gc.getAttribute('src')); }
      o.rng = seen[0].size === 6 && [...seen[0]].every(x => idle.includes(x)); o.gc = seen[1].size === 6 && [...seen[1]].every(x => idle.includes(x));
      const other = mk('rng-spr-player'); other.src = R.OUTFIT_IMG.swim_ruby.img; document.querySelectorAll('#rng-spr-player')[0].remove(); const keep = other.getAttribute('src'); R.gifIdleTick(); o.keep = other.getAttribute('src') === keep; return o; }""")
    check('射撃練習と着せ替え画面の立ち絵も、待機コマを回す（別の絵を出しているときは触らない）', r['rng'] and r['gc'] and r['keep'], r)
    check('ページエラーなし', not errs, errs); b.close()
print('RESULT: ' + ('OK' if not F else 'NG')); sys.exit(1 if F else 0)
