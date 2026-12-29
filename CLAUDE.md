# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Deployment

- **Platform**: Streamlit Cloud, auto-deploys from `main` branch on GitHub (`w-index-m/market-dashboard`)
- **Push to deploy**: `git push origin main` triggers automatic redeployment
- To force a data refresh after deploy: use the "🔄 マーケットデータ更新" button in the sidebar — **scope note**: this only clears market-dashboard caches (Fear & Greed, macro indicators, momentum ranking, etc.), not the trading-project page's portfolio/dividend caches. For those, use the refresh button described in the trading-project section below.

## File Structure

Only two source files matter:

- `app.py` — The entire application (~40,000 lines). Single-file Streamlit app.
- `analytics.py` — Access analytics module (page views, Google Sheets persistence, IP/UA detection).

## Architecture Overview

### Single-file Streamlit app pattern

`app.py` follows a strict three-layer pattern:

1. **`fetch_*` / `compute_*` functions** — Data fetching, always decorated with `@st.cache_data(ttl=N)`. Never call `st.*` inside these.
2. **`render_*` functions** — Streamlit rendering, called sequentially from `main()`. No caching.
3. **`main()`** — The top-level entry point that calls render functions in page order.

Private helpers use a `_` prefix (e.g., `_fetch_eco_actuals_fmp`).

### Page rendering order in `main()`

```
render_market_summary()
→ Fear & Greed（米国・日本タブ。米国タブ内に render_composite_sentiment = AI Sentiment Index・米日内訳・推移）
→ [ThreadPoolExecutor prefetch for calendar data]
→ st.empty() placeholder  ← calendar fills in here at end of main()
render_macro_indicators()
render_bear_market_checker()
render_momentum_ranking()
render_optical_vs_semi()
センチメントの詳細（render_ai_consensus・4指標相関・構成7指標。重いので下側）
render_sector_rotation()
render_nikkei_prediction()
render_us_prediction()
... (more sections)
→ _calendar_placeholder.container() ← filled last with preloaded data
```

The economic calendar section (`render_economic_events_section`) is rendered last into a placeholder that appears early in the page. The four slow fetch functions (`_fetch_eco_actuals_fmp`, `_fetch_eco_actuals_bls`, `_fetch_eco_actuals_fred`, `_fetch_event_market_reactions`) are started in parallel via `ThreadPoolExecutor` at the top of `main()`.

### Cache TTL constants

```python
TTL_DAILY    = 3600   # 1h — most market data
TTL_INTRADAY = 300    # 5min — live prices, Fear & Greed
TTL_RSS      = 1800   # 30min — news feeds
TTL_MARKET_NEWS = 14400  # 4h — AI-generated summaries
TTL_CHART    = 600    # 10min — rendered chart images (bytes)
```

Macro indicators (`fetch_macro_indicators`) use `ttl=3600*6` (6h). If stale data is suspected, clear the cache via the sidebar button — do not reduce the TTL unnecessarily.

### AI fallback chain

`call_ai_with_fallback()` tries in order: **Gemini → Groq → OpenRouter**. Gemini quota errors (HTTP 429) trigger automatic fallback. Gemini model candidates are defined in `MODEL_FALLBACKS` list.

### Data sources

| Source | Used for | Key required |
|---|---|---|
| yfinance | Price data, S&P500, Nikkei, VIX, US institutional holders (13F) | No |
| FRED CSV (`fredgraph.csv?id=SERIES_ID`) | OECD CLI, PCE, Core PCE | **No** — use CSV endpoint, not JSON API |
| multpl.com (scraping) | Shiller CAPE | No |
| FMP API | Economic calendar actuals | `FMP_API_KEY` |
| BLS API | CPI, unemployment, NFP | No |
| Tiingo | Daily OHLCV fallback | `TIINGO_API_KEY` |
| Alpha Vantage | Economic indicators | `ALPHA_VANTAGE_KEY` |
| Finnhub | Company news, analyst rating changes, **US insider trading** (`/stock/insider-transactions`, primary source) | `FINNHUB_API_KEY` |
| J-Quants V2 API | JP margin balance / investor-type data (`fetch_margin_data_jquants`) | `JQUANTS_API_KEY` — **requires a paid Standard+ plan**; free tier gets HTTP 403 |
| irbank.net (scraping) | JP margin balance fallback (`fetch_irbank_margin_data`) when J-Quants is plan-restricted | No |
| ipinfo.io / ip-api.com | Geo lookup for analytics | `IPINFO_TOKEN` (optional) |

