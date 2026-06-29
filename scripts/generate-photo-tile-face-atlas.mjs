import { execFile } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);
const __dirname = dirname(fileURLToPath(import.meta.url));
const defaultSourcePath = resolve(__dirname, "../src/assets/source/photo-tile-reference.jpeg");
const outputPath = resolve(__dirname, "../src/assets/skins/photo-reference/tile-face-atlas.svg");
const bumpOutputPath = resolve(__dirname, "../src/assets/skins/photo-reference/tile-face-bump-atlas.svg");
const cols = 7;
const rows = 6;
const cellWidth = 180;
const cellHeight = 248;
const referenceWidth = 2000;
const referenceHeight = 2000;

const tileSlots = [
  ...Array.from({ length: 9 }, (_, index) => ({ kind: "wan", rank: index + 1 })),
  ...Array.from({ length: 9 }, (_, index) => ({ kind: "tong", rank: index + 1 })),
  ...Array.from({ length: 9 }, (_, index) => ({ kind: "tiao", rank: index + 1 })),
  ...["east", "south", "west", "north"].map((wind) => ({ kind: "wind", wind })),
  ...["red", "green", "white"].map((dragon) => ({ kind: "dragon", dragon })),
  ...["spring", "summer", "autumn", "winter", "plum", "orchid", "bamboo", "chrysanthemum"].map((flower) => ({ kind: "flower", flower })),
];

const sourcePath = resolve(process.cwd(), process.argv.slice(2).find((arg) => !arg.startsWith("--")) ?? process.env.PHOTO_ATLAS_SOURCE ?? defaultSourcePath);

const grids = {
  wan: { x: 35, y: 414, w: 945, h: 572, cols: 9, rows: 4, marginX: 4, marginY: 4 },
  tiao: { x: 1001, y: 414, w: 945, h: 572, cols: 9, rows: 4, marginX: 4, marginY: 4 },
  honor: { x: 35, y: 1014, w: 955, h: 572, cols: 9, rows: 4, marginX: 4, marginY: 4 },
  tong: { x: 1013, y: 1014, w: 954, h: 572, cols: 9, rows: 4, marginX: 6, marginY: 6 },
};

const cropMap = {
  wan: {
    1: gridCrop("wan", 6, 0),
    2: gridCrop("wan", 6, 1),
    3: gridCrop("wan", 6, 2),
    4: gridCrop("wan", 6, 3),
    5: gridCrop("wan", 4, 1),
    6: gridCrop("wan", 1, 0),
    7: gridCrop("wan", 1, 1),
    8: gridCrop("wan", 1, 2),
    9: gridCrop("wan", 1, 3),
  },
  tong: {
    1: gridCrop("tong", 1, 3),
    2: gridCrop("tong", 1, 2),
    3: gridCrop("tong", 1, 1),
    4: gridCrop("tong", 1, 0),
    5: gridCrop("tong", 4, 0),
    6: gridCrop("tong", 6, 3),
    7: gridCrop("tong", 6, 2),
    8: gridCrop("tong", 6, 1),
    9: gridCrop("tong", 6, 0),
  },
  tiao: {
    1: gridCrop("tiao", 6, 0),
    2: gridCrop("tiao", 6, 1),
    3: gridCrop("tiao", 6, 2),
    4: gridCrop("tiao", 6, 3),
    5: gridCrop("tiao", 4, 1),
    6: gridCrop("tiao", 1, 0),
    7: gridCrop("tiao", 1, 1),
    8: gridCrop("tiao", 1, 2),
    9: gridCrop("tiao", 1, 3),
  },
  wind: {
    east: gridCrop("honor", 1, 0),
    south: gridCrop("honor", 1, 1),
    west: gridCrop("honor", 1, 2),
    north: gridCrop("honor", 1, 3),
  },
  dragon: {
    red: gridCrop("honor", 4, 1),
    green: gridCrop("honor", 6, 0),
    white: gridCrop("honor", 6, 1),
  },
  flower: {
    spring: gridCrop("honor", 5, 2),
    summer: gridCrop("honor", 6, 2),
    autumn: gridCrop("honor", 7, 2),
    winter: gridCrop("honor", 8, 2),
    plum: gridCrop("honor", 5, 3),
    orchid: gridCrop("honor", 6, 3),
    bamboo: gridCrop("honor", 7, 3),
    chrysanthemum: gridCrop("honor", 8, 3),
  },
};

