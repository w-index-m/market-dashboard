// 2026-12-13 の作業記録スライド（日本語・英語）を作るスクリプト。
// 使い方（このフォルダの外で一度だけ npm install pptxgenjs。jszip は一緒に入る）:
//   node docs/slides/build_changelog.js ja docs/slides/changelog-2026-12-13.pptx
//   node docs/slides/build_changelog.js en docs/slides/changelog-2026-12-13.en.pptx
// 中身は docs/changelog-2026-12-13.md / .en.md と docs/github-actions.md / .en.md と同じです。
// 見た目は deck_style.js（syslog-analyzer の使い方スライドと同じ作法）。
const pptxgen = require("pptxgenjs");
const { makeStyle } = require("./deck_style.js");

const LANG = process.argv[2] === "en" ? "en" : "ja";
const OUT = process.argv[3] || (LANG === "en" ? "changelog-2026-12-13.en.pptx" : "changelog-2026-12-13.pptx");
const FONT = LANG === "en" ? "Calibri" : "メイリオ";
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

const pptx = new pptxgen();
pptx.title = T.title;
pptx.author = "w-index-m";
const { C, base, box, txt, arrow, card, circleNum, column, dots, table, save } = makeStyle(pptx, { font: FONT, footer: T.footer });
const ACC = [C.blue, C.teal, C.amber, C.red, C.slate];

