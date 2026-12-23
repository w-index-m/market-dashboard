#!/usr/bin/env python3
"""
ニュースメモの「候補」を、公開RSSの見出しから集めて data/news_candidates.json に保存する。
・見出しとリンクだけを保存する（本文は取らない）。内容は確認していないので、アプリでは「未確認の候補」と表示する。
・確認して残したいものは、人（またはClaude）が data/news_memo.json に書き写す。
"""
import json
import os
import re
from datetime import datetime, timedelta, timezone

import feedparser

OUT = os.path.join(os.path.dirname(__file__), "..", "data", "news_candidates.json")
YAHOO = "https://feeds.finance.yahoo.com/rss/2.0/headline?s={}&region=US&lang=en-US"
FEEDS = [(f"Yahoo {s}", YAHOO.format(s)) for s in ("NVDA", "MU", "AVGO", "AMD", "LITE", "MRVL", "VRT", "ANT", "MSFT", "ORCL")] + [
    ("CNBC", "https://www.cnbc.com/id/100003114/device/rss/rss.html"),
    ("Bloomberg", "https://feeds.bloomberg.com/markets/news.rss"),
]
# 大きな出来事になりやすい語（株価の一般的な解説記事は拾わない）
KEYWORDS = re.compile(r"\b(earnings|guidance|forecast cut|downgrades?|upgrades? (its )?credit|credit rating|acqui\w+|merger|layoffs?|export (ban|controls?|curbs?|bill)|"
                      r"tariffs?|antitrust|investigation|probe|lawsuit|resigns?|steps down|capex|capital spending|rate (hike|cut)|Fed (raises|cuts|holds)|CPI|"
                      r"IPO|offering|bond sale|default|bankruptcy|plunges?|surges?|record (high|low))\b", re.I)
KEEP_DAYS, MAX_ITEMS = 10, 60


def pick(entries: list, source: str, now: datetime) -> list:
    """RSSの項目のうち、直近3日でキーワードに当たるものを返す（純粋関数）。"""
    out = []
    for e in entries:
        title, link, tm = str(e.get("title") or "").strip(), str(e.get("link") or ""), e.get("published_parsed")
        if not title or not link.startswith("http") or not tm or not KEYWORDS.search(title):
            continue
        when = datetime(*tm[:6], tzinfo=timezone.utc)
        if now - when <= timedelta(days=3):
            out.append({"date": when.strftime("%Y-%m-%d"), "title": title[:200], "url": link, "source": source})
    return out


def merge(old: list, new: list, now: datetime) -> list:
    """新しい順に、同じ見出し・URLを除き、古いものを捨てる（純粋関数）。"""
    seen, out = set(), []
    limit = (now - timedelta(days=KEEP_DAYS)).strftime("%Y-%m-%d")
    for it in sorted(new + old, key=lambda x: x.get("date", ""), reverse=True):
        key = re.sub(r"\W+", "", it.get("title", "").lower())[:80]
        if key in seen or it.get("url") in seen or it.get("date", "") < limit:
            continue
        seen.update((key, it.get("url")))
        out.append(it)
    return out[:MAX_ITEMS]


def main() -> None:
    now = datetime.now(timezone.utc)
    new, ok = [], 0
    for source, url in FEEDS:
        try:
            d = feedparser.parse(url, request_headers={"User-Agent": "market-dashboard-news"})
            ok += 1 if d.entries else 0
            new += pick(d.entries, source, now)
        except Exception as e:
            print(f"{source}: {type(e).__name__}")
    print(f"feeds ok {ok}/{len(FEEDS)} | candidates {len(new)}")
    if not ok:
        raise SystemExit("すべてのRSSが取得できませんでした")
    try:
        with open(OUT, encoding="utf-8") as f:
            old = json.load(f).get("items") or []
    except (OSError, ValueError):
        old = []
    items = merge(old, new, now)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump({"updated_at": now.strftime("%Y-%m-%dT%H:%M:%SZ"), "items": items}, f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
