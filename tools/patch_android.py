#!/usr/bin/env python3
"""cap add android で生成された Android プロジェクトに、AdMob アプリID・課金権限・バージョン・署名を入れる。
  python3 tools/patch_android.py <androidフォルダ>   （環境変数は .github/workflows/android.yml 参照）"""
import base64, os, re, shutil, sys
d = sys.argv[1]
man = os.path.join(d, 'app/src/main/AndroidManifest.xml')
s = open(man, encoding='utf-8').read()
admob = os.environ.get('ADMOB_APP_ID') or 'ca-app-pub-3940256099942544~3347511713'   # 未設定ならGoogleのテスト用アプリID
if 'com.google.android.gms.ads.APPLICATION_ID' not in s:
    s = s.replace('</application>', f'    <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="{admob}"/>\n    </application>')
if 'com.android.vending.BILLING' not in s:
    s = s.replace('</manifest>', '    <uses-permission android:name="com.android.vending.BILLING"/>\n</manifest>')
# Android の自動バックアップ（Googleアカウント経由）を明示的に有効にする。機種変更・再インストールでセーブが戻りやすくなる
if 'android:allowBackup=' in s: s = re.sub(r'android:allowBackup="[^"]*"', 'android:allowBackup="true"', s)
else: s = s.replace('<application', '<application android:allowBackup="true"', 1)
print('allowBackup ->', re.findall(r'android:allowBackup="[^"]*"', s))
open(man, 'w', encoding='utf-8').write(s)
# minSdk を 24 に上げる（Google Play の自動保護は SDK 24 以上が必要。Capacitor の既定は 23）
vg = os.path.join(d, 'variables.gradle')
if os.path.isfile(vg):
    v = open(vg, encoding='utf-8').read(); v2 = re.sub(r'minSdkVersion\s*=\s*\d+', 'minSdkVersion = 24', v)
    open(vg, 'w', encoding='utf-8').write(v2); print('minSdkVersion ->', re.findall(r'minSdkVersion\s*=\s*\d+', v2), re.findall(r'(?:compile|target)SdkVersion\s*=\s*\d+', v2))
else:
    print('WARN: variables.gradle not found')
ks = os.environ.get('KS_B64')
if ks:
    open(os.path.join(d, 'app/release.keystore'), 'wb').write(base64.b64decode(ks))
g = os.path.join(d, 'app/build.gradle')
t = open(g, encoding='utf-8').read()
t = re.sub(r'versionCode \d+', f"versionCode {os.environ.get('VCODE', '1')}", t)
t = re.sub(r'versionName "[^"]*"', f"versionName \"{os.environ.get('VNAME', '1.0.0')}\"", t)
# 署名: デバッグは固定キー（native/debug.keystore）→ 毎回同じ署名なので上書きインストールできる。リリースは秘密キー
cfgs = ''
dk = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'native', 'debug.keystore')
if os.path.isfile(dk) and 'signingConfigs' not in t:
    shutil.copy(dk, os.path.join(d, 'app/debug.keystore'))
    cfgs += ('        debug {\n            storeFile file("debug.keystore")\n            storePassword "android"\n'
             '            keyAlias "androiddebugkey"\n            keyPassword "android"\n        }\n')
if ks and 'signingConfigs' not in t:
    cfgs += ('        release {\n            storeFile file("release.keystore")\n'
             f'            storePassword "{os.environ["KS_PASS"]}"\n            keyAlias "{os.environ["KEY_ALIAS"]}"\n            keyPassword "{os.environ["KEY_PASS"]}"\n        }}\n')
    t = t.replace('        release {\n            minifyEnabled', '        release {\n            signingConfig signingConfigs.release\n            minifyEnabled', 1)
if cfgs:
    t = t.replace('    buildTypes {', '    signingConfigs {\n' + cfgs + '    }\n    buildTypes {', 1)
    if 'signingConfig signingConfigs.debug' not in t and 'debug {\n            storeFile' in cfgs:
        t = t.replace('    buildTypes {', '    buildTypes {\n        debug {\n            signingConfig signingConfigs.debug\n        }', 1)
open(g, 'w', encoding='utf-8').write(t)
# アプリアイコン（tools/make_app_icon.py が native/res に作ったルルのアイコンを差し替え）
import shutil
res_src = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'native', 'res')
res_dst = os.path.join(d, 'app/src/main/res')
if os.path.isdir(res_src):
    shutil.copytree(res_src, res_dst, dirs_exist_ok=True)
    os.makedirs(os.path.join(res_dst, 'values'), exist_ok=True)
    open(os.path.join(res_dst, 'values/ic_launcher_background.xml'), 'w', encoding='utf-8').write(
        '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#FFECBE</color>\n</resources>\n')
print('patched', d)
