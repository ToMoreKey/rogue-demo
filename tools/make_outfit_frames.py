#!/usr/bin/env python3
"""衣装別の戦闘フレーム（wind/follow/hit/win/pinch）を、Gemini の元絵（白背景・1024x1024）から
192x192 透過WebP にして src/assets/outfit_frames.js を作る。

使い方:
  python3 tools/make_outfit_frames.py MANIFEST.json [--preview DIR]
MANIFEST.json: { "t3_ruby": { "wind": "path.jpg", "follow": "...", "hit": "...", "win": "...", "pinch": "..." }, ... }
  キー: ★の装いは t3/t4/t5、特別衣装はそのキー（例 sailor）＋ _キャラID。
  ここにないコマは作らない（ゲームではその衣装の立ち絵・攻撃絵のまま）。既存の outfit_frames.js があれば、そこに足す（同じコマは差し替え）。

処理:
  1. 背景の白を、外側から塗りつぶして透過にする（輪郭の際の白っぽい縁も落とす）。
     青と金の衣装など、白い服が無い衣装では、囲まれた白い隙間（腕と袖のあいだ等）も透過にする。
  2. 背景だった画素の色を、いちばん近い絵の色で埋めてから縮小する（白いフチが出ない）。
  3. 大きさ: その衣装の立ち絵(idle)の高さに合わせ、足元(idleの足元)と左右の中心(96)に揃える。
     倍率は衣装ごとに1つ（pinch以外のコマの高さの中央値 → idleの高さ）。pinchも同じ倍率。
"""
import argparse, base64, io, json, os, re, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAMES = ['wind', 'follow', 'hit', 'win', 'pinch']
WHITE_CLOTHES = {'sailor', 'blazer', 'nurse', 'swim', 'towel', 'yukata', 'gakuran', 'jinbei', 'paleo'}  # 白を使う服がある衣装は、囲まれた白を消さない


def dec(u):
    return Image.open(io.BytesIO(base64.b64decode(u.split(',', 1)[1]))).convert('RGBA')


def load_idle(key):
    """衣装キー（t3_ruby など）の立ち絵(idle)を、ゲームのデータから取り出す"""
    sel, cid = key.split('_', 1)
    if re.fullmatch(r't[345]', sel):
        cs = open(os.path.join(ROOT, 'src/assets/char_skins.js'), encoding='utf-8').read()
        i = cs.index("id: '%s'" % cid)
        t = cs[cs.index('tiers', i):]
        m = re.search(r"%s:\s*\{\s*img:\s*'(data:[^']+)'" % sel[1], t)
        return dec(m.group(1))
    oi = open(os.path.join(ROOT, 'src/assets/outfit_images.js'), encoding='utf-8').read()
    m = re.search(r'"%s":\s*\{"img":\s*"(data:[^"]+)"' % re.escape(key), oi)
    return dec(m.group(1))


def bbox(a):
    ys, xs = np.where(a)
    return xs.min(), xs.max(), ys.min(), ys.max()


