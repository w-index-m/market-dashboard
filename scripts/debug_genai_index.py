"""光通信・半導体・生成AIバスケットの騰落を、app.pyと同じ計算で確かめる（公開データ）。"""
import re

import pandas as pd
import yfinance as yf

src = open("app.py", encoding="utf-8").read()
ns = {"pd": pd}
a = src.index("def _basket_with_newcomers")
exec(src[a:src.index("@st.cache_data", a)], ns)
f = ns["_basket_with_newcomers"]


def names(var):
    b = src.index(f"\n{var}: list")
    return re.findall(r'\(\"([^\"]+)\",', src[b:src.index("\n]", b)])


G = {"光通信": names("_OPTICAL_BASKET"), "半導体(個別)": [x for x in names("_SEMI_BASKET") if x not in ("SMH", "SOXX")], "生成AI": names("_GENAI_BASKET")}
ref = names("_GENAI_REF") + ["SMH"]
c = yf.download(sum(G.values(), []) + ref, period="1y", auto_adjust=True, progress=False)["Close"].dropna(axis=1, how="all").ffill()
d0 = c["ANT"].first_valid_index()
print("最終日", c.index[-1].date(), "ANT開始", d0.date(), "取得できない銘柄", [x for x in sum(G.values(), []) + ref if x not in c.columns])
for label, start in (("1年", c.index[0]), ("6か月", c.index[-126]), ("3か月", c.index[-63]), ("ANT上場後", d0), ("1か月", c.index[-21])):
    w = c.loc[start:]
    print(label, " | ".join(f"{k} {f(w, v).iloc[-1] - 100:+.1f}%" for k, v in G.items()), "| SMH", f"{(w.SMH.iloc[-1] / w.SMH.dropna().iloc[0] - 1) * 100:+.1f}%")
for x in G["生成AI"] + ref:
    if x in c.columns:
        s, t = c[x].dropna(), c[x].loc[d0:].dropna()
        print(x, f"1年(上場後) {(s.iloc[-1] / s.iloc[0] - 1) * 100:+.1f}% | ANT上場後 {(t.iloc[-1] / t.iloc[0] - 1) * 100:+.1f}%")
