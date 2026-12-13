"""📓 プレイブックへの書き足し（scripts/playbook.py）と、採点の要約（app._pred_log_playbook_summary）。"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts"))

import app  # noqa: E402
import playbook  # noqa: E402


def test_append_entry_adds_and_replaces_same_day(tmp_path):
    p = tmp_path / "playbook.md"
    p.write_text("# 実験のプレイブック\n\n## 自動の記録（新しいものが下）\n", encoding="utf-8")
    playbook.append_entry("A", "t1", "r1", "b1", "k1", date="2027-01-15", path=str(p))
    playbook.append_entry("B", "t2", "r2", "b2", "k2", date="2027-01-15", path=str(p))
    playbook.append_entry("A", "t1", "r1b", "b1", "k1b", date="2027-01-15", path=str(p))   # 再実行
    text = p.read_text(encoding="utf-8")
    assert text.count("### 2027-01-15 A") == 1 and "r1b" in text and "- 結果: r1\n" not in text
    assert text.index("### 2027-01-15 A") < text.index("### 2027-01-15 B")
    assert text.count("## 自動の記録") == 1


def test_append_entry_creates_header_when_missing(tmp_path):
    p = tmp_path / "pb.md"
    playbook.append_entry("A", "t", "r", "b", "k", date="2027-01-15", path=str(p))
    text = p.read_text(encoding="utf-8")
    assert "## 自動の記録" in text and "- 学び: k" in text


def test_pred_log_playbook_summary():
    recs = [{"kind": "mode", "source": "growth", "grade": {"excess_pct": 1.0}} for _ in range(8)]
    recs += [{"kind": "mode", "source": "marks", "grade": {"excess_pct": -0.5}} for _ in range(3)]
    recs += [{"kind": "dd", "source": "dd_vix", "grade": {"brier": 0.1, "brier_base": 0.12}}]
    recs += [{"kind": "mode", "source": "marks"}]   # 未採点は数えない
    s = app._pred_log_playbook_summary(recs, newly_graded=12)
    assert set(s) == {"tried", "result", "baseline", "takeaway"}
    assert "12件" in s["tried"] and "+1.00pt（8件）" in s["result"] and "-0.50pt（3件）" in s["result"]
    assert "1/1" in s["takeaway"]
    assert "8件未満" in app._pred_log_playbook_summary(recs[8:], newly_graded=1)["takeaway"]
