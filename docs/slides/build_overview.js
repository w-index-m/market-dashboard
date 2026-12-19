// market-dashboard の概要スライド（日本語・英語）を作るスクリプト。
// 使い方:
//   npm install pptxgenjs react react-dom react-icons sharp   （このフォルダの外で一度だけ。jszip は pptxgenjs と一緒に入る）
//   node docs/slides/build_overview.js ja docs/slides/market-dashboard-overview.pptx
//   node docs/slides/build_overview.js en docs/slides/market-dashboard-overview.en.pptx
// 中身はREADME.md / README.en.md と同じ時点（2026-12）の実装内容です。
// 見た目は deck_style.js（syslog-analyzer の使い方スライドと同じ作法）。表紙の画面の絵はイメージです。
const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const { makeStyle } = require("./deck_style.js");

const LANG = process.argv[2] === "en" ? "en" : "ja";
const OUT = process.argv[3] || (LANG === "en" ? "market-dashboard-overview.en.pptx" : "market-dashboard-overview.pptx");
const FONT = LANG === "en" ? "Calibri" : "メイリオ";

async function icon(name, color) {
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(fa[name], { color: "#" + color, size: "256" }));
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}

// ───────────── 文言（日英） ─────────────
const T = {
  ja: {
    footer: "Market Dashboard — 実装内容の概要（2026年12月時点）",
    title: "Market Dashboard",
    subtitle: "AI Sentiment Index — 日米の株式市場を1画面で見るダッシュボード",
    titleNote: "公開URL: windex.streamlit.app ｜ リポジトリ: w-index-m/market-dashboard ｜ 2026年12月時点の実装",
    s_overview: "ひと目でわかる規模",
    stats: [
      ["45,000", "app.py 1ファイルの行数（約）"],
      ["7", "順番に切り替えて呼ぶAI（最大）"],
      ["24", "GitHub Actionsの自動ジョブ"],
      ["1,330", "上昇銘柄スクリーナーの対象銘柄（約）"],
    ],
    overviewNote: "マクロ・センチメント・個別株分析・AIによる銘柄提案・取引記録の管理までを1つのStreamlitアプリにまとめています。",
    s_pages: "2つのページ",
    pages: [
      ["マーケット概況（トップ）", "FaChartLine", ["指数・為替・金利のウォッチリスト", "Fear & Greed と AI Sentiment Index", "マクロ指標・弱気相場リスク・経済カレンダー", "光通信・AIインフラ株と急落の見張り", "予測モデル・検証・クオンツ・ラボ"]],
      ["トレーディング専用ページ", "FaBriefcase", ["/?page=trading・ログイン制", "🤖 AI分析・シグナル", "✏️ 取引記録入力", "💰 損益・ポートフォリオ", "💴 配当サマリ"]],
    ],
    s_market: "マーケット概況でわかること",
    market: [
      ["FaGlobeAsia", "ウォッチリスト", "日経・ダウ・S&P500・SOX・VIX・為替・金利をスパークライン付きで一覧"],
      ["FaSmile", "センチメント", "Fear & Greed（日米）、AI Sentiment Index とその内訳・推移"],
      ["FaUniversity", "マクロ指標", "Shiller CAPE・景気先行指数・FOMCの織り込み確率・金利とインフレ"],
      ["FaExclamationTriangle", "弱気相場リスク", "過去の暴落局面とのパターン照合、金利上昇スピード"],
      ["FaCalendarAlt", "経済カレンダー", "日米の指標発表日と実績値を自動で突き合わせ"],
      ["FaSyncAlt", "資金の流れ", "セクターローテーション、先物・オプション、CFTCポジション"],
    ],
    s_optical: "光通信・AIインフラ株と急落の見張り",
    optical: [
      ["FaNewspaper", "今日の背景", "大きく動いた日だけAIが要約。手動のニュースメモも表示"],
      ["FaExchangeAlt", "買収スプレッド", "発表済み案件の理論価値・スプレッド・年率換算"],
      ["FaServer", "AI投資の資金繰り", "大手6社の営業CF・設備投資・FCF"],
      ["FaMoon", "日本株の夜間価格", "ADRの円換算と日経先物の夜間の動き"],
      ["FaSearch", "急落の広がり", "光通信・AIインフラ・半導体・メモリのグループ別騰落"],
      ["FaCompass", "反転チェックリスト", "RSI・ボリンジャー・VIX・金利。検証表は月1回再計算"],
    ],
    s_research: "予測・検証・リサーチ",
    research: [
      ["FaChartArea", "方向性予測", "日経平均・米国株のスコアと、20営業日の下落リスク"],
      ["FaClipboardCheck", "検証と答え合わせ", "予測モデルの検証レポート、AIの予想の採点、決算後レビュー"],
      ["FaUsers", "AIの合意度", "同じ問いを複数のAIに投げ、強気・弱気が揃うかを表示"],
      ["FaFlask", "クオンツ・ラボ", "VaR・GARCH・モンテカルロ・ペアトレード・効率的フロンティア"],
      ["FaRoute", "日米リードラグ", "米国の業種リターンから日本の翌日を予測（正則化PCA）"],
      ["FaLandmark", "リサーチ・議員取引", "AIが注目セクターをレポート、米議員の株取引の監視"],
    ],
    s_jp: "日本株の分析ツール",
    jp: [
      ["FaRocket", "モメンタム", "ランキングとシャープレシオTOP10（日経225）"],
      ["FaGavel", "AI開示評価", "TDnet適時開示を全銘柄まとめて1回のAI呼び出しで採点"],
      ["FaBalanceScale", "ファクター分析", "SMB・HML・CAPMの価値創造・ROIC-WACC"],
      ["FaChartBar", "需給", "信用残（J-Quants→irbankに自動切替）、出来高急増・VWAP乖離"],
    ],
    jpNote: "米国株は機関投資家の保有とインサイダー取引（Finnhub優先、yfinanceは予備）",
    s_modes: "9つの投資戦略モード",
    modes: [
      ["🌱 長期育成", "S&P600の小型株"], ["⚡ モメンタム", "上昇トレンド継続"], ["✨ AIミックス", "AIの3層から選定"],
      ["💡 光銘柄ミックス", "光通信テーマ"], ["🏦 高配当ディフェンシブ", "配当と下落耐性"], ["🪨 チャート形状", "滑らかな右肩上がり"],
      ["💎 マークス", "価格と価値を最重視"], ["🚀 日本株10倍株候補", "東証スタンダード小型株"], ["🌐 分散成長ETF", "VT・VTI・VUG・VIG"],
    ],
    modesNote: "各モードの1年・3年リターン・最大下落・シャープレシオをActionsが毎日計算して比較表に表示",
    s_agents: "AIマルチエージェントの流れ",
    agents: [
      ["候補選定", "AIを使わず価格の勢いで採点"],
      ["Agent A", "マクロ環境を分析"],
      ["Agent B", "銘柄ごとに並列で分析"],
      ["検証", "実データと矛盾する根拠を除外"],
      ["Agent C", "配分・エントリー・損切りを決定"],
    ],
    agentsNote: "配分の比率はAIではなく平均分散最適化（scipy）で計算。予想PERなどの数字はコードで計算してAIに渡し、AIには数字を作らせない。材料に無い数字は警告を表示。",
    s_pf: "取引記録とポートフォリオ",
    pf: [
      ["FaEdit", "取引記録", "入力・編集・削除。非公開のGoogle Sheetsに保存"],
      ["FaYenSign", "損益と配分", "日米混在でも円換算、前日比〜前年比"],
      ["FaCoins", "配当サマリ", "月別実績・予想配当・増配予想・高配当レコメンド"],
      ["FaShieldAlt", "リスク", "過去の暴落の当てはめ、β、将来シミュレーション"],
      ["FaBullseye", "目標・税金", "到達確率と必要な積立額、手取りの目安"],
      ["FaBell", "通知", "急落・損切りライン・VIXをLINE/Slackへ。売買はしない"],
    ],
    s_arch: "しくみ",
    arch: [
      ["GitHub Actions", "重い取得・計算・通知を定時実行"],
      ["data/*.json", "公開してよい計算結果をコミット"],
      ["Google Sheets", "保有に紐づくデータは非公開で保存"],
      ["Streamlit Cloud", "mainへのpushで自動デプロイ。結果を読むだけ"],
    ],
    archNote: "app.py は fetch_*/compute_*（キャッシュつき取得）→ render_*（描画）→ main() の3層。遅いAPIは並列で先読み。",
    s_data: "データ源とAIの切り替え",
    dataHead: ["データ", "主な取得元", "使えない時"],
    dataRows: [
      ["日本株の株価", "Tiingo", "みんかぶ → yfinance"],
      ["米国株・指数・為替", "yfinance", "（Actionsで事前計算）"],
      ["経済指標", "FMP", "BLS・FRED（CSV）"],
      ["日本株の信用残", "J-Quants v2（有料）", "irbank.net"],
      ["インサイダー取引", "Finnhub", "yfinance"],
      ["AIコメント", "（任意）Ollama → Gemini", "Groq → DeepSeek → NVIDIA → OpenRouter → Mistral"],
    ],
    s_jobs: "自動ジョブと通知",
    jobs: [
      ["毎朝の事前計算", "スクリーナー・モード比較・マークス・決算後レビュー・AI予想の記録"],
      ["見張りと通知", "急落の記録、ADRの乖離、SEC EDGARの書類、保有銘柄のアラート"],
      ["日次の記録と配信", "資産クラス別の評価額、市況と保有のLINE/Slack配信"],
      ["健全性の監視", "Actionsの失敗とデータの古さを確認し、問題がある時だけ通知"],
    ],
    jobsNote: "push・PRのたびに構文チェックとRuff lintが走る（ci.yml）",
    s_limits: "既知の限界と守っていること",
    limits: [
      "翌日の方向予測は「毎日上昇と答える」基準に勝てていない",
      "一部のバックテストは今日の上位銘柄を過去に当てはめるため後知恵を含む",
      "yfinanceは1日遅れや決算書とのずれがある",
      "ニュースメモ・電力地図・買収案件は手作業で更新",
    ],
    rules: [
      "保有銘柄・取引記録・金額はリポジトリやログに出さない",
      "APIキーは secrets.toml / GitHub Secrets だけに置く",
      "AIの出力は材料に無い数字がないか自動で確認",
      "通知のみで、売買は一切しない",
    ],
    limitsHead: "限界", rulesHead: "守っていること",
    s_end: "使い始めるには",
    endCode: "pip install -r requirements.txt\nstreamlit run app.py",
    endLines: ["キーは .streamlit/secrets.toml に設定（設定名はREADMEに一覧）", "キーが無い機能は表示されないか、次のデータ源・AIに切り替わる", "詳しくは README.md / README.en.md"],
    disclaimer: "表示される情報・AIのコメントは参考情報で、投資の助言ではありません。",
  },
  en: {
    footer: "Market Dashboard — what's implemented (as of Dec 2026)",
    title: "Market Dashboard",
    subtitle: "AI Sentiment Index — Japanese and US markets on one screen",
    titleNote: "Live: windex.streamlit.app | Repo: w-index-m/market-dashboard | Implementation as of December 2026",
    s_overview: "At a glance",
    stats: [
      ["~45,000", "lines in a single app.py"],
      ["Up to 7", "AI providers with fallback"],
      ["24", "GitHub Actions workflows"],
      ["~1,330", "stocks in the rising screener"],
    ],
    overviewNote: "Macro, sentiment, single-stock analysis, AI stock picks and trade-record management in one Streamlit app.",
    s_pages: "Two pages",
    pages: [
      ["Market overview (top)", "FaChartLine", ["Indices, FX and yields watchlist", "Fear & Greed and AI Sentiment Index", "Macro, bear-market risk, eco calendar", "Optical / AI-infra stocks, sell-off watch", "Forecasts, validation, Quant Lab"]],
      ["Trading (/?page=trading)", "FaBriefcase", ["Login required, four tabs", "🤖 AI Analysis & Signals", "✏️ Trade Entry", "💰 P&L & Portfolio", "💴 Dividend Summary"]],
    ],
    s_market: "Market overview",
    market: [
      ["FaGlobeAsia", "Watchlist", "Nikkei, Dow, S&P 500, SOX, VIX, FX and yields with sparklines"],
      ["FaSmile", "Sentiment", "Fear & Greed (US/JP), AI Sentiment Index with breakdown and history"],
      ["FaUniversity", "Macro", "Shiller CAPE, leading indicators, FOMC odds, rates and inflation"],
      ["FaExclamationTriangle", "Bear-market risk", "Pattern match against past crashes, speed of rate rises"],
      ["FaCalendarAlt", "Economic calendar", "US/JP release dates matched with actual figures"],
      ["FaSyncAlt", "Money flows", "Sector rotation, futures and options, CFTC positioning"],
    ],
    s_optical: "Optical / AI-infra stocks and sell-off watch",
    optical: [
      ["FaNewspaper", "Today's background", "AI summary only on big-move days, plus a hand-kept news memo"],
      ["FaExchangeAlt", "Merger spread", "Implied value, spread and annualized return of announced deals"],
      ["FaServer", "AI capex funding", "Operating cash flow, capex and FCF of six hyperscalers"],
      ["FaMoon", "JP overnight prices", "ADRs converted to yen and overnight Nikkei futures"],
      ["FaSearch", "Sell-off breadth", "Moves by group: optical, AI infra, semis, memory"],
      ["FaCompass", "Reversal checklist", "RSI, Bollinger, VIX, rates; validated monthly"],
    ],
    s_research: "Forecasts, validation and research",
    research: [
      ["FaChartArea", "Direction scores", "Nikkei and US scores, plus 20-day drawdown risk"],
      ["FaClipboardCheck", "Validation", "Model validation report, AI forecast scoring, post-earnings review"],
      ["FaUsers", "AI consensus", "Asks several AIs the same question; shows agreement or split"],
      ["FaFlask", "Quant Lab", "VaR, GARCH, Monte Carlo, pairs trading, efficient frontier"],
      ["FaRoute", "US→JP lead-lag", "Predicts next-day JP sector returns (regularized PCA)"],
      ["FaLandmark", "Research AI, Congress", "Sector research report and US Congress trade tracker"],
    ],
    s_jp: "Japan-equity tools",
    jp: [
      ["FaRocket", "Momentum", "Ranking and top-10 Sharpe ratios (Nikkei 225)"],
      ["FaGavel", "AI disclosure scoring", "Scores all TDnet filings in one AI call"],
      ["FaBalanceScale", "Factor analysis", "SMB, HML, CAPM value creation, ROIC-WACC"],
      ["FaChartBar", "Supply / demand", "Margin balance (J-Quants, falls back to irbank), volume spikes"],
    ],
    jpNote: "US stocks: institutional holders and insider trades (Finnhub first, yfinance as backup)",
    s_modes: "Nine strategy modes",
    modes: [
      ["🌱 Growth", "S&P 600 small caps"], ["⚡ Momentum", "Ongoing uptrends"], ["✨ AI Mix", "Three AI layers"],
      ["💡 Optical Mix", "Optical theme"], ["🏦 High-Dividend", "Dividends, low drawdown"], ["🪨 Chart Shape", "Smooth uptrend only"],
      ["💎 Marks", "Price vs value first"], ["🚀 JP Tenbagger", "TSE Standard small caps"], ["🌐 ETF Core", "VT, VTI, VUG, VIG"],
    ],
    modesNote: "1-/3-year return, max drawdown and Sharpe ratio for each mode are computed daily by Actions",
    s_agents: "The AI multi-agent pipeline",
    agents: [
      ["Screening", "Momentum scoring, no AI"],
      ["Agent A", "Macro analysis"],
      ["Agent B", "Per-stock analysis in parallel"],
      ["Check", "Drops reasons that contradict data"],
      ["Agent C", "Weights, entry and stop-loss"],
    ],
    agentsNote: "Weights come from mean-variance optimization (scipy), not the AI. Figures such as forward PER are computed in code and passed in; the AI never invents numbers, and unsupported figures are flagged.",
    s_pf: "Trade records and portfolio",
    pf: [
      ["FaEdit", "Trade records", "Add, edit, delete; stored in a private Google Sheet"],
      ["FaYenSign", "P&L and allocation", "US/JP converted to yen; day to year comparisons"],
      ["FaCoins", "Dividends", "Monthly actuals, forecasts, growth, high-yield picks"],
      ["FaShieldAlt", "Risk", "Past crashes applied, beta, forward simulation"],
      ["FaBullseye", "Goals and tax", "Probability of reaching a goal, take-home estimates"],
      ["FaBell", "Alerts", "Drops, stop-loss lines, VIX to LINE/Slack; never trades"],
    ],
    s_arch: "How it works",
    arch: [
      ["GitHub Actions", "Runs heavy fetches, calculations and alerts on schedule"],
      ["data/*.json", "Commits results that are safe to publish"],
      ["Google Sheets", "Keeps holdings-related data private"],
      ["Streamlit Cloud", "Auto-deploys on push to main; only reads results"],
    ],
    archNote: "app.py has three layers: fetch_*/compute_* (cached), render_* (drawing), and main(). Slow APIs are prefetched in parallel.",
    s_data: "Data sources and AI fallback",
    dataHead: ["Data", "Primary source", "Fallback"],
    dataRows: [
      ["JP stock prices", "Tiingo", "Minkabu → yfinance"],
      ["US stocks, indices, FX", "yfinance", "(precomputed on Actions)"],
      ["Economic data", "FMP", "BLS, FRED (CSV)"],
      ["JP margin balance", "J-Quants v2 (paid)", "irbank.net"],
      ["Insider trades", "Finnhub", "yfinance"],
      ["AI commentary", "(optional) Ollama → Gemini", "Groq → DeepSeek → NVIDIA → OpenRouter → Mistral"],
    ],
    s_jobs: "Scheduled jobs and alerts",
    jobs: [
      ["Morning precompute", "Screeners, mode comparison, Marks, post-earnings review, AI forecast log"],
      ["Watch and alert", "Sell-off log, ADR gaps, SEC EDGAR filings, holdings alerts"],
      ["Daily record and digest", "Value by asset class, market and holdings digest to LINE/Slack"],
      ["Health monitor", "Checks failed runs and stale data; alerts only on problems"],
    ],
    jobsNote: "Every push and PR runs a compile check and Ruff lint (ci.yml)",
    s_limits: "Known limits and safeguards",
    limits: [
      "Next-day direction calls do not beat an \"always up\" baseline",
      "Some backtests apply today's top picks to the past (look-ahead bias)",
      "yfinance can lag a day or differ from filings",
      "News memo, power map and merger deals are updated by hand",
    ],
    rules: [
      "Holdings, trades and amounts never go into the repo or logs",
      "API keys live only in secrets.toml / GitHub Secrets",
      "AI output is checked for figures that were not provided",
      "Alerts only; the app never trades",
    ],
    limitsHead: "Limits", rulesHead: "Safeguards",
    s_end: "Getting started",
    endCode: "pip install -r requirements.txt\nstreamlit run app.py",
    endLines: ["Put keys in .streamlit/secrets.toml (names are listed in the README)", "Features without a key are hidden or fall back to the next source or AI", "Details: README.md / README.en.md"],
    disclaimer: "Information and AI commentary are for reference only, not investment advice.",
  },
}[LANG];