def matte(path, key, clean=False, holes=False, seeds=None, pale=False):
    """白背景のRGB画像 → (RGB(背景を近い色で埋めた), fg mask)"""
    rgb = np.asarray(Image.open(path).convert('RGB')).astype(np.int32)
    mn = rgb.min(axis=2)
    light = mn >= (246 if pale else 238)   # pale: 薄い翼・光輪など、白に近い半透明の部分を残す
    lab, n = ndi.label(light)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(border))
    # 輪郭の際の白っぽい縁（antialiasのにじみ）も背景にする
    near = ndi.binary_dilation(bg, iterations=3)
    bg |= near & (mn >= (243 if pale else 185)) & (rgb.max(axis=2) - mn <= (12 if pale else 40))
    # 囲まれた白（腕と袖のあいだ等）。白い服が無い衣装だけ、大きいものを消す
    if holes or key.split('_', 1)[0] not in WHITE_CLOTHES:   # holes: 白い服の衣装でも、弓の内側など大きく囲まれた白は消す
        pure = mn >= 246
        minsz = holes if (holes is not True and holes) else 600
        lab2, n2 = ndi.label(pure & ~bg)
        if n2:
            sizes = ndi.sum(pure & ~bg, lab2, range(1, n2 + 1))
            for k, s in enumerate(sizes, 1):
                if s >= minsz:
                    bg |= ndi.binary_dilation(lab2 == k, iterations=2) & (mn >= 185)
    # seeds: 白い服が大きい衣装向け。弓の内側など消したい白の位置 [[行,列],...] を指定（その近く(80px)に重心がある囲まれた白だけを消す）
    if seeds:
        pure = mn >= 246
        lab3, n3 = ndi.label(pure & ~bg)
        for k in range(1, n3 + 1):
            cy, cx = ndi.center_of_mass(lab3 == k)
            if (lab3 == k).sum() >= 600 and any((cy - r) ** 2 + (cx - c) ** 2 < 80 ** 2 for r, c in seeds):
                bg |= ndi.binary_dilation(lab3 == k, iterations=2) & (mn >= 185)
    fg = ~bg
    # 地面の影・砂ぼこり・ひび（Geminiが勝手に描くもの）を、明るい灰茶色の画素＋小さな孤立片として除く（暗い鎧の衣装向け）
    if clean:
        ys = np.where(fg.any(axis=1))[0]; y0, y1 = ys[0], ys[-1]
        lum = 0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]
        low = np.arange(fg.shape[0])[:, None] > y1 - 0.16 * (y1 - y0)
        sh = fg & low & (lum > 150) & ((rgb.max(axis=2) - rgb.min(axis=2)) < 60)
        fg = fg & ~ndi.binary_dilation(sh, iterations=1)
        # 足元の細い線（地面のひび）は、細い部分だけ削る（開く処理）
        op = ndi.binary_dilation(ndi.binary_opening(fg, iterations=4), iterations=4)
        fg = np.where(low, fg & op, fg)
        lab4, n4 = ndi.label(fg)
        if n4 > 1:
            sz = ndi.sum(fg, lab4, range(1, n4 + 1)); big4 = max(sz)
            for k, s in enumerate(sz, 1):
                if s < big4 * 0.03:
                    fg[lab4 == k] = False
        bg = ~fg
    # ごみ（小さな孤立片）を除く
    lab3, n3 = ndi.label(fg)
    if n3 > 1:
        sizes = ndi.sum(fg, lab3, range(1, n3 + 1))
        big = max(sizes)
        for k, s in enumerate(sizes, 1):
            if s < big * 0.002:
                fg[lab3 == k] = False
    # 背景だった画素の色を、いちばん近い絵の画素で埋める
    idx = ndi.distance_transform_edt(~fg, return_distances=False, return_indices=True)
    filled = rgb[idx[0], idx[1]]
    return filled.astype(np.uint8), fg


