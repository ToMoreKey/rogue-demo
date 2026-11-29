#!/usr/bin/env python3
"""ルル（笑顔）のアプリアイコンを src/assets/npc_portraits.js から作る（Pillow）。
  python3 tools/make_app_icon.py
出力: icon-192/512・icon-maskable-512・apple-touch-icon・favicon-32、docs/store/app_icon_512/1024.png、
      native/res/mipmap-*/ic_launcher(.png/_round/_foreground)（tools/patch_android.py が Android へコピー）"""
import base64, io, math, os, re
from PIL import Image, ImageDraw, ImageChops
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'src/assets/npc_portraits.js'), encoding='utf-8').read()
b64 = re.search(r'guide:\s*\{.*?joy:\s*"data:image/png;base64,([^"]+)"', src, re.S).group(1)
joy = Image.open(io.BytesIO(base64.b64decode(b64))).convert('RGBA')
# 四隅から背景を透過に
from collections import deque
px = joy.load(); w, h = joy.size; bg = px[2, 2]
if bg[3] == 255:
    seen = set(); q = deque([(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)])
    while q:
        x, y = q.popleft()
        if (x, y) in seen or not (0 <= x < w and 0 <= y < h): continue
        if sum(abs(a - b) for a, b in zip(px[x, y][:3], bg[:3])) >= 30: continue
        seen.add((x, y)); px[x, y] = (0, 0, 0, 0); q.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
FACE = joy.crop((38, 0, 154, 116))
CREAM, RAY = (255, 236, 190, 255), (255, 222, 150, 255)

def art(S, face_ratio=0.95, bottom=None):
    """放射状の光 + 顔アップ。face_ratio=顔が画面に占める割合（通常0.95、maskable/adaptiveは小さく）"""
    im = Image.new('RGBA', (S, S), CREAM); d = ImageDraw.Draw(im)
    for i in range(16):
        a0 = i * math.pi / 8; a1 = a0 + math.pi / 16
        d.polygon([(S / 2, S / 2), (S / 2 + S * 1.4 * math.cos(a0), S / 2 + S * 1.4 * math.sin(a0)), (S / 2 + S * 1.4 * math.cos(a1), S / 2 + S * 1.4 * math.sin(a1))], fill=RAY)
    side = int(116 * (4.2 * S / 512) * face_ratio / 0.95)
    f = FACE.resize((side, side), Image.NEAREST)
    y = int(S / 2 - side / 2 + S * 0.02) if bottom is None else int(S * bottom - side)   # bottom指定: 体の下端を丸切り抜きの外に出す
    im.alpha_composite(f, (int(S / 2 - side / 2), y))
    return im

def save(img, path, rgb=False):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    (img.convert('RGB') if rgb else img).save(path, optimize=True)

def circle(img):
    m = Image.new('L', img.size, 0); ImageDraw.Draw(m).ellipse([0, 0, img.width - 1, img.height - 1], fill=255)
    o = img.copy(); o.putalpha(ImageChops.multiply(img.split()[3], m)); return o

big = art(1024)
save(big, os.path.join(ROOT, 'docs/store/app_icon_1024.png'))
save(art(512), os.path.join(ROOT, 'docs/store/app_icon_512.png'))
save(art(512), os.path.join(ROOT, 'icon-512.png'))
save(big.resize((192, 192), Image.LANCZOS), os.path.join(ROOT, 'icon-192.png'))
save(big.resize((180, 180), Image.LANCZOS), os.path.join(ROOT, 'apple-touch-icon.png'), rgb=True)
save(big.resize((32, 32), Image.LANCZOS), os.path.join(ROOT, 'favicon-32.png'))
save(art(512, 0.78, 0.94), os.path.join(ROOT, 'icon-maskable-512.png'))
# Android（mdpi〜xxxhdpi）: 旧式 48dp、アダプティブ前景 108dp（中央66dpが安全域 → 顔を0.62に縮小）
dens = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
fg = art(1728, 0.62, 0.88)
for n, m in dens.items():
    base = os.path.join(ROOT, 'native/res/mipmap-' + n)
    leg = big.resize((int(48 * m), int(48 * m)), Image.LANCZOS)
    save(leg, base + '/ic_launcher.png'); save(circle(leg), base + '/ic_launcher_round.png')
    save(fg.resize((int(108 * m), int(108 * m)), Image.LANCZOS), base + '/ic_launcher_foreground.png')
print('icons done')
