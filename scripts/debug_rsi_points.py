"""RSI(14)の水準ごとに、その後どうなったかと、RSI売買の成績を調べる（公開データ・汎用ティッカー）。
合図は終値で判定し、翌営業日の終値で売買したとみなす（先読みを避ける）。"""
import numpy as np
import pandas as pd
import yfinance as yf

IDX = ["VOO", "QQQ", "SMH"]
STK = ["NVDA", "MU", "AVGO", "AMD", "APH", "VRT", "LITE", "AAPL", "MSFT", "GOOGL", "AMZN", "META", "TSM", "ORCL", "COHR", "CIEN", "ANET", "ETN",
       "AMAT", "LRCX", "KLAC", "QCOM", "INTC", "MRVL", "GLW"]
raw = yf.download(IDX + STK, start="2012-01-01", interval="1d", auto_adjust=True, progress=False)["Close"]


def rsi(c, n=14):
    d = c.diff()
    up = d.clip(lower=0).ewm(alpha=1 / n, adjust=False).mean()
    dn = (-d.clip(upper=0)).ewm(alpha=1 / n, adjust=False).mean()
    return 100 - 100 / (1 + up / dn.replace(0, np.nan))


def frame(t):
    c = raw[t].dropna()
    f = pd.DataFrame({"c": c, "r": rsi(c), "ma": c.rolling(200).mean()})
    e = c.shift(-1)
    f["f20"], f["f60"] = (c.shift(-21) / e - 1) * 100, (c.shift(-61) / e - 1) * 100
    return f.iloc[200:]


def enter(f, cond):
    keep, last = [], -99
    v = cond.to_numpy()
    for i in range(1, len(v)):
        if v[i] and not v[i - 1] and i - last > 20:
            keep.append(i)
            last = i
    return f.iloc[keep].dropna(subset=["f60"])


def line(name, d):
    if len(d) < 8:
        return f"{name:28s} n={len(d)} 少なすぎ"
    return f"{name:28s} n={len(d):5d} | 20日 {d.f20.median():+5.1f}% 勝率{(d.f20 > 0).mean() * 100:3.0f}% | 60日 {d.f60.median():+5.1f}% 勝率{(d.f60 > 0).mean() * 100:3.0f}%"


for label, group in (("指数ETF", IDX), ("個別株", STK)):
    fs = {t: frame(t) for t in group}
    print(f"\n== {label}")
    print(line("基準(全日)", pd.concat(fs.values()).dropna(subset=["f60"])))
    for name, cond in (("RSI<25に入った", lambda f: f.r < 25), ("RSI<30に入った", lambda f: f.r < 30), ("RSI<30・200日線の上", lambda f: (f.r < 30) & (f.c > f.ma)),
                       ("RSI<30・200日線の下", lambda f: (f.r < 30) & (f.c < f.ma)), ("RSI<40・200日線の上", lambda f: (f.r < 40) & (f.c > f.ma)),
                       ("RSI>70に入った", lambda f: f.r > 70), ("RSI>75に入った", lambda f: f.r > 75), ("RSI>80に入った", lambda f: f.r > 80),
                       ("RSI70超から70割れ", lambda f: (f.r < 70) & (f.r.shift(1) >= 70)), ("50割れ・200日線の下", lambda f: (f.r < 50) & (f.c < f.ma))):
        print(line(name, pd.concat([enter(f, cond(f)) for f in fs.values()])))

print("\n== RSI売買(30以下で買い・70以上で売り) と 持ち続け の年率と最大下落")
for t in IDX + ["NVDA", "MU", "AVGO", "AMD", "APH", "VRT", "LITE"]:
    f = frame(t)
    pos = pd.Series(np.nan, index=f.index)
    pos[f.r <= 30], pos[f.r >= 70] = 1.0, 0.0
    pos = pos.ffill().fillna(0).shift(2).fillna(0)
    ret = f.c.pct_change().fillna(0)
    out = []
    for r in (ret * pos, ret):
        eq = (1 + r).cumprod()
        out.append(f"年率{(eq.iloc[-1] ** (252 / len(eq)) - 1) * 100:+5.0f}% 最大下落{((eq / eq.cummax()) - 1).min() * 100:4.0f}%")
    print(f"{t:5s} RSI売買 {out[0]} (保有期間{pos.mean() * 100:.0f}%) | 持ち続け {out[1]}")

print("\n== 今のRSI")
for t in IDX + ["NVDA", "MU", "AVGO", "AMD", "APH", "VRT", "LITE", "AAPL", "MSFT", "GOOGL", "AMZN", "META", "TSM", "ORCL", "COHR", "ANET"]:
    f = frame(t)
    x = f.iloc[-1]
    print(f"{t:5s} {f.index[-1].date()} 終値{x.c:8.2f} RSI{x.r:5.1f} 200日線比{(x.c / x.ma - 1) * 100:+6.1f}% 1か月のRSI幅 {f.r.tail(21).min():.0f}〜{f.r.tail(21).max():.0f}")
