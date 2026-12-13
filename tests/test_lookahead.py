"""先読み（未来のデータの混入）とデータ漏れのチェック。

Morgan Stanley の AlphaLab にある「評価を作る役とは別に、先読みや漏れだけを調べる役」の考え方を借りたもの。
ネットに出ずに合成データだけで動く。

1. 摂動テスト: ある時点より後の価格だけを変えても、その時点までの特徴量・ラベルは変わらないこと
   （run_backtest_us / run_backtest）。
2. 固定したテスト期間: 学習に使う行が _LOCKED_TEST["start"] より前だけで、先を見るラベルの分の隙間も空いていること。
3. ウォークフォワード検証: 各分割で、学習の最後の行と検証の最初の行の間に gap 以上の隙間があること。
4. センチメント履歴: 後から始まる指標の未来の値が、それより前の日のスコアに入らないこと。
5. 予測の記録の採点: 期日前は採点しないこと、採点に使う期間の外の価格は結果に影響しないこと。
6. ソースの静的チェック: 検証・シグナルの関数に、先読みを起こしやすい書き方（nearest・bfill・center=True、
   ラベルの印がない shift(-N)）が無いこと。
"""
import inspect
import os
import re
import sys

import numpy as np
import pandas as pd
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import app  # noqa: E402

# ── 合成データ ─────────────────────────────────────────────

_TZ = {"^N225": "Asia/Tokyo", "USDJPY=X": "Europe/London"}  # それ以外は米国市場
_N_DAYS = 330


def _series(sym: str) -> pd.Series:
    rng = np.random.default_rng(abs(hash(sym)) % (2**32))
    days = pd.bdate_range("2025-01-02", periods=_N_DAYS)
    idx = days.tz_localize(_TZ.get(sym, "America/New_York"))
    level = {"^VIX": 18.0, "^TNX": 4.2, "USDJPY=X": 150.0}.get(sym, 100.0)
    return pd.Series(level * np.exp(np.cumsum(rng.normal(0, 0.01, len(idx)))), index=idx)


class _FakeTicker:
    def __init__(self, sym, data):
        self._s = data.get(sym, pd.Series(dtype=float))

    def history(self, *args, **kwargs):
        return pd.DataFrame({"Close": self._s})


def _install(monkeypatch, data: dict) -> None:
    # 本体は st.cache_data 付き。テストでは __wrapped__（キャッシュなし）を呼ぶ
    monkeypatch.setattr(app.yf, "Ticker", lambda sym: _FakeTicker(sym, data))


def _perturb_after(data: dict, cutoff_utc: pd.Timestamp, seed: int = 7) -> dict:
    """cutoff より後の時刻の行だけ、値を大きく変える。"""
    rng = np.random.default_rng(seed)
    out = {}
    for k, s in data.items():
        s2 = s.copy()
        m = s2.index.tz_convert("UTC") > cutoff_utc
        s2[m] = s2[m] * rng.uniform(0.7, 1.3, int(m.sum()))
        out[k] = s2
    return out


def _rows_through(bt: dict, last_date: str) -> int:
    return sum(1 for d in bt["dates"] if str(pd.Timestamp(d).date()) <= last_date)


_US_SYMS = ["^GSPC", "^IXIC", "^VIX", "^TNX", "XLK", "XLF", "CL=F", "DX-Y.NYB", "SPY", "IWM"]
_JP_SYMS = ["^N225", "^GSPC", "^VIX", "USDJPY=X", "^TNX", "EWJ"]


def test_us_backtest_features_ignore_future_prices(monkeypatch):
    data = {s: _series(s) for s in _US_SYMS}
    cut = data["^GSPC"].index[200]
    # その日に原油・VIXの行が無い（休場・取得漏れ）。以前の"nearest"は翌日の行を拾っていた
    data["CL=F"] = data["CL=F"].drop(cut)
    data["^VIX"] = data["^VIX"].drop(cut)
    _install(monkeypatch, data)
    a = app.run_backtest_us.__wrapped__("^GSPC", lookback_years=3)
    _install(monkeypatch, _perturb_after(data, cut.tz_convert("UTC")))
    b = app.run_backtest_us.__wrapped__("^GSPC", lookback_years=3)
    assert a["ok"] and b["ok"]
    n = _rows_through(a, str(cut.date()))
    assert n > 50
    np.testing.assert_array_equal(a["X"][:n], b["X"][:n])
    # ラベルは翌日の終値を使うので、cutの前日までの行は変わらない
    np.testing.assert_array_equal(a["y"][:n - 1], b["y"][:n - 1])