def build(manifest, preview=None):
    out = {}
    report = []
    for key, frames in manifest.items():
        idle = np.asarray(load_idle(key))[:, :, 3] > 40
        ix0, ix1, iy0, iy1 = bbox(idle)
        idle_h, idle_bottom = iy1 - iy0 + 1, iy1
        clean = frames.get('_clean', False)
        ref_in = frames.get('_ref_h')
        holes = frames.get('_holes', False)   # True または 最小面積(px)。白い服が大きい衣装は面積を大きくして、弓の内側だけ消す
        scl = frames.get('_scale', {}) if isinstance(frames.get('_scale'), dict) else {}   # コマ別の倍率補正（小さく出たコマを大きく等）
        own = frames.get('_own', []) if isinstance(frames.get('_own'), list) else []
        hat = frames.get('_holes_at', {}) if isinstance(frames.get('_holes_at'), dict) else {}
        pale = bool(frames.get('_pale'))
        frames = {n: p for n, p in frames.items() if n in NAMES}
        data = {n: matte(p, key, bool(clean), holes, hat.get(n), pale) for n, p in frames.items() if n in NAMES}
        std = [bbox(m) for n, (_, m) in data.items() if n != 'pinch']
        hs = sorted(b[3] - b[2] + 1 for b in std)
        bs = sorted(b[3] for b in std)
        rf = ref_in   # pinch だけを足すとき: 元の一式から出た基準の高さ(元絵px)を直接渡す
        if hs: ref_h, ref_bottom = hs[len(hs) // 2], bs[len(bs) // 2]
        else: ref_h, ref_bottom = rf, 0
        if rf: ref_h = rf   # _ref_h を渡したときは、それを優先（既にある衣装に1コマ足すとき）
        s = idle_h / ref_h
        out[key] = {}
        for n in NAMES:
            if n not in data:
                continue
            rgb, fg = data[n]
            # 枠に収まらないコマは、まず横にずらし、それでも幅/高さが入らないときだけ、そのコマの倍率を下げる
            fx0, fx1, fy0, fy1 = bbox(fg)
            mb = fy1 if (n == 'pinch' or n in own) else ref_bottom
            s_n = s * scl.get(n, 1.0)
            if fx0 is not None:
                lim = [188.0 / max(fx1 + 1 - fx0, 1), (idle_bottom + 1 - 5) / max(mb + 1 - fy0, 1)]
                s_n = min(s_n, *lim)
            sf = s_n
            size = int(round(1024 * sf))
            im = Image.fromarray(rgb, 'RGB').resize((size, size), Image.LANCZOS)
            al = Image.fromarray((fg * 255).astype(np.uint8), 'L').resize((size, size), Image.BOX)
            im = im.convert('RGBA'); im.putalpha(al)
            canvas = Image.new('RGBA', (192, 192), (0, 0, 0, 0))
            # 足元: pinch は自分の足元を idle の足元に（膝をついた姿勢が浮かないように）。ほかは中央値で揃える
            my_bottom = bbox(fg)[3] if (n == 'pinch' or n in own) else ref_bottom
            ox = int(round(96 - 512 * sf)); ox += max(0, 2 - int(round(ox + fx0 * sf))) - max(0, int(round(ox + (fx1 + 1) * sf)) - 190); oy = int(round(idle_bottom + 1 - (my_bottom + 1) * sf))
            oy -= max(0, int(np.ceil(oy + (fy1 + 1) * sf)) - 190)   # 下端が枠に接する場合は、少し上に寄せる
            canvas.alpha_composite(im, (ox, oy)) if (ox >= 0 and oy >= 0) else canvas.paste(im, (ox, oy), im)
            a = np.asarray(canvas)[:, :, 3]
            # 半透明の縁は、はっきり。弱い縁（alpha<40）は消す
            arr = np.asarray(canvas).copy(); arr[:, :, 3] = np.where(a < 40, 0, a); canvas = Image.fromarray(arr, 'RGBA')
            # 縁に残る明るい画素（白のにじみ）を、2回まで削る
            for _ in range(2):
                al = arr[:, :, 3] > 0
                edge = al & ndi.binary_dilation(~al)
                lum = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
                arr[:, :, 3] = np.where(edge & (lum > 185), 0, arr[:, :, 3])
            canvas = Image.fromarray(arr, 'RGBA')
            bx0, bx1, by0, by1 = bbox(arr[:, :, 3] > 40)
            clipped = bx0 == 0 or by0 == 0 or bx1 == 191 or by1 == 191
            buf = io.BytesIO(); canvas.save(buf, 'WEBP', quality=92, alpha_quality=100, method=6)
            out[key][n] = 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode()
            report.append((key, n, by1 - by0 + 1, by1, (bx0 + bx1) / 2, len(buf.getvalue()), clipped))
            if preview:
                os.makedirs(preview, exist_ok=True)
                canvas.save(os.path.join(preview, f'{key}_{n}.png'))
        print(f'{key}: scale={s:.4f} (idle h={idle_h} bottom={idle_bottom})')
    return out, report


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('manifest'); ap.add_argument('--preview'); ap.add_argument('--out', default=os.path.join(ROOT, 'src/assets/outfit_frames.js'))
    a = ap.parse_args()
    manifest = json.load(open(a.manifest, encoding='utf-8'))
    out, report = build(manifest, a.preview)
    # 既存の outfit_frames.js があれば、そこに足す（マニフェストにない衣装・コマは残す。マニフェストにあるコマは差し替える）
    if os.path.exists(a.out):
        m = re.search(r'const OUTFIT_FRAMES = (\{.*\});', open(a.out, encoding='utf-8').read(), re.S)
        if m:
            old = json.loads(m.group(1))
            for k, v in out.items():
                old.setdefault(k, {}).update(v)
            out = old
    for r in report:
        print('%-12s %-7s h=%3d bottom=%3d cx=%6.1f %6d bytes%s' % (r[0], r[1], r[2], r[3], r[4], r[5], '  ★枠に接している' if r[6] else ''))
    js = ('/* 衣装別の戦闘フレーム（tools/make_outfit_frames.py が生成）。キー: <衣装キー>_<キャラID> → { wind, follow, hit, win, pinch }\n'
          '   各値は 192x192 透過 WebP の data URI。無いコマは、その衣装の立ち絵・攻撃絵のまま（基本衣装の絵は使わない）。 */\n'
          'const OUTFIT_FRAMES = ' + json.dumps(out, ensure_ascii=False) + ';\n')
    open(a.out, 'w', encoding='utf-8').write(js)
    print('wrote', a.out, len(js), 'bytes')


if __name__ == '__main__':
    main()
