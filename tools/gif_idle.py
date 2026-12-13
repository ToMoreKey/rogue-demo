#!/usr/bin/env python3
"""登録済みの GIF_MOTION に、戦闘中の待機コマ（idle）を足す。GIFの先頭（末尾は表情が変わるので使わない）で、1コマ目とほぼ同じ姿勢のコマを自動で選ぶ。
使い方: python3 tools/gif_idle.py <登録キー> <gif_framesの出力フォルダ> [しきい値=8]（3コマ未満なら何もしない）"""
import sys, os, io, re, json, base64
import numpy as np
from PIL import Image
key, d = sys.argv[1:3]; th = float(sys.argv[3]) if len(sys.argv) > 3 and not sys.argv[3].startswith('--') else 8.0; TAIL = '--tail' in sys.argv; LOOP = next((int(x.split('=')[1]) for x in sys.argv if x.startswith('--loop=')), 0)   # --loop=N: 待機専用のGIF。N コマおきに全体をそのまま1周させる   # --tail: 末尾のコマも使う（表情が変わらないキャラ用）
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
path = os.path.join(ROOT, 'src/assets/gif_motion.js')
txt = open(path, encoding='utf8').read()
data = json.loads(re.search(r'const GIF_MOTION = (\{.*\});', txt, re.S).group(1))
def ld(i):
    a = np.array(Image.open(os.path.join(d, 'f%02d.png' % i)).convert('RGBA')).astype(float); a[..., :3] *= a[..., 3:] / 255; return a
f0 = ld(0); fr = [0] + [i for i in (list(range(1, 7)) + (list(range(22, 30)) if TAIL else [])) if np.abs(ld(i) - f0).mean() < th]
fr = fr[:8]
if LOOP: fr = list(range(0, 30, LOOP))
def prune(e):   # 使っていないコマを捨てて、番号を振り直す
    used = sorted({e[k] for k in ('wind', 'atk', 'follow')} | {q[0] for q in e.get('seq', [])} | set(e.get('idle', [])))
    m = {o: n for n, o in enumerate(used)}
    e['pics'] = [e['pics'][o] for o in used]
    for k in ('wind', 'atk', 'follow'): e[k] = m[e[k]]
    if 'seq' in e: e['seq'] = [[m[q[0]], q[1]] for q in e['seq']]
    if 'idle' in e: e['idle'] = [m[i] for i in e['idle']]
ent = data[key]; ent.pop('idle', None); prune(ent)
if len(fr) < 3: print(key, '待機コマが足りない', fr); open(path, 'w', encoding='utf8').write(txt.split('const GIF_MOTION')[0] + 'const GIF_MOTION = ' + json.dumps(data, ensure_ascii=False) + ';\n'); sys.exit(0)
def enc(n):
    b = io.BytesIO(); Image.open(os.path.join(d, 'f%02d.png' % n)).save(b, 'WEBP', quality=90, method=6)
    return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
idx = []
for n in fr:
    e = enc(n)
    if e not in ent['pics']: ent['pics'].append(e)
    idx.append(ent['pics'].index(e))
ent['idle'] = idx if LOOP else idx + idx[-2:0:-1]   # 行って戻る（待機専用GIFは1周）
prune(ent)
open(path, 'w', encoding='utf8').write(txt.split('const GIF_MOTION')[0] + 'const GIF_MOTION = ' + json.dumps(data, ensure_ascii=False) + ';\n')
print(key, fr)