function gridCrop(gridName, col, row) {
  const grid = grids[gridName];
  const cellWidth = grid.w / grid.cols;
  const cellHeight = grid.h / grid.rows;
  return {
    x: grid.x + col * cellWidth + grid.marginX,
    y: grid.y + row * cellHeight + grid.marginY,
    w: cellWidth - grid.marginX * 2,
    h: cellHeight - grid.marginY * 2,
  };
}

function tag(name, attrs = {}, body = "") {
  const attrText = Object.entries(attrs)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}="${String(value).replaceAll("&", "&amp;").replaceAll('"', "&quot;")}"`)
    .join(" ");
  const openTag = attrText ? `<${name} ${attrText}>` : `<${name}>`;
  return body ? `${openTag}${body}</${name}>` : attrText ? `<${name} ${attrText}/>` : `<${name}/>`;
}

function svgDataUrl(svg) {
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

function crispTongDefs() {
  return tag(
    "defs",
    {},
    [
      tag(
        "filter",
        { id: "printed-ink", x: "-16%", y: "-16%", width: "132%", height: "132%" },
        [
          tag("feTurbulence", { type: "fractalNoise", baseFrequency: "0.11", numOctaves: "2", seed: "23", result: "grain" }),
          tag("feDisplacementMap", { in: "SourceGraphic", in2: "grain", scale: "0.24", xChannelSelector: "R", yChannelSelector: "G", result: "pressed" }),
          tag("feDropShadow", { dx: "0.9", dy: "1.05", stdDeviation: "0.28", "flood-color": "#49331f", "flood-opacity": "0.22" }),
          tag("feDropShadow", { dx: "-0.36", dy: "-0.36", stdDeviation: "0.22", "flood-color": "#ffffff", "flood-opacity": "0.5" }),
        ].join(""),
      ),
      tag(
        "filter",
        { id: "face-porcelain", x: "-8%", y: "-8%", width: "116%", height: "116%" },
        [
          tag("feDropShadow", { dx: "0.85", dy: "1.15", stdDeviation: "0.75", "flood-color": "#917c62", "flood-opacity": "0.2" }),
          tag("feDropShadow", { dx: "-0.7", dy: "-0.65", stdDeviation: "0.45", "flood-color": "#ffffff", "flood-opacity": "0.58" }),
        ].join(""),
      ),
      tag(
        "linearGradient",
        { id: "ivory-face", x1: "0", y1: "0", x2: "1", y2: "1" },
        [
          tag("stop", { offset: "0%", "stop-color": "#fffef9" }),
          tag("stop", { offset: "50%", "stop-color": "#fbf8ef" }),
          tag("stop", { offset: "100%", "stop-color": "#eadfca" }),
        ].join(""),
      ),
      tag(
        "radialGradient",
        { id: "ivory-polish", cx: "34%", cy: "22%", r: "78%" },
        [
          tag("stop", { offset: "0%", "stop-color": "#ffffff", "stop-opacity": "0.78" }),
          tag("stop", { offset: "48%", "stop-color": "#fff9ec", "stop-opacity": "0.35" }),
          tag("stop", { offset: "100%", "stop-color": "#d8cbb4", "stop-opacity": "0.5" }),
        ].join(""),
      ),
    ].join(""),
  );
}

function crispTongFrame() {
  return [
    tag("rect", { x: 3, y: 4, width: cellWidth - 6, height: cellHeight - 8, rx: 24, fill: "#aa9b82", opacity: 0.18 }),
    tag("rect", { x: 4, y: 2, width: cellWidth - 8, height: cellHeight - 8, rx: 26, fill: "#eee8da", filter: "url(#face-porcelain)" }),
    tag("rect", { x: 7, y: 5, width: cellWidth - 14, height: cellHeight - 15, rx: 22, fill: "url(#ivory-face)" }),
    tag("rect", { x: 7, y: 5, width: cellWidth - 14, height: cellHeight - 15, rx: 22, fill: "url(#ivory-polish)", opacity: 0.5 }),
    tag("path", {
      d: "M 23 31 C 54 17, 128 18, 158 32",
      fill: "none",
      stroke: "#fffef8",
      "stroke-width": 4.4,
      opacity: 0.48,
    }),
    tag("path", {
      d: "M 22 219 C 58 233, 122 232, 158 217",
      fill: "none",
      stroke: "#d9cfbd",
      "stroke-width": 2,
      opacity: 0.14,
    }),
  ].join("");
}

const TONG_COLORS = {
  green: { outer: "#073f31", middle: "#0d7a47", inner: "#092f26", fill: "#fbf8ef" },
  red: { outer: "#8f111d", middle: "#d22a34", inner: "#68111a", fill: "#fff8f0" },
  black: { outer: "#141817", middle: "#404941", inner: "#101312", fill: "#f5f1e9" },
};

function crispTongArrangement(rank) {
  const points = {
    1: [[90, 124]],
    2: [[90, 82], [90, 164]],
    3: [[61, 73], [90, 124], [119, 175]],
    4: [[58, 82], [122, 82], [58, 166], [122, 166]],
    5: [[58, 76], [122, 76], [90, 124], [58, 172], [122, 172]],
    6: [[58, 66], [122, 66], [58, 124], [122, 124], [58, 182], [122, 182]],
    7: [[48, 62], [90, 62], [132, 62], [58, 124], [122, 124], [58, 186], [122, 186]],
    8: [[58, 55], [122, 55], [58, 101], [122, 101], [58, 149], [122, 149], [58, 195], [122, 195]],
    9: [[50, 58], [90, 58], [130, 58], [50, 124], [90, 124], [130, 124], [50, 190], [90, 190], [130, 190]],
  };
  return points[rank];
}

function crispTongPalette(rank, index) {
  if (rank === 1) return { outer: "#073f31", middle: "#c51e2d", inner: "#0a6e43", fill: "#fffaf0" };
  if (rank === 2) return TONG_COLORS.green;
  if (rank === 3) return [TONG_COLORS.green, TONG_COLORS.red, TONG_COLORS.black][index];
  if (rank === 4) return [TONG_COLORS.green, TONG_COLORS.black, TONG_COLORS.black, TONG_COLORS.green][index];
  if (rank === 5) return [TONG_COLORS.green, TONG_COLORS.black, TONG_COLORS.red, TONG_COLORS.black, TONG_COLORS.green][index];
  if (rank === 6) return index < 2 ? TONG_COLORS.green : TONG_COLORS.red;
  if (rank === 7) return index < 3 ? TONG_COLORS.green : TONG_COLORS.red;
  if (rank === 8) return TONG_COLORS.black;
  if (rank === 9) return index < 3 ? TONG_COLORS.black : index < 6 ? TONG_COLORS.red : TONG_COLORS.green;
  return TONG_COLORS.green;
}

function crispTongSymbol(cx, cy, scale = 1, palette = TONG_COLORS.green) {
  return tag(
    "g",
    { transform: `translate(${cx} ${cy}) scale(${scale})`, filter: "url(#printed-ink)" },
    [
      tag("circle", { cx: 2.1, cy: 2.5, r: 28.5, fill: "none", stroke: "#5b4630", "stroke-width": 8, opacity: 0.18 }),
      tag("circle", { cx: -0.7, cy: -0.8, r: 28.9, fill: "none", stroke: "#fff8e8", "stroke-width": 7.1, opacity: 0.95 }),
      tag("circle", { cx: 0, cy: 0, r: 28.2, fill: palette.fill, opacity: 0.24 }),
      tag("circle", { cx: 0, cy: 0, r: 25.8, fill: "none", stroke: palette.outer, "stroke-width": 6.2 }),
      tag("circle", { cx: 0, cy: 0, r: 20.6, fill: "none", stroke: "#101312", "stroke-width": 2.6, opacity: 0.78 }),
      tag("circle", { cx: 0, cy: 0, r: 16.2, fill: "none", stroke: palette.middle, "stroke-width": 5.9 }),
      tag("circle", { cx: 0, cy: 0, r: 10.6, fill: "none", stroke: "#fff6e4", "stroke-width": 3.1, opacity: 0.95 }),
      tag("circle", { cx: 0, cy: 0, r: 7.1, fill: "none", stroke: palette.outer, "stroke-width": 4.4 }),
      tag("circle", { cx: 0, cy: 0, r: 3.1, fill: palette.inner }),
      tag("path", { d: "M -18.5 -18.5 C -4 -27, 12 -26, 20 -12.5", fill: "none", stroke: "#ffffff", "stroke-width": 2.2, opacity: 0.4, "stroke-linecap": "round" }),
      tag("path", { d: "M -20.5 17.5 C -7 25.5, 12 25.5, 21.5 14.5", fill: "none", stroke: "#715a42", "stroke-width": 2.05, opacity: 0.18, "stroke-linecap": "round" }),
    ].join(""),
  );
}

function oneTongSymbol() {
  return tag(
    "g",
    { transform: "translate(90 124)", filter: "url(#printed-ink)" },
    [
      tag("circle", { cx: 2.2, cy: 2.7, r: 60, fill: "none", stroke: "#5b4630", "stroke-width": 10, opacity: 0.18 }),
      tag("circle", { cx: -0.8, cy: -1, r: 60, fill: "none", stroke: "#fff9e8", "stroke-width": 8.5, opacity: 0.95 }),
      tag("circle", { cx: 0, cy: 0, r: 56, fill: "none", stroke: "#073f31", "stroke-width": 8.2 }),
      tag("circle", { cx: 0, cy: 0, r: 46, fill: "none", stroke: "#0d7a47", "stroke-width": 5.4 }),
      tag("circle", { cx: 0, cy: 0, r: 37, fill: "none", stroke: "#073f31", "stroke-width": 4.1, "stroke-dasharray": "5 5", opacity: 0.96 }),
      tag("circle", { cx: 0, cy: 0, r: 29, fill: "none", stroke: "#fff7df", "stroke-width": 6.4, opacity: 0.88 }),
      tag("circle", { cx: 0, cy: 0, r: 22.5, fill: "none", stroke: "#c51e2d", "stroke-width": 7.5 }),
      tag("circle", { cx: 0, cy: 0, r: 12.5, fill: "none", stroke: "#fff7df", "stroke-width": 5.2 }),
      tag("circle", { cx: 0, cy: 0, r: 6.6, fill: "#c51e2d" }),
      tag("path", { d: "M -34 -34 C -8 -49, 22 -45, 39 -22", fill: "none", stroke: "#ffffff", "stroke-width": 3.1, opacity: 0.42, "stroke-linecap": "round" }),
      tag("path", { d: "M -39 31 C -11 47, 25 44, 42 18", fill: "none", stroke: "#715a42", "stroke-width": 2.7, opacity: 0.18, "stroke-linecap": "round" }),
    ].join(""),
  );
}

function crispTongTileDataUrl(rank) {
  const symbols =
    rank === 1
      ? oneTongSymbol()
      : crispTongArrangement(rank)
          .map(([x, y], index) => crispTongSymbol(x, y, rank > 7 ? 0.67 : rank === 7 ? 0.71 : rank > 3 ? 0.86 : 0.96, crispTongPalette(rank, index)))
          .join("");
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${cellWidth}" height="${cellHeight}" viewBox="0 0 ${cellWidth} ${cellHeight}">`,
    crispTongDefs(),
    crispTongFrame(),
    symbols,
    "</svg>",
  ].join("");
  return svgDataUrl(svg);
}

