"""AI関連の代表銘柄と指数の、直近の値動き（公開データ・汎用ティッカー）。"""
import yfinance as yf

SYMS = ["AAPL", "AMD", "AMZN", "ANET", "ANT", "APH", "AVGO", "CIEN", "COHR", "ETN", "GOOGL", "LITE", "META", "MRVL", "MSFT", "MU", "NVDA",
        "ORCL", "TSM", "VRT", "VOO", "QQQ", "SMH", "^VIX", "^TNX", "JPY=X"]
for s in SYMS:
    try:
        c = yf.download(s, period="1y", interval="1d", auto_adjust=False, progress=False)["Close"].squeeze().dropna()
        base = c[c.index < "2026-12-01"]
        print(f"{s:6s} {c.index[-1].strftime('%m/%d')} {c.iloc[-1]:9.2f} | 1日 {(c.iloc[-1] / c.iloc[-2] - 1) * 100:+5.1f}% | 5日 {(c.iloc[-1] / c.iloc[-6] - 1) * 100:+5.1f}%"
              f" | 12月 {(c.iloc[-1] / base.iloc[-1] - 1) * 100:+6.1f}% | 高値比 {(c.iloc[-1] / c.max() - 1) * 100:+6.1f}% | 50日線比 {(c.iloc[-1] / c.tail(50).mean() - 1) * 100:+6.1f}%")
    except Exception as e:
        print(s, "ERR", type(e).__name__)
