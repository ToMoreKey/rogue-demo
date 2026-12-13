#!/usr/bin/env python3
"""gif_frames.py で作ったコマから、構え・攻撃・余韻の3コマを選んで src/assets/gif_motion.js に登録する（基本衣装用）。
使い方: python3 tools/gif_pick.py <登録キー> <gif_framesの出力フォルダ> <構え> <攻撃> <余韻> [--seq=コマ:比,...]   例: ... stella /tmp/stella_gif 10 15 22"""
import sys, os, io, re, json, base64
from PIL import Image
cid, d, w, a, f = sys.argv[1:6]
SEQ = next((x.split('=', 1)[1] for x in sys.argv[6:] if x.startswith('--seq=')), '')   # 例: --seq=8:0.2,11:0.2,16:0.35,18:0.6,23:0.35,25:0.3（コマ番号:長さの比）
IDLE = next((x.split('=', 1)[1] for x in sys.argv[6:] if x.startswith('--idle=')), '')   # 例: --idle=0,1,2,3,4,5,4,3,2,1（待機モーションのコマ番号。戦闘中の待機で順に回す）
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
path = os.path.join(ROOT, 'src/assets/gif_motion.js')
data = {}
if os.path.exists(path):
    m = re.search(r'const GIF_MOTION = (\{.*\});', open(path, encoding='utf8').read(), re.S)
    if m: data = json.loads(m.group(1))
def enc(n):
    b = io.BytesIO(); Image.open(os.path.join(d, 'f%02d.png' % int(n))).save(b, 'WEBP', quality=90, method=6)
    return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
# 同じコマを何度も入れないよう、コマは pics に1回だけ入れ、wind/atk/follow/seq は番号で参照する（読み込み時に 10_art.js が文字列に戻す）
nums = [str(int(x)) for x in (w, a, f)] + ([p.split(':')[0] for p in SEQ.split(',')] if SEQ else []) + ([str(int(x)) for x in IDLE.split(',')] if IDLE else [])
uniq = []
for n in nums:
    if n not in uniq: uniq.append(n)
ent = {'pics': [enc(n) for n in uniq], 'wind': uniq.index(str(int(w))), 'atk': uniq.index(str(int(a))), 'follow': uniq.index(str(int(f)))}
if SEQ: ent['seq'] = [[uniq.index(p.split(':')[0]), float(p.split(':')[1])] for p in SEQ.split(',')]
if IDLE: ent['idle'] = [uniq.index(str(int(x))) for x in IDLE.split(',')]
data[cid] = ent
head = "/* 基本衣装の攻撃モーション（Gemini のGIFから取り出した3コマ・192x192 透過）。GIF_MOTION[キャラID] = { wind: 構え, atk: 攻撃, follow: 余韻 }。作り方は tools/gif_frames.py と tools/gif_pick.py */\n"
open(path, 'w', encoding='utf8').write(head + 'const GIF_MOTION = ' + json.dumps(data, ensure_ascii=False) + ';\n')
print(cid, '登録済み:', sorted(data))
