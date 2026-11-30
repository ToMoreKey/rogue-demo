# 鐘鳴りのダンジョン — プロジェクト引き継ぎ資料（2026-11-30 時点・本番 v211 / dev v213）

目的: GooglePlayストアでの公開まで。1ファイル完結のローグライクRPG（PWA）＋ Capacitor の Android アプリ。

## 1. 場所・URL
- ソース: https://github.com/ToMoreKey/rogue-demo （`main`=本番 / `dev`=テスト）
- 本番: https://tomorekey.github.io/rogue-demo/ ／ TEST版: https://tomorekey.github.io/rogue-demo/dev/
- 画像・音・コードはリポジトリ。大きな生成物は `python3 tools/build.py` で再生成。
- 作者名: ToMoreKey ／ アプリ名: 鐘鳴りのダンジョン

## 2. 運用ルール（リポジトリの CLAUDE.md が正）
- 返信は日本語で簡潔に。役割: 仕様・実装・検証・テスト修正は Claude、実機確認と判断はユーザー。
- 変更は `dev` に push → ユーザーが TEST 版で確認。`main` へのマージは「公開して」の後のみ。マージ前に全テスト（`bash /tmp/runall.sh` 相当: `tools/test_*.py` と `audit_layout.py`）、ビルドで index.html が変わらないこと、公開後は Pages の成功と公開 sw.js の CACHE を確認。
- 確認依頼には毎回起動URLを本文に出す。`sw.js` の CACHE は公開のたびに上げる。
- 新機能は「設計 → 数値表 → 承認 → 実装」。

## 3. 構成
- `src/` → `python3 tools/build.py` → `index.html`。JS結合順は build.py の JS_ORDER。テスト用の内部公開は `src/js/80_boot.js` の `window.__rogue`。
- 日替わり／週課／周回: `src/js/67_daily.js`、データは `src/data/daily.js`（`DAILY_*` / `WEEKLY_*` / `CYCLE_*`）。
- 鍛冶・強化: `src/data/items.js`（`SMITH_RULE`）と `40_game.js`。実績: `src/data/achievements.js`。称号: `src/data/tower.js`。
- セーブの追加項目は `30_save.js` に必ずサニタイザを足す（`p.weekly` `p.cycle` `p.charClear` `p.charms`）。
- テスト: `tools/test_*.py`（`RESULT: OK` を出す）、BOT は `tools/bot.py`（`--mode loop/linear/tower/abyss/cycle`）。ループBOTの基準は 498/493/502 周・敗北 8/2/27（ステラ）。
- アプリ版: `native/`（Capacitor）。戻るボタンと更新案内は `80_boot.js` / `38_update.js`。プラグインを足した時は APK の作り直しが必要。

## 4. 完成している機能（要点）
- 15ダンジョン×5難易度、天蓋の塔、深淵、6人の主人公、スキル/極意、図鑑・実績・称号・ランキング、ガチャ（額縁16種）。
- 鍛冶: 強化は★ごとの成功率つき。失敗で★ダウン、守り札で防止、母体装備を強化していく方式。
- やり込み: 鐘の試練（日替わり）、**鐘の週課**（毎週・条件4種・初回報酬・連続クリア）、**塔の週間到達報酬**、**鐘の巡り**（周回1〜5・極級のみ・巡りの印と交換所）、キャラ別目標（本編クリア/塔30階）。
- 仕様の詳細: `docs/design_T6_replay.md`（T6-1〜T6-3）、`docs/change_T4_smith.md`。

## 5. 世界観・物語
- `docs/world_setting.md` が正。前編=魔王ガルゼ、後編=終焉神ニヒル。会話シーンは実装済み（上級クリア・塔・深淵・周回後）。

## 6. ストア公開に向けて
- 手順は `docs/native_release_guide.md`（Capacitor・広告/課金あり）。申告と文面は `docs/play_release_guide.md` の §4〜§5（v213 で新機能に更新済み）。
- スクリーンショット: `docs/store/`（`python3 tools/make_store_shots.py`。6_cycle / 7_weekly を追加）。
- **ユーザーの作業**: 連絡先メールの記入、AdMob 登録と本番ID、署名キーと GitHub シークレット、Play デベロッパー登録・アプリ作成・アプリ内アイテム3点（speed4/adfree/bundle）、内部テストの実機確認、クローズドテスター募集、★3〜5の男性キャラ画像（Gemini）。
- **Claude の作業**: 本番ID を受けたら `69_monet.js` に反映、AAB ビルドの実行、公開前チェック。

## 7. 未完・候補
- 巡り1でシリアの標準ビルドのクリア率が77%（他キャラは100%）。必要なら1周を×1.4に下げる案。
- 実機チェック（`docs/checklist_device.md`）、ページサイズ削減（約5MB）。

## 8. 決定の記録（抜粋）
- 公開は「公開して」の合図のみ。まず dev → ユーザー確認。
- 画像は Gemini 生成を採用。ランキングの「今週」タブは作らない。
- 繰り返し遊ぶ仕組みは軽い順に段階公開（キャラ別目標→週課→周回）。周回の倍率は BOT 実測で決定（×1.6/2.3/3.2/4.4/6.0）。
