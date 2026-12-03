# 運用ルール（鐘鳴りのダンジョン）

- 返信は日本語で簡潔に。
- 役割: 仕様作成・実装・検証・テスト修正は Claude、実機確認と判断はユーザー。
- 変更は `dev` ブランチに push してユーザーが TEST 版で確認する。`main`（本番）へのマージは、ユーザーが「公開して」と言った後のみ。マージ前に全テスト（`tools/test_*.py`）を実行し、公開後は `gh api repos/ToMoreKey/rogue-demo/actions/runs` で Pages の成功を確認する。

## 確認依頼のときは必ず起動URLを添える
ユーザーに確認・動作チェックを依頼するメッセージには、毎回ゲームを起動するURLをそのまま本文に出力する（URLを省略しない）。

- TEST版（dev・確認用）: https://tomorekey.github.io/rogue-demo/dev/
- 本番（main・公開後の確認用）: https://tomorekey.github.io/rogue-demo/

確認対象に応じて該当するURLを書く。TEST版の確認依頼なら TEST版URL、公開完了報告なら本番URL（必要なら両方）。

## 塔攻略ノートの更新（デバッガー向け共有資料）
スキルの追加・変更、エンドレス（天蓋の塔）の仕様変更（敵の強さ・祝福・補給・曲線など）を行ったときは、塔攻略ノートも合わせて作り直して更新する。
- 生成: `python3 tools/tower_note/build.py /tmp/claude-0/tower_note.html`（index.html を本番ビルドにしてから実行。データはゲームの実データから取り出す）
- 公開: 同じファイルを Artifact で、同じURL（https://claude.ai/artifact/BiWGBFL6gnMHBJEeTg1rY9）に再公開する。
- 画面の項目や説明文を変える場合は `tools/tower_note/template.html` を直す。
- 更新したら、返信で「ノートも更新した」と一言添える。
