#!/usr/bin/env python3
"""CGギャラリーの絵を src/assets/cg_images.js に取り込む。
使い方: python3 tools/make_cg.py <画像フォルダ>
  フォルダ内の <CGのid>.png（例 clear_ruby.png / village_all.png / sea_rio.png）を読み、幅640pxのWebPにして登録。
  登録済みのidは、新しい画像があるときだけ差し替える。ファイル名が未知のidなら警告する。"""
import sys, os, io, re, json, base64
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'src/assets/cg_images.js')
CH = ['ruby', 'stella', 'silia', 'chloe', 'dain', 'rio']
IDS = [f'{k}_{c}' for k in ('clear', 'sea', 'fest', 'school', 'epi') for c in CH] + ['village_all']
d = sys.argv[1] if len(sys.argv) > 1 else '.'
t = open(OUT, encoding='utf-8').read()
cur = json.loads(re.search(r'const CG_IMG = (\{.*\});', t, re.S).group(1))
for f in sorted(os.listdir(d)):
    m = re.match(r'(.+)\.(png|jpg|jpeg|webp)$', f, re.I)
    if not m or m.group(1) not in IDS:
        if m and f.startswith(('clear_', 'sea_', 'fest_', 'school_', 'epi_', 'village_')): print('未知のid:', f)
        continue
    im = Image.open(os.path.join(d, f)).convert('RGB')
    if im.width > 640: im = im.resize((640, round(im.height * 640 / im.width)), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'WEBP', quality=88, method=6)
    cur[m.group(1)] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
    print('登録', m.group(1), im.size, len(b.getvalue()) // 1024, 'KB')
open(OUT, 'w', encoding='utf-8').write(t[:t.index('const CG_IMG')] + 'const CG_IMG = ' + json.dumps(cur, ensure_ascii=False) + ';\n')
print('登録済み', len(cur), '/', len(IDS), '未登録:', [i for i in IDS if i not in cur])
