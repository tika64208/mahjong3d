import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outputPath = resolve(__dirname, "../src/assets/tiles/tile-face-atlas.svg");
const realBlueOutputPath = resolve(__dirname, "../src/assets/skins/real-blue/tile-face-atlas.svg");
const cols = 7;
const rows = 6;
const cellWidth = 180;
const cellHeight = 248;

const tileSlots = [
  ...Array.from({ length: 9 }, (_, index) => ({ kind: "wan", rank: index + 1 })),
  ...Array.from({ length: 9 }, (_, index) => ({ kind: "tong", rank: index + 1 })),
  ...Array.from({ length: 9 }, (_, index) => ({ kind: "tiao", rank: index + 1 })),
  ...["east", "south", "west", "north"].map((wind) => ({ kind: "wind", wind })),
  ...["red", "green", "white"].map((dragon) => ({ kind: "dragon", dragon })),
  ...["spring", "summer", "autumn", "winter", "plum", "orchid", "bamboo", "chrysanthemum"].map((flower) => ({ kind: "flower", flower })),
];

function tag(name, attrs = {}, body = "") {
  const attrText = Object.entries(attrs)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}="${value}"`)
    .join(" ");
  const openTag = attrText ? `<${name} ${attrText}>` : `<${name}>`;
  return body ? `${openTag}${body}</${name}>` : attrText ? `<${name} ${attrText}/>` : `<${name}/>`;
}

function svgDefs() {
  return tag(
    "defs",
    {},
    [
      tag(
        "filter",
        { id: "ink-emboss", x: "-16%", y: "-16%", width: "132%", height: "132%" },
        [
          tag("feDropShadow", { dx: "1.1", dy: "1.35", stdDeviation: "0.55", "flood-color": "#5f4a34", "flood-opacity": "0.28" }),
          tag("feDropShadow", { dx: "-0.55", dy: "-0.55", stdDeviation: "0.35", "flood-color": "#ffffff", "flood-opacity": "0.42" }),
        ].join(""),
      ),
      tag(
        "filter",
        { id: "printed-ink", x: "-16%", y: "-16%", width: "132%", height: "132%" },
        [
          tag("feTurbulence", { type: "fractalNoise", baseFrequency: "0.095", numOctaves: "2", seed: "17", result: "grain" }),
          tag("feDisplacementMap", { in: "SourceGraphic", in2: "grain", scale: "0.55", xChannelSelector: "R", yChannelSelector: "G", result: "pressed" }),
          tag("feDropShadow", { dx: "1.05", dy: "1.2", stdDeviation: "0.45", "flood-color": "#5f4a34", "flood-opacity": "0.22" }),
          tag("feDropShadow", { dx: "-0.45", dy: "-0.45", stdDeviation: "0.3", "flood-color": "#ffffff", "flood-opacity": "0.48" }),
        ].join(""),
      ),
      tag(
        "filter",
        { id: "face-porcelain", x: "-8%", y: "-8%", width: "116%", height: "116%" },
        [
          tag("feDropShadow", { dx: "0.85", dy: "1.15", stdDeviation: "0.75", "flood-color": "#917c62", "flood-opacity": "0.22" }),
          tag("feDropShadow", { dx: "-0.7", dy: "-0.65", stdDeviation: "0.45", "flood-color": "#ffffff", "flood-opacity": "0.6" }),
        ].join(""),
      ),
      tag(
        "linearGradient",
        { id: "ivory-face", x1: "0", y1: "0", x2: "1", y2: "1" },
        [
          tag("stop", { offset: "0%", "stop-color": "#fffef8" }),
          tag("stop", { offset: "42%", "stop-color": "#fbf6ea" }),
          tag("stop", { offset: "100%", "stop-color": "#eadfcb" }),
        ].join(""),
      ),
      tag(
        "radialGradient",
        { id: "ivory-polish", cx: "34%", cy: "22%", r: "78%" },
        [
          tag("stop", { offset: "0%", "stop-color": "#ffffff", "stop-opacity": "0.78" }),
          tag("stop", { offset: "48%", "stop-color": "#fff9ec", "stop-opacity": "0.35" }),
          tag("stop", { offset: "100%", "stop-color": "#d8cbb4", "stop-opacity": "0.52" }),
        ].join(""),
      ),
      tag(
        "linearGradient",
        { id: "ink-red", x1: "0", y1: "0", x2: "0", y2: "1" },
        [tag("stop", { offset: "0%", "stop-color": "#e33a3c" }), tag("stop", { offset: "100%", "stop-color": "#9e111c" })].join(""),
      ),
      tag(
        "linearGradient",
        { id: "ink-green", x1: "0", y1: "0", x2: "0", y2: "1" },
        [tag("stop", { offset: "0%", "stop-color": "#0b8a52" }), tag("stop", { offset: "100%", "stop-color": "#075336" })].join(""),
      ),
      tag(
        "linearGradient",
        { id: "ink-black", x1: "0", y1: "0", x2: "0", y2: "1" },
        [tag("stop", { offset: "0%", "stop-color": "#2d2b27" }), tag("stop", { offset: "100%", "stop-color": "#121513" })].join(""),
      ),
    ].join(""),
  );
}

function roundedFrame(x, y, accent = "#d9cfbd", fill = "#fbf7ec") {
  const baseFill = fill === "#fbf7ec" ? "url(#ivory-face)" : fill;
  return [
    tag("rect", { x: x + 2, y: y + 4, width: cellWidth - 4, height: cellHeight - 8, rx: 26, fill: "#b7a98f", opacity: 0.24 }),
    tag("rect", { x: x + 4, y: y + 2, width: cellWidth - 8, height: cellHeight - 8, rx: 27, fill: "#eee8da", filter: "url(#face-porcelain)" }),
    tag("rect", { x: x + 7, y: y + 5, width: cellWidth - 14, height: cellHeight - 15, rx: 24, fill: baseFill }),
    tag("rect", { x: x + 7, y: y + 5, width: cellWidth - 14, height: cellHeight - 15, rx: 24, fill: "url(#ivory-polish)", opacity: 0.58 }),
    tag("path", {
      d: `M ${x + 23} ${y + 31} C ${x + 54} ${y + 17}, ${x + 128} ${y + 18}, ${x + 158} ${y + 32}`,
      fill: "none",
      stroke: "#fffef8",
      "stroke-width": 4.8,
      opacity: 0.56,
    }),
    tag("path", {
      d: `M ${x + 19} ${y + 22} C ${x + 47} ${y + 10}, ${x + 128} ${y + 12}, ${x + 161} ${y + 23}`,
      fill: "none",
      stroke: "#ffffff",
      "stroke-width": 2.8,
      opacity: 0.4,
    }),
    tag("path", {
      d: `M ${x + 22} ${y + 219} C ${x + 58} ${y + 233}, ${x + 122} ${y + 232}, ${x + 158} ${y + 217}`,
      fill: "none",
      stroke: "#b8a88e",
      "stroke-width": 3.2,
      opacity: 0.18,
    }),
  ].join("");
}

function arrangement(rank) {
  const cx = cellWidth / 2;
  const points = {
    1: [[cx, 123]],
    2: [[cx, 82], [cx, 164]],
    3: [[cx, 70], [cx, 123], [cx, 176]],
    4: [[60, 82], [120, 82], [60, 164], [120, 164]],
    5: [[60, 75], [120, 75], [90, 123], [60, 171], [120, 171]],
    6: [[58, 70], [122, 70], [58, 123], [122, 123], [58, 176], [122, 176]],
    7: [[58, 62], [122, 62], [58, 105], [122, 105], [90, 146], [58, 188], [122, 188]],
    8: [[58, 58], [122, 58], [58, 98], [122, 98], [58, 148], [122, 148], [58, 188], [122, 188]],
    9: [[58, 55], [122, 55], [58, 91], [122, 91], [90, 123], [58, 155], [122, 155], [58, 191], [122, 191]],
  };
  return points[rank];
}

function tongArrangement(rank) {
  const cx = cellWidth / 2;
  const points = {
    1: [[cx, 123]],
    2: [[62, 82], [118, 164]],
    3: [[58, 72], [90, 123], [122, 174]],
    4: [[58, 82], [122, 82], [58, 164], [122, 164]],
    5: [[58, 76], [122, 76], [90, 123], [58, 170], [122, 170]],
    6: [[58, 62], [122, 62], [58, 123], [122, 123], [58, 184], [122, 184]],
    7: [[50, 62], [90, 62], [130, 62], [58, 123], [122, 123], [58, 184], [122, 184]],
    8: [[58, 54], [122, 54], [58, 100], [122, 100], [58, 148], [122, 148], [58, 194], [122, 194]],
    9: [[52, 56], [90, 56], [128, 56], [52, 123], [90, 123], [128, 123], [52, 190], [90, 190], [128, 190]],
  };
  return points[rank];
}

function local(x, y, body) {
  return tag("g", { transform: `translate(${x} ${y})` }, body);
}

function strokePath(d, color, width = 10, extra = {}) {
  return tag("path", {
    d,
    fill: "none",
    stroke: color,
    "stroke-width": width,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    ...extra,
  });
}

function glyph(cx, cy, scale, paths, color, width = 10) {
  return tag(
    "g",
    { transform: `translate(${cx} ${cy}) scale(${scale})` },
    [
      ...paths.map((d) => strokePath(d, "#7a6249", width + 8, { opacity: 0.16, transform: "translate(2.2 2.8)" })),
      ...paths.map((d) => strokePath(d, "#fff7e7", width + 5, { opacity: 0.86, transform: "translate(-0.8 -0.8)" })),
      ...paths.map((d) => strokePath(d, "#b49f81", width + 2, { opacity: 0.2, transform: "translate(0.8 1)" })),
      ...paths.map((d) => strokePath(d, color, width, { filter: "url(#printed-ink)" })),
    ].join(""),
  );
}

const numeralGlyphs = {
  1: ["M -42 2 C -18 -5, 15 -7, 43 -2"],
  2: ["M -35 -27 C -8 -36, 22 -35, 41 -24", "M -43 27 C -12 13, 20 9, 44 15"],
  3: ["M -39 -32 C -14 -38, 19 -38, 43 -31", "M -35 -1 C -8 -7, 19 -7, 39 -1", "M -43 31 C -14 21, 18 20, 43 27"],
  4: ["M -42 -35 C -44 -4, -42 24, -35 43", "M -35 -32 C -7 -40, 19 -39, 43 -32", "M 36 -28 C 40 -1, 36 24, 28 45", "M -33 9 C -8 2, 20 2, 40 8"],
  5: ["M -38 -38 C -7 -36, 21 -36, 43 -31", "M -22 -31 C -29 -9, -33 9, -37 30", "M -34 1 C -8 -5, 20 -4, 41 2", "M -43 36 C -12 25, 17 23, 41 29"],
  6: ["M -18 -42 C -1 -31, 12 -20, 22 -8", "M -43 0 C -15 -8, 18 -8, 42 0", "M -27 6 C -34 21, -41 35, -48 47", "M 29 5 C 22 21, 16 35, 10 48"],
  7: ["M -42 -31 C -10 -38, 20 -37, 44 -29", "M 25 -25 C 9 -2, -5 21, -18 45"],
  8: ["M -32 -33 C -14 -12, 0 7, 13 39", "M 32 -34 C 18 -10, 1 10, -26 40"],
  9: ["M -37 -36 C -11 -42, 17 -41, 41 -32", "M -25 -29 C -31 -7, -29 11, -18 24", "M -21 18 C 1 11, 23 11, 40 17", "M 33 -28 C 26 3, 13 29, -5 48"],
};

const wanGlyph = [
  "M -44 -40 C -16 -50, 18 -50, 43 -39",
  "M -27 -40 C -30 -26, -30 -12, -28 2",
  "M 20 -39 C 17 -25, 18 -11, 20 2",
  "M -43 -19 C -13 -27, 16 -26, 43 -18",
  "M -39 1 C -11 -5, 18 -4, 41 3",
  "M -31 -18 C -36 8, -36 32, -29 52",
  "M 33 -17 C 39 7, 32 33, 23 52",
  "M -25 20 C -2 13, 22 14, 40 22",
  "M -4 -15 C -6 9, -6 31, -7 52",
  "M -42 43 C -18 34, 12 33, 36 40",
];

function wanTile(slot) {
  const numeralScale = slot.rank <= 3 ? 1.1 : 0.98;
  const numeralWidth = slot.rank <= 3 ? 16.8 : 15;
  return [
    roundedFrame(0, 0, "#ddd3c0", "#fbf7ec"),
    glyph(90, 64, numeralScale, numeralGlyphs[slot.rank], "#171716", numeralWidth),
    glyph(90, 160, 1.18, wanGlyph, "url(#ink-red)", 15),
    tag("path", {
      d: "M 39 202 C 72 194, 108 195, 141 202",
      fill: "none",
      stroke: "#c9bba3",
      "stroke-width": 1.6,
      opacity: 0.18,
    }),
  ].join("");
}

const TONG_COLORS = {
  green: { outer: "#083f31", middle: "#0e7c4b", inner: "#0a4635", fill: "#fdfbf3" },
  red: { outer: "#8f0e1d", middle: "#d22532", inner: "#68111a", fill: "#fff8f0" },
  black: { outer: "#141817", middle: "#3a4640", inner: "#111312", fill: "#f5f1e9" },
};

function tongPalette(rank, index) {
  if (rank === 1) return { outer: "#083f31", middle: "#cf2231", inner: "#0b7449", fill: "#fffaf0" };
  if (rank === 2) return index === 0 ? TONG_COLORS.green : TONG_COLORS.red;
  if (rank === 3) return index === 1 ? TONG_COLORS.red : TONG_COLORS.green;
  if (rank === 5 && index === 2) return TONG_COLORS.red;
  if (rank === 6) return index < 2 ? TONG_COLORS.green : TONG_COLORS.red;
  if (rank === 7) return index < 3 ? TONG_COLORS.green : TONG_COLORS.red;
  if (rank === 8) return TONG_COLORS.black;
  if (rank === 9) return index % 3 === 1 ? TONG_COLORS.red : TONG_COLORS.green;
  return TONG_COLORS.green;
}

function tongSymbol(cx, cy, scale = 1, palette = { outer: "#126240", middle: "#126240", inner: "#0f3b30" }) {
  return tag(
    "g",
    { transform: `translate(${cx} ${cy}) scale(${scale})`, filter: "url(#printed-ink)" },
    [
      tag("circle", { cx: 2.5, cy: 3.1, r: 32.3, fill: "none", stroke: "#5b472f", "stroke-width": 9.8, opacity: 0.2 }),
      tag("circle", { cx: -0.8, cy: -0.9, r: 32, fill: "none", stroke: "#fffaf0", "stroke-width": 8.8, opacity: 0.94 }),
      tag("circle", { cx: 0, cy: 0, r: 31.2, fill: "#fffaf0", opacity: 0.18 }),
      tag("circle", { cx: 0, cy: 0, r: 29.1, fill: "none", stroke: palette.outer, "stroke-width": 7.8 }),
      tag("circle", { cx: 0, cy: 0, r: 23.2, fill: "none", stroke: "#161814", "stroke-width": 2.25, opacity: 0.42 }),
      tag("circle", { cx: 0, cy: 0, r: 19.2, fill: "none", stroke: palette.middle, "stroke-width": 6.5 }),
      tag("circle", { cx: 0, cy: 0, r: 13.1, fill: "none", stroke: "#fff7e8", "stroke-width": 3.2, opacity: 0.9 }),
      tag("circle", { cx: 0, cy: 0, r: 9.2, fill: "none", stroke: palette.outer, "stroke-width": 4.4 }),
      tag("circle", { cx: 0, cy: 0, r: 4.4, fill: "none", stroke: palette.middle, "stroke-width": 2.4 }),
      tag("circle", { cx: 0, cy: 0, r: 2, fill: palette.inner }),
      tag("path", { d: "M -19 -21 C -5 -29, 14 -28, 22 -14", fill: "none", stroke: "#ffffff", "stroke-width": 2.8, opacity: 0.48, "stroke-linecap": "round" }),
      tag("path", { d: "M -23 20 C -8 29, 12 28, 24 17", fill: "none", stroke: "#8a745b", "stroke-width": 2.5, opacity: 0.21, "stroke-linecap": "round" }),
      tag("path", { d: "M -28 -3 C -20 -6, -11 -7, -3 -6", fill: "none", stroke: "#fbf4e3", "stroke-width": 1.8, opacity: 0.45, "stroke-linecap": "round" }),
      tag("circle", { cx: -11.8, cy: -12.6, r: 1.9, fill: "#fffdf5", opacity: 0.5 }),
      tag("circle", { cx: 11.4, cy: 13.1, r: 1.45, fill: "#3b2e21", opacity: 0.13 }),
    ].join(""),
  );
}

function oneTiaoSymbol() {
  return tag(
    "g",
    { transform: "translate(90 124)", filter: "url(#ink-emboss)" },
    [
      tag("path", { d: "M 4 -74 C 38 -48, 43 4, 7 73 C -33 8, -34 -49, 4 -74 Z", fill: "#064b31", opacity: 0.28, transform: "translate(2 3)" }),
      tag("path", { d: "M 2 -77 C 38 -49, 42 4, 6 76 C -33 8, -35 -51, 2 -77 Z", fill: "url(#ink-green)" }),
      tag("path", { d: "M 1 -57 C -6 -27, -6 33, 7 61", fill: "none", stroke: "#8fd27a", "stroke-width": 7, "stroke-linecap": "round", opacity: 0.86 }),
      tag("path", { d: "M -24 -13 C -42 -26, -38 -54, -9 -37 C 16 -57, 39 -33, 13 -13 C 18 13, -17 14, -24 -13 Z", fill: "#e5f0de", opacity: 0.82 }),
      tag("path", { d: "M -16 -10 C 2 -19, 17 -20, 31 -13", fill: "none", stroke: "#bd1f2d", "stroke-width": 8, "stroke-linecap": "round" }),
      tag("circle", { cx: 18, cy: -25, r: 5.5, fill: "#141817" }),
    ].join(""),
  );
}

function tiaoSymbol(cx, cy, scale = 1, color = "#087843") {
  const highlight = color === "#bd1f2d" ? "#f07c82" : "#85c96f";
  const shade = color === "#bd1f2d" ? "#73121d" : "#064b31";
  const fill = color === "#bd1f2d" ? "url(#ink-red)" : "url(#ink-green)";
  const segmentCenters = [-31, 0, 31];
  const segments = segmentCenters
    .map((y) =>
      [
        tag("rect", { x: -13.6, y: y - 17.8, width: 27.2, height: 35.6, rx: 11.8, fill: shade, opacity: 0.18, transform: "translate(2.4 2.6)" }),
        tag("rect", { x: -14.1, y: y - 18.2, width: 28.2, height: 36.4, rx: 12.2, fill }),
        tag("path", { d: `M -6.6 ${y - 12} C -10 ${y - 3}, -10 ${y + 8}, -4.6 ${y + 13}`, fill: "none", stroke: highlight, "stroke-width": 4.5, "stroke-linecap": "round", opacity: 0.84 }),
        tag("path", { d: `M 6.2 ${y - 12} C 10.5 ${y - 3}, 10.4 ${y + 8}, 5.2 ${y + 13}`, fill: "none", stroke: "#072f22", "stroke-width": 2.35, "stroke-linecap": "round", opacity: 0.2 }),
        tag("ellipse", { cx: -4.7, cy: y - 11.5, rx: 8.8, ry: 4.1, fill: "#fff9e9", opacity: 0.34 }),
        tag("path", { d: `M -12 ${y - 2} C -4 ${y + 2}, 4 ${y + 2}, 12 ${y - 2}`, fill: "none", stroke: "#f7ecd4", "stroke-width": 2.2, "stroke-linecap": "round", opacity: 0.34 }),
      ].join(""),
    )
    .join("");
  return tag(
    "g",
    { transform: `translate(${cx} ${cy}) scale(${scale})`, filter: "url(#printed-ink)" },
    [
      tag("path", { d: "M -1 -50 C -5 -25, -5 25, -1 50", fill: "none", stroke: shade, "stroke-width": 11.2, "stroke-linecap": "round", opacity: 0.2, transform: "translate(2.2 2.4)" }),
      tag("path", { d: "M 0 -49 C -4 -23, -4 23, 0 49", fill: "none", stroke: "#f9f1dd", "stroke-width": 5.8, "stroke-linecap": "round", opacity: 0.52 }),
      segments,
      tag("path", { d: "M -12 -14 C -4 -10, 5 -10, 13 -14 M -12 14 C -4 18, 5 18, 13 14", fill: "none", stroke: "#fff4d8", "stroke-width": 3.2, "stroke-linecap": "round", opacity: 0.74 }),
      tag("path", { d: "M -10 -34 C -2 -37, 7 -37, 13 -33 M -11 34 C -2 38, 7 38, 13 34", fill: "none", stroke: "#173f2d", "stroke-width": 2.3, "stroke-linecap": "round", opacity: 0.17 }),
    ].join(""),
  );
}

function suitTile(slot) {
  if (slot.kind === "wan") return wanTile(slot);
  if (slot.kind === "tiao" && slot.rank === 1) return `${roundedFrame(0, 0, "#ddd3c0", "#fbf7ec")}${oneTiaoSymbol()}`;

  const positions = slot.kind === "tong" ? tongArrangement(slot.rank) : arrangement(slot.rank);
  const symbols = positions
    .map(([x, y], index) => {
      if (slot.kind === "tong") return tongSymbol(x, y, slot.rank > 7 ? 0.62 : slot.rank === 7 ? 0.66 : slot.rank > 3 ? 0.82 : 0.92, tongPalette(slot.rank, index));
      const isCenterRed = (slot.rank === 1 && index === 0) || (slot.rank === 5 && index === 2) || (slot.rank >= 7 && index === 4);
      return tiaoSymbol(x, y, slot.rank > 6 ? 0.68 : slot.rank > 3 ? 0.82 : 0.96, isCenterRed ? "#bd1f2d" : "#087843");
    })
    .join("");
  return `${roundedFrame(0, 0, "#ddd3c0", "#fbf7ec")}${symbols}`;
}

function windTile(slot) {
  const angles = { east: 0, south: 90, west: 180, north: 270 };
  const compass = tag(
    "g",
    { transform: "translate(90 124)" },
    [
      tag("circle", { cx: 0, cy: 0, r: 58, fill: "#f5efe0", stroke: "#263238", "stroke-width": 6 }),
      tag("path", { d: "M 0 -65 L 11 -25 L 0 -32 L -11 -25 Z", fill: "#263238" }),
      tag("path", { d: "M 65 0 L 25 11 L 32 0 L 25 -11 Z", fill: "#263238" }),
      tag("path", { d: "M 0 65 L -11 25 L 0 32 L 11 25 Z", fill: "#263238" }),
      tag("path", { d: "M -65 0 L -25 -11 L -32 0 L -25 11 Z", fill: "#263238" }),
      tag("path", { d: "M 0 -70 L 18 -2 L 0 12 L -18 -2 Z", fill: "#d1a83f", transform: `rotate(${angles[slot.wind]})` }),
      tag("circle", { cx: 0, cy: 0, r: 15, fill: "#16221f" }),
    ].join(""),
  );
  return `${roundedFrame(0, 0, "#6f7371", "#f5eddf")}${compass}`;
}

function dragonTile(slot) {
  const content = {
    red: [
      tag("path", { d: "M 90 49 C 119 76, 127 105, 113 132 C 101 156, 118 171, 90 199 C 62 171, 79 156, 67 132 C 53 105, 61 76, 90 49 Z", fill: "#bc2520" }),
      tag("path", { d: "M 90 72 C 104 96, 103 126, 89 150 C 78 130, 78 98, 90 72 Z", fill: "#ffd16b", opacity: 0.75 }),
    ].join(""),
    green: [
      tag("path", { d: "M 90 48 C 129 76, 133 128, 91 199 C 49 128, 51 77, 90 48 Z", fill: "#087a45" }),
      tag("path", { d: "M 90 64 C 78 104, 78 150, 92 183 M 64 111 C 84 109, 105 101, 121 82 M 61 146 C 86 146, 112 137, 127 118", fill: "none", stroke: "#9ee08d", "stroke-width": 7, "stroke-linecap": "round" }),
    ].join(""),
    white: [
      tag("circle", { cx: 90, cy: 124, r: 56, fill: "#ffffff", stroke: "#7592a4", "stroke-width": 8 }),
      tag("circle", { cx: 90, cy: 124, r: 34, fill: "none", stroke: "#d9c18b", "stroke-width": 6 }),
      tag("circle", { cx: 73, cy: 104, r: 10, fill: "#f7f7f2", opacity: 0.95 }),
    ].join(""),
  }[slot.dragon];
  const accent = slot.dragon === "red" ? "#c84f49" : slot.dragon === "green" ? "#4f9d65" : "#8799a5";
  return `${roundedFrame(0, 0, accent, "#f8f0df")}${content}`;
}

function petal(cx, cy, r, fill, rotate = 0) {
  return tag("ellipse", { cx, cy, rx: r * 0.48, ry: r, fill, transform: `rotate(${rotate} ${cx} ${cy})` });
}

function flowerTile(slot) {
  const commonStem = tag("path", { d: "M 90 184 C 88 153, 89 120, 96 85", fill: "none", stroke: "#27784a", "stroke-width": 7, "stroke-linecap": "round" });
  const art = {
    spring: tag("g", {}, [petal(90, 96, 22, "#ee7aa2", 0), petal(90, 96, 22, "#ee7aa2", 72), petal(90, 96, 22, "#ee7aa2", 144), petal(90, 96, 22, "#ee7aa2", 216), petal(90, 96, 22, "#ee7aa2", 288), tag("circle", { cx: 90, cy: 96, r: 10, fill: "#ffd86a" }), commonStem].join("")),
    summer: tag("g", {}, [tag("circle", { cx: 90, cy: 102, r: 37, fill: "#f2b94c" }), ...Array.from({ length: 12 }, (_, i) => tag("path", { d: "M 90 42 L 96 72 L 84 72 Z", fill: "#d06b2c", transform: `rotate(${i * 30} 90 102)` })), commonStem].join("")),
    autumn: tag("g", {}, [tag("path", { d: "M 91 52 C 128 75, 132 121, 93 190 C 56 128, 50 83, 91 52 Z", fill: "#c7673d" }), tag("path", { d: "M 91 68 C 83 110, 85 149, 94 180 M 72 109 H 111 M 77 137 H 108", stroke: "#8a3b25", "stroke-width": 6, fill: "none", "stroke-linecap": "round" })].join("")),
    winter: tag("g", {}, Array.from({ length: 6 }, (_, i) => tag("path", { d: "M 90 63 V 186 M 90 63 L 79 84 M 90 63 L 101 84 M 90 186 L 79 165 M 90 186 L 101 165", stroke: "#6aa7c8", "stroke-width": 7, fill: "none", "stroke-linecap": "round", transform: `rotate(${i * 30} 90 124)` })).join("")),
    plum: tag("g", {}, [petal(90, 110, 21, "#d45070", 0), petal(90, 110, 21, "#d45070", 72), petal(90, 110, 21, "#d45070", 144), petal(90, 110, 21, "#d45070", 216), petal(90, 110, 21, "#d45070", 288), tag("path", { d: "M 42 185 C 71 145, 109 103, 142 61", stroke: "#6e3b26", "stroke-width": 8, fill: "none", "stroke-linecap": "round" })].join("")),
    orchid: tag("g", {}, [tag("path", { d: "M 58 183 C 86 131, 117 94, 142 62 M 91 184 C 84 135, 82 95, 93 61 M 120 183 C 109 137, 109 100, 122 69", stroke: "#287d51", "stroke-width": 7, fill: "none", "stroke-linecap": "round" }), tag("path", { d: "M 77 94 C 51 82, 53 51, 89 74 C 121 50, 137 78, 104 97 C 108 129, 76 132, 77 94 Z", fill: "#8d5fb4" })].join("")),
    bamboo: tag("g", {}, [tag("path", { d: "M 74 190 V 55 M 108 190 V 65", stroke: "#167044", "stroke-width": 10, fill: "none", "stroke-linecap": "round" }), tag("path", { d: "M 58 93 H 91 M 59 137 H 91 M 94 113 H 125 M 94 157 H 126", stroke: "#8fcf72", "stroke-width": 6, "stroke-linecap": "round" })].join("")),
    chrysanthemum: tag("g", {}, [...Array.from({ length: 16 }, (_, i) => petal(90, 105, 28, i % 2 ? "#f4b84e" : "#e99a36", i * 22.5)), tag("circle", { cx: 90, cy: 105, r: 14, fill: "#8c5c18" }), commonStem].join("")),
  }[slot.flower];
  return `${roundedFrame(0, 0, "#b45f77", "#fff1c9")}${art}`;
}

function tileBody(slot) {
  if (slot.kind === "wan" || slot.kind === "tong" || slot.kind === "tiao") return suitTile(slot);
  if (slot.kind === "wind") return windTile(slot);
  if (slot.kind === "dragon") return dragonTile(slot);
  return flowerTile(slot);
}

const cells = tileSlots
  .map((slot, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    return local(col * cellWidth, row * cellHeight, tileBody(slot));
  })
  .join("\n");

const svg = [
  `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cellWidth}" height="${rows * cellHeight}" viewBox="0 0 ${cols * cellWidth} ${rows * cellHeight}">`,
  svgDefs(),
  tag("rect", { width: cols * cellWidth, height: rows * cellHeight, fill: "transparent" }),
  cells,
  "</svg>",
  "",
].join("\n");

