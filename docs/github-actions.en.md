# How market-dashboard uses GitHub Actions

As of 2026-12-13. `.github/workflows/` has 24 workflows: **21 run on a schedule**, one is the push check (CI), and two are manual debug runs.
All heavy fetching, calculation and alerting runs on Actions; the Streamlit app only reads the results (Yahoo throttles Streamlit Cloud's shared IP on bulk requests).

**Flow**: Actions runs a script → results that are safe to publish are committed to main as `data/*.json` (a push to main redeploys the app) /
holdings-related data goes to a private Google Sheet / alerts go to LINE and Slack. Committing jobs use `git pull --rebase` with retries to avoid conflicts.

Times are Japan time (JST = UTC+9). "Weekday" crons are Mon–Fri in UTC, so in Japan they run the morning after each US trading day (Tue–Sat).
Secrets are listed by name only; values live in GitHub Secrets, never in the repo.

## Daily and weekday mornings (precomputing market data)

| Workflow | When (JST) | Script | What it does | Writes to | Secrets |
|---|---|---|---|---|---|
| `precompute-sp600-candidates.yml` | daily 2:00 | `precompute_sp600_candidates.py`, `precompute_jp_tenbagger.py`, `check_tenbagger_health.py` | Candidates for 🌱 Growth and 🚀 JP Tenbagger, plus a health check | `data/sp600_candidates.json`, `data/jp_tenbagger_raw.json` | 6 AI keys |
| `options-cache.yml` | Tue–Sat 4:35 | `precompute_options.py` | Option-implied earnings moves for US holdings | private Sheet `options_cache` | `GOOGLE_SHEETS_ID`, `GOOGLE_SERVICE_ACCOUNT_JSON` |
| `marks-valuation.yml` | Tue–Sat 7:20 | `precompute_marks_valuation.py` | Valuation for 💎 Marks mode | `data/marks_valuation.json` | none |
| `ai-forecast-log.yml` | Tue–Sat 7:30 | `ai_forecast_log.py` | Logs and grades several AIs' 4-week forecasts; also logs and grades 📒 strategy-mode picks and drawdown-risk calls | `data/ai_forecasts.json`, `data/prediction_log.json`, `docs/playbook.md` | 6 AI keys |
| `rising-candidates.yml` | Tue–Sat 7:30 | `precompute_rising.py` | 🔥 Rising-stock screener (~1,330 names) | `data/rising_candidates.json` | none |
| `earnings-review.yml` | Tue–Sat 7:40 | `precompute_earnings_review.py` | 📅 Post-earnings review | `data/earnings_reviews.json` | none |
| `mode-backtest.yml` | Tue–Sat 7:50 | `precompute_mode_backtest.py` | 1- and 3-year results for the nine strategy modes | `data/mode_backtest.json` | 6 AI keys |

## Watching and alerts

| Workflow | When (JST) | Script | What it does | Writes to | Secrets |
|---|---|---|---|---|---|
| `holdings-alerts.yml` | Tue–Sat 6:30, Mon–Fri 16:30 | `holdings_alerts.py` | Alerts on drops, stop-loss lines and VIX for holdings (never trades) | LINE/Slack | `GOOGLE_*`, `LINE_CHANNEL_ACCESS_TOKEN`, `SLACK_WEBHOOK_URL` |
| `adr-gap-alert.yml` | Tue–Sat 6:45 | `adr_gap_alert.py` | Gaps between JP ADRs in yen and the Tokyo close; overnight Nikkei futures | LINE/Slack | `LINE_*`, `SLACK_*` |
| `selloff-watch.yml` | Tue–Sat 7:45 | `selloff_watch.py` | Logs sell-offs in optical, semis and others, with conditional alerts | `data/selloff_log.json`, LINE/Slack | `LINE_*`, `SLACK_*` |
| `edgar-watch.yml` | every 6 hours (5:20, 11:20, 17:20, 23:20) | `edgar_watch.py` (`s1_extract.py`) | Watches SEC EDGAR for Anthropic's S-1 and merger filings | `data/edgar_watch.json`, `data/anthropic_s1_extract.json`, LINE/Slack | `EDGAR_CONTACT`, `LINE_*`, `SLACK_*` |
| `health-monitor.yml` | daily 8:30 | `health_monitor.py` | Checks for failed jobs and stale data; alerts only on problems | LINE/Slack | `GITHUB_TOKEN`, `LINE_*`, `SLACK_*` |

## Holdings and asset records (private data)

| Workflow | When (JST) | Script | What it does | Writes to | Secrets |
|---|---|---|---|---|---|
| `daily-asset-snapshot.yml` | daily 0:00 | `daily_asset_snapshot.py` | One row a day of value by asset class (for day/month comparisons) | private Sheet `asset_category_snapshot` | `GOOGLE_*`, `TIINGO_API_KEY` |
| `daily-portfolio-line.yml` | daily 8:00 | `daily_portfolio_line.py` | Market and holdings digest | LINE/Slack | `GOOGLE_*`, AI and market-data keys, `LINE_*`, `SLACK_*` |
| `fundamentals-cache.yml` | Mon, Thu 6:40 | `precompute_fundamentals.py` | EPS, BPS and other fundamentals for holdings | private Sheet `fundamentals_cache` | `GOOGLE_*` |

## Weekly and monthly

| Workflow | When (JST) | Script | What it does | Writes to |
|---|---|---|---|---|
| `hyperscaler-finance.yml` | Mon 6:40 | `precompute_hyperscaler_finance.py` | Operating cash flow, capex, FCF and debt of six hyperscalers | `data/hyperscaler_finance.json` |
| `tokyo-re-index.yml` | Tue 5:30 | `precompute_tokyo_re_index.py` | Tokyo residential price index | `data/tokyo_re_index.json` |
| `cot-positions.yml` | Sat 12:00 | `precompute_cot.py` | CFTC futures positioning | `data/cot_positions.json` |
| `reversal-stats.yml` | 2nd of month 7:10 | `precompute_reversal_stats.py` | Reversal-signal validation table | `data/reversal_stats.json`, `docs/playbook.md` |
| `longterm-returns.yml` | 3rd of month 6:15 | `precompute_longterm_returns.py` | Data for long-term compounding | `data/longterm_returns.json` |
| `marks-backtest.yml` | 3rd of month 13:00 | `precompute_marks_backtest.py` | Backtest of Marks-style rules | `data/marks_backtest.json`, `docs/playbook.md` |

## Checks and manual runs

| Workflow | When | What it does |
|---|---|---|
| `ci.yml` | every push, PRs to main | `py_compile` syntax check, Ruff lint and look-ahead tests (`tests/`) |
| `debug-adhoc.yml` | manual | Runs a named script in `scripts/debug/` or `scripts/`, output to the `adhoc-output` branch |
| `debug-sp600-fetch.yml` | manual | Runs debug scripts for candidate fetching |

6 AI keys = `GEMINI_API_KEY`, `GROQ_API_KEY`, `DEEPSEEK_API_KEY`, `NVIDIA_API_KEY`, `OPENROUTER_API_KEY`, `MISTRAL_API_KEY`.
`GOOGLE_*` = `GOOGLE_SHEETS_ID`, `GOOGLE_SERVICE_ACCOUNT_JSON`.
