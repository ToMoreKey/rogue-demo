#!/usr/bin/env python3
"""GeminiのGIFから、攻撃モーション用のコマを取り出す（背景を透過・192x192・足元を既存の立ち絵に合わせる）。
使い方: python3 tools/gif_frames.py <gif> <立ち絵png(192x192透過)> <出力フォルダ>
出力: <出力>/fNN.png（全コマ）と contact.png（番号つき一覧）。選んだコマは tools/gif_pick.py で WebP 化する。"""
import sys, os
import cv2, numpy as np
from PIL import Image, ImageSequence, ImageDraw

gif, stand, outd = sys.argv[1:4]
FIXED = '--fixed' in sys.argv   # 足元でなく、1コマ目と同じ位置・拡大率で固定（武器が地面に付くコマで足元の位置がずれるとき）
os.makedirs(outd, exist_ok=True)
frs = [f.convert('RGBA').copy() for f in ImageSequence.Iterator(Image.open(gif))]
st = np.array(Image.open(stand).convert('RGBA'))[:, :, 3] > 20
ys, xs = np.where(st); st_bottom = ys.max(); st_feet = xs[ys > ys.max() - 12].mean(); st_h = ys.max() - ys.min() + 1

def cutout(f):
    bg = Image.new('RGB', f.size, (255, 255, 255)); bg.paste(f, mask=f.split()[3]); rgb = np.array(bg)
    near = (rgb.min(axis=2) > 232).astype(np.uint8)
    n, lab = cv2.connectedComponents(near, connectivity=4)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bgm = np.isin(lab, list(border))
    # 弓の内側のように、輪郭に囲まれて背景とつながっていない「真っ白な穴」も背景として消す（キャラの白い服は少し陰があるので残る）
    mn = rgb.min(axis=2)
    for i in range(1, n):
        if i in border: continue
        comp = lab == i; a = int(comp.sum())
        if a >= 150 and mn[comp].mean() >= 251: bgm |= comp
    fg = (1 - bgm.astype(np.uint8))
    n, lab, stats, _ = cv2.connectedComponentsWithStats(fg, connectivity=8)
    big = stats[1:, cv2.CC_STAT_AREA].max() if n > 1 else 0
    keep = np.zeros_like(fg)
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] >= max(60, big * 0.003): keep[lab == i] = 1
    return rgb, cv2.erode(keep, np.ones((3, 3), np.uint8))

cuts = [cutout(f) for f in frs]
# 拡大率: 1コマ目（立ち姿）の高さを、既存の立ち絵の高さに合わせる
ys0, xs0 = np.where(cuts[0][1] > 0); S = st_h / float(ys0.max() - ys0.min() + 1)
out = []
_h, _w = cuts[0][1].shape; _ys, _xs = np.where(cuts[0][1] > 0)
ox0 = round(st_feet - _xs[_ys > _ys.max() + 1 - 18].mean() * S); oy0 = round(st_bottom + 1 - (_ys.max() + 1) * S)
for k, (rgb, fg) in enumerate(cuts):
    h, w = fg.shape; ys, xs = np.where(fg > 0); y1 = ys.max() + 1; feet = xs[ys > y1 - 18].mean()
    pm = np.dstack([rgb, fg * 255]).astype(np.float32); pm[:, :, :3] *= pm[:, :, 3:4] / 255
    nw, nh = round(w * S), round(h * S); r = cv2.resize(pm, (nw, nh), interpolation=cv2.INTER_AREA)
    a = r[:, :, 3:4]; col = np.where(a > 0, r[:, :, :3] / np.maximum(a / 255, 1e-6), 0)
    r2 = np.dstack([np.clip(col, 0, 255), a]).astype(np.uint8)
    canvas = np.zeros((192, 192, 4), np.uint8)
    if FIXED: ox, oy = ox0, oy0
    else: ox = round(st_feet - feet * S); oy = round(st_bottom + 1 - y1 * S)
    sx0 = max(0, -ox); sx1 = min(nw, 192 - ox); sy0 = max(0, -oy); sy1 = min(nh, 192 - oy)
    canvas[sy0 + oy:sy1 + oy, sx0 + ox:sx1 + ox] = r2[sy0:sy1, sx0:sx1]
    im = Image.fromarray(canvas, 'RGBA'); im.save(os.path.join(outd, 'f%02d.png' % k)); out.append(im)
cols = 10; rows = (len(out) + cols - 1) // cols
sh = Image.new('RGB', (cols * 130, rows * 150), (200, 220, 200))
for k, o in enumerate(out):
    t = o.resize((128, 128), Image.NEAREST); sh.paste(t, ((k % cols) * 130, (k // cols) * 150), t)
    ImageDraw.Draw(sh).text(((k % cols) * 130 + 4, (k // cols) * 150 + 130), str(k), fill=(0, 0, 0))
sh.save(os.path.join(outd, 'contact.png')); print(len(out), 'frames, scale %.3f' % S)