def test_jp_backtest_features_ignore_future_prices(monkeypatch):
    data = {s: _series(s) for s in _JP_SYMS}
    cut = data["^N225"].index[200]   # 東京0時。ドル円のその日の行（ロンドン0時）はこれより後
    _install(monkeypatch, data)
    a = app.run_backtest.__wrapped__("^N225", lookback_years=3)
    _install(monkeypatch, _perturb_after(data, cut.tz_convert("UTC")))
    b = app.run_backtest.__wrapped__("^N225", lookback_years=3)
    assert a["ok"] and b["ok"]
    n = _rows_through(a, str(cut.date()))
    assert n > 50
    np.testing.assert_array_equal(np.asarray(a["X"])[:n], np.asarray(b["X"])[:n])
    np.testing.assert_array_equal(np.asarray(a["y"])[:n - 1], np.asarray(b["y"])[:n - 1])


# ── 学習と検証の分け方 ───────────────────────────────────────

class _RecordingModel:
    """X の1列目に行番号を入れておき、学習・予測に使われた行を記録する。"""
    log: list = []

    def fit(self, X, y):
        self.train_max = int(np.max(X[:, 0]))
        _RecordingModel.log.append(("fit", int(np.min(X[:, 0])), self.train_max))
        return self

    def predict_proba(self, X):
        _RecordingModel.log.append(("predict", int(np.min(X[:, 0])), self.train_max))
        p = np.full(len(X), 0.5)
        return np.column_stack([1 - p, p])


@pytest.mark.parametrize("gap", [1, 20])
def test_locked_holdout_trains_only_before_start(gap):
    dates = pd.bdate_range("2023-01-02", "2026-11-30")
    n = len(dates)
    X = np.column_stack([np.arange(n), np.random.default_rng(0).normal(size=n)])
    y = (np.random.default_rng(1).random(n) > 0.5).astype(int)
    _RecordingModel.log = []
    out = app._locked_holdout_eval(dates, X, y, make_model=_RecordingModel, gap=gap)
    assert out["ok"], out
    first_post = int(np.argmax(dates >= pd.Timestamp(app._LOCKED_TEST["start"])))
    fits = [e for e in _RecordingModel.log if e[0] == "fit"]
    assert fits
    # どの学習も、取り分けた期間の gap 件前より後の行を使わない
    assert max(e[2] for e in fits) <= first_post - 1 - gap
    # 取り分けた期間の採点は、その前だけで学習したモデルで行う
    last_predict = [e for e in _RecordingModel.log if e[0] == "predict"][-1]
    assert last_predict[1] == first_post and last_predict[2] < first_post


@pytest.mark.parametrize("gap", [0, 5, 20])
def test_walk_forward_keeps_gap_between_train_and_test(gap):
    n = 600
    X = np.column_stack([np.arange(n), np.zeros(n)])
    y = (np.arange(n) % 3 == 0).astype(int)
    _RecordingModel.log = []
    ev = app._walk_forward_eval(X, y, _RecordingModel, n_splits=5, gap=gap)
    assert ev["ok"]
    preds = [e for e in _RecordingModel.log if e[0] == "predict"]
    assert len(preds) == 5
    for _, test_min, train_max in preds:
        assert train_max + gap < test_min


def test_bucket_model_uses_only_training_rows():
    rng = np.random.default_rng(3)
    X = rng.random((400, 1))
    y = (rng.random(400) > 0.8).astype(int)
    m1 = app._BucketRateModel().fit(X[:300], y[:300])
    X2 = X.copy()
    X2[300:] = 99.0   # 学習に使わない行を変えても、区切りと発生率は変わらない
    m2 = app._BucketRateModel().fit(X2[:300], y[:300])
    np.testing.assert_array_equal(m1.edges_, m2.edges_)
    np.testing.assert_array_equal(m1.rates_, m2.rates_)


# ── センチメント履歴 ─────────────────────────────────────────

def test_sentiment_history_has_no_backfill_from_later_series():
    idx = pd.bdate_range("2024-01-01", periods=200)
    a = pd.Series(np.linspace(20, 80, 200), index=idx)
    b_full = pd.Series(np.linspace(90, 10, 200), index=idx)
    b1 = b_full.where(idx >= idx[120])          # 120日目から始まる指標
    b2 = b1.copy()
    b2[idx >= idx[120]] = 50.0                   # その未来の値だけ変える
    s1 = app._weighted_hist_score({"a": (a, 0.4), "b": (b1, 0.6)}, min_weight_share=0.3)
    s2 = app._weighted_hist_score({"a": (a, 0.4), "b": (b2, 0.6)}, min_weight_share=0.3)
    early = s1.index < idx[120]
    assert early.any()
    pd.testing.assert_series_equal(s1[early], s2[s2.index < idx[120]])
    # 指標が欠けている日は、ある指標だけで重みを付け直す（＝aそのもの）
    np.testing.assert_allclose(s1[early].values, a[a.index < idx[120]].values)
    # 重みが足りない日は出さない
    assert app._weighted_hist_score({"a": (a, 0.4), "b": (b1, 0.6)}, min_weight_share=0.5).index.min() == idx[120]


