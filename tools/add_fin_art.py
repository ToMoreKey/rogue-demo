#!/usr/bin/env python3
"""衣装別SSRカットイン絵を src/assets/finisher_art.js に登録する。
使い方: python3 tools/add_fin_art.py <キャラID> <衣装キー>=<画像パス> ...
例: python3 tools/add_fin_art.py stella t3=/path/a.png sailor=/path/b.png
画像は横1200pxのwebp(品質80)にして 'fin_<キャラ>_5__<衣装キー>' で追記（同じキーは置き換え）。"""
import io, base64, re, sys, os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(ROOT, 'src/assets/finisher_art.js')
cid, pairs = sys.argv[1], [a.split('=', 1) for a in sys.argv[2:]]
s = open(P).read().rstrip(); assert s.endswith('};'); body = s[:-2].rstrip()
for k, path in pairs:
    key = f'fin_{cid}_5__{k}'
    im = Image.open(path).convert('RGB'); W = min(1200, im.width); im = im.resize((W, round(W * im.height / im.width)), Image.LANCZOS) if W != im.width else im
    b = io.BytesIO(); im.save(b, 'WEBP', quality=80, method=6)
    body = re.sub(r"\n\s*'%s': '[^']*',?" % re.escape(key), '', body).rstrip().rstrip(',')
    body += f",\n  '{key}': 'data:image/webp;base64,{base64.b64encode(b.getvalue()).decode()}'"
    print(key, len(b.getvalue()))
open(P, 'w').write(body + "\n};\n")
