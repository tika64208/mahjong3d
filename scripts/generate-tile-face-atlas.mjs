import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outputPath = resolve(__dirname, "../src/assets/tiles/tile-face-atlas.svg");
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
        { id: "face-porcelain", x: "-8%", y: "-8%", width: "116%", height: "116%" },
        [
          tag("feDropShadow", { dx: "0.85", dy: "1.15", stdDeviation: "0.75", "flood-color": "#917c62", "flood-opacity": "0.22" }),
          tag("feDropShadow", { dx: "-0.7", dy: "-0.65", stdDeviation: "0.45", "flood-color": "#ffffff", "flood-opacity": "0.6" }),
        ].join(""),
      ),
    ].join(""),
  );
}

function roundedFrame(x, y, accent = "#d9cfbd", fill = "#fbf7ec") {
  return [
    tag("rect", { x: x + 5, y: y + 7, width: cellWidth - 10, height: cellHeight - 14, rx: 20, fill: "#d8cdb9", opacity: 0.82 }),
    tag("rect", { x: x + 7, y: y + 6, width: cellWidth - 14, height: cellHeight - 13, rx: 20, fill: "#eee7d9", filter: "url(#face-porcelain)" }),
    tag("rect", { x: x + 10, y: y + 9, width: cellWidth - 20, height: cellHeight - 20, rx: 17, fill }),
    tag("rect", {
      x: x + 15,
      y: y + 15,
      width: cellWidth - 30,
      height: cellHeight - 30,
      rx: 14,
      fill: "none",
      stroke: accent,
      "stroke-width": 2.8,
      opacity: 0.72,
    }),
    tag("path", {
      d: `M ${x + 28} ${y + 28} C ${x + 63} ${y + 16}, ${x + 119} ${y + 17}, ${x + 151} ${y + 30}`,
      fill: "none",
      stroke: "#ffffff",
      "stroke-width": 3.6,
      opacity: 0.65,
    }),
    tag("path", {
      d: `M ${x + 29} ${y + 221} C ${x + 64} ${y + 232}, ${x + 118} ${y + 231}, ${x + 150} ${y + 219}`,
      fill: "none",
      stroke: "#cbbda6",
      "stroke-width": 2.8,
      opacity: 0.34,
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
      ...paths.map((d) => strokePath(d, "#927b61", width + 6, { opacity: 0.26, transform: "translate(2 2.5)" })),
      ...paths.map((d) => strokePath(d, "rgba(255,255,255,0.64)", width + 5)),
      ...paths.map((d) => strokePath(d, color, width, { filter: "url(#ink-emboss)" })),
    ].join(""),
  );
}

const numeralGlyphs = {
  1: ["M -40 2 C -18 -4, 14 -7, 42 -3"],
  2: ["M -30 -26 C -7 -34, 18 -34, 38 -25", "M -41 28 C -10 15, 18 10, 42 14"],
  3: ["M -38 -31 C -14 -37, 17 -37, 41 -31", "M -31 0 C -6 -7, 18 -7, 36 -1", "M -42 31 C -15 22, 16 20, 42 27"],
  4: ["M -38 -34 C -42 -2, -42 24, -35 42", "M -35 -31 C -6 -39, 17 -38, 43 -31", "M 35 -27 C 38 0, 35 21, 29 43", "M -30 10 C -5 3, 17 2, 38 7"],
  5: ["M -34 -37 C -5 -35, 20 -36, 42 -31", "M -22 -31 C -28 -7, -31 7, -35 28", "M -31 2 C -5 -5, 18 -3, 39 1", "M -42 36 C -10 26, 17 23, 40 29"],
  6: ["M -15 -40 C -2 -31, 9 -22, 20 -10", "M -42 1 C -15 -7, 16 -7, 41 0", "M -26 6 C -33 20, -40 34, -47 46", "M 28 5 C 21 20, 16 34, 10 47"],
  7: ["M -40 -31 C -10 -37, 19 -36, 43 -29", "M 23 -24 C 8 -3, -5 20, -17 44"],
  8: ["M -31 -31 C -13 -11, 0 7, 12 38", "M 31 -33 C 18 -10, 1 9, -25 39"],
  9: ["M -35 -35 C -10 -41, 15 -40, 39 -32", "M -24 -28 C -30 -6, -28 11, -18 23", "M -20 19 C 2 12, 22 11, 39 17", "M 31 -27 C 25 2, 12 27, -4 46"],
};

const wanGlyph = [
  "M -42 -40 C -13 -47, 18 -46, 42 -39",
  "M -26 -36 C -28 -24, -29 -12, -28 -2",
  "M 19 -36 C 17 -24, 17 -13, 18 -2",
  "M -38 -17 C -8 -25, 18 -24, 39 -18",
  "M -35 2 C -7 -5, 20 -5, 40 1",
  "M -31 -17 C -34 7, -34 30, -30 49",
  "M 32 -15 C 35 6, 31 30, 24 49",
  "M -22 20 C 1 14, 22 15, 39 20",
  "M -3 -16 C -5 8, -6 30, -7 50",
];

function wanTile(slot) {
  return [
    roundedFrame(0, 0, "#ddd3c0", "#fbf7ec"),
    glyph(90, 76, slot.rank <= 3 ? 0.74 : 0.68, numeralGlyphs[slot.rank], "#161818", slot.rank <= 3 ? 13 : 11),
    glyph(90, 161, 0.82, wanGlyph, "#c6202d", 12),
    tag("path", {
      d: "M 47 194 C 73 188, 110 189, 136 195",
      fill: "none",
      stroke: "#d8cdb9",
      "stroke-width": 2.5,
      opacity: 0.6,
    }),
  ].join("");
}

function tongPalette(rank, index) {
  if (rank === 1) return { outer: "#126240", middle: "#b71930", inner: "#126240" };
  if (rank === 2) return index === 0 ? { outer: "#126240", middle: "#126240", inner: "#0f3b30" } : { outer: "#b71930", middle: "#b71930", inner: "#64111b" };
  if (rank === 5 && index === 2) return { outer: "#b71930", middle: "#b71930", inner: "#64111b" };
  if ((rank === 6 || rank === 8) && index % 2 === 1) return { outer: "#b71930", middle: "#b71930", inner: "#64111b" };
  return { outer: "#126240", middle: "#126240", inner: "#0f3b30" };
}

function tongSymbol(cx, cy, scale = 1, palette = { outer: "#126240", middle: "#126240", inner: "#0f3b30" }) {
  return tag(
    "g",
    { transform: `translate(${cx} ${cy}) scale(${scale})`, filter: "url(#ink-emboss)" },
    [
      tag("circle", { cx: 2.2, cy: 2.6, r: 25, fill: "#8f7c65", opacity: 0.24 }),
      tag("circle", { cx: 0, cy: 0, r: 25.2, fill: "#fffdf6", stroke: "#d9cfbd", "stroke-width": 2.8 }),
      tag("circle", { cx: 0, cy: 0, r: 22.5, fill: "none", stroke: palette.outer, "stroke-width": 6.4 }),
      tag("circle", { cx: 0, cy: 0, r: 14.6, fill: "none", stroke: palette.middle, "stroke-width": 4.5 }),
      tag("circle", { cx: 0, cy: 0, r: 7.4, fill: "none", stroke: palette.outer, "stroke-width": 3.2 }),
      tag("circle", { cx: 0, cy: 0, r: 3.1, fill: palette.inner }),
      tag("path", { d: "M -13 -17 C -4 -23, 9 -22, 16 -14", fill: "none", stroke: "#ffffff", "stroke-width": 3.1, opacity: 0.55, "stroke-linecap": "round" }),
    ].join(""),
  );
}

function tiaoSymbol(cx, cy, scale = 1, color = "#087843") {
  const highlight = color === "#bd1f2d" ? "#f07c82" : "#85c96f";
  const shade = color === "#bd1f2d" ? "#70101c" : "#064b31";
  return tag(
    "g",
    { transform: `translate(${cx} ${cy}) scale(${scale})`, filter: "url(#ink-emboss)" },
    [
      tag("path", {
        d: "M -8 -35 C -15 -29, -15 -19, -10 -12 C -15 -5, -15 5, -10 12 C -15 20, -13 30, -5 35 C 0 38, 8 36, 11 29 C 8 22, 8 15, 13 9 C 8 2, 8 -5, 13 -12 C 8 -20, 9 -29, 2 -35 C -1 -38, -5 -38, -8 -35 Z",
        fill: shade,
        opacity: 0.34,
        transform: "translate(2 2.4)",
      }),
      tag("path", {
        d: "M -9 -36 C -16 -29, -16 -19, -10 -12 C -16 -5, -16 5, -10 12 C -16 20, -14 31, -5 36 C 1 39, 10 36, 13 28 C 9 22, 9 15, 15 9 C 9 2, 9 -5, 15 -12 C 9 -20, 10 -30, 2 -36 C -1 -39, -6 -39, -9 -36 Z",
        fill: color,
      }),
      tag("path", { d: "M -4 -27 C -8 -11, -8 9, -4 27", fill: "none", stroke: highlight, "stroke-width": 4.3, "stroke-linecap": "round", opacity: 0.82 }),
      tag("path", { d: "M -13 -13 H 12 M -13 0 H 13 M -13 13 H 12", stroke: "#f5eed9", "stroke-width": 3.9, "stroke-linecap": "round", opacity: 0.76 }),
    ].join(""),
  );
}

function suitTile(slot) {
  if (slot.kind === "wan") return wanTile(slot);

  const symbols = arrangement(slot.rank)
    .map(([x, y], index) => {
      if (slot.kind === "tong") return tongSymbol(x, y, slot.rank > 6 ? 0.72 : slot.rank > 3 ? 0.84 : 1.02, tongPalette(slot.rank, index));
      const isCenterRed = (slot.rank === 1 && index === 0) || (slot.rank === 5 && index === 2) || (slot.rank >= 7 && index === 4);
      return tiaoSymbol(x, y, slot.rank > 6 ? 0.66 : slot.rank > 3 ? 0.78 : 0.96, isCenterRed ? "#bd1f2d" : "#087843");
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

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, svg);
console.log(`wrote ${outputPath}`);
