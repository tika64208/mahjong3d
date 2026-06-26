import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Scene,
  TorusGeometry,
} from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";

globalThis.FileReader = class {
  result = null;
  onloadend = null;

  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = buffer;
      this.onloadend?.();
    });
  }

  readAsDataURL(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = `data:${blob.type || "application/octet-stream"};base64,${Buffer.from(buffer).toString("base64")}`;
      this.onloadend?.();
    });
  }
};

const __dirname = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(__dirname, "../src/assets/models");

const material = {
  wood: new MeshStandardMaterial({
    name: "table-wood-pbr",
    color: "#5f351f",
    roughness: 0.48,
    metalness: 0.03,
  }),
  felt: new MeshStandardMaterial({
    name: "table-felt-pbr",
    color: "#1e664e",
    roughness: 0.94,
    metalness: 0.01,
  }),
  gold: new MeshStandardMaterial({
    name: "brushed-gold-pbr",
    color: "#d6a63b",
    roughness: 0.22,
    metalness: 0.82,
  }),
  ring: new MeshStandardMaterial({
    name: "center-ring-pbr",
    color: "#dfc26f",
    roughness: 0.32,
    metalness: 0.45,
    transparent: true,
    opacity: 0.46,
  }),
  tileBack: new MeshStandardMaterial({
    name: "tile-back-pbr",
    color: "#1f6654",
    roughness: 0.72,
    metalness: 0.02,
  }),
  tileBackAccent: new MeshStandardMaterial({
    name: "tile-back-accent-pbr",
    color: "#d6b15a",
    roughness: 0.32,
    metalness: 0.46,
  }),
};

function mesh(name, geometry, meshMaterial, position, rotation = [0, 0, 0]) {
  const item = new Mesh(geometry, meshMaterial);
  item.name = name;
  item.position.set(...position);
  item.rotation.set(...rotation);
  item.castShadow = true;
  item.receiveShadow = true;
  return item;
}

function makeBox(name, size, meshMaterial, position) {
  return mesh(name, new BoxGeometry(...size), meshMaterial, position);
}

function buildTableAsset() {
  const scene = new Scene();
  scene.name = "MahjongTableAsset";

  const table = new Group();
  table.name = "MahjongTableModel";
  table.add(makeBox("table-wood-base", [9.85, 0.26, 8.05], material.wood, [0, -0.16, 0]));
  table.add(makeBox("table-felt-bed", [8.98, 0.1, 7.25], material.felt, [0, 0.02, 0]));

  table.add(makeBox("table-wood-rail-front", [9.7, 0.26, 0.24], material.wood, [0, 0.12, 3.77]));
  table.add(makeBox("table-wood-rail-back", [9.7, 0.26, 0.24], material.wood, [0, 0.12, -3.77]));
  table.add(makeBox("table-wood-rail-right", [0.24, 0.26, 7.75], material.wood, [4.86, 0.12, 0]));
  table.add(makeBox("table-wood-rail-left", [0.24, 0.26, 7.75], material.wood, [-4.86, 0.12, 0]));

  table.add(makeBox("table-gold-trim-front", [9.35, 0.055, 0.07], material.gold, [0, 0.28, 3.61]));
  table.add(makeBox("table-gold-trim-back", [9.35, 0.055, 0.07], material.gold, [0, 0.28, -3.61]));
  table.add(makeBox("table-gold-trim-right", [0.07, 0.055, 7.15], material.gold, [4.66, 0.28, 0]));
  table.add(makeBox("table-gold-trim-left", [0.07, 0.055, 7.15], material.gold, [-4.66, 0.28, 0]));

  [
    [-4.66, 0.31, -3.61],
    [4.66, 0.31, -3.61],
    [-4.66, 0.31, 3.61],
    [4.66, 0.31, 3.61],
  ].forEach((position, index) => {
    table.add(mesh(`table-gold-corner-cap-${index + 1}`, new CylinderGeometry(0.16, 0.16, 0.06, 32), material.gold, position));
  });

  table.add(mesh("table-center-gold-ring", new TorusGeometry(1.275, 0.022, 10, 128), material.ring, [0, 0.09, 0], [Math.PI / 2, 0, 0]));
  scene.add(table);
  return scene;
}

function buildTileBackAsset() {
  const scene = new Scene();
  scene.name = "TileBackReliefAsset";

  const relief = new Group();
  relief.name = "TileBackReliefModel";
  relief.add(makeBox("tile-back-inset-base", [0.365, 0.53, 0.012], material.tileBack, [0, 0, 0.006]));
  relief.add(makeBox("tile-back-border-top", [0.31, 0.018, 0.026], material.tileBackAccent, [0, 0.224, 0.019]));
  relief.add(makeBox("tile-back-border-bottom", [0.31, 0.018, 0.026], material.tileBackAccent, [0, -0.224, 0.019]));
  relief.add(makeBox("tile-back-border-left", [0.018, 0.455, 0.026], material.tileBackAccent, [-0.155, 0, 0.019]));
  relief.add(makeBox("tile-back-border-right", [0.018, 0.455, 0.026], material.tileBackAccent, [0.155, 0, 0.019]));
  relief.add(mesh("tile-back-outer-ring", new TorusGeometry(0.118, 0.006, 8, 72), material.tileBackAccent, [0, 0, 0.028]));
  relief.add(mesh("tile-back-middle-ring", new TorusGeometry(0.078, 0.005, 8, 72), material.tileBackAccent, [0, 0, 0.03]));
  relief.add(mesh("tile-back-inner-ring", new TorusGeometry(0.04, 0.0045, 8, 72), material.tileBackAccent, [0, 0, 0.032]));
  scene.add(relief);
  return scene;
}

async function exportGlb(scene, filename) {
  const exporter = new GLTFExporter();
  const output = await new Promise((resolveOutput, rejectOutput) => {
    exporter.parse(scene, resolveOutput, rejectOutput, { binary: true });
  });
  await mkdir(outputDir, { recursive: true });
  const filepath = resolve(outputDir, filename);
  await writeFile(filepath, Buffer.from(output));
  return filepath;
}

const files = [
  await exportGlb(buildTableAsset(), "mahjong-table.glb"),
  await exportGlb(buildTileBackAsset(), "tile-back-relief.glb"),
];

for (const file of files) {
  console.log(`wrote ${file}`);
}