**FRED note**: Always use the CSV endpoint (`https://fred.stlouisfed.org/graph/fredgraph.csv?id=SERIES_ID`), not the JSON API. The JSON API requires a valid `FRED_API_KEY`; the CSV endpoint is public and key-free. FRED returns `.` for unpublished values — `pd.to_numeric(..., errors="coerce")` converts these to NaN.

**J-Quants note**: API is V2 (`https://api.jquants.com/v2`) — auth is a single `x-api-key` header with the dashboard-issued key (no more `auth_user`/`auth_refresh` token exchange; V1 endpoints return HTTP 410 Gone). `margin-interest` and `investor-types` both require a **paid Standard plan or higher** — a free-tier key gets `HTTP 403 {"message": "This API is not available on your subscription..."}`. `fetch_margin_data_jquants()` detects this specific 403+"subscription" pattern and shows a friendly message instead of a raw dump; when it returns no data, callers fall back to `fetch_irbank_margin_data()` (scrapes irbank.net's free per-ticker `/margin` page — no plan-tier restriction, but only gives total buy/sell balance and ratio, no 制度信用/一般信用 breakdown).

**yfinance holder-data gotchas** (`fetch_us_institutional_holders`): `institutional_holders`, `mutualfund_holders`, and `insider_transactions` are three separate properties but share **one underlying quoteSummary HTTP request** — the first property access fetches and caches all three. If the first access fails (e.g. Yahoo rate-limits with "Too Many Requests"), don't retry the other two independently — they'll hit the same failing request and triple the load. Also, the installed yfinance version's own rename of `pctHeld` → `% Out` is commented out in its source (`yfinance/scrapers/holders.py`), so the percent-of-float column is actually still named `pctHeld` — read that first, falling back to `% Out` for forward compatibility. Because of Yahoo's rate limiting, Finnhub's `/stock/insider-transactions` (free tier) is used as the primary source for insider buy/sell data; yfinance's `insider_transactions` is only a fallback when Finnhub returns nothing.

### Secrets (Streamlit Cloud `secrets.toml`)

```
GEMINI_API_KEY, GROQ_API_KEY, OPENROUTER_API_KEY
FMP_API_KEY, TIINGO_API_KEY, DEEPL_API_KEY
ALPHA_VANTAGE_KEY, FINNHUB_API_KEY, FRED_API_KEY (legacy, unused)
JQUANTS_API_KEY (JP margin/investor-type data; needs paid J-Quants plan for full functionality)
GOOGLE_SHEETS_ID, GOOGLE_SERVICE_ACCOUNT_JSON  (analytics persistence)
IPINFO_TOKEN (optional)
OLLAMA_URL, OLLAMA_MODEL (optional; when OLLAMA_URL is set, call_ai_with_fallback tries Ollama first, then the cloud providers)
```

## Key Implementation Patterns

### Streamlit rendering pitfalls (React DOM `removeChild` errors)

Two patterns reliably cause a `NotFoundError: removeChild` crash in the browser and must be avoided:

1. **Looping `st.markdown(..., unsafe_allow_html=True)` once per item** (e.g. one call per card in a `for` loop). Fix: build a list of HTML strings and `"".join()` them into a **single** `st.markdown()` call per section. This is the standard pattern throughout the codebase — see `_supply_cards`/`_wl_cards`-style lists in `render_ticker_chart_compare` and `render_momentum_ranking`.
2. **Polling a single `st.empty()` placeholder in a tight loop** (e.g. `while thread.is_alive(): placeholder.markdown(...); time.sleep(1)`). Fix: use synchronous `st.spinner()` blocks instead of threading + placeholder polling.

### Dark-theme HTML cards

Most cards/panels use `st.markdown(..., unsafe_allow_html=True)` with inline styles. The color palette:
- Backgrounds: `#0f172a`, `#1e293b`, `#0d1117`
- Text: `#e2e8f0` (primary), `#94a3b8` (muted), `#64748b` (subtle)
- Borders: `#334155`

### Plotly charts in dark theme

Always set these explicitly — global `font=dict(color=...)` alone does not propagate to all axis elements:

```python
fig.update_layout(
    paper_bgcolor="#0f172a", plot_bgcolor="#0f172a",
    font=dict(color="#e2e8f0"),
    yaxis=dict(tickfont=dict(color="#e2e8f0"), title=dict(font=dict(color="#e2e8f0"))),
    xaxis=dict(tickfont=dict(color="#e2e8f0")),
    legend=dict(font=dict(color="#e2e8f0")),
    hoverlabel=dict(bgcolor="#1e293b", font=dict(color="#e2e8f0")),
)
```

### Anchor tags for in-page navigation

Each section starts with `st.markdown('<a id="section-name"></a>', unsafe_allow_html=True)`. The nav bar (`DASHBOARD_LINKS_TOP_HTML` near line 870) links to these anchors. CSS uses `!important` on `.nav-btn` color properties to override browser default link blue.

### FMP economic calendar same-date collision fix

FMP results are keyed by composite `f"{date}|{event_name}"`. Lookups in the render function try the composite key first, then fall back to date-only:

```python
fmp = eco_actuals.get(f"{ev_date_str}|{ev['name']}") or eco_actuals.get(ev_date_str)
```

### Basket definitions for optical vs semiconductor comparison

```python
_OPTICAL_BASKET  # line ~8169 — CIEN, COHR, LITE, VIAV, AAOI, ATXI, 5803.T
_SEMI_BASKET     # line ~8182 — SMH, SOXX, NVDA, AMD, AVGO, INTC, QCOM
```

Tickers with fewer than 5 non-NaN values in the selected period are silently excluded from the equal-weighted basket average.

### Momentum/factor anomaly detectors (`render_momentum_ranking`)

Beyond the per-stock momentum ranking, this section has three market-wide "notice something's off" checks, all using SMH as the AI/semiconductor proxy (a real investable ETF, not a hand-built basket, to avoid look-ahead bias):

- **MTUM monthly crash check** — `_fetch_factor_monthly_returns("MTUM", ...)` + `_analyze_factor_crash_risk()`: flags when the momentum factor ETF's current month return is a historical extreme (z-score/percentile vs 15y of months).
- **Relative weakness (real-time)** — `_detect_relative_weakness("SMH", "^GSPC")`: compares SMH's trailing 1/5/10-day return to S&P500's over the same window. Doesn't need a decline to finish playing out — flags an in-progress divergence. If SMH underperforms by 5pt+ while the market is flat/up, labeled likely sector rotation; if the market is down too, labeled likely broad risk-off.
- **Whiplash detector (retrospective)** — `_detect_whiplash_episodes()` wraps `_find_drawdown_episodes()` filtered to episodes where both the decline and the recovery were fast (≤10 and ≤15 trading days). Cross-references `_US_ECO_CALENDAR` (`_find_macro_events_in_range`) to note whether a known high-impact macro event coincided with the decline. This can only flag an episode *after* the recovery has happened — it's a complement to, not a substitute for, the real-time relative-weakness check.

None of these can identify an actual *cause* (e.g. a specific fund's forced liquidation) — only the price/volume pattern.

### `render_ticker_chart_compare` (free-input ticker chart & analysis tool)

A large, separate tool (distinct from the fixed-watchlist `render_stock_screener`) that takes any ticker/company name via `_resolve_ticker_query()` and renders: multi-year price+volume chart with Bollinger Bands/support-resistance, RSI divergence, year-over-year seasonal overlay, drawdown history vs `_MAJOR_CRASH_REFERENCE`, thin-volume-move detection, golden-cross+volume backtest, TDnet/SEC EDGAR disclosure fetch + AI summarization, analyst-downgrade-in-uptrend backtest, and AI chart analysis (combined + per-year). The 需給分析 (supply/demand) sub-section branches on ticker suffix: `.T` → J-Quants/IRBANK margin data; otherwise → `fetch_us_institutional_holders()` (yfinance 13F + Finnhub insider trading). Called from multiple places, so it takes a `key_prefix` param to avoid Streamlit duplicate-widget-key errors.

### Country blocking

`check_country_block()` (line ~109) uses ipinfo.io to block `CN`, `RU`, `KP`. Runs once per session, cached in `st.session_state`.

### `render_claude_trading_project` (portfolio tracker: trades → P&L → dividends)

A separate page (own header, mode-selector cards, own tab bar) from the main market-dashboard scroll — reached via its own entry point, not part of `main()`'s long page.

**Tab switching does NOT use `st.tabs()`.** It used to, but `st.tabs()` renders every tab's body on every script run regardless of which one is visually selected — switching tabs is pure client-side CSS, not a server round-trip. That meant clicking the last tab (配当サマリ) still paid for AI分析・シグナル + 取引記録入力 + 損益・ポートフォリオ's full work first, every time. It's now a hand-rolled selector: `st.segmented_control()` writes the chosen label into `st.session_state["trading_active_tab"]`, and the four sections are a plain `if/elif` chain (`_active_tab == _TAB_SIGNAL` / `_TAB_TRADE` / `_TAB_PNL` / `_TAB_SUMMARY`) — only the active branch's code executes. The four tabs were already independent (each does its own login check and its own data fetch; none reads a sibling tab's local variables), so this was a mechanical `with tab_X:` → `if/elif ...:` swap with unchanged bodies. `st.segmented_control` in single-select mode can return `None` if the active pill is clicked again (toggle-off) — guard by only overwriting session state when the return value isn't `None`.

**Portfolio prices are refreshed on tab *entry*, not on a timer or every rerun.** `_compute_portfolio_summary()` (backs 配当サマリ: positions, dividends, allocation) is `@st.cache_data(ttl=TTL_DAILY)` — up to 1h stale on its own. Rather than shortening the TTL (which would raise recompute cost/API calls for every user on every rerun) or relying only on a manual button, the tab-switch handler compares the active tab against `st.session_state["_prev_trading_active_tab"]` and, only on the transition *into* 損益・ポートフォリオ or 配当サマリ, clears that tab's price cache (`fetch_daily_tiingo.clear()` / `_compute_portfolio_summary.clear()`) before it renders. Staying on the same tab across other widget interactions does not re-trigger it. A browser hard-reload creates a fresh Streamlit session (fresh `session_state`), so the next tab entry after a reload is always treated as a fresh switch. `_compute_portfolio_summary()`'s return dict also carries `"computed_at"` (set once, at the point the function body actually runs — frozen across cache hits) so the UI can show a "🕒 データ最終更新" caption; there's also a standalone "🔄 最新の株価に更新" button next to it for a manual refresh without switching tabs away and back.

**`_sheets_ws()` (`analytics.py`, imported into `app.py` as `_anl_sheets_ws`/`_trading_ws`) is `st.cache_resource`'d.** It used to reopen the spreadsheet, look up the worksheet, and re-validate headers on *every* call with zero caching — unlike `_sheets_client()`, which was already cached. Any feature that calls it once per held ticker (e.g. the old per-ticker dividend cache lookup) paid for that multiple times per render. Now the worksheet handle itself is cached process-wide, same pattern as the client. For sheets read once-per-ticker in a loop, prefer a batch read cached with a short `st.cache_data` TTL over N individual `get_all_records()` calls — see `_load_dividend_sheets_cache_all()` / `_load_asset_category_snapshot_all()` for the pattern (read the whole tab once, filter/index client-side). The same batch read also backs the *write* path: `_load_dividend_sheets_cache_all()` records each row's actual sheet row number (`_row: i + 2`, header is row 1) alongside its data, so `_save_dividend_sheets_cache()` looks up whether/where a ticker's row already exists from that cache instead of re-scanning the whole sheet on every save — in the common case (save follows a fresh read in the same call chain, e.g. from `_fetch_dividend_history()`) the lookup is a cache hit with no extra Sheets round-trip.

**Dividend history Sheets cache must preserve timezone.** `_fetch_dividend_history()` checks a Sheets-backed persistent cache (`dividend_cache` tab, 3-day freshness) before hitting yfinance/Tiingo/Finnhub. The cached dates are stored as bare `YYYY-MM-DD` strings; reconstructing them as `pd.Timestamp(k)` (no `tz`) produces a tz-naive index, but every caller compares it against a tz-aware (`tz="UTC"`) cutoff — that raises `TypeError` internally, which is caught by a broad `except`, silently dropping that ticker's dividends from whatever's being computed. Always reconstruct with `pd.Timestamp(k, tz="UTC")`.

**配当サマリ's "おすすめ高配当銘柄" card is a daily-refreshed top-5, not a fixed list.** `_JP_HIGH_DIV_CANDIDATES` / `_US_HIGH_DIV_CANDIDATES` are hand-picked pools (~15-17 large-cap dividend payers each; tickers are manually chosen, never AI-generated, to avoid a hallucinated ticker or company name slipping through) — `_pick_top_high_dividend()` computes each candidate's trailing-12-month yield (sum of `_fetch_dividend_history()`'s last-year dividends ÷ current price, not yfinance's own `dividendYield` field) and returns the top N, cached 24h. The displayed lineup shifts with real price/dividend changes instead of always showing the same names.

**前日比/先週比/前月比/前年比 and the daily CSV export all share one source of truth: `asset_category_snapshot`.** A dedicated GitHub Actions cron (`daily-asset-snapshot.yml`, 00:00 JST) calls `_save_daily_asset_category_snapshot()`, which uses `_compute_portfolio_summary()` (fund NAVs included) to record one row per user per day: `日本株`/`米国株`/`投資信託`/`債券`/`total_value_jpy`. `_load_asset_category_snapshot(username, target_date)` returns the closest snapshot on/before a given date (used for all four period-comparison figures — 先週比/前月比/前年比 fall back to a stock-only recompute via `_compute_portfolio_history()`, marked with `＊`, when no snapshot exists that far back yet); `_load_asset_category_snapshot_all(username)` (cached) backs both that lookup and the "📅 資産クラス別 日次推移" CSV download at the bottom of 配当サマリ. Note this data has a different scope than a household-finance aggregator like MoneyForward (bank accounts, other brokerages, cash, real estate) — it only covers positions entered as trades in this app, by design.

## Working rules (added 2026-10)

- **Lint gates the commit.** Run `python3 -m py_compile app.py && ruff check app.py scripts/` in the *same* `&&` chain as `git commit` (CI fails on ruff errors; Python 3.11 — no backslashes inside f-string expressions).
- **Public repo: never commit user holdings, trade records or amounts** (data files, debug scripts, logs). Use generic tickers in `scripts/debug/debug_*.py`. User data lives in the private Google Sheet and is read at runtime only; Actions logs must not print holdings (count-only `::notice` annotations are OK).
- **Push to both** `origin main` (deploys) and the session branch after `git fetch` + `git merge origin/main` (Actions bots commit `data/*.json` to main).

## Precompute pattern (GitHub Actions → `data/*.json` → app reads local file)

Streamlit Cloud's shared IP is throttled by Yahoo for bulk yfinance calls, so heavy fetches run on Actions and are committed; the app only reads the file (with a live-fetch fallback where cheap).

| Workflow | Script | Output | Used by |
|---|---|---|---|
| precompute-sp600-candidates.yml (daily) | precompute_sp600_candidates.py / precompute_jp_tenbagger.py / check_tenbagger_health.py | sp600_candidates.json, jp_tenbagger_raw.json | 🌱長期育成 / 🚀日本株10倍株候補 modes (+ health check job) |
| earnings-review.yml | precompute_earnings_review.py | earnings_reviews.json | 📅決算後レビュー (fixed US universe only) |
| ai-forecast-log.yml | ai_forecast_log.py | ai_forecasts.json | 🏁AIの答え合わせ scoreboard |
| marks-valuation.yml (weekdays) | precompute_marks_valuation.py | marks_valuation.json | 💎マークスモード / valuation flags in AI prompts |
| rising-candidates.yml (weekdays) | precompute_rising.py | rising_candidates.json | 🔥上昇銘柄スクリーナー (S&P500 + S&P600=小型株指数 + 日経225, ~1,330 names) |
| marks-backtest.yml (monthly) | precompute_marks_backtest.py | marks_backtest.json | 🧪 point-in-time backtest of Marks-style rules (S&P500, trailing PER; survivorship-biased) |
| health-monitor.yml (daily) | health_monitor.py | LINE/Slack only when a workflow failed or data is stale | 🩺 Actions & data freshness monitor |
| selloff-watch.yml (weekdays 22:45 UTC = 07:45 JST) | selloff_watch.py | selloff_log.json（1日1行: グループ別騰落・指数・米10年債・VIX・RSI・ボリンジャー%B・判定。公開データのみ） | 🔎 急落の広がり確認 / 📓 毎日の記録。条件（光通信-3%以下・SMH-3%以下・S&P-1.5%以下・±8%かつ出来高1.8倍・RSIが30/25を新たに下回る）でLINE/Slack通知 |
| edgar-watch.yml (every 6h) | edgar_watch.py | edgar_watch.json（見つけた書類の一覧のみ） | SEC EDGARで Anthropic のS-1等が公開されたらLINE/Slack通知。**GitHub Secret `EDGAR_CONTACT`（連絡先メール）が必須**（SECはUser-Agentに連絡先が無いと403） |
| adr-gap-alert.yml | adr_gap_alert.py | （保存なし） | 日本株ADRの円換算が東証終値と3%以上乖離、または日経先物の夜間の動きが1.5%以上でLINE/Slack通知 |
| hyperscaler-finance.yml (weekly) | precompute_hyperscaler_finance.py | hyperscaler_finance.json（大手6社の四半期の営業CF・設備投資・FCF・債務。yfinance由来） | 💳 AI設備投資の資金繰り |
| reversal-stats.yml (monthly, 1st) | precompute_reversal_stats.py | reversal_stats.json（SMH/QQQ/光通信バスケットのサイン別成績、個別株RSI検証） | 🧭 反転チェックリストの検証表（無ければ固定の数字にフォールバック） |
| tokyo-re-index.yml (weekly) | precompute_tokyo_re_index.py | tokyo_re_index.json | MLIT Tokyo residential price index card |
| longterm-returns.yml (monthly) | precompute_longterm_returns.py | longterm_returns.json | 長期の複利シミュレーション (US stocks/REIT/Treasuries, total return) |
| fundamentals-cache.yml (Sun/Wed) | precompute_fundamentals.py | **Google Sheet** `fundamentals_cache` tab (private, merged over time so quarterly history grows) | 📊 portfolio fundamentals (EPS/BPS/investment) |
| options-cache.yml (weekdays 19:35 UTC, market hours) | precompute_options.py | **Google Sheet** `options_cache` tab (private) | 🎲 option-implied earnings move (ATM straddle/IV/put-call OI) for US holdings |
| holdings-alerts.yml | holdings_alerts.py | LINE/Slack notification only (no trading) | holdings alerts (急落/損切り/高値からの下落/VIX) |
| daily-portfolio-line.yml / daily-asset-snapshot.yml | daily_portfolio_line.py / daily_asset_snapshot.py | LINE+Slack digest / `asset_category_snapshot` sheet | daily digest, period comparisons |

**Debugging from the sandbox:** egress is limited to github.com. Use `debug-adhoc.yml` (`workflow_dispatch`, input `script` = bare filename under `scripts/debug/` or `scripts/`); output is published to the orphan branch `adhoc-output` (`git fetch origin adhoc-output && git show origin/adhoc-output:adhoc_output.txt`). `GITHUB_TOKEN` env allows `workflow_dispatch` via REST (`Content-Type: application/json`, retry on 502/503). Actions run logs themselves are not reachable.

## Features added 2026-09/10 (where to look)

- **AI infra**: `call_ai_with_fallback`/`_try_providers_in_order` now include Mistral (`MISTRAL_API_KEY`); `_ai_usage_store` + `render_ai_usage_panel` (in-memory, resets on deploy); LLM-as-judge must be a *different provider* than the scorer (`_JUDGE_PROVIDER_ORDER`).
- **Marks-inspired principles**: `_MARKS_PRINCIPLES` (14 themed items, paraphrased — do not paste book text), `_marks_valuation_metrics` / `_marks_mode_score` / `_marks_prompt_blocks`; injected into Agent C prompts, `_generate_full_portfolio_recommendation`, and shown in the 🧭 expander. 💎 `marks` mode = valuation-first ranking (forward PER from analyst EPS, 3y max drawdown, overheating penalty; ETFs excluded).
- **Portfolio page (損益・ポートフォリオ tab)**: `_compute_portfolio_allocation_history` (USD→JPY, funds approximated from trade prices, held-ticker-missing warning), `_compute_portfolio_history` (JPY-converted; USD was previously summed raw), `render_portfolio_risk_simulation` (stress scenarios, beta/alpha/R², up/down capture, bootstrap fan chart with 4 expected-return modes: mixed / risk-linked β×ERP / EPS-growth / fixed), `render_portfolio_fundamentals` (look-through EPS/BPS = Σ shares × per-share value; only periods where ≥85% of holdings have data).
- **配当サマリ tab**: 📈増配予想 (`_fetch_dividend_growth_profile`/`_estimate_dividend_growth`), 💹EPSアナリスト予想 (`_fetch_eps_estimates`).
- **Macro section**: rate/inflation card helpers (BLS fallback, MOF JGB10Y CSV, official 3M Treasury yield instead of `^IRX`), J-REIT card (`render_reit_card`), Tokyo residential price index, `render_longterm_compounding_card` (fragment).
- **Sidebar**: `render_server_metrics_panel` (cgroup memory/CPU, malloc_trim button; sampler thread started via `st.cache_resource`).
- **Mode comparison table** is hand-written HTML (hover tooltip with top-10 tickers via `_order_for_display`); `_MODE_BASKET_DISPLAY_ORDER` only affects the tooltip.

## Features added 2026-10-15/16 (where to look)

- **ページ上部**: `render_optical_brief`（光通信・AIインフラ株 今日の背景。大きく動いた日だけAIが要約。`data/news_memo.json` の日付・確認状況・出所つきメモを表示し、直近7日分をAIの材料にも渡す。**メモは手動更新**）。
- **急落まわり**: `render_selloff_breadth`（グループ: 光通信/AIインフラ/半導体大型/メモリ/AIの資金繰り。日韓メモリは参考表示で判定に含めない）、`render_reversal_checklist`（RSI・ボリンジャー・キーリバーサル・VIX・金利・安値からの距離。検証表は `data/reversal_stats.json` から表示（月1回自動再計算。無ければ固定値）。「下落のタイプ」「読み取れること」の文章は手動の所見で自動更新されない）、`render_pressure_card`（ギャップ/日中/終値の位置/CMFによる売り買い圧力の推定）、`render_memory_card`。
- **保有まわり（非公開データ）**: `render_holdings_checklist`（自分で決めた損切りラインは非公開Sheet `claude_stoplines`、RSIは画面を開いたときに計算。**保有銘柄はリポジトリに保存しない**）、`render_holdings_selloff_overlap`。
- **AI出力の検査**: `_grounding_note` / `_with_grounding`（材料に無い数字を警告）、個別株分析は `_check_trade_signal_text` も追加。個別株分析のプロンプトは計算済みの基準値とRSIの固定基準を渡す。Gemini 2.5は内部思考が出力枠を消費するため、`max_output_tokens` は大きめ（3000〜8000）。
- **モード**: 🌐 `etf_core`（分散成長ETF: VT/VTI/VUG/VIG）を追加。
- **データの落とし穴**: yfinanceの最新日が1日遅れることがある（ETFだけ前日で止まる等）。日米で休場日が違うため、バスケットの基準日は「全銘柄にデータがある最初の日」にそろえる（そろえないと騰落が歪む／`+nan%`）。

## Known data gotchas

- `^IRX` is the 13-week discount basis (~0.17pt below the official 3M yield); `^TNX`/`^IRX` are both plain percent (no `/10`).
- yfinance quarterly statements give only ~5–6 quarters (annual 4–5); reported-EPS history via `get_earnings_dates(limit=60)` reaches ~12y and is split-adjusted. Japanese `forwardEps` in `info` is unreliable — use `earnings_estimate` (`0y`/`+1y`).
- Mutual funds (`_JP_FUND_MAP`, NAV per 10,000 units, `_JP_FUND_NAV_UNIT`) have no daily series; the fund-name alias match is NFKC + casefold (`_normalize_fund_name`).
- FRED can time out from Actions; CPI falls back to BLS.


## Features added 2026-11 (where to look)

- **買収スプレッド**: `render_lite_merger_card` は `data/merger_deals.json`（案件ごとに銘柄・交換比率・現金・発表時価値・プレミアム・完了の想定日）を読む。`_deal_spread_metrics`（純粋関数）で理論価値・スプレッド・年率換算。案件の追加はJSONに追記（最初はMarvell×Lumentum）。
- **日本株の夜間価格**: `render_jp_night_card`（@st.fragment）。ADRの円換算 = ADR×USDJPY×比率。比率は東証終値から推定し、丸め値（`_ADR_SNAP_RATIOS`）に合わない銘柄は出さない。
- **決算前チェック**: `render_earnings_precheck`（保有＋`_EARN_WATCH` の決算が近い銘柄。想定変動幅は options_cache、過去の決算後の動きは `_earn_reactions`。保有判定は画面上のみで保存しない）。
- **AIと電力の地図**: `render_power_map` は `data/power_map.json`（手作業メモ。地域ごとに出所と確認の度合いを付ける）。未調査: SPP・CAISO・日本。
- **AI設備投資の資金繰り**: `render_ai_capital_card`（`data/hyperscaler_finance.json`）。yfinanceの値は決算書の表示とずれることがあり、決算資料での確認が必要。
- **EDGAR**: `edgar_watch.py` はAnthropicのS-1/S-1/A/424B4を見つけると、`scripts/s1_extract.py` で本文から該当箇所（売上・損益・取引先の集中・計算資源・資金・リスク）を抜き出して `data/anthropic_s1_extract.json` に保存（本文はフォルダ内で最大のhtm）。Lumentum・Marvellは合併関連書類（8-K/S-4/425/DEFM14A/SC 13D）を監視。
- **ヘルス監視**: `health_monitor.py` の `content_problems`（急落ログの空・古さ・指数が全て同一・スクリーナー800未満・ニュースメモが14日超）。`edgar-watch.yml` も監視対象。
- **保有のストレステスト**: `render_holdings_stress_test` / `_stress_impact`（非公開データは画面上でのみ計算）。

## Features added 2026-12 (where to look)

- **🔒 Locked test period**: `_LOCKED_TEST` (start/locked_on/fingerprint), `_locked_holdout_eval`, `compute_locked_holdout_report`, `render_locked_holdout_section` (in 📚 検証レポート). Do not move `start` or tune features while looking at the held-out results; if the model features change, update the fingerprint *and* move `start`/`locked_on` forward.
- **📒 Prediction log**: `_pred_log_*`, `render_prediction_scorecard` (🏁 予測の答え合わせ tab). `scripts/ai_forecast_log.py` → `prediction_log()` records the strategy modes' picks (from `data/mode_backtest.json`) and the drawdown-risk probability daily into `data/prediction_log.json`, and grades after 28 days. Never log holdings.
- **🔀 Two-model disagreement**: `compute_two_model_diff` / `render_two_model_diff` (button in the screener's 🤖 AI総合評価 tab), `_ai_forecast_disagreements`. Provider pair from configured keys in `_JUDGE_PROVIDER_ORDER`, or secret `SECOND_OPINION_PROVIDERS="gemini,mistral"`.
- **🧪 Look-ahead tests / 📓 playbook**: `tests/test_lookahead.py` (CI `test` job; synthetic data, no network) perturbs future prices and checks features up to that point don't change, checks locked-holdout/walk-forward splits, and statically bans `method="nearest"`, `.bfill(`, `center=True`, and `shift(-N)`/`[::-1].rolling` without a `# ラベル`/`# label` comment in backtest/signal functions. Align series with `method="pad"` (markets stamp daily bars at different local midnights). `docs/playbook.md` is appended by `scripts/playbook.py:append_entry()` from ai_forecast_log (on grading), marks-backtest and reversal-stats; add new backtests to both.
- Docs: `docs/changelog-2026-12-13*.md`, `docs/slides/changelog-2026-12-13*.pptx`, `docs/github-actions*.md` (all workflows, JST times, scripts, outputs, secret names). Decks: `node docs/slides/build_changelog.js ja|en <out>`.

## ページ分割と追加機能（2026-12）

- **ページ分割**: `main()` は `_select_page()`（`?tab=home|ai|pred|fear|tools|news`、`PAGE_TABS`）で選んだページだけを描画する。新しいセクションは `_page_*()` に足す。ページ内アンカーのナビは廃止（残りは売買ページと外部サイトのリンク）。以前の「Page rendering order in main()」の一覧は、この分割より前のもの。
- **画面の動作確認**: `tests/smoke_ui.py`（全ページを開き、例外表示・「このセクションの表示中にエラー」があれば失敗）。`.github/workflows/ui-smoke.yml` が app.py の push で実行し、画像を artifact に残す。
- **警戒サイン**: `render_warning_signs`（概要ページ。米10年債・大手の設備投資・FCFマイナス社数・原油）。
- **集中度**: `render_holdings_concentration`（売買ページ。現金は非公開Sheet `claude_cash`）。
- **ニュース候補**: `news-candidates.yml` → `scripts/precompute_news_candidates.py` → `data/news_candidates.json`（未確認の見出し。`_render_news_candidates` が表示）。
- **RSIの節目チャート**: `render_rsi_points`（分析ツールページ）。合図は `_rsi_signal_days`、成績は `_rsi_outcomes`（どちらも純粋関数。翌営業日の終値で買う前提）。参考の数字は2026-12の固定値（`scripts/debug_rsi_points.py`）。
- **生成AI指数**: `render_optical_vs_semi` の3本目（`_GENAI_BASKET` = GOOGL・ANT・MSFT〈OpenAIの代替〉。`_GENAI_REF` は参考表示のみ）。途中上場の銘柄は `_basket_with_newcomers` で段差なく加える。OpenAIが上場したらMSFTと入れ替える。
