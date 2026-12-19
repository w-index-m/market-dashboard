# Work log for 2026-12-13 (market-dashboard)

Everything done on GitHub in `w-index-m/market-dashboard` on this day, in order. All of it is on main, and a push to main
redeploys the app on Streamlit Cloud (windex.streamlit.app).

## 1. README split into Japanese/English, plus overview slides (commit `c037971`)

- Split into `README.md` (Japanese) and `README.en.md` (English) and brought features, design decisions, data sources, scheduled jobs and setting names up to date
- Added overview slides `docs/slides/market-dashboard-overview.pptx` / `.en.pptx` and the build script `docs/slides/build_overview.js`

## 2. Nine fixes from the review (commit `15b76da`)

The app was run end to end with no market data (Yahoo and FRED unreachable) and all nine findings were fixed.

| # | Finding | Fix |
|---|---|---|
| 1 | The JP night-price card crashed when USD/JPY data was empty, hiding the rest of the page | Check for empty data first |
| 2 | The optical vs semiconductor comparison stopped the page the same way | Same |
| 3 | About 30 sections were unguarded, so one failure hid everything below it | `_safe_section` wraps each section and contains the failure |
| 4 | The ipinfo key for analytics was sent to the browser, visible to anyone | No longer sent |
| 5 | The login token was put in the URL (`?token=`), so a shared URL stayed logged in for 30 days | Kept in the server session; logout deletes it there too |
| 6 | Unsalted SHA-256 passwords and no limit on login attempts | Salted PBKDF2 (old hashes upgraded at next login), 15-minute lock after 5 failures, 8+ characters for new passwords |
| 7 | Deprecated `use_container_width` (102 places) and `components.v1.html` | Replaced with `width="stretch"` and `st.html` |
| 8 | No upper bounds in `requirements.txt`, so a reboot could pull a breaking version | Major-version caps |
| 9 | About 70 one-off debug scripts scattered in `scripts/` | Moved to `scripts/debug/` (the manual workflow follows) |

While fixing, a routine was found that seeded default accounts and passwords, written in the public repo, whenever a new
users sheet was created. It was removed.

**Still to do (owner)**
- Change the password of any account still using a default password
- Replace the ipinfo key (`IPINFO_TOKEN`), since it was exposed

## 3. Three ideas from how large funds use AI (this commit)

| Added | Idea | Where |
|---|---|---|
| 🔒 Locked final test period | Hold out a period from the start that strategy building never sees, and test on it once at the end | 📚 Validation report |
| 📒 Prediction log and scoring | Record every prediction, score it against what happened, and switch models or strategies by score | 🏁 Forecast scoreboard |
| 🔀 Two-model disagreement | Ask two models the same question and look only where they differ | "🤖 AI review" in the stock supply/valuation tool, 🏁 Forecast scoreboard |

- **Locked test period**: `_LOCKED_TEST` keeps data from 2026-01-01 on out of training and tuning. Next-day direction (US and JP,
  fixed rule and ML) and 20-day drawdown risk are shown in three columns: training period, held-out period, and new data after
  locking (from 2026-12-13). A warning appears if the model setup (its features) changes after locking.
- **Prediction log**: Each morning (`ai-forecast-log.yml`) the nine strategy modes' picks and the drawdown-risk probability are
  written to `data/prediction_log.json`. About four weeks later, modes are scored against the S&P 500 and drawdown risk by
  Brier score. Unlike a backtest that applies today's top picks to the past, this scores only results unknown at the time of the pick.
  Holdings are never logged.
- **Two-model disagreement**: Only when a button is pressed, two AIs get the same data and rate "1-month move, valuation,
  supply/demand, overall"; only the differing items are shown, with each AI's reason. The pair is picked from configured keys
  or set with `SECOND_OPINION_PROVIDERS = "gemini,mistral"`; with only one key, adding a second turns it on. The daily AI
  forecasts also show the indicators where the AIs split.

## 4. GitHub Actions summary

The list of scheduled jobs (when, which script, what it writes, secret names) is in [github-actions.en.md](github-actions.en.md).
21 of the 24 workflows run on a schedule.

## 5. Look-ahead check and playbook

Two ideas borrowed from Morgan Stanley's AlphaLab (AlphaLab itself is not included).

- **Look-ahead check** (`tests/test_lookahead.py`, run by CI on every push): changing prices after a point in time must not change
  any feature up to that point; locked-period training must stay before its start date; no look-ahead-prone code patterns.
  Synthetic data only.
- **Leaks found and fixed (5)**

| # | Where | What happened |
|---|---|---|
| 1 | US next-day backtest | When a series was missing that day's row, it picked up the next day's row (the answer day) |
| 2 | Japan next-day backtest | The USD/JPY row dated that day (London midnight) included moves after the Nikkei close |
| 3 | Sentiment-history return by score band | Gaps before later-starting indicators were back-filled with future values |
| 4 | Single-stock RSI-below-25 study | Events were chosen by whether prices fell further afterwards (the "worse below 25" note is withdrawn) |
| 5 | Marks-style backtest | Only stocks still priced at the end of each quarter were eligible |

- **Playbook** (`docs/playbook.md`): one entry per validation or scoring run (what was tried, result, baseline, takeaway).
  The prediction-log scoring, Marks-style backtest and reversal-stats jobs append automatically; earlier findings are
  written up from the code and data.

*For information only; not investment advice.*
