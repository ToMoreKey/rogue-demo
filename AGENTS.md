# AGENTS.md（正本：鐘鳴りのダンジョン / rogue-demo）

このファイルは、すべてのAIエージェント（Antigravity / Claude Code / Codex 等）が共通して参照する本リポジトリの正本ルールです。

---

## 1. 共通クリーン開発ルール

### 1.1 依存・ライセンス・素材管理
- 外部ライブラリ・CDN・第三者リポジトリのコード断片は、事前承認なしに追加・コピーしない（ゲーム本体は素の HTML / CSS / JS・ゼロ依存構成を維持）。
- 新規パッケージ導入や外部ツール流用が必要な場合は、実装前にライセンス・依存範囲・代替案を提示して承認を得る。
- 画像・音声アセットは自作または権利クリアな素材のみ使用し、第三者のサンプル素材は流用しない。
- デバッグ用プレビュー画像（`*_debug.png`）・検証コピー・一時出力ファイル・認証情報（`.env`、鍵ファイル等）はコミットしない。

### 1.2 作業前の確認と安全な進行
- 既存ファイルの編集・削除・パッケージ導入・外部通信の前に、対象と方針を簡潔に提示して確認を取る。
- 作業開始前に現在ブランチ・`git status`・リモート最新状態（`origin/dev` 等）を確認する。
- `main` への直接プッシュ・強制プッシュ・破壊的コマンドは明示的な指示がない限り行わない。

### 1.3 ビルド検証・環境配慮
- 変更後は必ずビルドと関連テスト（本番マージ前は全テスト）を実行して確認する。
- アニメーションや演出を追加・変更する際は `prefers-reduced-motion: reduce` やモバイル端末での負荷・スクロール競合に配慮する。

---

## 2. プロジェクト固有設定（鐘鳴りのダンジョン / rogue-demo）

### 2.1 技術スタック・構成
- **ゲーム本体**：素の HTML / CSS / JavaScript（単一 IIFE 結合 PWA、`src/` から `index.html` を生成）。
- **ビルド生成物**：`index.html` は `tools/build.py` による生成物のため直接編集しない。新規 JS ファイルを `src/` に追加した場合は `tools/build.py` の `JS_ORDER` に必ず登録する。
- **PWA / オフライン**：`index.html` を更新した場合は `sw.js` の `CACHE` バージョンを上げる。
- **ネイティブ版**：`native/` 配下に Capacitor 設定（`native/node_modules/`・`native/android/`・`native/www/` は Git 管理外）。

### 2.2 ビルド・テストコマンド
- **ビルド**（Python 3 標準ライブラリのみ）：
  - `python tools/build.py`（本番ビルド `index.html`）
  - `python tools/build.py <出力先> --variant dev`（テスト版ビルド）
- **一括テスト**（Playwright / Chromium）：
  - `python tools/run_all_tests.py`（全 `tools/test_*.py`＋`tools/audit_layout.py` を並列実行。実行中は `index.html` を作り直さないこと）
- **個別テスト／BOT回帰テスト**：
  - `python tools/test_<対象>.py`
  - `python tools/bot.py`（`--mode linear` / `--mode tower` / `--mode abyss`）

### 2.3 コミュニケーション・役割分担
- 返信は日本語で簡潔に。
- 役割：仕様作成・実装・検証・テスト修正は AI エージェント（Claude 等）、実機確認と判断はユーザー。

### 2.4 ブランチ運用・公開フロー
- 変更は `dev` ブランチに push してユーザーが TEST 版で確認する。
- `main`（本番）へのマージは、ユーザーが「公開して」と言った後のみ行う。
- `main` マージ前に全テスト（`tools/test_*.py` / `tools/run_all_tests.py`）を実行し、公開後は `gh api repos/ToMoreKey/rogue-demo/actions/runs` で GitHub Pages の成功を確認する。

### 2.5 確認依頼のときは必ず起動URLを添える
ユーザーに確認・動作チェックを依頼するメッセージには、毎回ゲームを起動するURLをそのまま本文に出力する（URLを省略しない）。

- TEST版（dev・確認用）: https://tomorekey.github.io/rogue-demo/dev/
- 本番（main・公開後の確認用）: https://tomorekey.github.io/rogue-demo/

確認対象に応じて該当するURLを書く。TEST版の確認依頼なら TEST版URL、公開完了報告なら本番URL（必要なら両方）。

### 2.6 塔攻略ノートの更新（デバッガー向け共有資料）
スキルの追加・変更、エンドレス（天蓋の塔）の仕様変更（敵の強さ・祝福・補給・曲線など）を行ったときは、塔攻略ノートも合わせて作り直して更新する。
- 生成：`python3 tools/tower_note/build.py /tmp/claude-0/tower_note.html`（`index.html` を本番ビルドにしてから実行。データはゲームの実データから取り出す）
- 公開：同じファイルを Artifact で、同じURL（https://claude.ai/artifact/BiWGBFL6gnMHBJEeTg1rY9）に再公開する。
- 画面の項目や説明文を変える場合は `tools/tower_note/template.html` を直す。
- 更新したら、返信で「ノートも更新した」と一言添える。