(async () => {
  const pptx = new pptxgen();
  pptx.title = T.title + " — " + T.subtitle;
  pptx.author = "w-index-m";
  const { C, W, base, box, txt, arrow, card, circleNum, column, dots, windowPic, terminalPic, table, save } = makeStyle(pptx, { font: FONT, footer: T.footer });
  const ACC = [C.blue, C.teal, C.amber, C.red, C.slate, C.brown];
  const iconCircle = async (s, name, x, y, d, bg) => {
    s.addShape(pptx.ShapeType.ellipse, { x, y, w: d, h: d, fill: { color: bg }, line: { color: bg } });
    s.addImage({ data: await icon(name, C.paper), x: x + d * 0.24, y: y + d * 0.24, w: d * 0.52, h: d * 0.52 });
  };
  const note = (s, t, y = 6.25) => {
    box(s, 0.6, y, 12.1, 0.62, C.mist, C.line);
    txt(s, t, 0.75, y + 0.04, 11.8, 0.54, { fontSize: 12.5, color: C.sub, valign: "middle", fit: "shrink" });
  };

  // 6枚のカード（3列×2段）。色帯＋アイコン＋見出し＋説明
  async function grid6(title, items) {
    const s = base(title);
    const cw = 3.9, ch = 2.35, gx = 0.2, gy = 0.3, x0 = 0.6, y0 = 1.55;
    for (let i = 0; i < items.length; i++) {
      const [ic, head, body] = items[i];
      const x = x0 + (i % 3) * (cw + gx), y = y0 + Math.floor(i / 3) * (ch + gy);
      const col = ACC[i % ACC.length];
      box(s, x, y, cw, ch, C.paper, C.line);
      s.addShape(pptx.ShapeType.rect, { x: x + 0.02, y: y + 0.02, w: cw - 0.04, h: 0.1, fill: { color: col }, line: { color: col } });
      await iconCircle(s, ic, x + 0.2, y + 0.32, 0.62, col);
      txt(s, head, x + 0.95, y + 0.32, cw - 1.1, 0.62, { fontSize: 17, bold: true, valign: "middle", fit: "shrink" });
      txt(s, body, x + 0.2, y + 1.08, cw - 0.4, ch - 1.18, { fontSize: 14, color: C.sub });
    }
    return s;
  }

  // 1. 表紙
  {
    const s = base(null, { dark: true });
    s.addImage({ data: await icon("FaChartLine", C.amber), x: 0.7, y: 1.0, w: 0.7, h: 0.7 });
    txt(s, T.title, 0.7, 1.85, 6.8, 1.1, { fontSize: 44, bold: true, color: C.paper });
    txt(s, T.subtitle, 0.7, 3.0, 6.5, 1.0, { fontSize: 18, color: C.pale });
    txt(s, T.titleNote, 0.7, 4.35, 6.5, 0.9, { fontSize: 13, color: "8FB3B6" });
    txt(s, T.disclaimer, 0.7, 5.35, 6.5, 0.6, { fontSize: 11, color: "8FB3B6", italic: true });
    // 右の絵: ダッシュボードの画面（イメージ）
    windowPic(s, 7.9, 1.3, 4.8, 3.5, "0B3036");
    [C.green, C.amber, C.red].forEach((c, i) => s.addShape(pptx.ShapeType.ellipse, { x: 8.15 + i * 0.5, y: 1.75, w: 0.36, h: 0.36, fill: { color: c }, line: { color: c } }));
    const pts = [[8.2, 4.3], [8.9, 3.9], [9.6, 4.05], [10.3, 3.3], [11.0, 3.5], [11.7, 2.7], [12.4, 2.4]];
    for (let i = 1; i < pts.length; i++) {
      const [x1, y1] = pts[i - 1], [x2, y2] = pts[i];
      s.addShape(pptx.ShapeType.line, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1), flipV: y2 < y1, line: { color: C.teal, width: 3 } });
    }
    [0.6, 0.9, 0.5, 1.1, 0.8].forEach((h, i) => s.addShape(pptx.ShapeType.rect, { x: 10.0 + i * 0.5, y: 2.35 - h * 0.5 + 0.0, w: 0.3, h: h * 0.5, fill: { color: "7FC9BD" }, line: { color: "7FC9BD" } }));
    box(s, 9.6, 5.15, 2.9, 0.9, C.amber);
    txt(s, "AI Sentiment Index", 9.6, 5.15, 2.9, 0.9, { fontSize: 15, bold: true, align: "center", valign: "middle" });
    arrow(s, 11.05, 4.85, 11.05, 5.1);
  }

  // 2. 規模（大きな数字）
  {
    const s = base(T.s_overview);
    T.stats.forEach(([num, label], i) => {
      const x = 0.6 + i * 3.07;
      box(s, x, 1.7, 2.9, 3.4, C.paper, C.line);
      s.addShape(pptx.ShapeType.rect, { x: x + 0.02, y: 1.72, w: 2.86, h: 0.1, fill: { color: ACC[i] }, line: { color: ACC[i] } });
      txt(s, num, x + 0.15, 2.05, 2.6, 1.2, { fontSize: 44, bold: true, color: ACC[i], align: "center", valign: "middle", fit: "shrink" });
      txt(s, label, x + 0.2, 3.35, 2.5, 1.5, { fontSize: 15, color: C.sub, align: "center" });
    });
    box(s, 0.6, 5.45, 12.1, 1.2, C.deep);
    txt(s, T.overviewNote, 0.85, 5.5, 11.6, 1.1, { fontSize: 17, bold: true, color: C.paper, valign: "middle" });
  }

  // 3. 2つのページ
  {
    const s = base(T.s_pages);
    for (let i = 0; i < 2; i++) {
      const [head, ic, lines] = T.pages[i];
      const x = 0.6 + i * 6.15, col = i === 0 ? C.blue : C.teal;
      column(s, x, 1.6, 5.95, 5.15, head, col, { hh: 0.75, hs: 19 });
      s.addImage({ data: await icon(ic, C.paper), x: x + 5.95 - 0.7, y: 1.75, w: 0.45, h: 0.45 });
      windowPic(s, x + 0.3, 2.6, 1.6, 1.25, col);
      [1.1, 0.8, 1.0].forEach((w, j) => s.addShape(pptx.ShapeType.rect, { x: x + 0.45, y: 3.0 + j * 0.24, w, h: 0.12, fill: { color: j === 1 ? C.amber : "7FC9BD" }, line: { color: C.paper, width: 0 } }));
      dots(s, lines, x + 2.15, 2.5, 3.6, 0.78, { fs: 15, dot: col });
    }
  }

  await grid6(T.s_market, T.market);
  await grid6(T.s_optical, T.optical);
  await grid6(T.s_research, T.research);

  // 7. 日本株ツール（2×2）
  {
    const s = base(T.s_jp);
    const cw = 5.95, ch = 2.05;
    for (let i = 0; i < 4; i++) {
      const [ic, head, body] = T.jp[i];
      const x = 0.6 + (i % 2) * (cw + 0.2), y = 1.6 + Math.floor(i / 2) * (ch + 0.25);
      const col = ACC[i];
      box(s, x, y, cw, ch, C.paper, C.line);
      s.addShape(pptx.ShapeType.rect, { x: x + 0.02, y: y + 0.02, w: cw - 0.04, h: 0.1, fill: { color: col }, line: { color: col } });
      await iconCircle(s, ic, x + 0.3, y + 0.55, 0.85, col);
      txt(s, head, x + 1.4, y + 0.3, cw - 1.6, 0.55, { fontSize: 18, bold: true, valign: "middle" });
      txt(s, body, x + 1.4, y + 0.88, cw - 1.6, 1.05, { fontSize: 14, color: C.sub });
    }
    note(s, T.jpNote);
  }

  // 8. 9つのモード（3×3）
  {
    const s = base(T.s_modes);
    const cw = 3.9, ch = 1.32;
    T.modes.forEach(([head, body], i) => {
      const x = 0.6 + (i % 3) * (cw + 0.2), y = 1.55 + Math.floor(i / 3) * (ch + 0.18);
      card(s, x, y, cw, ch, head, body, ACC[i % ACC.length], { hs: 17, bs: 14 });
    });
    note(s, T.modesNote);
  }

  // 9. マルチエージェント（流れ図）
  {
    const s = base(T.s_agents);
    const n = T.agents.length, bw = 2.15, gap = (12.1 - n * bw) / (n - 1);
    T.agents.forEach(([head, body], i) => {
      const x = 0.6 + i * (bw + gap);
      const ai = /^Agent/.test(head);
      box(s, x, 1.9, bw, 2.6, ai ? C.deep : (i === 3 ? C.sand : C.mist), ai ? C.deep : C.line);
      circleNum(s, i + 1, x + bw / 2 - 0.21, 1.6);
      txt(s, head, x + 0.1, 2.2, bw - 0.2, 0.6, { fontSize: 18, bold: true, color: ai ? C.paper : C.ink, align: "center", valign: "middle", fit: "shrink" });
      txt(s, body, x + 0.15, 2.85, bw - 0.3, 1.5, { fontSize: 14, color: ai ? C.pale : C.sub, align: "center" });
      if (i < n - 1) arrow(s, x + bw + 0.05, 3.2, x + bw + gap - 0.05, 3.2);
    });
    box(s, 0.6, 4.95, 12.1, 1.75, C.mist, C.line);
    txt(s, T.agentsNote, 0.8, 5.0, 11.7, 1.65, { fontSize: 15, color: C.ink, valign: "middle" });
  }

  await grid6(T.s_pf, T.pf);

  // 11. しくみ（流れ）
  {
    const s = base(T.s_arch);
    const pos = [[0.6, 1.75], [4.75, 1.75], [4.75, 3.85], [8.9, 2.8]];
    const cols = [C.amber, C.blue, C.red, C.teal];
    const icons = ["FaGithub", "FaFileCode", "FaTable", "FaCloud"];
    const bw = 3.8, bh = 1.65;
    for (let i = 0; i < 4; i++) {
      const [head, body] = T.arch[i];
      const [x, y] = pos[i];
      box(s, x, y, bw, bh, C.paper, C.line);
      s.addShape(pptx.ShapeType.rect, { x: x + 0.02, y: y + 0.02, w: bw - 0.04, h: 0.1, fill: { color: cols[i] }, line: { color: cols[i] } });
      await iconCircle(s, icons[i], x + 0.2, y + 0.35, 0.6, cols[i]);
      txt(s, head, x + 0.95, y + 0.3, bw - 1.1, 0.6, { fontSize: 18, bold: true, valign: "middle", fit: "shrink" });
      txt(s, body, x + 0.2, y + 1.0, bw - 0.4, 0.6, { fontSize: 13.5, color: C.sub });
    }
    arrow(s, 4.45, 2.55, 4.7, 2.55);
    arrow(s, 4.45, 2.85, 4.7, 4.5);
    arrow(s, 8.6, 2.55, 8.85, 3.35);
    arrow(s, 8.6, 4.65, 8.85, 3.9);
    note(s, T.archNote, 5.95);
  }

  // 12. データ源（表）
  table(base(T.s_data), T.dataHead, T.dataRows, { colW: [3.2, 3.9, 5.0], fontSize: 15, rowH: 0.68 });

  // 13. 自動ジョブ
  {
    const s = base(T.s_jobs);
    const icons = ["FaSun", "FaBell", "FaDatabase", "FaHeartbeat"];
    for (let i = 0; i < 4; i++) {
      const [head, body] = T.jobs[i];
      const y = 1.6 + i * 1.07, col = ACC[i];
      box(s, 0.6, y, 4.3, 0.9, col);
      await iconCircle(s, icons[i], 0.75, y + 0.15, 0.6, C.deep);
      txt(s, head, 1.5, y, 3.3, 0.9, { fontSize: 17, bold: true, color: i === 2 ? C.ink : C.paper, valign: "middle", fit: "shrink" });
      arrow(s, 5.0, y + 0.45, 5.6, y + 0.45);
      box(s, 5.7, y, 7.0, 0.9, C.mist, C.line);
      txt(s, body, 5.85, y, 6.75, 0.9, { fontSize: 14, valign: "middle" });
    }
    note(s, T.jobsNote);
  }

  // 14. 限界と守っていること（2列）
  {
    const s = base(T.s_limits);
    [[T.limitsHead, T.limits, C.red], [T.rulesHead, T.rules, C.teal]].forEach(([head, lines, col], i) => {
      const x = 0.6 + i * 6.15;
      column(s, x, 1.6, 5.95, 5.15, head, col, { hh: 0.7, hs: 19 });
      dots(s, lines, x + 0.3, 2.55, 5.45, 1.0, { fs: 15, dot: col });
    });
  }

  // 15. 使い始めるには
  {
    const s = base(T.s_end);
    terminalPic(s, 0.6, 1.65, 5.9, 2.2, "$ " + T.endCode.split("\n").join("\n$ "), { fs: 16 });
    T.endLines.forEach((t, i) => {
      circleNum(s, i + 1, 6.9, 1.75 + i * 0.75);
      txt(s, t, 7.45, 1.7 + i * 0.75, 5.25, 0.6, { fontSize: 14.5, valign: "middle" });
    });
    box(s, 0.6, 4.4, 12.1, 0.9, C.sand);
    txt(s, T.disclaimer, 0.8, 4.4, 11.7, 0.9, { fontSize: 15, bold: true, color: C.brown, valign: "middle" });
  }

  await save(OUT);
})();
