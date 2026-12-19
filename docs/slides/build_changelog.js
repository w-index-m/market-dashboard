// 2026-12-13 の作業記録スライド（日本語・英語）を作るスクリプト。
// 使い方（このフォルダの外で一度だけ npm install pptxgenjs）:
//   node docs/slides/build_changelog.js ja docs/slides/changelog-2026-12-13.pptx
//   node docs/slides/build_changelog.js en docs/slides/changelog-2026-12-13.en.pptx
// 中身は docs/changelog-2026-12-13.md / .en.md と docs/github-actions.md / .en.md と同じです。
const pptxgen = require("pptxgenjs");

const LANG = process.argv[2] === "en" ? "en" : "ja";
const OUT = process.argv[3] || (LANG === "en" ? "changelog-2026-12-13.en.pptx" : "changelog-2026-12-13.pptx");
const FONT = LANG === "en" ? "Calibri" : "メイリオ";
const HEX = { bg: "0F172A", card: "1E293B", line: "334155", text: "E2E8F0", muted: "94A3B8",
  cyan: "22D3EE", amber: "F59E0B", green: "34D399", pink: "F472B6", violet: "A78BFA" };
const ACC = [HEX.cyan, HEX.amber, HEX.green, HEX.pink, HEX.violet];

const T = {
  ja: {
    footer: "market-dashboard — 2026-12-13 の作業記録",
    title: "2026-12-13 の作業記録",
    subtitle: "market-dashboard（windex.streamlit.app）でGitHubに入れた変更",
    coverNote: "リポジトリ: w-index-m/market-dashboard ｜ すべてmainに反映済み（pushで自動デプロイ）",
    s_flow: "この日の流れ",
    flow: [["1", "READMEと概要スライド", "日英に分割して最新化", "c037971"],
           ["2", "点検と9件の修正", "データ障害でも最後まで表示・ログインを強化", "15b76da"],
           ["3", "大手ファンド流の3機能", "テスト期間の固定・予測の採点・2つのAIの比較", "今回"],
           ["4", "記録の整理", "作業記録とGitHub Actionsのまとめ（日英）", "今回"]],
    s_readme: "1. READMEの日英分割と概要スライド",
    readme: ["README.md（日本語）と README.en.md（英語）に分割", "機能・設計判断・データ源・自動ジョブ・設定名を最新化",
             "概要スライド market-dashboard-overview.pptx / .en.pptx を追加", "スライドは docs/slides/build_overview.js で作り直せる"],
    s_fix: "2. 点検で見つかった9件と修正",
    fixHead: ["#", "見つかったこと", "直したこと"],
    fixes: [["1", "夜間価格カードが空データで停止", "空データを確認してから計算"],
            ["2", "光通信と半導体の比較が空データで停止", "同上"],
            ["3", "1つの失敗で下のセクションが全部消える", "_safe_section で各セクションを保護"],
            ["4", "ipinfoのキーがブラウザに見える", "ブラウザに送らない"],
            ["5", "ログインの合言葉がURLに入る", "サーバー側のセッションに保存"],
            ["6", "ソルトなしのハッシュ、回数制限なし", "PBKDF2・5回失敗で15分ロック"],
            ["7", "非推奨の書き方（102か所）", "width=\"stretch\"・st.html へ"],
            ["8", "依存パッケージの版に上限なし", "メジャー版の上限を設定"],
            ["9", "確認用スクリプト約70本が散在", "scripts/debug/ へ移動"]],
    s_todo: "修正中に見つかったことと、残っている作業",
    todoFound: "新しいユーザー表を作るとき、公開リポジトリに書かれた既定のアカウントとパスワードを登録する処理があった → 削除済み",
    todoHead: "ご自身でやること",
    todos: ["既定のパスワードのままのアカウントがあれば、パスワードを変更する", "公開されていたipinfoのキー（IPINFO_TOKEN）を新しいものに取り替える"],
    s_three: "3. 大手ファンドのAI活用から3つ追加",
    three: [["🔒 テスト期間の固定", "見ない期間を最初から取り分け、最後に1回だけ試す", "📚 検証レポート"],
            ["📒 予測の記録と採点", "予測を毎回記録して採点し、切り替えを点数で決める", "🏁 予測の答え合わせ"],
            ["🔀 2つのAIの食い違い", "同じ質問を2つのAIに聞き、分かれた所だけを見る", "🤖 AI総合評価・🏁"]],
    s_lock: "🔒 最後のテスト期間（固定）",
    lock: ["2026-01-01以降を学習・調整に使わない期間として固定（_LOCKED_TEST）",
           "学習はそれより前だけ。取り分けた期間では1回採点するだけ",
           "翌日方向（米・日、固定ルールと機械学習）と20日下落リスクを3列で比較",
           "列: 学習期間 ／ 取り分けた期間 ／ 固定後（12-13以降）の新しいデータ",
           "使う指標が固定後に変わると注意を表示（期間を進めて固定し直す）"],
    s_log: "📒 予測の記録と 🔀 2つのAIの比較",
    logHead: "📒 予測の記録と採点", log: ["毎朝、9つの戦略モードの選定銘柄と下落リスクの確率を記録", "約4週間後にS&P500との差・ブライアースコアで採点",
           "後知恵バイアスのない成績。保有銘柄は記録しない"],
    twoHead: "🔀 2つのAIの食い違い", two: ["ボタンを押したときだけ2つのAIに同じ質問", "1か月の値動き・割高度・需給・総合で、分かれた項目だけ表示",
           "SECOND_OPINION_PROVIDERS で組み合わせを指定可。キーが1つなら2つ目を足すと使える"],
    s_gha: "4. GitHub Actions の使い方",
    ghaFlow: [["GitHub Actions", "時刻指定でスクリプトを実行"], ["data/*.json", "公開してよい結果をmainにコミット"],
              ["非公開Sheet", "保有に関わるデータ"], ["LINE / Slack", "通知（売買はしない）"]],
    ghaStats: [["24", "ワークフロー"], ["21", "時刻指定で自動実行"], ["1", "push時のCI"], ["2", "手動の確認用"]],
    ghaNote: "重い取得・計算はActionsで動き、アプリは結果を読むだけ（Yahooの制限を避けるため）。時刻はJST、平日は火〜土の朝",
    s_jobs: "主な自動ジョブ（JST）",
    jobsHead: ["いつ", "ワークフロー", "何をするか"],
    jobs: [["毎日 2:00", "precompute-sp600-candidates", "長期育成・日本株10倍株の候補"],
           ["火〜土 7:20〜7:50", "marks-valuation / rising-candidates / earnings-review / mode-backtest", "割安度・上昇銘柄・決算後・モード成績"],
           ["火〜土 7:30", "ai-forecast-log", "AIの予想と📒予測の記録・採点"],
           ["火〜土 6:30〜7:45", "holdings-alerts / adr-gap-alert / selloff-watch", "保有・ADR・急落の通知"],
           ["6時間ごと", "edgar-watch", "SEC EDGARの書類を監視"],
           ["毎日 0:00 / 8:00 / 8:30", "daily-asset-snapshot / daily-portfolio-line / health-monitor", "資産の記録・配信・ジョブの見張り"],
           ["週1回・月1回", "hyperscaler-finance ほか6本", "設備投資・住宅価格・CFTC・検証表"]],
    jobsNote: "全24本の一覧（スクリプト・書き出し先・Secretの名前）は docs/github-actions.md",
    s_check: "確認したことと注意",
    checks: ["構文チェック（py_compile）とRuff lint：CIと同じ版で通過", "データ取得できない環境でアプリを最後まで表示：エラーなし",
             "新しい計算は合成データで確認（テスト期間の分割・採点・回答の読み取り）"],
    notes: ["実データでの表示、2つのAIへの実際の問い合わせは未確認", "予測の採点は記録から約4週間後に始まる",
            "情報提供のみが目的で、投資助言ではありません"],
    checkHead: "確認したこと", noteHead: "注意",
  },
  en: {
    footer: "market-dashboard — work log for 2026-12-13",
    title: "Work log for 2026-12-13",
    subtitle: "Changes pushed to GitHub for market-dashboard (windex.streamlit.app)",
    coverNote: "Repo: w-index-m/market-dashboard | All merged to main (auto-deploys on push)",
    s_flow: "The day at a glance",
    flow: [["1", "README and overview slides", "Split into JP/EN and updated", "c037971"],
           ["2", "Review and nine fixes", "Renders through data outages; stronger login", "15b76da"],
           ["3", "Three fund-style features", "Locked test period, prediction scoring, two-AI check", "this change"],
           ["4", "Records", "Work log and GitHub Actions summary (JP/EN)", "this change"]],
    s_readme: "1. README split and overview slides",
    readme: ["Split into README.md (Japanese) and README.en.md (English)", "Updated features, design decisions, data sources, jobs and setting names",
             "Added overview slides market-dashboard-overview.pptx / .en.pptx", "Slides are rebuilt with docs/slides/build_overview.js"],
    s_fix: "2. Nine findings from the review, and fixes",
    fixHead: ["#", "Finding", "Fix"],
    fixes: [["1", "Night-price card stopped on empty data", "Check for empty data first"],
            ["2", "Optical vs semis stopped on empty data", "Same"],
            ["3", "One failure hid every section below", "_safe_section guards each section"],
            ["4", "ipinfo key visible in the browser", "No longer sent to the browser"],
            ["5", "Login token put in the URL", "Kept in the server session"],
            ["6", "Unsalted hashes, no attempt limit", "PBKDF2; 15-min lock after 5 fails"],
            ["7", "Deprecated calls (102 places)", "width=\"stretch\", st.html"],
            ["8", "No version caps on dependencies", "Major-version caps"],
            ["9", "~70 debug scripts scattered", "Moved to scripts/debug/"]],
    s_todo: "Found while fixing, and what is left",
    todoFound: "Creating a new users sheet seeded default accounts and passwords written in the public repo → removed",
    todoHead: "Still to do (owner)",
    todos: ["Change the password of any account still on a default password", "Replace the exposed ipinfo key (IPINFO_TOKEN)"],
    s_three: "3. Three ideas from how large funds use AI",
    three: [["🔒 Locked test period", "Hold out a period from the start; test on it once at the end", "📚 Validation report"],
            ["📒 Prediction log", "Record and score every prediction; switch by score", "🏁 Forecast scoreboard"],
            ["🔀 Two-AI disagreement", "Ask two AIs the same question; look only where they differ", "🤖 AI review, 🏁"]],
    s_lock: "🔒 Locked final test period",
    lock: ["Data from 2026-01-01 on is kept out of training and tuning (_LOCKED_TEST)",
           "Training uses only earlier data; the held-out period is scored once",
           "Next-day direction (US/JP, rule and ML) and 20-day drawdown risk, three columns",
           "Columns: training period / held-out period / new data after locking (from 12-13)",
           "A warning appears if the features change after locking (then re-lock later)"],
    s_log: "📒 Prediction log and 🔀 two-AI check",
    logHead: "📒 Prediction log and scoring", log: ["Each morning, logs the nine modes' picks and the drawdown-risk probability", "Scored ~4 weeks later vs the S&P 500 and by Brier score",
           "No hindsight bias. Holdings are never logged"],
    twoHead: "🔀 Two-AI disagreement", two: ["Asks two AIs the same question only on a button press", "1-month move, valuation, supply/demand, overall; shows only the differences",
           "SECOND_OPINION_PROVIDERS sets the pair; with one key, add a second to turn it on"],
    s_gha: "4. How GitHub Actions is used",
    ghaFlow: [["GitHub Actions", "Runs scripts on a schedule"], ["data/*.json", "Commits publishable results to main"],
              ["Private Sheet", "Holdings-related data"], ["LINE / Slack", "Alerts (never trades)"]],
    ghaStats: [["24", "workflows"], ["21", "run on a schedule"], ["1", "CI on push"], ["2", "manual debug"]],
    ghaNote: "Heavy fetching runs on Actions; the app only reads the results (avoids Yahoo throttling). JST; weekday jobs run Tue–Sat mornings",
    s_jobs: "Main scheduled jobs (JST)",
    jobsHead: ["When", "Workflow", "What it does"],
    jobs: [["daily 2:00", "precompute-sp600-candidates", "Growth and JP tenbagger candidates"],
           ["Tue–Sat 7:20–7:50", "marks-valuation / rising-candidates / earnings-review / mode-backtest", "Valuation, risers, post-earnings, mode results"],
           ["Tue–Sat 7:30", "ai-forecast-log", "AI forecasts and the 📒 prediction log"],
           ["Tue–Sat 6:30–7:45", "holdings-alerts / adr-gap-alert / selloff-watch", "Holdings, ADR and sell-off alerts"],
           ["every 6 hours", "edgar-watch", "Watches SEC EDGAR filings"],
           ["daily 0:00 / 8:00 / 8:30", "daily-asset-snapshot / daily-portfolio-line / health-monitor", "Asset record, digest, job monitor"],
           ["weekly, monthly", "hyperscaler-finance and 5 more", "Capex, housing, CFTC, validation tables"]],
    jobsNote: "Full list of 24 (scripts, outputs, secret names) in docs/github-actions.en.md",
    s_check: "What was checked, and caveats",
    checks: ["Syntax check (py_compile) and Ruff lint pass with CI's version", "Whole page renders with no data access: no errors",
             "New calculations tested on synthetic data (split, scoring, answer parsing)"],
    notes: ["Not yet checked with live data or real calls to two AIs", "Prediction scores start about four weeks after logging",
            "For information only; not investment advice"],
    checkHead: "Checked", noteHead: "Caveats",
  },
}[LANG];

