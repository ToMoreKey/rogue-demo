#!/usr/bin/env python3
"""全テスト（tools/test_*.py と audit_layout.py）を並列で実行する。NG だけを表示して、最後に ALLDONE を出す。
使い方: python3 tools/run_all_tests.py [--jobs N]   （既定 2。CPU が2コアなので 2 が上限の目安）
注意: 実行中は index.html を作り直さないこと（全テストが読むため）。"""
import argparse, concurrent.futures as cf, glob, os, re, shutil, subprocess, sys, tempfile, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OK = re.compile(r'RESULT: OK|ALL PASS|0件に指摘')
TMP = None   # テストごとの一時ファイルはここにまとめ、最後に丸ごと消す（消し忘れで /tmp が埋まるのを防ぐ）
def run(path):
    t0 = time.time()
    env = dict(os.environ, TMPDIR=TMP, TEMP=TMP, TMP=TMP)
    try:
        out = subprocess.run([sys.executable, path], cwd=ROOT, capture_output=True, text=True, timeout=280, env=env).stdout
        out += ''
    except subprocess.TimeoutExpired as e:
        out = 'Error: timeout 280s'
    return path, bool(OK.search(out)), out, time.time() - t0
def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--jobs', type=int, default=2); a = ap.parse_args()
    files = sorted(glob.glob(os.path.join(ROOT, 'tools', 'test_*.py'))) + [os.path.join(ROOT, 'tools', 'audit_layout.py')]
    global TMP
    TMP = tempfile.mkdtemp(prefix='rogue_tests_')
    t0 = time.time(); ng = 0; slow = []
    try:
      with cf.ThreadPoolExecutor(max_workers=a.jobs) as ex:
        for path, ok, out, dt in ex.map(run, files):   # 結果は元の順番で出す
            slow.append((dt, os.path.relpath(path, ROOT)))
            if not ok:
                ng += 1
                print('NG', os.path.relpath(path, ROOT))
                for l in [l for l in out.splitlines() if re.search(r'FAIL|Error', l)][:4]: print(l[:250])
    finally:
        shutil.rmtree(TMP, ignore_errors=True)
        for f in glob.glob(os.path.join(ROOT, '.tmp_test_*')):   # ROOT に置く一時 HTML の消し忘れも掃除
            try: os.remove(f)
            except OSError: pass
    slow.sort(reverse=True)
    print(f'（{len(files)}本・{a.jobs}並列・{int(time.time() - t0)}秒／遅い順: ' + '、'.join(f'{n}={int(d)}s' for d, n in slow[:3]) + '）')
    print('ALLDONE')
if __name__ == '__main__': main()
