#!/usr/bin/env python3
"""ルビィ湯上り: 髪染めの手動指定（HAIR_FIX）が反映される（add=染まる / sub=染まらない）"""
import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 0
def check(n, c, d=''):
    global F
    print('PASS' if c else 'FAIL', n, '' if c else d); F += 0 if c else 1
JS = '''async () => {
  const R = window.__rogue, col = { id: 'sea', hair: { h: 212, s: .7, l: .48 } }, out = {};
  const load = u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = u; });
  const px = async u => { const i = await load(u), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
  for (const n of ['img', 'atk']) {
    const src = R.OUTFIT_IMG.towel_ruby[n];
    R.hairSrc(src, 'ruby', col); await new Promise(r => setTimeout(r, 700));
    const d = await px(R.hairSrc(src, 'ruby', col)), o = await px(src), fx = R.HAIR_FIX.towel_ruby[n];
    const ch = k => d[k*4] !== o[k*4] || d[k*4+1] !== o[k*4+1] || d[k*4+2] !== o[k*4+2];
    let a = 0, aa = 0, s = 0, ss = 0;
    for (let i = 0; i < fx.add.length; i += 2) { const k = fx.add[i+1]*192 + fx.add[i]; if (o[k*4+3] >= 128) { aa++; if (ch(k)) a++; } }
    for (let i = 0; i < fx.sub.length; i += 2) { const k = fx.sub[i+1]*192 + fx.sub[i]; if (o[k*4+3] >= 128) { ss++; if (ch(k)) s++; } }
    out[n] = { a, aa, s, ss };
  }
  return out; }'''
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/index.html'); pg.wait_for_timeout(500)
    r = pg.evaluate(JS)
    for n in ('img', 'atk'):
        x = r[n]; print(n, x)
        check(n + ': 髪にした位置が染まる', x['aa'] > 0 and x['a'] >= x['aa'] * 0.97, x)
        check(n + ': 外した位置は染まらない', x['ss'] > 0 and x['s'] == 0, x)
    check('ページエラーなし', not errs, errs)
    b.close()
print('RESULT: ' + ('OK' if not F else 'NG')); sys.exit(1 if F else 0)
