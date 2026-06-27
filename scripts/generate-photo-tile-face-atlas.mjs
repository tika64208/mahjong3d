import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const defaultSourcePath = resolve(__dirname, "../src/assets/source/photo-tile-reference.png");
const outputPath = resolve(__dirname, "../src/assets/skins/photo-reference/tile-face-atlas.svg");
const bumpOutputPath = resolve(__dirname, "../src/assets/skins/photo-reference/tile-face-bump-atlas.svg");
const cols = 7;
const rows = 6;
const cellWidth = 180;
const cellHeight = 248;
const referenceWidth = 1398;
const referenceHeight = 836;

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
  wan: { x: 13, y: 14, stepX: 74.6, stepY: 98.8, w: 72.8, h: 94.5 },
  tiao: { x: 699, y: 14, stepX: 73.2, stepY: 98.8, w: 71.8, h: 94.5 },
  honor: { x: 14, y: 423, stepX: 74.2, stepY: 99.8, w: 72.6, h: 95.8 },
  tong: { x: 699, y: 423, stepX: 74.2, stepY: 99.8, w: 72.6, h: 95.8 },
};

const cropMap = {
  wan: {
    1: gridCrop("wan", 5, 0),
    2: gridCrop("wan", 5, 1),
    3: gridCrop("wan", 5, 2),
    4: gridCrop("wan", 5, 3),
    5: gridCrop("wan", 4, 0),
    6: gridCrop("wan", 0, 0),
    7: gridCrop("wan", 0, 1),
    8: gridCrop("wan", 0, 2),
    9: gridCrop("wan", 0, 3),
  },
  tong: {
    1: gridCrop("tong", 0, 3),
    2: gridCrop("tong", 0, 2),
    3: gridCrop("tong", 0, 1),
    4: gridCrop("tong", 0, 0),
    5: gridCrop("tong", 4, 0),
    6: gridCrop("tong", 5, 0),
    7: gridCrop("tong", 5, 2),
    8: gridCrop("tong", 5, 1),
    9: gridCrop("tong", 5, 3),
  },
  tiao: {
    1: gridCrop("tiao", 5, 0),
    2: gridCrop("tiao", 0, 2),
    3: gridCrop("tiao", 5, 2),
    4: gridCrop("tiao", 5, 3),
    5: gridCrop("tiao", 4, 0),
    6: gridCrop("tiao", 0, 1),
    7: gridCrop("tiao", 0, 3),
    8: gridCrop("tiao", 0, 0),
    9: gridCrop("tiao", 1, 3),
  },
  wind: {
    east: gridCrop("honor", 0, 0),
    south: gridCrop("honor", 0, 1),
    west: gridCrop("honor", 0, 2),
    north: gridCrop("honor", 0, 3),
  },
  dragon: {
    red: gridCrop("honor", 4, 0),
    green: gridCrop("honor", 5, 0),
    white: gridCrop("honor", 5, 1),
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
  return {
    x: grid.x + col * grid.stepX,
    y: grid.y + row * grid.stepY,
    w: grid.w,
    h: grid.h,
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

function imageMime(path) {
  const ext = extname(path).toLowerCase();
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".webp") return "image/webp";
  return "image/png";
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

function renderCell(slot, index, sourceSize, bump = false) {
  const col = index % cols;
  const row = Math.floor(index / cols);
  const cellX = col * cellWidth;
  const cellY = row * cellHeight;
  const crop = scaledCrop(cropForSlot(slot), sourceSize);
  const scaleX = cellWidth / crop.w;
  const scaleY = cellHeight / crop.h;
  const translateX = cellX - crop.x * scaleX;
  const translateY = cellY - crop.y * scaleY;
  const clipId = `clip-${index}`;
  return [
    tag("clipPath", { id: clipId }, tag("rect", { x: cellX + 3, y: cellY + 3, width: cellWidth - 6, height: cellHeight - 6, rx: 18 })),
    tag("rect", { x: cellX, y: cellY, width: cellWidth, height: cellHeight, rx: 20, fill: bump ? "#dddddd" : "#f7f2e7" }),
    tag("use", {
      href: "#source-photo",
      transform: `matrix(${scaleX.toFixed(6)} 0 0 ${scaleY.toFixed(6)} ${translateX.toFixed(3)} ${translateY.toFixed(3)})`,
      "clip-path": `url(#${clipId})`,
      filter: bump ? "url(#photo-bump)" : undefined,
    }),
  ].join("");
}

function renderAtlas(sourceDataUrl, sourceSize, bump = false) {
  const cells = tileSlots.map((slot, index) => renderCell(slot, index, sourceSize, bump)).join("\n");
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cellWidth}" height="${rows * cellHeight}" viewBox="0 0 ${cols * cellWidth} ${rows * cellHeight}">`,
    tag(
      "defs",
      {},
      [
        tag("image", { id: "source-photo", href: sourceDataUrl, x: 0, y: 0, width: sourceSize.width, height: sourceSize.height, preserveAspectRatio: "none" }),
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
const sourceDataUrl = `data:${imageMime(sourcePath)};base64,${sourceBuffer.toString("base64")}`;

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, renderAtlas(sourceDataUrl, sourceSize, false));
await writeFile(bumpOutputPath, renderAtlas(sourceDataUrl, sourceSize, true));
console.log(`wrote ${outputPath}`);
console.log(`wrote ${bumpOutputPath}`);
