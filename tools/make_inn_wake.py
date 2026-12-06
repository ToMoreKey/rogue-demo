#!/usr/bin/env python3
"""宿屋の「起き上がり」絵を src/assets/inn_wake.js に取り込む。
使い方: python3 tools/make_inn_wake.py <画像フォルダ>
  フォルダ内の inn_wake_<キャラID>.png（ruby/stella/silia/chloe/dain/rio）を読み、幅640pxに縮小してWebP化。
  すでに登録済みのキャラは、新しい画像があるときだけ差し替える。"""
import sys, os, io, re, json, base64
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'src/assets/inn_wake.js')
IDS = ['ruby', 'stella', 'silia', 'chloe', 'dain', 'rio']
d = sys.argv[1] if len(sys.argv) > 1 else '.'
t = open(OUT, encoding='utf-8').read()
cur = json.loads(re.search(r'const INN_WAKE = (\{.*\});', t, re.S).group(1))
for cid in IDS:
    f = os.path.join(d, f'inn_wake_{cid}.png')
    if not os.path.exists(f): continue
    im = Image.open(f).convert('RGB')
    if im.width > 640: im = im.resize((640, round(im.height * 640 / im.width)), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'WEBP', quality=88, method=6)
    cur[cid] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
    print('登録', cid, im.size, len(b.getvalue()) // 1024, 'KB')
head = t[:t.index('const INN_WAKE')]
open(OUT, 'w', encoding='utf-8').write(head + 'const INN_WAKE = ' + json.dumps(cur, ensure_ascii=False) + ';\n')
print('登録済み:', [k for k in IDS if k in cur])
