"""株価の確認: 直近の終値と週ごとの騰落、高値からの位置（公開データ・汎用ティッカー）。"""
import yfinance as yf

for s in ("ANT", "QQQ", "SMH", "VOO", "NVDA", "MU", "VRT", "AVGO", "AMD", "APH", "LITE", "^VIX", "^TNX"):
    c = yf.download(s, period="1y", interval="1d", auto_adjust=False, progress=False)["Close"].squeeze().dropna()
    print(s, "直近10日:", ", ".join(f"{d.strftime('%m/%d')} {v:.1f}" for d, v in c.tail(10).items()))
    w = c.resample("W-FRI").last().pct_change().dropna().tail(6) * 100
    print("   週次:", ", ".join(f"{d.strftime('%m/%d')} {v:+.1f}%" for d, v in w.items()),
          f"| 1年高値 {c.max():.1f}（{c.idxmax().date()}） 高値から {(c.iloc[-1] / c.max() - 1) * 100:+.1f}%")
