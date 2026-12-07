#!/usr/bin/env python3
"""黒背景(960x192=192x5コマ)で手修正した衣装フレームを、透過にして src/assets/outfit_frames.js に差し替える。
使い方: python3 tools/import_outfit_black.py DIR   （DIR/<衣装キー>_<キャラID>.png。コマ順 wind,follow,hit,win,pinch）
背景は「外周からつながる黒」＋「ほぼ純黒(0,0,0)」を透過にする（黒い服は残る）。"""
import sys, os, re, io, json, base64
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAMES = ['wind', 'follow', 'hit', 'win', 'pinch']
P = os.path.join(ROOT, 'src/assets/outfit_frames.js')

def cut(fr):
    rgb = np.asarray(fr.convert('RGB')).astype(np.int32); mx = rgb.max(axis=2)
    dark = mx <= 10
    lab, n = ndi.label(dark)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(border)) | (mx <= 2)
    bg = ndi.binary_opening(bg, iterations=0) if False else bg
    a = np.where(bg, 0, 255).astype(np.uint8)
    out = np.dstack([rgb.astype(np.uint8), a]); out[bg, :3] = 0
    return Image.fromarray(out, 'RGBA')

def uri(im):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=92, alpha_quality=100, method=6)
    return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()

def main(d):
    s = open(P, encoding='utf-8').read()
    m = re.search(r'^(.*?= )(\{.*\})(;\s*)$', s, re.S)
    data = json.loads(m.group(2)); n = 0
    for f in sorted(os.listdir(d)):
        if not f.endswith('.png'): continue
        key = f[:-4]
        if key not in data: print('未登録キー', key); continue
        sh = Image.open(os.path.join(d, f)).convert('RGBA')
        assert sh.size == (960, 192), (f, sh.size)
        for i, nm in enumerate(NAMES):
            data[key][nm] = uri(cut(sh.crop((i * 192, 0, i * 192 + 192, 192))))
        n += 1; print('差し替え', key)
    open(P, 'w', encoding='utf-8').write(m.group(1) + json.dumps(data, ensure_ascii=False) + m.group(3))
    print(n, '衣装')
if __name__ == '__main__': main(sys.argv[1])
