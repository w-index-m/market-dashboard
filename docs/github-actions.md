# GitHub Actions の使い方（market-dashboard）

2026-12-13 時点。`.github/workflows/` に24本あり、うち **21本が時刻指定で自動実行**、1本がpush時のチェック（CI）、2本が手動の確認用です。
重い取得・計算・通知はすべてActionsで動き、Streamlitのアプリは結果を読むだけです（Streamlit Cloudの共有IPはYahooに大量の問い合わせをすると制限されるため）。

**流れ**: Actionsがスクリプトを実行 → 公開してよい結果は `data/*.json` としてmainにコミット（mainへのpushでアプリが再デプロイ）／
保有に関わるデータは非公開のGoogle Sheetへ／通知はLINE・Slackへ。コミットするジョブは `git pull --rebase` と再試行で衝突を避けます。

時刻は日本時間（JST＝UTC+9）。「平日」のcronはUTCの月〜金なので、日本時間では米国の取引日の翌朝（火〜土）に動きます。
Secretは名前だけを記載しています（値はGitHubのSecretsにあり、リポジトリには入れません）。

## 毎日・平日の朝（市場データの事前計算）

| ワークフロー | いつ（JST） | 実行するスクリプト | 何をするか | 書き出し先 | 使うSecret |
|---|---|---|---|---|---|
| `precompute-sp600-candidates.yml` | 毎日 2:00 | `precompute_sp600_candidates.py`, `precompute_jp_tenbagger.py`, `check_tenbagger_health.py` | 🌱長期育成・🚀日本株10倍株候補の候補を計算し、出来を点検 | `data/sp600_candidates.json`, `data/jp_tenbagger_raw.json` | AIのキー6種 |
| `options-cache.yml` | 火〜土 4:35 | `precompute_options.py` | 保有米国株のオプションが織り込む決算時の変動幅 | 非公開Sheet `options_cache` | `GOOGLE_SHEETS_ID`, `GOOGLE_SERVICE_ACCOUNT_JSON` |
| `marks-valuation.yml` | 火〜土 7:20 | `precompute_marks_valuation.py` | 💎マークスモードの割安度 | `data/marks_valuation.json` | なし |
| `ai-forecast-log.yml` | 火〜土 7:30 | `ai_forecast_log.py` | 複数AIの4週間後の予想を記録・採点。📒戦略モードの選定銘柄と下落リスクの予測も記録・採点 | `data/ai_forecasts.json`, `data/prediction_log.json`, `docs/playbook.md` | AIのキー6種 |
| `rising-candidates.yml` | 火〜土 7:30 | `precompute_rising.py` | 🔥上昇銘柄スクリーナー（約1,330銘柄） | `data/rising_candidates.json` | なし |
| `earnings-review.yml` | 火〜土 7:40 | `precompute_earnings_review.py` | 📅決算後レビュー | `data/earnings_reviews.json` | なし |
| `mode-backtest.yml` | 火〜土 7:50 | `precompute_mode_backtest.py` | 9つの戦略モードの1年・3年成績 | `data/mode_backtest.json` | AIのキー6種 |

## 見張りと通知

| ワークフロー | いつ（JST） | 実行するスクリプト | 何をするか | 書き出し先 | 使うSecret |
|---|---|---|---|---|---|
| `holdings-alerts.yml` | 火〜土 6:30、月〜金 16:30 | `holdings_alerts.py` | 保有銘柄の急落・損切りライン・VIXの通知（売買はしない） | LINE/Slack | `GOOGLE_*`, `LINE_CHANNEL_ACCESS_TOKEN`, `SLACK_WEBHOOK_URL` |
| `adr-gap-alert.yml` | 火〜土 6:45 | `adr_gap_alert.py` | 日本株ADRの円換算と東証終値の乖離、日経先物の夜間の動き | LINE/Slack | `LINE_*`, `SLACK_*` |
| `selloff-watch.yml` | 火〜土 7:45 | `selloff_watch.py` | 光通信・半導体などの急落の記録と条件付き通知 | `data/selloff_log.json`、LINE/Slack | `LINE_*`, `SLACK_*` |
| `edgar-watch.yml` | 6時間ごと（5:20・11:20・17:20・23:20） | `edgar_watch.py`（`s1_extract.py`） | SEC EDGARでAnthropicのS-1や合併関連書類を監視 | `data/edgar_watch.json`, `data/anthropic_s1_extract.json`、LINE/Slack | `EDGAR_CONTACT`, `LINE_*`, `SLACK_*` |
| `health-monitor.yml` | 毎日 8:30 | `health_monitor.py` | 他のジョブの失敗とデータの古さを確認し、問題がある時だけ通知 | LINE/Slack | `GITHUB_TOKEN`, `LINE_*`, `SLACK_*` |

