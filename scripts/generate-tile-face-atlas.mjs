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
  return body ? `<${name} ${attrText}>${body}</${name}>` : `<${name} ${attrText}/>`;
}

function roundedFrame(x, y, accent = "#d0b77e", fill = "#f7efdc") {
  return [
    tag("rect", { x: x + 7, y: y + 7, width: cellWidth - 14, height: cellHeight - 14, rx: 18, fill }),
    tag("rect", {
      x: x + 20,
      y: y + 20,
      width: cellWidth - 40,
      height: cellHeight - 40,
      rx: 13,
      fill: "none",
      stroke: accent,
      "stroke-width": 7,
    }),
    tag("path", {
      d: `M ${x + 28} ${y + 34} C ${x + 60} ${y + 22}, ${x + 120} ${y + 22}, ${x + 152} ${y + 34}`,
      fill: "none",
      stroke: "#fff8e8",
      "stroke-width": 3,
      opacity: 0.65,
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

function wanSymbol(cx, cy, scale = 1) {
  const s = scale;
  const red = "#bd2f24";
  const dark = "#7f1615";
  return tag(
    "g",
    { transform: `translate(${cx} ${cy}) scale(${s})` },
    [
      tag("path", { d: "M 0 -21 L 23 -5 L 15 23 L -15 23 L -23 -5 Z", fill: "#f9d4bd", stroke: red, "stroke-width": 4 }),
      tag("path", { d: "M -10 -6 H 10 M -13 5 H 13 M -6 -15 V 17 M 6 -15 V 17", stroke: dark, "stroke-width": 4, "stroke-linecap": "round" }),
    ].join(""),
  );
}

function tongSymbol(cx, cy, scale = 1, color = "#1765b3") {
  return tag(
    "g",
    { transform: `translate(${cx} ${cy}) scale(${scale})` },
    [
      tag("circle", { cx: 0, cy: 0, r: 21, fill: "#f2efe3", stroke: color, "stroke-width": 7 }),
      tag("circle", { cx: 0, cy: 0, r: 12, fill: "none", stroke: "#d94a35", "stroke-width": 4 }),
      tag("circle", { cx: 0, cy: 0, r: 4.5, fill: color }),
    ].join(""),
  );
}

function tiaoSymbol(cx, cy, scale = 1) {
  return tag(
    "g",
    { transform: `translate(${cx} ${cy}) scale(${scale})` },
    [
      tag("path", { d: "M -8 -25 C -13 -8, -13 9, -8 26", fill: "none", stroke: "#137844", "stroke-width": 8, "stroke-linecap": "round" }),
      tag("path", { d: "M 8 -25 C 13 -8, 13 9, 8 26", fill: "none", stroke: "#0f9b5a", "stroke-width": 8, "stroke-linecap": "round" }),
      tag("path", { d: "M -18 -5 H 18 M -16 12 H 16", stroke: "#8ecf75", "stroke-width": 5, "stroke-linecap": "round" }),
    ].join(""),
  );
}

function suitTile(slot) {
  const fill = slot.kind === "wan" ? "#fff1df" : slot.kind === "tong" ? "#eef4f9" : "#eef8e9";
  const accent = slot.kind === "wan" ? "#cc6a47" : slot.kind === "tong" ? "#4f88c8" : "#5fae71";
  const symbols = arrangement(slot.rank)
    .map(([x, y], index) => {
      if (slot.kind === "wan") return wanSymbol(x, y, slot.rank > 6 ? 0.72 : slot.rank > 3 ? 0.82 : 0.98);
      if (slot.kind === "tong") return tongSymbol(x, y, slot.rank > 6 ? 0.68 : slot.rank > 3 ? 0.78 : 0.94, index % 2 ? "#19714c" : "#1765b3");
      return tiaoSymbol(x, y, slot.rank > 6 ? 0.62 : slot.rank > 3 ? 0.72 : 0.9);
    })
    .join("");
  return `${roundedFrame(0, 0, accent, fill)}${symbols}`;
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
  tag("rect", { width: cols * cellWidth, height: rows * cellHeight, fill: "transparent" }),
  cells,
  "</svg>",
  "",
].join("\n");

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, svg);
console.log(`wrote ${outputPath}`);
