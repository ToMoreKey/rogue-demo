#!/usr/bin/env python3
"""男キャラ（ダイン・リオ）の立ち絵・攻撃絵を src/assets/char_skins.js に差し替える。
使い方: python3 tools/make_male_assets.py <画像フォルダ> [--dst char_skins.jsのパス]
  ファイル名: <キャラID>_<衣装>.png（立ち絵）／<キャラID>_<衣装>_atk.png（攻撃）
  キャラID: dain / rio    衣装: 0（通常）/ 3 / 4 / 5   例: dain_0.png, dain_0_atk.png, rio_5.png
  置いたファイルだけ差し替える（無いものは今の絵のまま）。192x192に揃え、パレット化して軽量に埋め込む。"""
import sys, os, re, io, base64
from PIL import Image
def enc(path):
    im = Image.open(path).convert('RGBA')
    if im.getbbox() is None: raise SystemExit('空の画像: ' + path)
    if im.size != (192, 192):
        # 余白を保ったまま正方形に収めてから192へ
        side = max(im.size); sq = Image.new('RGBA', (side, side), (0, 0, 0, 0)); sq.paste(im, ((side - im.width) // 2, side - im.height)); im = sq.resize((192, 192), Image.LANCZOS)
    q = im.quantize(colors=128, method=Image.FASTOCTREE, dither=Image.NONE)
    buf = io.BytesIO(); q.save(buf, 'PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()
def main():
    args = [a for a in sys.argv[1:]]
    dst = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'src', 'assets', 'char_skins.js')
    if '--dst' in args:
        i = args.index('--dst'); dst = args[i + 1]; del args[i:i + 2]
    src = args[0]
    new = {}
    for fn in sorted(os.listdir(src)):
        m = re.fullmatch(r'(dain|rio)_([0345])(_atk)?\.png', fn)
        if not m: print('skip', fn); continue
        new[(m.group(1), m.group(2), 'atk' if m.group(3) else 'img')] = enc(os.path.join(src, fn))
    s = open(dst, encoding='utf-8').read()
    for cid in ('dain', 'rio'):
        mm = re.search(r"\{\n    id: '%s'.*?\n  \}" % cid, s, re.S)
        if not mm: raise SystemExit(cid + ' のブロックが見つかりません')
        blk = mm.group(0)
        def get(tier, kind):
            if tier == '0':
                return re.search(r"\n    %s: '([^']*)'" % kind, blk).group(1)
            return re.search(r"%s: \{[^}]*?%s: '([^']*)'" % (tier, kind), blk).group(1)
        vals = {(t, k): new.get((cid, t, k)) or get(t, k) for t in '0345' for k in ('img', 'atk')}
        name, job = re.search(r"name: '([^']*)', job: '([^']*)'", blk).groups()
        tiers = ', '.join("%s: { img: '%s', atk: '%s' }" % (t, vals[(t, 'img')], vals[(t, 'atk')]) for t in '345')
        out = "{\n    id: '%s', name: '%s', job: '%s',\n    img: '%s',\n    atk: '%s',\n    tiers: { %s }\n  }" % (cid, name, job, vals[('0', 'img')], vals[('0', 'atk')], tiers)
        s = s.replace(blk, out, 1)
        print(cid, '差し替え:', ', '.join(sorted(f'{t}{"" if k=="img" else "_atk"}' for (c, t, k) in new if c == cid)) or 'なし')
    s = s.replace('// M1: ダイン・リオは仮の立ち絵（既存キャラの色違い）。Geminiで作った画像に差し替える\n', '// M1: ダイン・リオの立ち絵（tools/make_male_assets.py で差し替え。未差し替えの衣装は仮絵＝既存キャラの色違い）\n')
    open(dst, 'w', encoding='utf-8').write(s)
main()