function pngSize(buffer) {
  if (buffer.toString("ascii", 1, 4) !== "PNG") return undefined;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function jpegSize(buffer) {
  if (buffer[0] !== 0xff || buffer[1] !== 0xd8) return undefined;
  let offset = 2;
  while (offset < buffer.length) {
    if (buffer[offset] !== 0xff) return undefined;
    const marker = buffer[offset + 1];
    const length = buffer.readUInt16BE(offset + 2);
    if ((marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7) || (marker >= 0xc9 && marker <= 0xcb) || (marker >= 0xcd && marker <= 0xcf)) {
      return { width: buffer.readUInt16BE(offset + 7), height: buffer.readUInt16BE(offset + 5) };
    }
    offset += 2 + length;
  }
  return undefined;
}

function imageSize(buffer) {
  return pngSize(buffer) ?? jpegSize(buffer) ?? { width: referenceWidth, height: referenceHeight };
}

function cropForSlot(slot) {
  if (slot.kind === "wan" || slot.kind === "tong" || slot.kind === "tiao") return cropMap[slot.kind][slot.rank];
  if (slot.kind === "wind") return cropMap.wind[slot.wind];
  if (slot.kind === "dragon") return cropMap.dragon[slot.dragon];
  return cropMap.flower[slot.flower];
}

function scaledCrop(crop, sourceSize) {
  const scaleX = sourceSize.width / referenceWidth;
  const scaleY = sourceSize.height / referenceHeight;
  return {
    x: crop.x * scaleX,
    y: crop.y * scaleY,
    w: crop.w * scaleX,
    h: crop.h * scaleY,
  };
}

async function cropTileImage(slot, index, sourceSize, tempDir) {
  if (slot.kind === "tong") return crispTongTileDataUrl(slot.rank);

  const crop = scaledCrop(cropForSlot(slot), sourceSize);
  const cropPath = resolve(tempDir, `tile-${String(index).padStart(2, "0")}.png`);
  await execFileAsync("sips", [
    "-c",
    String(Math.round(crop.h)),
    String(Math.round(crop.w)),
    "--cropOffset",
    String(Math.round(crop.y)),
    String(Math.round(crop.x)),
    sourcePath,
    "--out",
    cropPath,
  ]);
  const buffer = await readFile(cropPath);
  return `data:image/png;base64,${buffer.toString("base64")}`;
}

function renderCell(tileDataUrl, index, bump = false) {
  const col = index % cols;
  const row = Math.floor(index / cols);
  const cellX = col * cellWidth;
  const cellY = row * cellHeight;
  const clipId = `clip-${index}`;
  return [
    tag("clipPath", { id: clipId }, tag("rect", { x: cellX + 3, y: cellY + 3, width: cellWidth - 6, height: cellHeight - 6, rx: 18 })),
    tag("rect", { x: cellX, y: cellY, width: cellWidth, height: cellHeight, rx: 20, fill: bump ? "#dddddd" : "#f7f2e7" }),
    tag("image", {
      href: tileDataUrl,
      x: cellX + 4,
      y: cellY + 4,
      width: cellWidth - 8,
      height: cellHeight - 8,
      preserveAspectRatio: "none",
      "clip-path": `url(#${clipId})`,
      filter: bump ? "url(#photo-bump)" : undefined,
    }),
  ].join("");
}

function renderAtlas(tileDataUrls, bump = false) {
  const cells = tileDataUrls.map((tileDataUrl, index) => renderCell(tileDataUrl, index, bump)).join("\n");
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cellWidth}" height="${rows * cellHeight}" viewBox="0 0 ${cols * cellWidth} ${rows * cellHeight}">`,
    tag(
      "defs",
      {},
      [
        tag(
          "filter",
          { id: "photo-bump", "color-interpolation-filters": "sRGB" },
          [
            tag("feColorMatrix", { type: "saturate", values: 0 }),
            tag(
              "feComponentTransfer",
              {},
              [
                tag("feFuncR", { type: "linear", slope: 1.4, intercept: -0.16 }),
                tag("feFuncG", { type: "linear", slope: 1.4, intercept: -0.16 }),
                tag("feFuncB", { type: "linear", slope: 1.4, intercept: -0.16 }),
              ].join(""),
            ),
          ].join(""),
        ),
      ].join(""),
    ),
    tag("rect", { width: cols * cellWidth, height: rows * cellHeight, fill: "transparent" }),
    cells,
    "</svg>",
    "",
  ].join("\n");
}

const sourceBuffer = await readFile(sourcePath);
const sourceSize = imageSize(sourceBuffer);
const tempDir = await mkdtemp(resolve(tmpdir(), "longyan-photo-atlas-"));

try {
  const tileDataUrls = [];
  for (const [index, slot] of tileSlots.entries()) {
    tileDataUrls.push(await cropTileImage(slot, index, sourceSize, tempDir));
  }

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, renderAtlas(tileDataUrls, false));
  await writeFile(bumpOutputPath, renderAtlas(tileDataUrls, true));
  console.log(`wrote ${outputPath}`);
  console.log(`wrote ${bumpOutputPath}`);
} finally {
  await rm(tempDir, { recursive: true, force: true });
}
