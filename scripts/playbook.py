#!/usr/bin/env python3
"""📓 実験のプレイブック（docs/playbook.md）に、実験・採点の結果を1件ずつ書き足す。

Morgan Stanley の AlphaLab の「実験のたびに効いたこと・効かなかったことを1つのファイルに書き足す」考え方を借りたもの。
各ジョブ（予測の記録の採点・マークス型の検証・反転サインの検証）が、実行の最後に append_entry() を呼ぶ。
同じ日・同じ出どころの記録は置き換える（再実行で重複しない）。保有銘柄・取引・金額は書かない。
"""
import os
import re
from datetime import datetime, timezone
from typing import Optional

PLAYBOOK = os.path.join(os.path.dirname(__file__), "..", "docs", "playbook.md")
_AUTO_HEADER = "## 自動の記録（新しいものが下）"


def _block(key: str, date: str, source: str, tried: str, result: str, baseline: str, takeaway: str) -> str:
    return (f"<!-- entry:{key} -->\n"
            f"### {date} {source}\n"
            f"- 試したこと: {tried}\n"
            f"- 結果: {result}\n"
            f"- 基準: {baseline}\n"
            f"- 学び: {takeaway}\n"
            f"<!-- /entry -->\n")


def append_entry(source: str, tried: str, result: str, baseline: str, takeaway: str,
                 date: Optional[str] = None, path: str = PLAYBOOK) -> None:
    date = date or datetime.now(timezone.utc).strftime("%Y-%m-%d")
    key = f"{date}|{source}"
    blk = _block(key, date, source, tried, result, baseline, takeaway)
    try:
        with open(path, encoding="utf-8") as f:
            text = f.read()
    except FileNotFoundError:
        text = "# 実験のプレイブック\n\n"
    pat = re.compile(r"<!-- entry:" + re.escape(key) + r" -->\n.*?<!-- /entry -->\n", re.S)
    if pat.search(text):
        text = pat.sub(lambda _m: blk, text, count=1)
    else:
        if _AUTO_HEADER not in text:
            text = text.rstrip("\n") + f"\n\n{_AUTO_HEADER}\n\n"
        text = text.rstrip("\n") + "\n\n" + blk
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
