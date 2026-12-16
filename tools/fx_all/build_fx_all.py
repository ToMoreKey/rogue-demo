"""Gemini のエフェクトモック（fx_mock3〜5）から、ゲーム用の演出モジュール src/js/61_fx_all.js を作る。
各モックのエンジン部分をそのまま切り出し、名前がぶつからないよう IIFE に包む。CSS のクラス名も付け替える。
スキルとの対応（型・色・強さ・ヒット数）は tools/fx_all/skill_map.txt と下の DISPATCH で決める。"""
import os, re
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))

def cut(fname, start_pat, end_pat):
    src = open(os.path.join(HERE, fname), encoding='utf-8').read()
    i = src.index(start_pat)
    if end_pat.startswith('UNTIL:'):  # この文字列の手前まで
        return src[i:src.index(end_pat[6:], i)]
    j = src.index(end_pat, i)
    # end_pat を含む関数の閉じ括弧まで（行頭の "}\n"）
    k = src.index('\n}\n', j) + 3
    return src[i:k]

MODS = [
    # (名前, ファイル, 開始, 最後の関数, クラス名の付け替え)
    ('FXA', 'fx_mock3.html', '// 属性ごとの3色パレット', 'function playFx2(',
     {'fx2-canvas': 'fxa-canvas', 'fx2-bloom': 'fxa-bloom', 'fx2-ring': 'fxa-ring', 'fx2-svg': 'fxa-svg'}),
    ('FXB', 'fx_mock4.html', 'const FX2_PALETTE = {', 'function playFx2(',
     {'fx2-canvas': 'fxb-canvas', 'fx2-screen-tint': 'fxb-tint'}),
    ('FXC', 'fx_mock5.html', 'const FX2_PALETTE = {', 'function playFx2(',
     {'fx2-canvas': 'fxc-canvas', 'fx2-screen-veil': 'fxc-veil', 'fx2-reduced-fade': 'fxc-fade'}),
    ('FXD', 'fx_mock6.html', 'const FX2_PALETTE = {', 'UNTIL:/* グローバル公開',
     {'fx2-veil': 'fxd-veil', 'fx2-canvas': 'fxd-canvas', 'fx2-svg': 'fxd-svg', 'fx2-flash': 'fxd-flash', 'fx2-ring': 'fxd-ring'}),
]

out = ['/* ================= 全スキルのエフェクト（型方式）=================',
       ' * 自動生成: python3 tools/fx_all/build_fx_all.py （直接編集しない）',
       ' * FXA = 近接（fx_mock3） / FXB = 魔法・遠距離（fx_mock4） / FXC = 回復・強化・弱体（fx_mock5） / FXD = 大技・奥義（fx_mock6）',
       ' * スキルごとの割り当ては tools/fx_all/skill_map.txt。強撃と通常攻撃は 61_fx_slash2.js / 61_fx_attack3.js のまま。',
       ' */']
for name, f, a, b, ren in MODS:
    body = cut(f, a, b)
    for k, v in ren.items():
        body = body.replace(k, v)
    # モックの不具合修正: inset='auto' が直前の left/top まで消してしまい、魔法陣と巨鎚が左上にずれる
    body = body.replace("svg.style.inset = 'auto';", "svg.style.right = 'auto'; svg.style.bottom = 'auto';")
    # 巨鎚: 振り下ろした鎚頭が敵の中心に当たるよう、支点を敵の左（鎚の長さぶん）に置き、振りかぶりを浅くする
    body = body.replace("const pivotX = coords.hitX - 64 * pm.scale;", "const pivotX = coords.hitX - 112 * pm.scale;")
    body = body.replace("const pivotY = coords.hitY + 18;", "const pivotY = coords.hitY + 4;")
    body = body.replace("hammerDeg = lerp(-42, -82, easeOutCubic(cu));", "hammerDeg = lerp(-8, -32, easeOutCubic(cu));")
    body = body.replace("hammerDeg = lerp(-82, 86, easeInExpo(su));", "hammerDeg = lerp(-32, 90, easeInExpo(su));")
    body = body.replace("hammerDeg = 86 - Math.sin(cyc * Math.PI) * 44;", "hammerDeg = 90 - Math.sin(cyc * Math.PI) * 40;")
    body = body.replace("hammerDeg = 86 + Math.sin(fu * Math.PI * 3) * (1 - fu) * 5;", "hammerDeg = 90 + Math.sin(fu * Math.PI * 3) * (1 - fu) * 5;")
    out.append(f'const {name} = (() => {{\n{body}\nreturn {{ play: playFx2, stop: stopFx2, ARCH: FX2_ARCH }};\n}})();\n')

# スキル対応表
rows = []
for line in open(os.path.join(HERE, 'skill_map.txt'), encoding='utf-8'):
    line = line.split('#')[0].strip()
    if not line: continue
    parts = line.split(':')
    sid, arch, elem = parts[0], parts[1], parts[2]
    hits = power = None
    for p in parts[3:]:
        if p.startswith('p'): power = int(p[1:])
        elif p.startswith('h'): hits = int(p[1:])
    rows.append(f"  {sid}: ['{arch}', '{elem}', {power or 0}, {hits or 0}],")
out.append('const FX_ALL_MAP = {\n' + '\n'.join(rows) + '\n};')
out.append(open(os.path.join(HERE, 'dispatch.js'), encoding='utf-8').read())
dst = os.path.join(ROOT, 'src', 'js', '61_fx_all.js')
open(dst, 'w', encoding='utf-8').write('\n'.join(out))
print('wrote', dst, len(rows), 'skills')
