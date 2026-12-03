#!/usr/bin/env python3
"""テスターへのお礼「4倍速の解除コード」を作る（src/js/69_redeem.js と同じ方式）。
  python3 tools/make_codes.py --count 30 --secret-file ~/secret.txt > codes.csv
  python3 tools/make_codes.py --dev --count 3        # TEST版（dev）確認用。テスト用の秘密を使う
秘密の文字列は GitHub のシークレット UNLOCK_CODE_SECRET と同じものを使う（リポジトリや Git には入れない）。
環境変数 UNLOCK_CODE_SECRET でも渡せる。出力: 「番号,コード,送付先メモ（空欄）」のCSV。台帳として保管する。"""
import argparse, hashlib, os, secrets, sys
ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
DEV_SECRET = 'dev-test-secret'
def enc5(v): return ''.join(ALPHABET[(v >> (i * 5)) & 31] for i in range(4, -1, -1))
def tag(secret, id5):
    d = hashlib.sha256((secret + ':' + id5).encode()).digest()
    return enc5(int.from_bytes(d[:4], 'big') >> 7)
def make(secret, n):
    seen, out = set(), []
    while len(out) < n:
        v = secrets.randbits(25)
        if v in seen: continue
        seen.add(v); i5 = enc5(v); out.append(i5 + '-' + tag(secret, i5))
    return out
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--count', type=int, default=30); ap.add_argument('--dev', action='store_true'); ap.add_argument('--secret-file'); ap.add_argument('--out', help='CSVの出力先（Excelで文字化けしないBOM付きUTF-8。省略すると標準出力）')
    a = ap.parse_args()
    if a.dev: sec = DEV_SECRET
    elif a.secret_file: sec = open(os.path.expanduser(a.secret_file), encoding='utf-8').read().strip()
    else: sec = os.environ.get('UNLOCK_CODE_SECRET', '').strip()
    if not sec: sys.exit('秘密の文字列がありません（--secret-file か 環境変数 UNLOCK_CODE_SECRET、またはテスト用 --dev）')
    if not a.dev and len(sec) < 16: sys.exit('秘密の文字列は16文字以上にしてください（推測されにくい長いランダム文字列）')
    lines = ['番号,コード,送付先メモ'] + [f'{k},{c},' for k, c in enumerate(make(sec, a.count), 1)]
    if a.out: open(os.path.expanduser(a.out), 'w', encoding='utf-8-sig', newline='').write('\r\n'.join(lines) + '\r\n')
    else: print('\n'.join(lines))
if __name__ == '__main__': main()
