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
