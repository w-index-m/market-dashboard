#!/usr/bin/env python3
"""
画面の動作確認: アプリを実際に起動し、すべてのページをブラウザで開いて、エラーが出ないかを確かめる。
失敗の条件: ページが読み込めない／Streamlitの例外表示がある／「このセクションの表示中にエラー」が出る／サーバーが落ちる。
外部データが取れずに出る注意表示は失敗にしない。各ページの画像は smoke-shots/ に保存する。
使い方: pip install -r requirements.txt playwright && playwright install chromium && python tests/smoke_ui.py
"""
import os
import subprocess
import sys
import time
import urllib.request

from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
PORT = int(os.environ.get("SMOKE_PORT", "8599"))
BASE = f"http://127.0.0.1:{PORT}"
PAGES = ["", "?tab=ai", "?tab=pred", "?tab=fear", "?tab=tools", "?tab=news", "?page=trading"]
SHOTS = os.path.join(ROOT, "smoke-shots")
ERROR_TEXT = "このセクションの表示中にエラー"
PAGE_TIMEOUT = int(os.environ.get("SMOKE_PAGE_TIMEOUT", "420"))


def wait_done(page) -> bool:
    """アプリの実行が終わる（右上の実行中表示が消えた状態が5秒続く）まで待つ。"""
    end, quiet = time.time() + PAGE_TIMEOUT, 0
    while time.time() < end:
        busy = page.locator('[data-testid="stStatusWidget"]').count() or page.locator('[data-testid="stSpinner"]').count()
        ready = page.locator('[data-testid="stMarkdownContainer"]').count()
        quiet = 0 if (busy or not ready) else quiet + 1
        if quiet >= 5:
            return True
        time.sleep(1)
    return False


def main() -> int:
    os.makedirs(SHOTS, exist_ok=True)
    log_path = os.path.join(SHOTS, "server.log")
    with open(log_path, "w") as log:
        server = subprocess.Popen([sys.executable, "-m", "streamlit", "run", "app.py", "--server.headless", "true", "--server.port", str(PORT),
                                   "--browser.gatherUsageStats", "false"], cwd=ROOT, stdout=log, stderr=subprocess.STDOUT)
    failures = []
    try:
        for _ in range(90):
            try:
                urllib.request.urlopen(f"{BASE}/_stcore/health", timeout=2)
                break
            except Exception:
                time.sleep(1)
        else:
            print("サーバーが起動しませんでした")
            return 1
        with sync_playwright() as p:
            exe = os.environ.get("SMOKE_CHROMIUM")
            browser = p.chromium.launch(**({"executable_path": exe} if exe else {}))
            for q in PAGES:
                name = q.strip("?").replace("=", "-") or "home"
                page = browser.new_page(viewport={"width": 1400, "height": 1000})
                started = time.time()
                try:
                    page.goto(f"{BASE}/{q}", wait_until="domcontentloaded", timeout=60000)
                    done = wait_done(page)
                    exceptions = page.locator('[data-testid="stException"]').all_inner_texts()
                    section_errors = [x for x in page.locator('[data-testid="stAlertContainer"]').all_inner_texts() if ERROR_TEXT in x]
                    for x in exceptions:
                        failures.append(f"{name}: 例外表示 {x[:300]}")
                    for x in section_errors:
                        failures.append(f"{name}: {x[:300]}")
                    if not done:
                        failures.append(f"{name}: {PAGE_TIMEOUT}秒で読み込みが終わりません")
                    page.screenshot(path=os.path.join(SHOTS, f"{name}.png"), full_page=True)
                    print(f"{name:14s} {time.time() - started:5.0f}秒  例外{len(exceptions)} セクションエラー{len(section_errors)}")
                except Exception as e:
                    failures.append(f"{name}: {type(e).__name__} {str(e)[:200]}")
                page.close()
            browser.close()
    finally:
        server.terminate()
        try:
            server.wait(timeout=20)
        except subprocess.TimeoutExpired:
            server.kill()
    if failures:
        print("\n失敗:\n- " + "\n- ".join(failures))
        with open(log_path, errors="replace") as f:
            tb = f.read()
        i = tb.find("Traceback")
        if i >= 0:
            print("\n--- server log ---\n" + tb[i:i + 3000])
        return 1
    print("すべてのページでエラーはありませんでした")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
