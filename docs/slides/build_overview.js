// market-dashboard の概要スライド（日本語・英語）を作るスクリプト。
// 使い方:
//   npm install pptxgenjs react react-dom react-icons sharp   （このフォルダの外で一度だけ）
//   node docs/slides/build_overview.js ja docs/slides/market-dashboard-overview.pptx
//   node docs/slides/build_overview.js en docs/slides/market-dashboard-overview.en.pptx
// 中身はREADME.md / README.en.md と同じ時点（2026-12）の実装内容です。
const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");

const LANG = process.argv[2] === "en" ? "en" : "ja";
const OUT = process.argv[3] || (LANG === "en" ? "market-dashboard-overview.en.pptx" : "market-dashboard-overview.pptx");
const FONT = LANG === "en" ? "Calibri" : "メイリオ";

// アプリと同じダークの配色
const HEX = {
  bg: "0F172A", card: "1E293B", line: "334155",
  text: "E2E8F0", muted: "94A3B8",
  cyan: "22D3EE", amber: "F59E0B", green: "34D399", pink: "F472B6", violet: "A78BFA",
};
const W = 10, H = 5.625;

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
  const pres = new pptxgen();
  pres.layout = "LAYOUT_16x9";
  pres.title = T.title + " — " + T.subtitle;
  pres.author = "w-index-m";
  pres.theme = { headFontFace: FONT, bodyFontFace: FONT };

  pres.defineSlideMaster({
    title: "CONTENT",
    background: { color: HEX.bg },
    objects: [
      { placeholder: { options: { name: "title", type: "title", x: 0.5, y: 0.3, w: 9, h: 0.7, fontSize: 28, bold: true, color: HEX.text, fontFace: FONT, valign: "middle", margin: 0 }, text: "" } },
      { text: { text: T.footer, options: { x: 0.5, y: 5.2, w: 7.5, h: 0.3, fontSize: 9, color: HEX.muted, fontFace: FONT, margin: 0 } } },
    ],
    slideNumber: { x: 9.0, y: 5.2, w: 0.5, h: 0.3, fontSize: 9, color: HEX.muted, fontFace: FONT, align: "right" },
  });
  pres.defineSlideMaster({ title: "COVER", background: { color: HEX.bg } });

  const accents = [HEX.cyan, HEX.amber, HEX.green, HEX.pink, HEX.violet, HEX.cyan];
  const content = (title) => {
    const s = pres.addSlide({ masterName: "CONTENT" });
    s.addText(title, { placeholder: "title" });
    return s;
  };
  const tb = (s, text, o) => s.addText(text, Object.assign({ isTextBox: true, fontFace: FONT, color: HEX.text, margin: 0, valign: "top" }, o));
  const card = (s, x, y, w, h, name) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: HEX.card }, line: { color: HEX.line, width: 0.75 }, objectName: name });

  // 6枚のカード（3列×2段）。各カードはアイコン＋見出し＋説明
  async function grid6(title, items) {
    const s = content(title);
    const cw = 2.85, ch = 1.85, gx = 0.225, gy = 0.3, x0 = 0.5, y0 = 1.25;
    for (let i = 0; i < items.length; i++) {
      const [ic, head, body] = items[i];
      const x = x0 + (i % 3) * (cw + gx), y = y0 + Math.floor(i / 3) * (ch + gy);
      const col = accents[i % accents.length];
      card(s, x, y, cw, ch, "card" + (i + 1));
      s.addShape(pres.shapes.OVAL, { x: x + 0.2, y: y + 0.2, w: 0.5, h: 0.5, fill: { color: HEX.bg }, line: { color: col, width: 1 } });
      s.addImage({ data: await icon(ic, col), x: x + 0.32, y: y + 0.32, w: 0.26, h: 0.26 });
      tb(s, head, { x: x + 0.82, y: y + 0.2, w: cw - 0.95, h: 0.5, fontSize: LANG === "en" ? 15 : 14, bold: true, valign: "middle", fit: "shrink" });
      tb(s, body, { x: x + 0.2, y: y + 0.85, w: cw - 0.4, h: ch - 1.0, fontSize: 12, color: HEX.muted });
    }
    return s;
  }

  // 1. 表紙
  {
    const s = pres.addSlide({ masterName: "COVER" });
    s.addImage({ data: await icon("FaChartLine", HEX.cyan), x: 0.7, y: 1.05, w: 0.7, h: 0.7 });
    tb(s, T.title, { x: 0.7, y: 1.9, w: 8.6, h: 0.9, fontSize: 44, bold: true });
    tb(s, T.subtitle, { x: 0.7, y: 2.85, w: 8.6, h: 0.6, fontSize: 18, color: HEX.cyan });
    tb(s, T.titleNote, { x: 0.7, y: 4.2, w: 8.6, h: 0.5, fontSize: 12, color: HEX.muted });
    tb(s, T.disclaimer, { x: 0.7, y: 4.75, w: 8.6, h: 0.4, fontSize: 10, color: HEX.muted, italic: true });
  }

  // 2. 規模（大きな数字）
  {
    const s = content(T.s_overview);
    const cw = 2.0, gx = 0.333;
    T.stats.forEach(([num, label], i) => {
      const x = 0.5 + i * (cw + gx);
      card(s, x, 1.35, cw, 2.2, "stat" + (i + 1));
      tb(s, num, { x: x + 0.1, y: 1.6, w: cw - 0.2, h: 0.9, fontSize: 36, bold: true, color: accents[i], align: "center", valign: "middle", fit: "shrink" });
      tb(s, label, { x: x + 0.15, y: 2.6, w: cw - 0.3, h: 0.8, fontSize: 13, color: HEX.muted, align: "center" });
    });
    tb(s, T.overviewNote, { x: 0.5, y: 3.95, w: 9, h: 0.8, fontSize: 15 });
  }

  // 3. 2つのページ
  {
    const s = content(T.s_pages);
    for (let i = 0; i < 2; i++) {
      const [head, ic, lines] = T.pages[i];
      const x = 0.5 + i * 4.6, col = i === 0 ? HEX.cyan : HEX.amber;
      card(s, x, 1.25, 4.4, 3.7, "page" + (i + 1));
      s.addImage({ data: await icon(ic, col), x: x + 0.3, y: 1.5, w: 0.4, h: 0.4 });
      tb(s, head, { x: x + 0.85, y: 1.45, w: 3.4, h: 0.5, fontSize: 17, bold: true, color: col, valign: "middle", fit: "shrink" });
      tb(s, lines.map((t, j) => ({ text: t, options: { bullet: true, breakLine: j < lines.length - 1 } })),
        { x: x + 0.3, y: 2.15, w: 3.9, h: 2.6, fontSize: 14, paraSpaceAfter: 6 });
    }
  }

  await grid6(T.s_market, T.market);
  await grid6(T.s_optical, T.optical);
  await grid6(T.s_research, T.research);

  // 7. 日本株ツール（2×2）
  {
    const s = content(T.s_jp);
    const cw = 4.4, ch = 1.45;
    for (let i = 0; i < 4; i++) {
      const [ic, head, body] = T.jp[i];
      const x = 0.5 + (i % 2) * (cw + 0.2), y = 1.25 + Math.floor(i / 2) * (ch + 0.25);
      const col = accents[i];
      card(s, x, y, cw, ch, "jp" + (i + 1));
      s.addShape(pres.shapes.OVAL, { x: x + 0.25, y: y + 0.4, w: 0.6, h: 0.6, fill: { color: HEX.bg }, line: { color: col, width: 1 } });
      s.addImage({ data: await icon(ic, col), x: x + 0.4, y: y + 0.55, w: 0.3, h: 0.3 });
      tb(s, head, { x: x + 1.05, y: y + 0.2, w: cw - 1.25, h: 0.45, fontSize: 15, bold: true, valign: "middle" });
      tb(s, body, { x: x + 1.05, y: y + 0.65, w: cw - 1.25, h: 0.7, fontSize: 12, color: HEX.muted });
    }
    tb(s, T.jpNote, { x: 0.5, y: 4.6, w: 9, h: 0.4, fontSize: 12, color: HEX.muted, italic: true });
  }

  // 8. 9つのモード（3×3）
  {
    const s = content(T.s_modes);
    const cw = 2.85, ch = 0.95;
    T.modes.forEach(([head, body], i) => {
      const x = 0.5 + (i % 3) * (cw + 0.225), y = 1.2 + Math.floor(i / 3) * (ch + 0.15);
      card(s, x, y, cw, ch, "mode" + (i + 1));
      tb(s, head, { x: x + 0.15, y: y + 0.12, w: cw - 0.3, h: 0.4, fontSize: LANG === "en" ? 15 : 14, bold: true, color: accents[i % 5], fit: "shrink" });
      tb(s, body, { x: x + 0.2, y: y + 0.52, w: cw - 0.4, h: 0.35, fontSize: 12, color: HEX.muted });
    });
    tb(s, T.modesNote, { x: 0.5, y: 4.6, w: 9, h: 0.4, fontSize: 12, color: HEX.muted, italic: true });
  }

  // 9. マルチエージェント（流れ図）
  {
    const s = content(T.s_agents);
    const n = T.agents.length, bw = 1.6, gap = (9 - n * bw) / (n - 1);
    T.agents.forEach(([head, body], i) => {
      const x = 0.5 + i * (bw + gap), col = i === 3 ? HEX.amber : HEX.cyan;
      card(s, x, 1.4, bw, 2.0, "agent" + (i + 1));
      tb(s, head, { x: x + 0.1, y: 1.55, w: bw - 0.2, h: 0.45, fontSize: 16, bold: true, color: col, align: "center", valign: "middle", fit: "shrink" });
      tb(s, body, { x: x + 0.12, y: 2.1, w: bw - 0.24, h: 1.2, fontSize: 13, color: HEX.muted, align: "center" });
      if (i < n - 1) s.addShape(pres.shapes.RIGHT_ARROW, { x: x + bw + 0.02, y: 2.15, w: gap - 0.04, h: 0.25, fill: { color: HEX.line }, line: { color: HEX.line } });
    });
    tb(s, T.agentsNote, { x: 0.5, y: 3.75, w: 9, h: 1.2, fontSize: 15 });
  }

  await grid6(T.s_pf, T.pf);

  // 11. しくみ（流れ）
  {
    const s = content(T.s_arch);
    const pos = [[0.5, 1.3], [3.7, 1.3], [3.7, 2.75], [6.9, 2.0]];
    const cols = [HEX.amber, HEX.cyan, HEX.pink, HEX.green];
    const bw = 2.6, bh = 1.15;
    T.arch.forEach(([head, body], i) => {
      const [x, y] = pos[i];
      card(s, x, y, bw, bh, "arch" + (i + 1));
      tb(s, head, { x: x + 0.15, y: y + 0.1, w: bw - 0.3, h: 0.4, fontSize: 15, bold: true, color: cols[i] });
      tb(s, body, { x: x + 0.15, y: y + 0.5, w: bw - 0.3, h: 0.6, fontSize: 12, color: HEX.muted });
    });
    const ln = (x1, y1, x2, y2) => s.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1), flipV: y2 < y1, line: { color: HEX.muted, width: 1.25, endArrowType: "triangle" } });
    ln(3.1, 1.85, 3.7, 1.85);
    ln(3.1, 2.1, 3.7, 3.3);
    ln(6.3, 1.85, 6.9, 2.4);
    ln(6.3, 3.3, 6.9, 2.75);
    tb(s, T.archNote, { x: 0.5, y: 4.2, w: 9, h: 0.8, fontSize: 14 });
  }

  // 12. データ源（表）
  {
    const s = content(T.s_data);
    const hdr = T.dataHead.map((t) => ({ text: t, options: { bold: true, color: HEX.bg, fill: { color: HEX.cyan } } }));
    const rows = T.dataRows.map((r) => r.map((t, j) => ({ text: t, options: { color: j === 0 ? HEX.text : HEX.muted, bold: j === 0 } })));
    s.addTable([hdr, ...rows], {
      x: 0.5, y: 1.25, w: 9, colW: [2.4, 2.9, 3.7], fontFace: FONT, fontSize: 13,
      fill: { color: HEX.card }, border: { type: "solid", color: HEX.line, pt: 0.75 }, rowH: 0.48, valign: "middle", margin: 0.08,
    });
  }

  // 13. 自動ジョブ
  {
    const s = content(T.s_jobs);
    const icons = ["FaSun", "FaBell", "FaDatabase", "FaHeartbeat"];
    for (let i = 0; i < 4; i++) {
      const [head, body] = T.jobs[i];
      const y = 1.2 + i * 0.85, col = accents[i];
      card(s, 0.5, y, 9, 0.72, "job" + (i + 1));
      s.addImage({ data: await icon(icons[i], col), x: 0.72, y: y + 0.21, w: 0.3, h: 0.3 });
      tb(s, head, { x: 1.25, y: y + 0.1, w: 2.4, h: 0.52, fontSize: 15, bold: true, color: col, valign: "middle", fit: "shrink" });
      tb(s, body, { x: 3.75, y: y + 0.1, w: 5.55, h: 0.52, fontSize: 12, color: HEX.muted, valign: "middle" });
    }
    tb(s, T.jobsNote, { x: 0.5, y: 4.65, w: 9, h: 0.35, fontSize: 12, color: HEX.muted, italic: true });
  }

  // 14. 限界と守っていること（2列）
  {
    const s = content(T.s_limits);
    const cols = [[T.limitsHead, T.limits, HEX.amber, "FaExclamationCircle"], [T.rulesHead, T.rules, HEX.green, "FaLock"]];
    for (let i = 0; i < 2; i++) {
      const [head, lines, col, ic] = cols[i];
      const x = 0.5 + i * 4.6;
      card(s, x, 1.25, 4.4, 3.7, "lim" + (i + 1));
      s.addImage({ data: await icon(ic, col), x: x + 0.3, y: 1.5, w: 0.35, h: 0.35 });
      tb(s, head, { x: x + 0.8, y: 1.45, w: 3.4, h: 0.45, fontSize: 17, bold: true, color: col, valign: "middle" });
      tb(s, lines.map((t, j) => ({ text: t, options: { bullet: true, breakLine: j < lines.length - 1 } })),
        { x: x + 0.3, y: 2.1, w: 3.85, h: 2.7, fontSize: 13, paraSpaceAfter: 8 });
    }
  }

  // 15. 使い始めるには
  {
    const s = content(T.s_end);
    card(s, 0.5, 1.3, 9, 1.1, "code");
    tb(s, T.endCode, { x: 0.8, y: 1.45, w: 8.4, h: 0.8, fontSize: 16, fontFace: "Courier New", color: HEX.cyan, valign: "middle" });
    tb(s, T.endLines.map((t, j) => ({ text: t, options: { bullet: true, breakLine: j < T.endLines.length - 1 } })),
      { x: 0.5, y: 2.7, w: 9, h: 1.5, fontSize: 15, paraSpaceAfter: 8 });
    tb(s, T.disclaimer, { x: 0.5, y: 4.5, w: 9, h: 0.4, fontSize: 11, color: HEX.muted, italic: true });
  }

  await pres.writeFile({ fileName: OUT });
  console.log("wrote", OUT);
})();
