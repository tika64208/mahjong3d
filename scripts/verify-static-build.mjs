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

console.log(`Static build check passed: ${assetRefs.length} asset references verified.`);
