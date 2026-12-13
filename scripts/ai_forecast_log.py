"""
🏁 AIの予想の答え合わせ: 複数のAIに同じ市場データで約4週間後の相場を予想させて記録し、
期日が来た予想を採点する（平日毎朝GitHub Actionsで実行、data/ai_forecasts.jsonに蓄積）。
判定ロジックはapp.py（_ai_forecast_*、_grade_ai_forecast、_judge_ai_forecast_scenario）にあり、
ここは記録・保存の手順だけを担う。
📒 予測の記録と採点（戦略モード・下落リスクモデル、data/prediction_log.json）もここで行う。
"""
import json
import logging
from datetime import datetime, timezone

import pandas as pd
import yfinance as yf

logging.basicConfig(level=logging.WARNING, format="%(levelname)s %(message)s")

import app  # noqa: E402

PATH = "data/ai_forecasts.json"
PRED_PATH = "data/prediction_log.json"


def load() -> dict:
    try:
        with open(PATH, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return {"records": []}


def main():
    data = load()
    recs = data["records"]
    now = pd.Timestamp.now()
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    # 1) 期日が来た予想を採点（方向は機械的に、シナリオは別のAIが審査）
    due = [r for r in recs if not r.get("grade")
           and pd.Timestamp(r["date"]) + pd.Timedelta(days=app._AI_FORECAST_HORIZON_DAYS) <= now]
    if due:
        start = min(pd.Timestamp(r["date"]) for r in due) - pd.Timedelta(days=5)
        raw = yf.download([v[0] for v in app._AI_FORECAST_ASSETS.values()], start=start,
                          progress=False, auto_adjust=True)["Close"]
        closes = {k: raw[v[0]].dropna() for k, v in app._AI_FORECAST_ASSETS.items()}
        for r in due:
            g = app._grade_ai_forecast(r, closes)
            if not g:
                continue
            r["grade"] = g
            j = app._judge_ai_forecast_scenario(r)
            if j:
                r["judge"] = j
            print(f"graded {r['id']}: hits={g['hits']} judge={j and j['verdict']}")

    # 2) 今日の予想を各AIから記録（同じ日・同じAIは1件まで）
    snap = app._ai_forecast_snapshot()
    if snap:
        prompt = app._ai_forecast_prompt(snap)
        for prov in app._AI_FORECAST_PROVIDERS:
            if any(r["date"] == today and app._provider_of(r.get("model", "")) == prov for r in recs):
                continue
            text, model = app._call_single_ai_provider(prov, prompt, 3000, 0.3)
            parsed = app._parse_ai_forecast(text) if text else None
            if parsed:
                recs.append({"id": f"{today}-{prov}", "date": today, "model": model, "snapshot": snap, **parsed})
            print(f"forecast {prov}: {'recorded ' + str(parsed['calls']) if parsed else 'no usable answer'}")
    else:
        print("snapshot unavailable; no forecasts recorded today")

    data["updated_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    with open(PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    graded = sum(1 for r in recs if r.get("grade"))
    print(f"records={len(recs)} graded={graded} pending={len(recs) - graded}")

    try:
        prediction_log(today)
    except Exception as e:
        print(f"prediction log failed: {e}")


def prediction_log(today: str) -> None:
    """📒 ダッシュボード自身の予測（戦略モードの選定銘柄・下落リスク）を記録し、期日が来たものを採点する。
    判定ロジックはapp.py（_pred_log_*）にある。保有銘柄は扱わない。"""
    try:
        with open(PRED_PATH, encoding="utf-8") as f:
            data = json.load(f)
    except FileNotFoundError:
        data = {"records": []}
    recs = data["records"]

    # 1) 期日が来た予測を採点
    now = pd.Timestamp.now()
    due = [r for r in recs if not r.get("grade")
           and pd.Timestamp(r["date"]) + pd.Timedelta(days=app._PRED_LOG_HORIZON_DAYS) <= now]
    if due:
        syms = sorted({s for r in due for s in app._pred_log_symbols(r)})
        start = min(pd.Timestamp(r["date"]) for r in due) - pd.Timedelta(days=7)
        raw = yf.download(syms, start=start, progress=False, auto_adjust=True)["Close"]
        if isinstance(raw, pd.Series):
            raw = raw.to_frame(syms[0])
        closes = {c: raw[c].dropna() for c in raw.columns}
        n = 0
        for r in due:
            g = app._pred_log_grade(r, closes, today)
            if g:
                r["grade"] = g
                n += 1
        print(f"prediction log: graded {n}/{len(due)} due")
        if n:
            # 📓 採点のたびにプレイブックへ書き足す（docs/playbook.md）
            try:
                import playbook
                playbook.append_entry("📒 予測の記録の採点", date=today, **app._pred_log_playbook_summary(recs, n))
            except Exception as e:
                print(f"playbook append failed: {e}")

    # 2) 今日の予測を記録（同じ日・同じ予測は1件まで）
    try:
        with open("data/mode_backtest.json", encoding="utf-8") as f:
            mode_bt = json.load(f)
    except Exception:
        mode_bt = None
    try:
        dd = app.compute_drawdown_risk_model.__wrapped__()
    except Exception as e:
        print(f"drawdown model failed: {e}")
        dd = None
    have = {r["id"] for r in recs}
    new = [r for r in app._pred_log_new_records(today, mode_bt, dd) if r["id"] not in have]
    recs.extend(new)
    print(f"prediction log: recorded {len(new)} (modes={sum(r['kind'] == 'mode' for r in new)})")

    data["updated_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    with open(PRED_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    graded = sum(1 for r in recs if r.get("grade"))
    print(f"prediction log: records={len(recs)} graded={graded}")


if __name__ == "__main__":
    main()