const pres = new pptxgen();
pres.layout = "LAYOUT_16x9";
pres.title = T.title;
pres.author = "w-index-m";
pres.theme = { headFontFace: FONT, bodyFontFace: FONT };
pres.defineSlideMaster({
  title: "CONTENT", background: { color: HEX.bg },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.5, y: 0.3, w: 9, h: 0.7, fontSize: 26, bold: true, color: HEX.text, fontFace: FONT, valign: "middle", margin: 0 }, text: "" } },
    { text: { text: T.footer, options: { x: 0.5, y: 5.2, w: 7.5, h: 0.3, fontSize: 9, color: HEX.muted, fontFace: FONT, margin: 0 } } },
  ],
  slideNumber: { x: 9.0, y: 5.2, w: 0.5, h: 0.3, fontSize: 9, color: HEX.muted, fontFace: FONT, align: "right" },
});
const content = (title) => { const s = pres.addSlide({ masterName: "CONTENT" }); s.addText(title, { placeholder: "title" }); return s; };
const tb = (s, text, o) => s.addText(text, Object.assign({ isTextBox: true, fontFace: FONT, color: HEX.text, margin: 0, valign: "top", fit: "shrink" }, o));
const card = (s, x, y, w, h, col) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: HEX.card }, line: { color: col || HEX.line, width: 0.75 } });
const bullets = (s, items, o) => tb(s, items.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < items.length - 1 } })), Object.assign({ fontSize: 15, paraSpaceAfter: 8 }, o));
const table = (s, head, rows, colW, o) => s.addTable(
  [head.map((h) => ({ text: h, options: { bold: true, color: HEX.cyan, fill: { color: HEX.card } } }))].concat(rows.map((r) => r.map((c) => ({ text: c })))),
  Object.assign({ x: 0.5, y: 1.15, w: 9, colW, fontFace: FONT, fontSize: 11, color: HEX.text, border: { type: "solid", pt: 0.5, color: HEX.line }, fill: { color: HEX.bg }, margin: 0.05, valign: "middle" }, o));