function makeRealBlueFaceAtlas(source) {
  return source
    .replaceAll("#fffef8", "#fffdf5")
    .replaceAll("#fbf6ea", "#f5eddd")
    .replaceAll("#eadfcb", "#ded1bc")
    .replaceAll("#fff9ec", "#fff7e9")
    .replaceAll("#d8cbb4", "#d0c2aa")
    .replaceAll("#f7f1e5", "#f8efe1")
    .replaceAll("#fff7e8", "#fff5e4")
    .replaceAll("#e33a3c", "#dd242e")
    .replaceAll("#9e111c", "#7f0c15")
    .replaceAll("#0b8a52", "#00854b")
    .replaceAll("#075336", "#04462c")
    .replaceAll("#2d2b27", "#1a1815")
    .replaceAll("#121513", "#080a09")
    .replaceAll("#d22532", "#d51d2a")
    .replaceAll("#0e7c4b", "#007d48")
    .replaceAll("#3a4640", "#202724");
}

await mkdir(dirname(outputPath), { recursive: true });
await mkdir(dirname(realBlueOutputPath), { recursive: true });
await writeFile(outputPath, svg);
await writeFile(realBlueOutputPath, makeRealBlueFaceAtlas(svg));
console.log(`wrote ${outputPath}`);
console.log(`wrote ${realBlueOutputPath}`);
