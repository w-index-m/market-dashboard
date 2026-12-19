// スライドの見た目の部品（syslog-analyzer の docs/slides/build_usage_guide_deck.js と同じ作法）。
// 白地・上のアンバーの帯・大きな見出し・リード文・左下のフッター、色帯つきカード、番号の丸、太い矢印。
// 16:9 ワイド（13.33 x 7.5 in）。保存時は PowerPoint が開ける形に zip を詰め直す。
const JSZip = require("jszip");
const fs = require("fs");

const C = {
  ink: "16202A", deep: "0E3B43", deep2: "12505A", paper: "FFFFFF", mist: "EEF4F4",
  amber: "F2A541", teal: "1F8A7E", red: "C8433F", blue: "2F6690", gray: "5F6B7A",
  line: "CFDCDC", mint: "D9F0EC", sand: "FCEBD2", rose: "F6DEDD", sky: "DBE8F3",
  brown: "8A5A12", slate: "3D5560", wine: "7A3330", sub: "4D5B66", pale: "C9DCDC", green: "3ECF8E",
};
const W = 13.333;

function makeStyle(pptx, { font, footer }) {
  const F = font;
  let page = 0;
  pptx.layout = "LAYOUT_WIDE";
  pptx.theme = { headFontFace: F, bodyFontFace: F };

  function base(title, opt = {}) {
    const s = pptx.addSlide(opt.section ? { sectionTitle: opt.section } : undefined);
    page++;
    s.background = { color: opt.dark ? C.deep : C.paper };
    if (title) {
      s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: W, h: 0.12, fill: { color: C.amber }, line: { color: C.amber } });
      s.addText(title, { x: 0.6, y: 0.32, w: W - 1.2, h: 0.75, fontFace: F, fontSize: 28, bold: true, color: opt.dark ? C.paper : C.deep, margin: 0, fit: "shrink" });
    }
    if (opt.lead) s.addText(opt.lead, { x: 0.6, y: 1.05, w: W - 1.2, h: 0.5, fontFace: F, fontSize: 15, color: opt.dark ? C.pale : C.sub, margin: 0 });
    s.addText(footer, { x: 0.6, y: 7.05, w: 9, h: 0.3, fontFace: F, fontSize: 10, color: opt.dark ? "8FB3B6" : C.gray, margin: 0 });
    s.addText(String(page), { x: W - 1.1, y: 7.05, w: 0.5, h: 0.3, fontFace: F, fontSize: 10, color: opt.dark ? "8FB3B6" : C.gray, align: "right", margin: 0 });
    return s;
  }
  function box(s, x, y, w, h, fill, line) {
    s.addShape(pptx.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.12, fill: { color: fill }, line: { color: line || fill, width: 1 } });
  }
  function txt(s, t, x, y, w, h, o = {}) {
    s.addText(t, Object.assign({ x, y, w, h, fontFace: F, fontSize: 14, color: C.ink, margin: 0.06, valign: "top" }, o));
  }
  function arrow(s, x1, y1, x2, y2, color) {
    // 幅・高さが負の図形は PowerPoint が読み込めないので、上向き・左向きは反転で表す
    s.addShape(pptx.ShapeType.line, {
      x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1),
      flipH: x2 < x1, flipV: y2 < y1,
      line: { color: color || C.amber, width: 3, endArrowType: "triangle" },
    });
  }
  function card(s, x, y, w, h, head, body, color, o = {}) {
    box(s, x, y, w, h, o.fill || C.paper, o.line || C.line);
    if (color) s.addShape(pptx.ShapeType.rect, { x: x + 0.02, y: y + 0.02, w: w - 0.04, h: 0.1, fill: { color }, line: { color } });
    txt(s, head, x + 0.15, y + 0.2, w - 0.3, 0.45, { fontSize: o.hs || 16, bold: true, color: o.hc || C.ink, fit: "shrink" });
    if (body) txt(s, body, x + 0.15, y + 0.62, w - 0.3, h - 0.72, { fontSize: o.bs || 12.5, color: o.bc || C.sub });
  }
  function circleNum(s, n, x, y, d = 0.42) {
    s.addShape(pptx.ShapeType.ellipse, { x, y, w: d, h: d, fill: { color: C.amber }, line: { color: C.amber } });
    txt(s, String(n), x, y, d, d, { fontSize: 15, bold: true, align: "center", valign: "middle", margin: 0 });
  }
  // 見出しの色帯つきの列（中は薄い地）
  function column(s, x, y, w, h, head, color, o = {}) {
    box(s, x, y, w, h, C.mist, C.line);
    s.addShape(pptx.ShapeType.rect, { x, y, w, h: o.hh || 0.6, fill: { color }, line: { color } });
    txt(s, head, x + 0.15, y + 0.05, w - 0.3, (o.hh || 0.6) - 0.1, { fontSize: o.hs || 17, bold: true, color: o.hc || C.paper, valign: "middle", fit: "shrink" });
  }
  // アンバーの丸を頭にした箇条
  function dots(s, items, x, y, w, rowH, o = {}) {
    items.forEach((t, i) => {
      const yy = y + i * rowH;
      s.addShape(pptx.ShapeType.ellipse, { x, y: yy + rowH / 2 - 0.13, w: 0.26, h: 0.26, fill: { color: o.dot || C.amber }, line: { color: o.dot || C.amber } });
      txt(s, t, x + 0.42, yy, w - 0.42, rowH, { fontSize: o.fs || 14.5, valign: "middle", color: o.color || C.ink });
    });
  }
  function windowPic(s, x, y, w, h, color) {
    box(s, x, y, w, h, C.paper, "9AAFB2");
    s.addShape(pptx.ShapeType.rect, { x: x + 0.02, y: y + 0.02, w: w - 0.04, h: 0.22, fill: { color: color || C.deep2 }, line: { color: color || C.deep2 } });
  }
  function terminalPic(s, x, y, w, h, lines, o = {}) {
    box(s, x, y, w, h, "0F1F23", "0F1F23");
    [C.red, C.amber, C.green].forEach((c, i) => s.addShape(pptx.ShapeType.ellipse, { x: x + 0.15 + i * 0.16, y: y + 0.12, w: 0.1, h: 0.1, fill: { color: c }, line: { color: c } }));
    txt(s, lines, x + 0.12, y + 0.32, w - 0.24, h - 0.4, { fontFace: "Consolas", fontSize: o.fs || 14, color: "7FC9BD" });
  }
  function table(s, head, rows, o) {
    const H = { bold: true, color: C.paper, fill: { color: C.deep } };
    const data = [head.map((t) => ({ text: t, options: H }))].concat(rows.map((r) => r.map((t, j) => ({ text: t, options: { bold: j === 0 && !o.plainFirst } }))));
    s.addTable(data, Object.assign({ x: 0.6, y: 1.75, w: 12.1, fontFace: F, fontSize: 13, color: C.ink, border: { type: "solid", color: C.line, pt: 1 }, valign: "middle", fill: { color: C.paper }, margin: 0.08 }, o));
  }
  // pptxgenjs 3.12 の素の出力は無圧縮でフォルダの項目を含み、[Content_Types].xml が先頭にない。
  // PowerPoint が読み込めなかったため、[Content_Types].xml を先頭に、フォルダの項目なし・deflate で詰め直す。
  async function save(out) {
    const buf = await pptx.write({ outputType: "nodebuffer" });
    const src = await JSZip.loadAsync(buf);
    const names = Object.keys(src.files).filter((n) => !src.files[n].dir);
    names.sort((a, b) => (a === "[Content_Types].xml" ? -1 : b === "[Content_Types].xml" ? 1 : 0));
    const zip = new JSZip();
    for (const n of names) zip.file(n, await src.file(n).async("nodebuffer"), { createFolders: false });
    const data = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE", compressionOptions: { level: 6 } });
    fs.writeFileSync(out, data);
    console.log("wrote", out);
  }
  return { C, F, W, base, box, txt, arrow, card, circleNum, column, dots, windowPic, terminalPic, table, save };
}

module.exports = { makeStyle, C, W };
