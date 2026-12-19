# 📊 Market Dashboard (AI Sentiment Index)

[日本語](README.md) ｜ **English**

A [Streamlit](https://streamlit.io/)-based market dashboard that unifies macro market context, sentiment
analysis, Japan-equity-focused factor analysis, an AI multi-agent stock/portfolio advisor, and real trade
record management for both Japanese and US equities.

🤖 This isn't just a price-quote viewer — it's built around an **AI multi-agent pipeline** (macro analysis
→ per-stock analysis → portfolio assembly, with automatic fallback across up to 7 AI providers) and **10+
external APIs and data sources** (yfinance, Tiingo, FMP, BLS, FRED, J-Quants, Finnhub, Gemini/Groq/
DeepSeek/NVIDIA/OpenRouter/Mistral, and more) working together. See
[The AI multi-agent pipeline](#the-ai-multi-agent-pipeline) and
[Data sources and redundancy](#data-sources-and-redundancy) for details.

**🔗 Live: [windex.streamlit.app](https://windex.streamlit.app/)** | 📄 Slides: [English](docs/slides/market-dashboard-overview.en.pptx) / [日本語](docs/slides/market-dashboard-overview.pptx)

> ⚠️ Information and AI-generated commentary shown in this app are for reference only and do not
> constitute investment advice or a solicitation to trade. Investment decisions are your own responsibility.

---

## Table of Contents

- [What this app does](#what-this-app-does)
- [The AI multi-agent pipeline](#the-ai-multi-agent-pipeline)
- [Methodology transparency (formulas and known limits)](#methodology-transparency-formulas-and-known-limits)
- [Architecture and design decisions](#architecture-and-design-decisions)
- [Production incidents and fixes](#production-incidents-and-fixes)
- [Data sources and redundancy](#data-sources-and-redundancy)
- [Tech stack and file layout](#tech-stack)
- [Scheduled jobs (GitHub Actions)](#scheduled-jobs-github-actions)
- [Running locally and configuration](#running-locally-and-configuration)

---

## What this app does

### 🌐 Market overview (top page)
- Watchlist cards (with sparklines) for Nikkei 225, Dow, S&P 500, NASDAQ, SOX, VIX, FX, commodities, and
  US Treasury yields (5Y/10Y/30Y)
- Shiller CAPE, OECD Composite Leading Indicator (CLI), and the next FOMC meeting's implied hike/cut
  probability (derived from Fed Funds futures)
- Fear & Greed Index and a composite sentiment score
- 🐻 Bear-market risk gauge, 📉 pattern matching against historical crash episodes (2008, COVID, etc.)
  using a composite of indicators
- 🔄 Sector rotation (RRG chart), ensemble price-direction models for Nikkei 225 and the US market
- 📅 US/Japan economic calendar with automatic actual-vs-forecast reconciliation (NFP, CPI, FOMC, etc.)
- 📰 Cross-source Japanese news aggregation (Yahoo! Finance, Kabutan, Minkabu, TDnet, Nikkei/Reuters RSS)
- 🏢 J-REITs, MLIT's Tokyo residential price index, and 🌱 long-horizon (20 to ~46 years) compounding simulations for US stocks, REITs and Treasuries
- 🔥 Rising-stock screener — ~1,330 names across the S&P 500 (large caps), the **S&P 600 (the US small-cap index)** and the Nikkei 225, filtered by horizon, return, overheating, volume and Sharpe ratio
- 🎛 Futures & options analysis — VIX term structure, SKEW/VVIX, a per-ticker option explorer (open interest, IV, max pain), and CFTC futures positioning
- 🧭 Sector money-flow view (11 US sectors, TOPIX-17), and 🧪 a point-in-time backtest of Marks-style selection rules (no look-ahead)

### 🔦 Optical / AI-infrastructure stocks and sell-off watch
- 📰 "Today's background" for optical and AI-infrastructure stocks — the AI summarizes only on days with big moves (no AI call on
  quiet days), alongside a hand-maintained news memo with dates, sources and confirmation status (`data/news_memo.json`)
- 🔀 Merger-arbitrage spread for announced deals (implied value, spread, annualized), 💳 AI capex funding (operating cash flow,
  capex and FCF of six hyperscalers), ⚡ an AI-and-power map (hand-written notes), 🌙 overnight prices for Japanese stocks (ADRs in yen, Nikkei futures)
- 📡 Optical vs semiconductor period returns, 🔦 optical / AI-infrastructure basket, 🔥 theme narrative, 📊 earnings-based index forecast (SOX, optical basket)
- 🔎 Sell-off breadth by group (optical / AI infra / large-cap semis / memory / AI funding), 🧭 reversal checklist (RSI, Bollinger,
  key reversal, VIX, rates; its validation table is recomputed monthly), ⚖️ estimated buying/selling pressure, 💾 how to read memory stocks
- 💸 AI-infrastructure money flow, 🔍 supply/demand and valuation scoring, 📈 a free-input ticker chart tool (year-by-year overlay,
  drawdowns, AI summaries of filings, analyst-downgrade backtest and more)

### 🔮 Forecasts, validation and research
- 🔮 Nikkei and 🇺🇸 US direction scores, ⚠️ 20-trading-day drawdown risk, 📚 model validation report, 🏁 forecast scoreboard (AI forecasts plus 📒 a prediction log scored per strategy mode and model), 📅 post-earnings review
- 🔒 Locked final test period: data from 2026-01-01 on is held out from model building and scored once, side by side with the training period
- 🔀 Two-model disagreement: the stock AI review asks two AIs the same question and shows only the items where they differ
- 🧭 AI multi-model consensus (the same question to several AIs, showing whether bullish/bearish stances agree or split), 🔗 sentiment × price correlation
- 🔬 Market research AI (sector report from news, rates, VIX and sentiment), 📡 US→Japan sector lead-lag signal (subspace-regularized
  PCA), 🏛️ US Congress stock-trade tracker, 📡 multi-angle media reliability ratings
- 🧮 Quant Lab (opens on a button) — VaR, GARCH, Monte Carlo, pairs trading, factor regression, walk-forward, position sizing,
  efficient frontier, monthly seasonality
- 🔬 Advanced analytics (loaded on demand because it is heavy), 📰 market news board, RSS and automatic TDnet parsing

### 🇯🇵 Japan-equity-focused analysis tools
- Momentum ranking, and a Sharpe-ratio TOP10 (Nikkei 225 constituents, benchmarked against the index)
- 🔍 AI disclosure scoring (LLM-as-a-Judge) — scores TDnet timely disclosures for held tickers on
  importance, price impact, sentiment, and urgency, in a single batched AI call across all holdings
- 🔮 Forward-earnings screening (yfinance forward PER/EPS cross-referenced with J-Quants earnings data)
- 📏 Size-factor (SMB) and 💰 value-factor (HML) analysis, plus 🌟 CAPM-based value-creation analysis
  (ROE vs. cost of equity), with the Ito Report's ROE ≥ 8% benchmark shown for reference
- 📐 ROIC-WACC analysis — profitability against total invested capital (including debt), computed in bulk
  across the Nikkei 225 constituents
- 🔥 Supply/demand screens (volume surges, VWAP deviation), 📊 price-pattern screens (52-week highs/lows,
  moving-average deviation, golden/dead crosses)
- Margin balance data (J-Quants V2, falling back to irbank.net), US institutional holdings and insider
  trading (Finnhub primary, yfinance fallback)

### 🤖 AI Analysis & Signals (trading project)
A separate page (`/?page=trading`) has four tabs after login: 🤖 AI Analysis & Signals, ✏️ Trade Entry, 💰 P&L & Portfolio,
and 💴 Dividend Summary. Your holdings are analyzed by a 3-stage AI multi-agent pipeline (see
[below](#the-ai-multi-agent-pipeline) for details).

- Nine switchable strategy modes — 🌱 Growth (S&P 600 small-cap index tenbagger screener), ⚡ Momentum, ✨ Claude AI Mix,
  💡 Claude Optical Mix, 🏦 High-Dividend Defensive (picked on dividends and financials), 🪨 Chart Shape (picked on the
  price chart alone), 💎 Marks (price-vs-value first), 🚀 JP Tenbagger Candidates (TSE Standard small caps), and 🌐 Diversified-growth ETFs
  (VT, VTI, VUG, VIG) — with a
  comparison table of 1-/3-year returns, max drawdown and Sharpe ratio (precomputed daily by GitHub Actions)
- A 14-item set of decision principles inspired by Howard Marks' investment philosophy (paraphrased, not quoted) is built
  into the AI's stock selection and holdings judgments. Forward PER, next-year EPS growth and overheating flags are
  computed deterministically from analyst estimates and handed to the AI — the AI is never asked to invent numbers
- Parallel fetch and Japanese-language AI summarization of news/earnings for each held ticker, with
  streaming progress display
- Automatic recommended-portfolio generation based on budget and risk tolerance — stock selection is the
  AI's qualitative call, but allocation weights are solved by real mean-variance optimization
  (`scipy.optimize`, Sharpe-ratio maximization over 2 years of daily returns), not an AI guess

### 💰 Trade records & portfolio management
- Add, edit, and delete trade records (persisted to Google Sheets, per user account)
- Unrealized P&L and market value for open positions, normalized to JPY even for mixed US/JP holdings,
  with asset-class allocation breakdown
- Day-over-day / week-over-week / month-over-month / year-over-year performance tracking, based on daily
  snapshots recorded automatically via GitHub Actions
- Dividend summary (monthly actuals, projected dividends = last year's same month × expected dividend growth, 📈 dividend-growth
  forecast, 💹 analyst EPS estimates, high-yield picks)
- 📊 Fundamentals — look-through EPS/BPS (Σ shares × per-share value) for the whole portfolio, per-ticker quarterly revenue/
  profit/capex, and PER history with the current PER's percentile against its own ~10-year history
- 📐 Risk & forward simulation — past crashes (2020/2022/2008…) applied to today's holdings, beta/alpha, up/down capture, four
  expected-return methods side by side (blended / risk-linked / EPS-growth / fixed), and long-history S&P 500 × beta to reproduce deep drawdowns
- 🎯 Goal tracker (probability of reaching a target, required monthly contribution) and 💴 tax & take-home estimates (sale gains, dividends, new-NISA room)
- 🎲 Option-implied earnings moves and 🕴 insider trading for US holdings
- 📝 Trade rationale notes with later review, 🏁 a scoreboard that scores the AI's holdings judgments after 30 days, and 🔒 locking
  benefit-driven (yūtai) holdings out of trade decisions
- ✅ Holdings checklist (your own stop-loss lines, RSI), 🧯 holdings stress test, 🔎 overlap between a sell-off and your holdings,
  📅 pre-earnings check (implied move and past post-earnings reactions). Holdings-based checks are computed on screen only and never stored in the repo
- 🔔 Holdings alerts (sharp drops, stop-loss/profit lines, drawdown from highs, VIX) and a morning LINE/Slack digest (with news
  importance tags). Notification only — the app never trades
- CSV/Excel export

---

## The AI multi-agent pipeline

"Generate recommended portfolio" doesn't rely on a single AI call — it runs three agents with distinct
roles in sequence.

```
Agent A (macro analysis) ──┐
                           ├─▶ Agent B (per-stock analysis, parallel) ─▶ Agent C (portfolio assembly)
Candidate scoring ─────────┘        │
(no AI — pure computation)          ▼
                           Verification: auto-detect and drop
                           analysis that contradicts the real data
```

| Stage | Role | Input | Output |
|---|---|---|---|
| Candidate scoring | Score by price momentum (**no AI**) | 3m/6m/1y returns, budget affordability | Top 15–18 tickers |
| Agent A | Macro market analysis | Fear&Greed, VIX, crash risk, sector RRG | Bullish/bearish stance, sectors to watch |
| Agent B | Per-stock analysis (parallel, one call per ticker) | Price/returns + Agent A's stance | Score, merits/demerits, buy/hold/exclude |
| Verification | Cross-checks Agent B's output against the real data | Agent B's conclusion vs. its score/return direction | Drops contradictory picks |
| Agent C | Final portfolio assembly | Agent A + verified Agent B results | Allocation, entry prices, stop-loss levels |

**Why three stages instead of one:** stuffing everything into a single giant prompt makes it easy for the
model to recycle boilerplate reasoning across tickers, or to reach a conclusion that contradicts the data
it was given, without anyone noticing. Splitting the roles — and running a lightweight, code-only
consistency check on Agent B's output before it ever reaches Agent C — lets us drop clearly-wrong reasoning
before it reaches the final result.

**Anti-fabrication measures:** this pipeline has a hard constraint — Agent A and Agent B are only ever given
price and return data. Fundamental metrics like ROIC, ROE, or P/E are never fetched or passed in. Agent C's
prompt used to include a few-shot example with an invented figure like "ROIC 45%," which the model would
naturally imitate, fabricating plausible-sounding fundamentals it was never given for other tickers. Both
the instructions and the example have since been rewritten to rely only on the momentum data actually
provided, and Agent C's own output now goes through the same regex-based fabricated-metric check used for
Agent B. If anything still slips through, it's surfaced in the UI with a "⚠️ unverified figures" badge
rather than presented as fact.

**The one exception, 🌱 Growth mode:** this mode alone runs a "tenbagger candidate screen" over S&P600
small-caps ($500M–$5B market cap), and actually fetches gross margin, ROE, insider ownership %, and
debt/EBITDA from yfinance to pass to Agent C. Unlike every other mode, these specific fields are real data,
so the AI is explicitly permitted to cite them as evidence.

---

## Methodology transparency (formulas and known limits)

To avoid being a black box, here's how the core analytics are computed and where they fall short.

- **Sharpe ratio**: `(annualized return − 0.5% risk-free rate) ÷ annualized volatility`, benchmarked
  against the Nikkei 225. A trailing 1-year figure — not a guarantee of future performance.
- **CAPM cost of equity**: `risk-free rate (Japan 10Y JGB yield) + β × 5% equity risk premium`, with β
  regressed against the Nikkei 225. A simplified model that will diverge from a real-world WACC.
- **Fed hike/cut probability**: backs out the current effective rate from a non-meeting month's CME
  30-Day Fed Funds futures price, then compares it to the meeting month's price (a days-weighted blend of
  pre- and post-meeting rates) to solve for the implied post-meeting rate. This assumes a simple
  "hold vs. one 25bp move" two-outcome split, not CME FedWatch's full multi-scenario probability
  distribution.
- **Strategy-mode backtests (1y/3y)**: the ✨ AI Mix, 💡 Optical Mix, and 🏦 Dividend Stable modes backtest
  their fixed theme baskets, equally weighted. The 🌱 Growth, ⚡ Momentum, and 🪨 Stable Growth modes,
  however, rank "today's top tickers" and evaluate that basket retroactively — carrying real **look-ahead
  bias** (the numbers will look better than what the strategy would have actually returned if run live 1–3
  years ago). This is called out directly in the UI.
- **Supply/demand and price-pattern screens**: these detect statistical patterns in past price/volume data
  only — they cannot identify the actual *cause* of a move (e.g., a specific fund's forced liquidation).
- **Rate-of-rise in yields (one signal in 🐻 Bear Market Risk Assessment)**: flags danger not by the
  *level* of the US 10-year yield (a relative benchmark that shifts across eras) but by how fast it rose
  over the trailing 12 months, since pace correlates with market stress more consistently than level.
  Thresholds are a rule of thumb calibrated against 2022 (+2.7pt in ~10 months, coinciding with a bear
  market) and Q4 2018 (a mere +0.8pt/year still preceded a sharp selloff) — not a statistically optimized
  cutoff. Even with yields already elevated, a mild 12-month rise scores this one signal toward "safe
  zone" (the level itself is separately covered by the yield-curve and credit-spread signals).
- **Real yield vs. r-star (one item in the 💡 rate/inflation card)**: as a rough gauge of "how much room
  is left" for rates to rise, the card compares the 10-year yield minus inflation (real yield) against
  the NY Fed's r-star (neutral real rate) estimate. The real-yield figure itself shifts depending on
  whether core or headline CPI is used, and the two can disagree — this app shows both side by side and
  treats that disagreement as a signal in itself (being on the borderline) rather than picking one. r-star
  is itself an estimate the NY Fed periodically revises, not a fixed ground truth.
- **Validating the prediction models (📚 validation report tab)**: models are evaluated walk-forward
  on data they were never trained on (scaling refit per training window; an embargo gap when label
  windows overlap), reporting not just accuracy but the edge over an "always predict up" baseline,
  AUC, and probability calibration. Result: **next-day direction calls — both the rule-based score
  and the ML model — do not beat that baseline**, so those gauges are now labeled as reference-only
  signals. For **"will the S&P 500 fall 5%+ within 20 trading days"**, only volatility measures were
  stable across all test periods out of 17 candidates (credit spreads, the yield curve, USD/JPY etc.
  flipped direction between periods); a simple historical-frequency lookup on VIX's 1-year percentile
  (AUC ≈ 0.66, alert precision ≈ 1.7x the base rate) beat the more complex ML models.
- **Locked test period, prediction log and two-model check (added 2026-12)**: borrowed from how large funds use AI.
  (1) `_LOCKED_TEST` holds out data from 2026-01-01 on from training and tuning and scores it once (a warning appears if
  the model setup changes after locking). (2) Each morning the strategy modes' picks and the drawdown-risk probability
  are written to `data/prediction_log.json` and graded about four weeks later against the S&P 500 and by Brier score,
  so the record has no hindsight bias. (3) The same question goes to two AIs and only the differing items are shown;
  the pair is picked from configured keys, or set with `SECOND_OPINION_PROVIDERS = "gemini,mistral"`. With only one key,
  adding a second one turns it on.
- **Look-ahead check and playbook (added 2026-12)**: two ideas borrowed from Morgan Stanley's AlphaLab.
  (1) `tests/test_lookahead.py` (run by CI on every push) checks that changing prices after a point in time does not change
  any feature up to that point, that training stays before the locked test period, and that the code has no look-ahead-prone
  patterns (`nearest`, `bfill`, unmarked `shift(-N)`). The five leaks it found when added (US/JP next-day backtests, sentiment
  history, the RSI-below-25 study, the Marks-style backtest) are fixed.
  (2) `docs/playbook.md` gets one entry per validation or scoring run: what was tried, the result, the baseline and the takeaway
  (the prediction-log scoring, Marks-style backtest and reversal-stats jobs append automatically).

## Architecture and design decisions

`app.py` is a single ~45,000-line file, but it consistently follows a three-layer pattern:

```
fetch_* / compute_*   … data fetching and computation. Cached with @st.cache_data. Never calls st.*
render_*              … Streamlit rendering, called in sequence from main()
main()                … top-level entry point
```

- **Parallel prefetching**: four slow economic-calendar API calls are kicked off in a `ThreadPoolExecutor`
  ahead of the rest of the page render, so they don't block other sections.
- **Batched fetches throughout**: rather than hitting an API once per ticker, the app consistently uses
  `yf.download(tickers, ...)` to fetch in one batch and then slices per ticker — cutting both latency and
  rate-limit exposure.
- **Consolidated AI calls**: instead of calling the AI once per held position, many features gather all
  tickers' data into a single prompt and make one AI call — important given free-tier AI quota limits.
- **Numbers and AI commentary are kept separate**: earnings figures and fundamentals are always computed
  deterministically in Python; the AI is only ever asked for short qualitative commentary, to avoid
  numeric hallucination.
- **Heavy work is precomputed on GitHub Actions**: bulk Yahoo Finance requests from Streamlit Cloud's shared IP fail often, so
  candidate lists, backtests, fundamentals, options and futures positioning are computed on a schedule. Public data is committed
  to `data/*.json`; anything tied to a user's holdings goes to a **private Google Sheet**. The app only reads (and computes
  live only when a cache is stale).
- **No personal data in a public repo**: holdings, trade records and amounts never appear in the repository, logs or probe
  scripts — they are read from Google Sheets at runtime.
- **Automated health monitoring**: every morning a job checks for failed Actions runs and stale data, and notifies LINE/Slack
  only when something is wrong (`scripts/health_monitor.py`).

## Production incidents and fixes

A running log of real issues found in production and how they were resolved.

- **React `removeChild` crashes**: calling `st.markdown(unsafe_allow_html=True)` once per item in a loop
  would occasionally crash against React's DOM diffing. Fixed by batching multi-row HTML into a single
  `st.markdown()` call, or — where per-row buttons are required — replacing raw HTML with
  `st.container(border=True)` plus Streamlit's native colored-Markdown syntax.
- **Access logging silently stopped for six weeks**: a fix meant to prune stale rows from the "realtime"
  active-sessions Google Sheet was calling `delete_rows()` once per stale row. Given this app's sparse
  traffic pattern, that meant dozens of individual write requests on nearly every pageview, which
  repeatedly exhausted the Sheets API quota and took down the access-log write in the very same function
  call. Fixed by capping the operation at exactly two API calls (one read, one batched write) regardless
  of backlog size.
- **`st.tabs()` renders every tab, visible or not**: Streamlit's `st.tabs()` re-executes every tab's body
  on every script run regardless of which tab is selected, so a single heavy tab slowed down the whole
  page. Replaced with a hand-rolled `st.segmented_control()` + `if/elif` switch so only the active tab's
  code actually runs.
- **gspread 6.x's argument-order change**: `Worksheet.update()`'s argument order changed from
  `(range_name, values)` to `(values, range_name)` between versions. Calling it in the old order doesn't
  raise — it silently **writes to the wrong place**, which is a nasty bug to catch. Call sites now carry an
  explicit comment warning about this trap.
- **Inconsistent reliability across external data sources**: Japanese stock prices from yfinance can
  diverge from the real price, so the app falls back through Tiingo → Minkabu → yfinance. PCE/Core PCE
  were dropped entirely after FRED's CSV endpoint started timing out persistently — rather than retry a
  dead endpoint forever, the indicator was simply removed.
- **The Gemini SDK was dead for almost a year**: the `google-generativeai` package hit EOL at the end of
  August 2025 and lost all support by the end of November 2025. Because the error message was being
  masked twice over — a hardcoded generic string shown instead of the real exception — nobody noticed that
  Gemini alone had stopped working for months. Migrated to the new SDK (`google-genai`) and, at the same
  time, fixed every AI provider's fallback path to surface its actual failure reason (429/404/402/etc.)
  in the UI instead of a canned message.

## Data sources and redundancy

| Data | Primary source | Fallback |
|---|---|---|
| Japanese stock prices | Tiingo | Minkabu → yfinance |
| US stocks, indices, FX, commodities | yfinance | — |
| Economic indicators (CPI, NFP, FOMC actuals) | FMP API | BLS API |
| OECD Composite Leading Indicator | OECD SDMX API | yfinance yield curve (10Y–3M) as a proxy |
| Shiller CAPE | multpl.com (scraped) | — |
| Margin balance / investor-type flows (JP) | J-Quants API v2 (paid plan required) | irbank.net (free, no breakdown) |
| US institutional holdings / insider trading | Finnhub | yfinance |
| S&P 600 (small-cap index) constituents | SPDR SPSM / iShares IJR official holdings | GitHub mirror → Wikipedia |
| S&P 500 / Nikkei 225 constituents | Wikipedia (fetched with a User-Agent) | 30 representative names |
| Futures positioning (hedge funds etc.) | US CFTC TFF report (public) | — |
| Tokyo residential price index | MLIT Real Estate Price Index (residential) | — |
| Official Treasury yields / CPI | US Treasury, FRED (CSV), BLS | — |
| Personal data (rationale notes, goals, locks) | Google Sheets (private) | — |
| AI commentary generation | (optional) self-hosted Ollama → Gemini | Groq → DeepSeek → NVIDIA NIM → OpenRouter → Mistral |

## Tech stack

| Category | Technology |
|---|---|
| Framework | [Streamlit](https://streamlit.io/) |
| Language | Python 3.11 |
| Data | yfinance, Tiingo, FMP, BLS API, FRED (CSV), J-Quants API v2, Finnhub, Alpha Vantage |
| AI (automatic fallback chain) | (optional) Ollama → Gemini → Groq → DeepSeek → NVIDIA NIM → OpenRouter → Mistral |
| Optimization | scipy.optimize (mean-variance / Sharpe-ratio maximization), scikit-learn, xgboost |
| Persistence | Google Sheets (gspread) — trade records, dividend cache, access logs, etc. |
| Visualization | Plotly, Matplotlib |
| Scheduled delivery | GitHub Actions (daily snapshot recording, LINE/Slack portfolio digest), Slack Bot (Flask) |
| Hosting | Streamlit Community Cloud (auto-deploys on push to `main`) |
| CI/CD | GitHub Actions (compile-check, Ruff lint and look-ahead tests on every push/PR), Streamlit Cloud (deploy on push) |
| Static analysis | Ruff |

## File layout

```
app.py                          The app itself — a single file of ~45,000 lines
analytics.py                    Access analytics (pageviews, geo/UA detection, Google Sheets integration)
slack_bot.py                    Always-on Slack bot that responds to mentions (deployed separately)
scripts/
  daily_asset_snapshot.py       Records daily per-asset-class portfolio value to Google Sheets
  daily_portfolio_line.py       Sends an AI-generated market/portfolio digest to LINE/Slack
  holdings_alerts.py            Holdings alerts (sharp drops, stop-loss, etc.) to LINE/Slack — never trades
  precompute_*.py               Scheduled precomputation (S&P 600 / Nikkei / rising stocks / per-mode backtests / earnings review /
                                futures positioning / fundamentals / options …)
  health_monitor.py             Daily check for failed Actions runs and stale data; notifies only when something is wrong
  selloff_watch.py              Logs sell-off breadth every morning; notifies LINE/Slack only when a condition is met
  edgar_watch.py                Watches SEC EDGAR filings (Anthropic S-1; Lumentum/Marvell merger documents)
  adr_gap_alert.py              Notifies when JP ADRs in yen diverge from the Tokyo close, or Nikkei futures move overnight
  debug/debug_*.py              One-off check scripts (generic tickers only)
data/                            Precomputed public data (JSON) and hand-written notes (news, merger deals, power map). Nothing tied to a user's holdings is stored here
docs/                            Analysis notes (docs/analysis/), slides (docs/slides/: the .pptx decks such as the slide version of this README, and their build scripts) and the experiment playbook (playbook.md)
tests/                           Look-ahead/leakage checks and playbook tests (synthetic data only, run by CI)
.github/workflows/               Scheduled GitHub Actions that run the scripts above, plus push/PR CI
```

## Scheduled jobs (GitHub Actions)

Times are Japan time (JST). "Weekday" morning runs fall on the morning after each US trading day (Tue–Sat). All heavy fetching and
notifications run on Actions; the app only reads the results.

| Workflow | When | What it does |
|---|---|---|
| `ci.yml` | on push / PR | `py_compile` syntax check and Ruff lint |
| `precompute-sp600-candidates.yml` | daily 2:00 | 🌱 Growth and 🚀 JP Tenbagger candidates (`sp600_candidates.json` etc.) |
| `rising-candidates.yml` | weekdays 7:30 | 🔥 Rising-stock screener (~1,330 names) |
| `mode-backtest.yml` | weekdays 7:50 | 1-/3-year comparison of the strategy modes |
| `marks-valuation.yml` / `marks-backtest.yml` | weekdays 7:20 / 3rd of month | 💎 Marks-mode valuation and backtest |
| `earnings-review.yml` | weekdays 7:40 | 📅 Post-earnings review |
| `ai-forecast-log.yml` | weekdays 7:30 | 🏁 Logs AI forecasts and 📒 the strategy modes' picks and drawdown-risk calls, and grades them when due |
| `selloff-watch.yml` | weekdays 7:45 | 🔎 Sell-off log (`selloff_log.json`) and conditional alerts |
| `adr-gap-alert.yml` | weekdays 6:45 | JP ADR gaps and overnight Nikkei futures moves |
| `edgar-watch.yml` | every 6 hours | Watches SEC EDGAR (needs a contact-address secret) |
| `options-cache.yml` | weekdays 4:35 | 🎲 Option-implied moves for US holdings (private Sheet) |
| `fundamentals-cache.yml` | Mon & Thu 6:40 | 📊 Holdings fundamentals (private Sheet) |
| `hyperscaler-finance.yml` | Mon 6:40 | 💳 Hyperscaler cash flow and capex |
| `cot-positions.yml` | Sat 12:00 | CFTC futures positioning |
| `reversal-stats.yml` / `longterm-returns.yml` | monthly | Reversal-signal validation / long-term compounding data |
| `tokyo-re-index.yml` | Tue 5:30 | Tokyo residential price index |
| `daily-asset-snapshot.yml` | daily 0:00 | Per-asset-class portfolio value (used for day/month/year comparisons) |
| `daily-portfolio-line.yml` | daily 8:00 | Market and holdings digest to LINE/Slack |
| `holdings-alerts.yml` | weekdays 16:30 | Holdings alerts (never trades) |
| `health-monitor.yml` | daily 8:30 | Checks for failed runs and stale data; notifies only on problems |
| `debug-adhoc.yml` and others | manual | Runs a check script on demand |

## Running locally and configuration

```bash
pip install -r requirements.txt
streamlit run app.py
```

Put keys in `.streamlit/secrets.toml` (or environment variables). Features whose key is missing are hidden or fall back to the next
data source or AI provider. **Never commit the values.**

| Purpose | Setting names |
|---|---|
| AI | `GEMINI_API_KEY`, `GROQ_API_KEY`, `DEEPSEEK_API_KEY`, `NVIDIA_API_KEY`, `OPENROUTER_API_KEY`, `MISTRAL_API_KEY`, (optional) `OLLAMA_URL`, `OLLAMA_MODEL`, `SECOND_OPINION_PROVIDERS` (which two AIs to compare) |
| Market data | `TIINGO_API_KEY`, `FMP_API_KEY`, `FINNHUB_API_KEY`, `ALPHA_VANTAGE_KEY`, `JQUANTS_API_KEY` (full features need a paid plan) |
| Translation / mail | `DEEPL_API_KEY`, `SENDGRID_API_KEY`, `SENDGRID_FROM_EMAIL` |
| Storage / analytics | `GOOGLE_SHEETS_ID`, `GOOGLE_SERVICE_ACCOUNT_JSON`, (optional) `IPINFO_TOKEN`, `GA_MEASUREMENT_ID` |
| Admin menu | `ADMIN_PASSWORD` |
| Actions notifications | `LINE_CHANNEL_ACCESS_TOKEN`, `SLACK_WEBHOOK_URL`, `EDGAR_CONTACT` |

`FRED_API_KEY` is a legacy setting and is no longer used (FRED is read through its key-free CSV endpoint).

## Known limits

- Forecasts and signals are statistical tendencies from past data and guarantee nothing. Next-day direction calls do not beat an "always up" baseline.
- Some strategy-mode backtests apply today's top picks to the past, so they carry look-ahead bias.
- yfinance data can lag by a day or differ from the figures in filings; check against the company's reports.
- Streamlit Cloud's shared IP is easily throttled by Yahoo, so heavy fetches rely on Actions precomputation.
- The "type of decline" notes, the news memo, the power map and the merger deals are updated by hand and do not refresh automatically.
- Holdings data is kept out of the public repo, so the trade-record features need the private Google Sheet to work.

The live app is available at [windex.streamlit.app](https://windex.streamlit.app/).