# ── 予測の記録の採点 ─────────────────────────────────────────

def _closes(seed: int) -> dict:
    idx = pd.bdate_range("2026-11-02", "2027-03-31")
    rng = np.random.default_rng(seed)
    mk = lambda: pd.Series(100 * np.exp(np.cumsum(rng.normal(0, 0.02, len(idx)))), index=idx)  # noqa: E731
    return {t: mk() for t in ["AAA", "BBB", "CCC", "SPY", app._PRED_LOG_BENCH]}


def test_prediction_log_grade_waits_and_ignores_outside_window():
    rec_mode = {"date": "2026-12-14", "kind": "mode", "tickers": ["AAA", "BBB", "CCC"]}
    rec_dd = {"date": "2026-12-14", "kind": "dd", "prob": 0.2, "base_rate": 0.1}
    c = _closes(5)
    # 期日前（記録日の数日後まで）の価格しか無ければ採点しない
    early = {k: v[v.index <= "2026-12-20"] for k, v in c.items()}
    assert app._pred_log_grade(rec_mode, early) is None
    assert app._pred_log_grade(rec_dd, early) is None
    g1m, g1d = app._pred_log_grade(rec_mode, c), app._pred_log_grade(rec_dd, c)
    assert g1m and g1d
    # 記録日より前（入口の終値を除く）と、採点の期間より後の価格を変えても結果は同じ
    d0 = pd.Timestamp("2026-12-14")
    end_mode = d0 + pd.Timedelta(days=app._PRED_LOG_HORIZON_DAYS)
    c2 = {}
    for k, v in c.items():
        v = v.copy()
        _after = v.index[v.index >= end_mode]
        _keep_mode = _after[0] if len(_after) else None
        _dd_window = v.index[v.index > d0][:app._DD_HORIZON]
        m = (v.index < d0) | ((v.index > _dd_window[-1]) & (v.index != _keep_mode))
        v[m] = v[m] * 3.0
        c2[k] = v
    g2m, g2d = app._pred_log_grade(rec_mode, c2), app._pred_log_grade(rec_dd, c2)
    for key in ("ret_pct", "bench_pct", "excess_pct"):
        assert g1m[key] == g2m[key]
    assert g1d["event"] == g2d["event"] and g1d["brier"] == g2d["brier"]


# ── ソースの静的チェック ─────────────────────────────────────

_CHECKED = [
    app.run_backtest, app.run_backtest_us, app._walk_forward_eval, app._locked_holdout_eval,
    app.compute_locked_holdout_report, app.compute_drawdown_risk_model, app._BucketRateModel,
    app._weighted_hist_score, app.compute_composite_sentiment, app.compute_4indicator_correlation,
    app.render_composite_sentiment, app._pred_log_grade, app._pred_log_new_records,
]
_SCRIPTS = ["precompute_reversal_stats.py", "ai_forecast_log.py", "precompute_mode_backtest.py",
            "precompute_marks_backtest.py"]
_LABEL_MARK = re.compile(r"#.*(ラベル|label)", re.IGNORECASE)


def _bad_lines(src: str) -> list:
    bad = []
    for ln in src.splitlines():
        code = ln.split("#", 1)[0]
        if 'method="nearest"' in code or "method='nearest'" in code:
            bad.append(("nearest", ln.strip()))
        if ".bfill(" in code or "backfill" in code:
            bad.append(("bfill", ln.strip()))
        if "center=True" in code:
            bad.append(("center=True", ln.strip()))
        # 先を見る書き方はラベル（答え）を作るときだけ。印のコメントを必須にする
        if (re.search(r"shift\(\s*-", code) or "[::-1].rolling" in code) and not _LABEL_MARK.search(ln):
            bad.append(("future shift without label mark", ln.strip()))
    return bad


@pytest.mark.parametrize("fn", _CHECKED, ids=lambda f: f.__name__)
def test_no_lookahead_patterns_in_app_functions(fn):
    src = inspect.getsource(getattr(fn, "__wrapped__", fn))
    assert _bad_lines(src) == []


@pytest.mark.parametrize("name", _SCRIPTS)
def test_no_lookahead_patterns_in_scripts(name):
    with open(os.path.join(os.path.dirname(__file__), "..", "scripts", name), encoding="utf-8") as f:
        assert _bad_lines(f.read()) == []