## 保有・資産の記録（非公開データ）

| ワークフロー | いつ（JST） | 実行するスクリプト | 何をするか | 書き出し先 | 使うSecret |
|---|---|---|---|---|---|
| `daily-asset-snapshot.yml` | 毎日 0:00 | `daily_asset_snapshot.py` | 資産クラス別の評価額を1日1行記録（前日比・前月比に使用） | 非公開Sheet `asset_category_snapshot` | `GOOGLE_*`, `TIINGO_API_KEY` |
| `daily-portfolio-line.yml` | 毎日 8:00 | `daily_portfolio_line.py` | 市況と保有銘柄のまとめを配信 | LINE/Slack | `GOOGLE_*`, AI・市場データのキー, `LINE_*`, `SLACK_*` |
| `fundamentals-cache.yml` | 月・木 6:40 | `precompute_fundamentals.py` | 保有銘柄のEPS・BPSなどの業績データ | 非公開Sheet `fundamentals_cache` | `GOOGLE_*` |

## 週1回・月1回

| ワークフロー | いつ（JST） | 実行するスクリプト | 何をするか | 書き出し先 |
|---|---|---|---|---|
| `hyperscaler-finance.yml` | 月 6:40 | `precompute_hyperscaler_finance.py` | 大手6社の営業CF・設備投資・FCF・債務 | `data/hyperscaler_finance.json` |
| `tokyo-re-index.yml` | 火 5:30 | `precompute_tokyo_re_index.py` | 東京の住宅価格指数 | `data/tokyo_re_index.json` |
| `cot-positions.yml` | 土 12:00 | `precompute_cot.py` | CFTCの先物ポジション | `data/cot_positions.json` |
| `reversal-stats.yml` | 毎月2日 7:10 | `precompute_reversal_stats.py` | 反転サインの検証表 | `data/reversal_stats.json`, `docs/playbook.md` |
| `longterm-returns.yml` | 毎月3日 6:15 | `precompute_longterm_returns.py` | 長期の複利シミュレーション用データ | `data/longterm_returns.json` |
| `marks-backtest.yml` | 毎月3日 13:00 | `precompute_marks_backtest.py` | マークス流ルールの過去検証 | `data/marks_backtest.json`, `docs/playbook.md` |

## チェックと手動の確認用

| ワークフロー | いつ | 何をするか |
|---|---|---|
| `ci.yml` | すべてのpush、mainへのPR | `py_compile` による構文チェックとRuff lint、先読みチェックのテスト（`tests/`） |
| `debug-adhoc.yml` | 手動 | `scripts/debug/` か `scripts/` の指定スクリプトを実行し、結果を `adhoc-output` ブランチへ |
| `debug-sp600-fetch.yml` | 手動 | 候補取得などの確認用スクリプトを実行 |

AIのキー6種 = `GEMINI_API_KEY`, `GROQ_API_KEY`, `DEEPSEEK_API_KEY`, `NVIDIA_API_KEY`, `OPENROUTER_API_KEY`, `MISTRAL_API_KEY`。
`GOOGLE_*` = `GOOGLE_SHEETS_ID`, `GOOGLE_SERVICE_ACCOUNT_JSON`。
