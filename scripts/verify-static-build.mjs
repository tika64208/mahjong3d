import { access, readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const distDir = path.join(root, "dist");
const indexPath = path.join(distDir, "index.html");

const requiredScreenshotPaths = [
  "docs/screenshots/ui-demo.png",
  "docs/screenshots/rob-kong-response.png",
  "docs/screenshots/three-gold-settlement.png",
  "docs/screenshots/qiang-jin-response.png",
  "docs/screenshots/wall-draw-settlement.png",
];

const bundleBudgets = {
  mainEntryJsBytes: 75 * 1024,
  i18nChunkJsBytes: 20 * 1024,
  sceneChunkJsBytes: 80 * 1024,
  singleJsChunkBytes: 750 * 1024,
  totalJsBytes: 1175 * 1024,
};

async function exists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

function collectAssetRefs(indexHtml) {
  const refs = new Set();
  const refPattern = /\b(?:src|href)="([^"]+)"/g;
  for (const match of indexHtml.matchAll(refPattern)) {
    const ref = match[1];
    if (ref.startsWith("http:") || ref.startsWith("https:") || ref.startsWith("data:")) continue;
    if (ref.startsWith("#")) continue;
    refs.add(ref);
  }
  return [...refs];
}

function fail(message) {
  console.error(`Static build check failed: ${message}`);
  process.exit(1);
}

function formatKiB(bytes) {
  return `${(bytes / 1024).toFixed(1)} KiB`;
}

if (!(await exists(indexPath))) {
  fail("dist/index.html is missing. Run npm run build first.");
}

const indexHtml = await readFile(indexPath, "utf8");
const assetRefs = collectAssetRefs(indexHtml);

if (assetRefs.length === 0) {
  fail("dist/index.html does not reference any local assets.");
}

for (const ref of assetRefs) {
  if (ref.startsWith("/")) {
    fail(`asset reference ${ref} is absolute; GitLab Pages subpaths need relative references.`);
  }

  const normalizedRef = ref.startsWith("./") ? ref.slice(2) : ref;
  const assetPath = path.join(distDir, normalizedRef);
  if (!(await exists(assetPath))) {
    fail(`referenced asset ${ref} is missing from dist.`);
  }
}

const assetsDir = path.join(distDir, "assets");
const assetFiles = (await exists(assetsDir)) ? await readdir(assetsDir) : [];
if (!assetFiles.some((file) => file.endsWith(".js"))) {
  fail("dist/assets does not contain JavaScript chunks.");
}
if (!assetFiles.some((file) => file.endsWith(".css"))) {
  fail("dist/assets does not contain CSS output.");
}

const jsAssetFiles = assetFiles.filter((file) => file.endsWith(".js"));
const jsStats = await Promise.all(
  jsAssetFiles.map(async (file) => ({
    file,
    size: (await stat(path.join(assetsDir, file))).size,
  })),
);
const totalJsBytes = jsStats.reduce((sum, entry) => sum + entry.size, 0);
const oversizedChunk = jsStats.find((entry) => entry.size > bundleBudgets.singleJsChunkBytes);
if (oversizedChunk) {
  fail(
    `${oversizedChunk.file} is ${formatKiB(oversizedChunk.size)}, above the ${formatKiB(bundleBudgets.singleJsChunkBytes)} single JS chunk budget.`,
  );
}

const mainEntry = jsStats.find((entry) => /^index-.+\.js$/.test(entry.file));
if (!mainEntry) {
  fail("main app entry chunk index-*.js is missing.");
}
if (mainEntry.size > bundleBudgets.mainEntryJsBytes) {
  fail(`${mainEntry.file} is ${formatKiB(mainEntry.size)}, above the ${formatKiB(bundleBudgets.mainEntryJsBytes)} main entry budget.`);
}

const sceneChunk = jsStats.find((entry) => /^MahjongScene-.+\.js$/.test(entry.file));
if (!sceneChunk) {
  fail("lazy 3D scene chunk MahjongScene-*.js is missing.");
}
if (sceneChunk.size > bundleBudgets.sceneChunkJsBytes) {
  fail(`${sceneChunk.file} is ${formatKiB(sceneChunk.size)}, above the ${formatKiB(bundleBudgets.sceneChunkJsBytes)} scene chunk budget.`);
}

const i18nChunk = jsStats.find((entry) => /^i18n-.+\.js$/.test(entry.file));
if (!i18nChunk) {
  fail("i18n chunk i18n-*.js is missing.");
}
if (i18nChunk.size > bundleBudgets.i18nChunkJsBytes) {
  fail(`${i18nChunk.file} is ${formatKiB(i18nChunk.size)}, above the ${formatKiB(bundleBudgets.i18nChunkJsBytes)} i18n chunk budget.`);
}

if (totalJsBytes > bundleBudgets.totalJsBytes) {
  fail(`total JavaScript is ${formatKiB(totalJsBytes)}, above the ${formatKiB(bundleBudgets.totalJsBytes)} total JS budget.`);
}

for (const screenshotPath of requiredScreenshotPaths) {
  const absolutePath = path.join(root, screenshotPath);
  if (!(await exists(absolutePath))) {
    fail(`${screenshotPath} is missing.`);
  }
  const fileStat = await stat(absolutePath);
  if (fileStat.size <= 0) {
    fail(`${screenshotPath} is empty.`);
  }
}

console.log(
  `Static build check passed: ${assetRefs.length} asset references verified; JS ${formatKiB(totalJsBytes)} total, ${formatKiB(
    mainEntry.size,
  )} main entry, ${formatKiB(i18nChunk.size)} i18n chunk, ${formatKiB(sceneChunk.size)} scene chunk.`,
);