// 1 表紙
{
  const s = pres.addSlide(); s.background = { color: HEX.bg };
  s.addShape(pres.shapes.RECTANGLE, { x: 0.7, y: 1.55, w: 0.12, h: 1.6, fill: { color: HEX.cyan }, line: { color: HEX.cyan } });
  tb(s, T.title, { x: 1.0, y: 1.5, w: 8.3, h: 0.9, fontSize: 38, bold: true });
  tb(s, T.subtitle, { x: 1.0, y: 2.45, w: 8.3, h: 0.6, fontSize: 18, color: HEX.cyan });
  tb(s, T.coverNote, { x: 1.0, y: 3.4, w: 8.3, h: 0.4, fontSize: 12, color: HEX.muted });
}
// 2 流れ
{
  const s = content(T.s_flow);
  T.flow.forEach(([n, h, b, c], i) => {
    const y = 1.2 + i * 0.95, col = ACC[i];
    card(s, 0.5, y, 9, 0.8, col);
    s.addShape(pres.shapes.OVAL, { x: 0.7, y: y + 0.15, w: 0.5, h: 0.5, fill: { color: HEX.bg }, line: { color: col, width: 1.5 } });
    tb(s, n, { x: 0.7, y: y + 0.15, w: 0.5, h: 0.5, fontSize: 16, bold: true, color: col, align: "center", valign: "middle" });
    tb(s, h, { x: 1.4, y: y + 0.1, w: 3.2, h: 0.6, fontSize: 15, bold: true, valign: "middle" });
    tb(s, b, { x: 4.6, y: y + 0.1, w: 3.4, h: 0.6, fontSize: 12, color: HEX.muted, valign: "middle" });
    tb(s, c, { x: 8.0, y: y + 0.1, w: 1.35, h: 0.6, fontSize: 11, color: col, align: "right", valign: "middle" });
  });
}
// 3 README
{ const s = content(T.s_readme); card(s, 0.5, 1.2, 9, 3.7); bullets(s, T.readme, { x: 0.8, y: 1.45, w: 8.4, h: 3.2, fontSize: 16 }); }
// 4 9件
{ const s = content(T.s_fix); table(s, T.fixHead, T.fixes, [0.4, 4.3, 4.3], { fontSize: LANG === "en" ? 11 : 10.5, rowH: 0.38 }); }
// 5 残作業
{
  const s = content(T.s_todo);
  card(s, 0.5, 1.2, 9, 1.2, HEX.amber);
  tb(s, T.todoFound, { x: 0.75, y: 1.35, w: 8.5, h: 0.9, fontSize: 14, valign: "middle" });
  card(s, 0.5, 2.65, 9, 2.25, HEX.pink);
  tb(s, T.todoHead, { x: 0.75, y: 2.8, w: 8.5, h: 0.4, fontSize: 16, bold: true, color: HEX.pink });
  bullets(s, T.todos, { x: 0.75, y: 3.3, w: 8.5, h: 1.45, fontSize: 15 });
}
// 6 3機能
{
  const s = content(T.s_three);
  T.three.forEach(([h, b, w], i) => {
    const x = 0.5 + i * 3.05, col = ACC[i];
    card(s, x, 1.25, 2.9, 3.6, col);
    tb(s, h, { x: x + 0.2, y: 1.45, w: 2.5, h: 0.6, fontSize: LANG === "en" ? 17 : 15, bold: true, color: col });
    tb(s, b, { x: x + 0.2, y: 2.2, w: 2.5, h: 1.6, fontSize: 14 });
    tb(s, w, { x: x + 0.2, y: 4.1, w: 2.5, h: 0.55, fontSize: 11, color: HEX.muted });
  });
}
// 7 テスト期間
{ const s = content(T.s_lock); card(s, 0.5, 1.2, 9, 3.7, HEX.cyan); bullets(s, T.lock, { x: 0.8, y: 1.45, w: 8.4, h: 3.2, fontSize: 15 }); }
// 8 記録と2つのAI
{
  const s = content(T.s_log);
  [[T.logHead, T.log, HEX.amber], [T.twoHead, T.two, HEX.green]].forEach(([h, items, col], i) => {
    const x = 0.5 + i * 4.6;
    card(s, x, 1.2, 4.4, 3.7, col);
    tb(s, h, { x: x + 0.25, y: 1.4, w: 3.9, h: 0.5, fontSize: 16, bold: true, color: col });
    bullets(s, items, { x: x + 0.25, y: 2.0, w: 3.9, h: 2.7, fontSize: 13.5 });
  });
}
// 9 Actions の流れ
{
  const s = content(T.s_gha);
  T.ghaFlow.forEach(([h, b], i) => {
    const x = 0.5 + i * 2.3, col = ACC[i];
    card(s, x, 1.2, 2.1, 1.3, col);
    tb(s, h, { x: x + 0.12, y: 1.3, w: 1.86, h: 0.45, fontSize: 14, bold: true, color: col, align: "center" });
    tb(s, b, { x: x + 0.12, y: 1.8, w: 1.86, h: 0.6, fontSize: 11, align: "center" });
    if (i < 3) s.addShape(pres.shapes.RIGHT_TRIANGLE, { x: x + 2.12, y: 1.75, w: 0.15, h: 0.2, rotate: 90, fill: { color: HEX.muted }, line: { color: HEX.muted } });
  });
  T.ghaStats.forEach(([n, l], i) => {
    const x = 0.5 + i * 2.3;
    tb(s, n, { x, y: 2.85, w: 2.1, h: 0.8, fontSize: 36, bold: true, color: ACC[i], align: "center" });
    tb(s, l, { x, y: 3.65, w: 2.1, h: 0.4, fontSize: 12, color: HEX.muted, align: "center" });
  });
  tb(s, T.ghaNote, { x: 0.5, y: 4.35, w: 9, h: 0.6, fontSize: 12, color: HEX.muted });
}
// 10 主なジョブ
{
  const s = content(T.s_jobs);
  table(s, T.jobsHead, T.jobs, [1.9, 3.9, 3.2], { fontSize: 10, rowH: 0.42 });
  tb(s, T.jobsNote, { x: 0.5, y: 4.75, w: 9, h: 0.35, fontSize: 11, color: HEX.muted });
}
// 11 確認
{
  const s = content(T.s_check);
  [[T.checkHead, T.checks, HEX.green], [T.noteHead, T.notes, HEX.amber]].forEach(([h, items, col], i) => {
    const x = 0.5 + i * 4.6;
    card(s, x, 1.2, 4.4, 3.7, col);
    tb(s, h, { x: x + 0.25, y: 1.4, w: 3.9, h: 0.5, fontSize: 16, bold: true, color: col });
    bullets(s, items, { x: x + 0.25, y: 2.0, w: 3.9, h: 2.7, fontSize: 13.5 });
  });
}
pres.writeFile({ fileName: OUT }).then((f) => console.log("wrote " + f));
