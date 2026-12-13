"""ログインの診断: usersシートに接続できるか、adminの行があるか、既定のパスワードと一致するかを、真偽だけ出力する（ハッシュ・パスワード・他のユーザー名は出さない）。"""
import hashlib
import json
import os

import gspread
from google.oauth2.service_account import Credentials

sa = json.loads(os.environ.get("GOOGLE_SERVICE_ACCOUNT_JSON", "{}") or "{}")
print("secrets: sheet_id", bool(os.environ.get("GOOGLE_SHEETS_ID")), "| service_account", bool(sa))
try:
    creds = Credentials.from_service_account_info(sa, scopes=["https://spreadsheets.google.com/feeds", "https://www.googleapis.com/auth/drive"])
    sp = gspread.authorize(creds).open_by_key(os.environ["GOOGLE_SHEETS_ID"])
    ws = sp.worksheet("users")
    rows = ws.get_all_records()
    print("users sheet ok | rows:", len(rows), "| header:", ws.row_values(1))
    adm = [r for r in rows if r.get("username") == "admin"]
    print("admin rows:", len(adm))
    for r in adm:
        h = str(r.get("password_hash", ""))
        print("  hash_len", len(h), "| = sha256('admin')", h == hashlib.sha256(b"admin").hexdigest(),
              "| = sha256('admin123')", h == hashlib.sha256(b"admin123").hexdigest(),
              "| has_email", bool(r.get("email")), "| email_verified", bool(r.get("email_verified")))
    print("usernames with whitespace issues:", sum(1 for r in rows if str(r.get("username", "")) != str(r.get("username", "")).strip()))
except Exception as e:
    print("ERROR", type(e).__name__, str(e)[:200])