// 1 表紙
{
  const s = base(null, { dark: true });
  txt(s, T.title, 0.7, 1.6, 7.0, 1.6, { fontSize: 44, bold: true, color: C.paper });
  txt(s, T.subtitle, 0.7, 3.3, 6.6, 1.0, { fontSize: 18, color: C.pale });
  txt(s, T.coverNote, 0.7, 4.6, 6.6, 0.9, { fontSize: 13, color: "8FB3B6" });
  // 右の絵: この日の4つの流れ
  T.flow.forEach(([n, h], i) => {
    const y = 1.2 + i * 1.3;
    box(s, 8.4, y, 4.2, 0.95, i === 2 ? C.amber : "D6E3E4");
    circleNum(s, n, 8.6, y + 0.27);
    txt(s, h, 9.2, y, 3.3, 0.95, { fontSize: 14, bold: true, color: C.deep, valign: "middle", fit: "shrink" });
    if (i < 3) arrow(s, 10.5, y + 0.98, 10.5, y + 1.27);
  });
}
// 2 流れ
{
  const s = base(T.s_flow);
  T.flow.forEach(([n, h, b, c], i) => {
    const y = 1.65 + i * 1.25, col = ACC[i];
    circleNum(s, n, 0.6, y + 0.27, 0.5);
    if (i < 3) s.addShape(pptx.ShapeType.line, { x: 0.85, y: y + 0.8, w: 0, h: 0.7, line: { color: C.amber, width: 3 } });
    box(s, 1.35, y, 11.35, 1.05, C.paper, C.line);
    s.addShape(pptx.ShapeType.rect, { x: 1.37, y: y + 0.02, w: 0.1, h: 1.01, fill: { color: col }, line: { color: col } });
    txt(s, h, 1.7, y, 4.4, 1.05, { fontSize: 18, bold: true, valign: "middle", fit: "shrink" });
    txt(s, b, 6.2, y, 4.6, 1.05, { fontSize: 14, color: C.sub, valign: "middle" });
    box(s, 10.95, y + 0.3, 1.55, 0.45, C.mist, C.line);
    txt(s, c, 10.95, y + 0.3, 1.55, 0.45, { fontSize: 12, bold: true, color: col, align: "center", valign: "middle", margin: 0, fontFace: c.length === 7 ? "Consolas" : undefined });
  });
}
// 3 README
{
  const s = base(T.s_readme);
  box(s, 0.6, 1.75, 2.6, 3.0, C.sky);
  txt(s, "README.md\nREADME.en.md", 0.6, 1.95, 2.6, 0.9, { fontSize: 15, bold: true, color: C.blue, align: "center" });
  arrow(s, 1.9, 2.95, 1.9, 3.45);
  box(s, 0.85, 3.55, 2.1, 0.95, C.deep);
  txt(s, ".pptx", 0.85, 3.55, 2.1, 0.95, { fontSize: 18, bold: true, color: C.paper, align: "center", valign: "middle" });
  dots(s, T.readme, 3.7, 1.75, 9.0, 1.0, { fs: 16 });
}
// 4 9件
table(base(T.s_fix), T.fixHead, T.fixes, { colW: [0.6, 5.75, 5.75], fontSize: LANG === "en" ? 13 : 12.5, rowH: 0.52, y: 1.6 });
// 5 残作業
{
  const s = base(T.s_todo);
  card(s, 0.6, 1.65, 12.1, 1.75, "", "", C.amber, { fill: C.sand, line: C.sand });
  txt(s, T.todoFound, 0.85, 1.85, 11.6, 1.4, { fontSize: 16, valign: "middle" });
  column(s, 0.6, 3.75, 12.1, 3.0, T.todoHead, C.red, { hh: 0.65, hs: 18 });
  T.todos.forEach((t, i) => {
    circleNum(s, i + 1, 0.9, 4.65 + i * 0.95);
    txt(s, t, 1.5, 4.55 + i * 0.95, 11.0, 0.65, { fontSize: 16, valign: "middle" });
  });
}
// 6 3機能
{
  const s = base(T.s_three);
  T.three.forEach(([h, b, w], i) => {
    const x = 0.6 + i * 4.1, col = ACC[i];
    card(s, x, 1.65, 3.9, 3.0, h, b, col, { hs: 19, bs: 17 });
    arrow(s, x + 1.95, 4.75, x + 1.95, 5.25);
    box(s, x, 5.35, 3.9, 0.8, C.mist, C.line);
    txt(s, w, x + 0.1, 5.35, 3.7, 0.8, { fontSize: 13, color: C.sub, align: "center", valign: "middle", fit: "shrink" });
  });
}
// 7 テスト期間
{
  const s = base(T.s_lock);
  column(s, 0.6, 1.6, 12.1, 5.15, "_LOCKED_TEST", C.blue, { hh: 0.6, hs: 16 });
  dots(s, T.lock, 0.9, 2.4, 11.6, 0.85, { fs: 16, dot: C.blue });
}
// 8 記録と2つのAI
{
  const s = base(T.s_log);
  [[T.logHead, T.log, C.amber], [T.twoHead, T.two, C.teal]].forEach(([h, items, col], i) => {
    const x = 0.6 + i * 6.15;
    column(s, x, 1.6, 5.95, 5.15, h, col, { hh: 0.7, hs: 18, hc: i === 0 ? C.ink : C.paper });
    dots(s, items, x + 0.3, 2.55, 5.45, 1.25, { fs: 15, dot: col });
  });
}
// 9 Actions の流れ
{
  const s = base(T.s_gha);
  T.ghaFlow.forEach(([h, b], i) => {
    const x = 0.6 + i * 3.1;
    card(s, x, 1.6, 2.75, 1.75, h, b, ACC[i], { hs: 16, bs: 13 });
    if (i < 3) arrow(s, x + 2.8, 2.5, x + 3.05, 2.5);
  });
  T.ghaStats.forEach(([n, l], i) => {
    const x = 0.6 + i * 3.1;
    box(s, x, 3.7, 2.75, 1.9, i === 0 ? C.deep : C.mist, i === 0 ? C.deep : C.line);
    txt(s, n, x, 3.8, 2.75, 1.0, { fontSize: 40, bold: true, color: i === 0 ? C.amber : ACC[i], align: "center", valign: "middle" });
    txt(s, l, x, 4.85, 2.75, 0.55, { fontSize: 15, bold: true, color: i === 0 ? C.paper : C.ink, align: "center" });
  });
  box(s, 0.6, 5.95, 12.1, 0.8, C.mist, C.line);
  txt(s, T.ghaNote, 0.8, 5.95, 11.7, 0.8, { fontSize: 13, color: C.sub, valign: "middle" });
}
// 10 主なジョブ
{
  const s = base(T.s_jobs);
  table(s, T.jobsHead, T.jobs, { colW: [2.6, 5.3, 4.2], fontSize: 12, rowH: 0.55, y: 1.5, plainFirst: false });
  box(s, 0.6, 6.4, 12.1, 0.5, C.mist, C.line);
  txt(s, T.jobsNote, 0.8, 6.4, 11.7, 0.5, { fontSize: 12.5, color: C.sub, valign: "middle" });
}
// 11 確認
{
  const s = base(T.s_check);
  [[T.checkHead, T.checks, C.teal], [T.noteHead, T.notes, C.amber]].forEach(([h, items, col], i) => {
    const x = 0.6 + i * 6.15;
    column(s, x, 1.6, 5.95, 5.15, h, col, { hh: 0.7, hs: 18, hc: i === 1 ? C.ink : C.paper });
    dots(s, items, x + 0.3, 2.55, 5.45, 1.25, { fs: 15, dot: col });
  });
}
save(OUT);
