import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { createContext, memo, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ACESFilmicToneMapping,
  CanvasTexture,
  DoubleSide,
  MeshStandardMaterial,
  PCFSoftShadowMap,
  SRGBColorSpace,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
  type Object3D,
} from "three";
import { OrbitControls as OrbitControlsImpl } from "three/examples/jsm/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { seatConfig, TILE_DEPTH, TILE_HEIGHT, TILE_WIDTH, type Vec3 } from "../../demoData/seatLayout";
import type { ActionCueView, GameView, PlayerView, ResponseCueView, SettlementView, ViewTile } from "../../game/presentation";
import type { Seat } from "../../game/types";
import { SEAT_ORDER } from "../../game/tiles";
import { DEFAULT_MAHJONG_SKIN_ID, getMahjongSkin, type MahjongSkin, type MahjongSkinId } from "../../mahjongSkins";
import { useSceneModelAssets, type SceneModelAssets } from "./modelAssets";
import { useScenePbrAssets, type ScenePbrAssets } from "./pbrAssets";
import { useTileFaceTexture, useTileFaceTextures } from "./tileFaceAtlas";

function addVec(base: Vec3, step: Vec3, index: number): Vec3 {
  return [base[0] + step[0] * index, base[1] + step[1] * index, base[2] + step[2] * index];
}

function lineStartFromCenter(center: Vec3, step: Vec3, tileCount: number): Vec3 {
  const lastIndex = Math.max(0, tileCount - 1);
  return addVec(center, step, -lastIndex / 2);
}

type OpponentSeat = Exclude<Seat, "east">;
type DicePair = [number, number];

const OPPONENT_HAND_SCALE = 0.72;
const OPPONENT_HAND_STEP = 0.28;
const OPPONENT_DRAWN_SLOT_GAP = 0.34;
const HUMAN_DRAWN_EMPTY_SLOT_COUNT = 1;
const MELD_GROUP_GAP = 0.22;
const DISCARD_TILE_SCALE = 0.78;
const DISCARD_GRID_COLUMNS = 6;
const DISCARD_MAT_ROWS = 3;
const HAND_RACK_OUTWARD: Record<Seat, Vec3> = {
  east: [0, 0, 1],
  south: [1, 0, 0],
  west: [0, 0, -1],
  north: [-1, 0, 0],
};
const OPPONENT_HAND_LAYOUT: Record<OpponentSeat, { center: Vec3; step: Vec3; rotationY: number }> = {
  south: {
    center: [4.04, 0.17, 0],
    step: [0, 0, OPPONENT_HAND_STEP],
    rotationY: -Math.PI / 2,
  },
  west: {
    center: [0, 0.17, -3.48],
    step: [-OPPONENT_HAND_STEP, 0, 0],
    rotationY: 0,
  },
  north: {
    center: [-4.04, 0.17, 0],
    step: [0, 0, -OPPONENT_HAND_STEP],
    rotationY: Math.PI / 2,
  },
};

function getOpponentHandLayout(seat: Seat) {
  return seat === "east" ? undefined : OPPONENT_HAND_LAYOUT[seat];
}

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

const ScenePbrContext = createContext<ScenePbrAssets | undefined>(undefined);
const SceneModelContext = createContext<SceneModelAssets | undefined>(undefined);
const SceneSkinContext = createContext<MahjongSkin>(getMahjongSkin(DEFAULT_MAHJONG_SKIN_ID));

function isRealTableSkinId(skinId: MahjongSkinId) {
  return skinId === "real-blue" || skinId === "photo-reference";
}

function usePbrAssets() {
  const assets = useContext(ScenePbrContext);
  if (!assets) throw new Error("Scene PBR assets are not loaded.");
  return assets;
}

function useSceneSkin() {
  return useContext(SceneSkinContext);
}

function ScenePbrProvider({ children, skinId }: { children: ReactNode; skinId: MahjongSkinId }) {
  const assets = useScenePbrAssets(skinId);
  return <ScenePbrContext.Provider value={assets}>{children}</ScenePbrContext.Provider>;
}

function useModelAssets() {
  const assets = useContext(SceneModelContext);
  if (!assets) throw new Error("Scene GLB assets are not loaded.");
  return assets;
}

function SceneModelProvider({ children }: { children: ReactNode }) {
  const assets = useSceneModelAssets();
  return <SceneModelContext.Provider value={assets}>{children}</SceneModelContext.Provider>;
}

const TILE_BACK_NORMAL_SCALE = new Vector2(0.16, 0.16);
const TABLE_WOOD_NORMAL_SCALE = new Vector2(0.16, 0.16);
const FELT_NORMAL_SCALE = new Vector2(0.09, 0.09);
const TILE_CORNER_RADIUS = 0.045;
const TILE_ROUNDED_SEGMENTS = 5;
const FLAT_TILE_GEOMETRY = new RoundedBoxGeometry(TILE_WIDTH, TILE_HEIGHT, TILE_DEPTH, TILE_ROUNDED_SEGMENTS, TILE_CORNER_RADIUS);
const STANDING_TILE_GEOMETRY = new RoundedBoxGeometry(TILE_WIDTH, TILE_DEPTH, TILE_HEIGHT, TILE_ROUNDED_SEGMENTS, TILE_CORNER_RADIUS);
const FLAT_TILE_HIT_GEOMETRY = new RoundedBoxGeometry(TILE_WIDTH * 1.1, TILE_HEIGHT * 1.08, TILE_DEPTH * 1.1, 3, TILE_CORNER_RADIUS);
const STANDING_TILE_HIT_GEOMETRY = new RoundedBoxGeometry(TILE_WIDTH * 1.1, TILE_DEPTH * 1.08, TILE_HEIGHT * 1.1, 3, TILE_CORNER_RADIUS);
const TABLE_DICE_SIZE = 0.13;
const TABLE_DICE_GEOMETRY = new RoundedBoxGeometry(TABLE_DICE_SIZE, TABLE_DICE_SIZE, TABLE_DICE_SIZE, 4, 0.018);
const DICE_ROLL_DURATION_SECONDS = 0.74;
const CENTER_CONSOLE_RECESSED_Y = -0.018;
const INNER_RAIL_LONG_GEOMETRY = new RoundedBoxGeometry(8.42, 0.07, 0.2, 4, 0.035);
const INNER_RAIL_SHORT_GEOMETRY = new RoundedBoxGeometry(0.2, 0.07, 6.16, 4, 0.035);
const OUTER_RAIL_LONG_BEVEL_GEOMETRY = new RoundedBoxGeometry(8.92, 0.044, 0.07, 4, 0.024);
const OUTER_RAIL_SHORT_BEVEL_GEOMETRY = new RoundedBoxGeometry(0.07, 0.044, 6.62, 4, 0.024);
const PLAYER_ARM_REST_GEOMETRY = new RoundedBoxGeometry(2.12, 0.038, 0.36, 5, 0.085);
const CENTER_SEAT_LIGHTS: Record<Seat, { position: Vec3; rotationZ: number }> = {
  east: { position: [0, 0.096, 0.34], rotationZ: 0 },
  south: { position: [0.34, 0.096, 0], rotationZ: Math.PI / 2 },
  west: { position: [0, 0.096, -0.34], rotationZ: Math.PI },
  north: { position: [-0.34, 0.096, 0], rotationZ: -Math.PI / 2 },
};
const SEAT_WIND_PLAQUES: Record<Seat, { position: Vec3; rotationY: number }> = {
  east: { position: [0, 0.15, 3.54], rotationY: 0 },
  south: { position: [4.08, 0.15, 0], rotationY: Math.PI / 2 },
  west: { position: [0, 0.15, -3.54], rotationY: Math.PI },
  north: { position: [-4.08, 0.15, 0], rotationY: -Math.PI / 2 },
};
const WIND_LIGHT_ORDER: Seat[] = ["east", "south", "west", "north"];

function makeLabelTexture(text: string, accent = "#f6e8b8") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 160);
  ctx.fillStyle = "rgba(17, 36, 31, 0.78)";
  drawRoundedRect(ctx, 20, 24, 472, 112, 26);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  drawRoundedRect(ctx, 20, 24, 472, 112, 26);
  ctx.stroke();
  ctx.fillStyle = "#fff8e6";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '700 48px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(text, 256, 82);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function makeResponseLabelTexture(title: string, detail: string, accent = "#f6e8b8") {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 200;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "rgba(15, 32, 28, 0.84)";
  drawRoundedRect(ctx, 20, 22, 600, 156, 28);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  drawRoundedRect(ctx, 20, 22, 600, 156, 28);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff7df";
  ctx.font = '800 58px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(title, 320, 78);
  ctx.fillStyle = "#e8dbc1";
  ctx.font = '600 32px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(detail, 320, 130, 548);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function isSceneMesh(object: Object3D): object is Mesh {
  return (object as Mesh).isMesh;
}

function sourceMaterialName(mesh: Mesh) {
  const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  return `${mesh.name} ${material?.name ?? ""}`;
}

function TileBackRelief({ dimmed }: { dimmed: boolean }) {
  const pbr = usePbrAssets();
  const { tileBackRelief } = useModelAssets();
  const skin = useSceneSkin();
  const materials = useMemo(
    () =>
      ({
        base: new MeshStandardMaterial({
          map: pbr.tileBack.map,
          normalMap: pbr.tileBack.normalMap,
          roughnessMap: pbr.tileBack.roughnessMap,
          color: skin.colors.tileBack,
          roughness: 0.72,
          metalness: 0.02,
          normalScale: TILE_BACK_NORMAL_SCALE,
          transparent: dimmed,
          opacity: dimmed ? 0.72 : 1,
        }),
        accent: new MeshStandardMaterial({
          map: pbr.gold.map,
          roughnessMap: pbr.gold.roughnessMap,
          color: skin.colors.tileBackAccent,
          roughness: skin.colors.tileBackAccentRoughness,
          metalness: skin.colors.tileBackAccentMetalness,
          transparent: dimmed,
          opacity: dimmed ? 0.72 : 1,
        }),
      }),
    [
      dimmed,
      pbr.gold.map,
      pbr.gold.roughnessMap,
      pbr.tileBack.map,
      pbr.tileBack.normalMap,
      pbr.tileBack.roughnessMap,
      skin.colors.tileBack,
      skin.colors.tileBackAccent,
      skin.colors.tileBackAccentMetalness,
      skin.colors.tileBackAccentRoughness,
    ],
  );
  const model = useMemo(() => {
    const clone = tileBackRelief.scene.clone(true);
    clone.traverse((object) => {
      if (!isSceneMesh(object)) return;
      object.castShadow = true;
      object.receiveShadow = true;
      const materialKey = sourceMaterialName(object);
      object.material = materialKey.includes("accent") || materialKey.includes("border") || materialKey.includes("ring") ? materials.accent : materials.base;
    });
    return clone;
  }, [materials, tileBackRelief.scene]);

  useEffect(() => {
    return () => {
      materials.base.dispose();
      materials.accent.dispose();
    };
  }, [materials]);

  return <primitive object={model} />;
}

function TileSideLayers({ faceUp, isStanding, dimmed }: { faceUp: boolean; isStanding: boolean; dimmed: boolean }) {
  const skin = useSceneSkin();
  const opacity = dimmed ? 0.58 : 1;
  const edgeOpacity = dimmed ? 0.42 : 0.7;
  const layerLineOpacity = dimmed ? 0.42 : isRealTableSkinId(skin.id) ? 0.86 : 0.66;
  const shadowLineOpacity = dimmed ? 0.18 : isRealTableSkinId(skin.id) ? 0.34 : 0.24;
  const layerLineColor = isRealTableSkinId(skin.id) ? "#f1ead9" : skin.colors.tileFace;
  const shadowLineColor = isRealTableSkinId(skin.id) ? "#427bb8" : skin.colors.tileEdge;
  const showBackSideLayers = !faceUp || isRealTableSkinId(skin.id);
  const backSideOpacity = faceUp ? opacity * 0.42 : opacity;
  const backLineOpacityFactor = faceUp ? 0.5 : 1;

  const flatEdgeBands = [
    { key: "front-edge", position: [0, -TILE_HEIGHT * 0.22, TILE_DEPTH / 2 + 0.004], args: [TILE_WIDTH * 0.92, 0.026, 0.012] },
    { key: "back-edge", position: [0, -TILE_HEIGHT * 0.22, -TILE_DEPTH / 2 - 0.004], args: [TILE_WIDTH * 0.92, 0.026, 0.012] },
    { key: "left-edge", position: [-TILE_WIDTH / 2 - 0.004, -TILE_HEIGHT * 0.22, 0], args: [0.012, 0.026, TILE_DEPTH * 0.92] },
    { key: "right-edge", position: [TILE_WIDTH / 2 + 0.004, -TILE_HEIGHT * 0.22, 0], args: [0.012, 0.026, TILE_DEPTH * 0.92] },
  ] as const;
  const standingEdgeBands = [
    { key: "bottom-edge", position: [0, -TILE_DEPTH / 2 - 0.004, 0], args: [TILE_WIDTH * 0.92, 0.012, TILE_HEIGHT * 0.76] },
    { key: "left-edge", position: [-TILE_WIDTH / 2 - 0.004, 0, 0], args: [0.012, TILE_DEPTH * 0.92, TILE_HEIGHT * 0.68] },
    { key: "right-edge", position: [TILE_WIDTH / 2 + 0.004, 0, 0], args: [0.012, TILE_DEPTH * 0.92, TILE_HEIGHT * 0.68] },
  ] as const;
  const flatBackBands = [
    { key: "front-back-band", position: [0, TILE_HEIGHT * 0.27, TILE_DEPTH / 2 + 0.006], args: [TILE_WIDTH * 0.94, 0.042, 0.018] },
    { key: "back-back-band", position: [0, TILE_HEIGHT * 0.27, -TILE_DEPTH / 2 - 0.006], args: [TILE_WIDTH * 0.94, 0.042, 0.018] },
    { key: "left-back-band", position: [-TILE_WIDTH / 2 - 0.006, TILE_HEIGHT * 0.27, 0], args: [0.018, 0.042, TILE_DEPTH * 0.94] },
    { key: "right-back-band", position: [TILE_WIDTH / 2 + 0.006, TILE_HEIGHT * 0.27, 0], args: [0.018, 0.042, TILE_DEPTH * 0.94] },
  ] as const;
  const standingBackBands = [
    { key: "top-back-band", position: [0, TILE_DEPTH / 2 + 0.006, TILE_HEIGHT / 2 + 0.005], args: [TILE_WIDTH * 0.92, 0.018, 0.032] },
    { key: "bottom-back-band", position: [0, -TILE_DEPTH / 2 - 0.006, TILE_HEIGHT / 2 + 0.005], args: [TILE_WIDTH * 0.92, 0.018, 0.032] },
    { key: "left-back-band", position: [-TILE_WIDTH / 2 - 0.006, 0, TILE_HEIGHT / 2 + 0.005], args: [0.018, TILE_DEPTH * 0.9, 0.032] },
    { key: "right-back-band", position: [TILE_WIDTH / 2 + 0.006, 0, TILE_HEIGHT / 2 + 0.005], args: [0.018, TILE_DEPTH * 0.9, 0.032] },
  ] as const;
  const flatLayerLines = [
    { key: "front-ivory-layer", position: [0, TILE_HEIGHT * 0.085, TILE_DEPTH / 2 + 0.018], args: [TILE_WIDTH * 0.88, 0.008, 0.008], color: layerLineColor, opacity: layerLineOpacity },
    { key: "back-ivory-layer", position: [0, TILE_HEIGHT * 0.085, -TILE_DEPTH / 2 - 0.018], args: [TILE_WIDTH * 0.88, 0.008, 0.008], color: layerLineColor, opacity: layerLineOpacity },
    { key: "left-ivory-layer", position: [-TILE_WIDTH / 2 - 0.018, TILE_HEIGHT * 0.085, 0], args: [0.008, 0.008, TILE_DEPTH * 0.88], color: layerLineColor, opacity: layerLineOpacity },
    { key: "right-ivory-layer", position: [TILE_WIDTH / 2 + 0.018, TILE_HEIGHT * 0.085, 0], args: [0.008, 0.008, TILE_DEPTH * 0.88], color: layerLineColor, opacity: layerLineOpacity },
    { key: "front-back-shadow", position: [0, TILE_HEIGHT * 0.39, TILE_DEPTH / 2 + 0.02], args: [TILE_WIDTH * 0.84, 0.005, 0.005], color: shadowLineColor, opacity: shadowLineOpacity },
    { key: "back-back-shadow", position: [0, TILE_HEIGHT * 0.39, -TILE_DEPTH / 2 - 0.02], args: [TILE_WIDTH * 0.84, 0.005, 0.005], color: shadowLineColor, opacity: shadowLineOpacity },
    { key: "left-back-shadow", position: [-TILE_WIDTH / 2 - 0.02, TILE_HEIGHT * 0.39, 0], args: [0.005, 0.005, TILE_DEPTH * 0.84], color: shadowLineColor, opacity: shadowLineOpacity },
    { key: "right-back-shadow", position: [TILE_WIDTH / 2 + 0.02, TILE_HEIGHT * 0.39, 0], args: [0.005, 0.005, TILE_DEPTH * 0.84], color: shadowLineColor, opacity: shadowLineOpacity },
  ] as const;
  const standingLayerLines = [
    { key: "top-ivory-layer", position: [0, TILE_DEPTH / 2 + 0.018, TILE_HEIGHT / 2 - 0.018], args: [TILE_WIDTH * 0.88, 0.008, 0.008], color: layerLineColor, opacity: layerLineOpacity },
    { key: "bottom-ivory-layer", position: [0, -TILE_DEPTH / 2 - 0.018, TILE_HEIGHT / 2 - 0.018], args: [TILE_WIDTH * 0.88, 0.008, 0.008], color: layerLineColor, opacity: layerLineOpacity },
    { key: "left-ivory-layer", position: [-TILE_WIDTH / 2 - 0.018, 0, TILE_HEIGHT / 2 - 0.018], args: [0.008, TILE_DEPTH * 0.88, 0.008], color: layerLineColor, opacity: layerLineOpacity },
    { key: "right-ivory-layer", position: [TILE_WIDTH / 2 + 0.018, 0, TILE_HEIGHT / 2 - 0.018], args: [0.008, TILE_DEPTH * 0.88, 0.008], color: layerLineColor, opacity: layerLineOpacity },
    { key: "top-back-shadow", position: [0, TILE_DEPTH / 2 + 0.02, TILE_HEIGHT / 2 + 0.026], args: [TILE_WIDTH * 0.84, 0.005, 0.005], color: shadowLineColor, opacity: shadowLineOpacity },
    { key: "bottom-back-shadow", position: [0, -TILE_DEPTH / 2 - 0.02, TILE_HEIGHT / 2 + 0.026], args: [TILE_WIDTH * 0.84, 0.005, 0.005], color: shadowLineColor, opacity: shadowLineOpacity },
    { key: "left-back-shadow", position: [-TILE_WIDTH / 2 - 0.02, 0, TILE_HEIGHT / 2 + 0.026], args: [0.005, TILE_DEPTH * 0.84, 0.005], color: shadowLineColor, opacity: shadowLineOpacity },
    { key: "right-back-shadow", position: [TILE_WIDTH / 2 + 0.02, 0, TILE_HEIGHT / 2 + 0.026], args: [0.005, TILE_DEPTH * 0.84, 0.005], color: shadowLineColor, opacity: shadowLineOpacity },
  ] as const;

  const edgeBands = isStanding ? standingEdgeBands : flatEdgeBands;
  const backBands = isStanding ? standingBackBands : flatBackBands;
  const layerLines = isStanding ? standingLayerLines : flatLayerLines;

  return (
    <>
      {edgeBands.map((band) => (
        <mesh key={band.key} position={band.position as Vec3} castShadow receiveShadow>
          <boxGeometry args={band.args as [number, number, number]} />
          <meshStandardMaterial color={skin.colors.tileEdge} roughness={0.62} metalness={0.02} transparent opacity={edgeOpacity} />
        </mesh>
      ))}
      {showBackSideLayers &&
        backBands.map((band) => (
          <mesh key={band.key} position={band.position as Vec3} castShadow receiveShadow>
            <boxGeometry args={band.args as [number, number, number]} />
            <meshStandardMaterial color={skin.colors.tileBack} roughness={0.5} metalness={0.025} transparent opacity={backSideOpacity} />
          </mesh>
        ))}
      {showBackSideLayers &&
        layerLines.map((line) => (
          <mesh key={line.key} position={line.position as Vec3} castShadow receiveShadow>
            <boxGeometry args={line.args as [number, number, number]} />
            <meshStandardMaterial color={line.color} roughness={0.56} metalness={0.015} transparent opacity={line.opacity * backLineOpacityFactor} />
          </mesh>
        ))}
    </>
  );
}

function ActionCue({ actionCue, latestLogId }: { actionCue?: ActionCueView; latestLogId?: number }) {
  const groupRef = useRef<Group>(null);
  const materialRef = useRef<MeshBasicMaterial>(null);
  const ringRef = useRef<MeshBasicMaterial>(null);
  const startTimeRef = useRef(0);
  const texture = useMemo(() => (actionCue ? makeLabelTexture(actionCue.label, actionCue.accent) : undefined), [actionCue]);

  useEffect(() => {
    startTimeRef.current = 0;
  }, [latestLogId]);

  useEffect(() => {
    return () => texture?.dispose();
  }, [texture]);

  useFrame(({ clock }) => {
    if (!actionCue) return;
    if (startTimeRef.current === 0) startTimeRef.current = clock.elapsedTime;
    const age = clock.elapsedTime - startTimeRef.current;
    const fade = Math.max(0, 1 - age / 1.8);
    const lift = Math.sin(Math.min(age, 0.8) * Math.PI) * 0.08;
    const scale = 0.84 + Math.min(age * 2.4, 1) * 0.22;

    if (groupRef.current) {
      groupRef.current.position.y = 0.18 + lift;
      groupRef.current.scale.setScalar(scale);
    }
    if (materialRef.current) materialRef.current.opacity = fade * 0.92;
    if (ringRef.current) ringRef.current.opacity = fade * 0.38;
  });

  if (!actionCue || !texture) return null;

  return (
    <group ref={groupRef} position={[0, 0.18, 1.08]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh position={[0, 0, -0.003]}>
        <ringGeometry args={[0.82, 0.91, 96]} />
        <meshBasicMaterial ref={ringRef} color={actionCue.accent} transparent opacity={0.34} side={DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0, 0.004]}>
        <planeGeometry args={[1.18, 0.38]} />
        <meshBasicMaterial ref={materialRef} map={texture} transparent opacity={0.92} depthWrite={false} />
      </mesh>
    </group>
  );
}

function ActionTrailCue({ actionCue, latestLogId }: { actionCue?: ActionCueView; latestLogId?: number }) {
  const groupRef = useRef<Group>(null);
  const beamRef = useRef<MeshBasicMaterial>(null);
  const sourceRef = useRef<MeshBasicMaterial>(null);
  const startTimeRef = useRef(0);
  const seat = actionCue?.seat;
  const trail = useMemo(() => (seat ? actionTrailGeometry(seat) : undefined), [seat]);

  useEffect(() => {
    startTimeRef.current = 0;
  }, [latestLogId]);

  useFrame(({ clock }) => {
    if (!actionCue || !trail) return;
    if (startTimeRef.current === 0) startTimeRef.current = clock.elapsedTime;
    const age = clock.elapsedTime - startTimeRef.current;
    const fade = Math.max(0, 1 - age / 1.35);
    const grow = Math.min(1, age * 3.4);
    if (groupRef.current) groupRef.current.scale.set(grow, 1, 1);
    if (beamRef.current) beamRef.current.opacity = fade * 0.34;
    if (sourceRef.current) sourceRef.current.opacity = fade * 0.48;
  });

  if (!actionCue || !trail || actionCue.kind === "system") return null;

  return (
    <group ref={groupRef} position={trail.midpoint} rotation={[-Math.PI / 2, 0, trail.rotationZ]}>
      <mesh>
        <planeGeometry args={[trail.length, 0.075]} />
        <meshBasicMaterial ref={beamRef} color={actionCue.accent} transparent opacity={0.3} side={DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[-trail.length / 2, 0, 0.002]}>
        <circleGeometry args={[0.13, 40]} />
        <meshBasicMaterial ref={sourceRef} color={actionCue.accent} transparent opacity={0.42} side={DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
}

function actionTrailGeometry(seat: Seat) {
  const start = seatConfig[seat].markerPosition;
  const end: Vec3 = [0, 0.16, 0.42];
  const dx = end[0] - start[0];
  const dz = end[2] - start[2];
  const length = Math.hypot(dx, dz);
  const midpoint: Vec3 = [(start[0] + end[0]) / 2, 0.14, (start[2] + end[2]) / 2];
  return {
    length,
    midpoint,
    rotationZ: Math.atan2(dz, dx),
  };
}

function GoldRevealCue({ goldTile, latestLog, latestLogId }: { goldTile?: ViewTile; latestLog?: string; latestLogId?: number }) {
  const groupRef = useRef<Group>(null);
  const ringRef = useRef<MeshBasicMaterial>(null);
  const labelRef = useRef<MeshBasicMaterial>(null);
  const skin = useSceneSkin();
  const startTimeRef = useRef(0);
  const [visible, setVisible] = useState(false);
  const isEnglish = Boolean(latestLog && /reveals gold|gold is/i.test(latestLog));
  const isGoldReveal = Boolean(goldTile && (latestLog?.includes("翻金") || isEnglish));
  const tileTexture = useTileFaceTexture(goldTile?.label, goldTile?.kind ?? "gold", skin.id);
  const labelTexture = useMemo(() => makeLabelTexture(isEnglish ? "Gold" : "翻金", "#ffe37d"), [isEnglish]);

  useEffect(() => {
    startTimeRef.current = 0;
    setVisible(isGoldReveal);
  }, [isGoldReveal, latestLogId]);

  useEffect(() => {
    return () => labelTexture.dispose();
  }, [labelTexture]);

  useFrame(({ clock }) => {
    if (!visible) return;
    if (startTimeRef.current === 0) startTimeRef.current = clock.elapsedTime;
    const age = clock.elapsedTime - startTimeRef.current;
    const fade = Math.max(0, 1 - Math.max(0, age - 1.8) / 0.9);
    const settle = Math.min(age / 0.9, 1);
    const lift = Math.sin(settle * Math.PI) * 0.2;
    const scale = 0.7 + settle * 0.46;

    if (groupRef.current) {
      groupRef.current.position.set(0, 0.48 + lift, 0.72);
      groupRef.current.rotation.y = age * 1.1;
      groupRef.current.scale.setScalar(scale);
    }
    if (ringRef.current) ringRef.current.opacity = fade * (0.18 + Math.sin(clock.elapsedTime * 5.6) * 0.06 + 0.06);
    if (labelRef.current) labelRef.current.opacity = fade * 0.92;
    if (age > 2.8) setVisible(false);
  });

  if (!visible || !goldTile || !tileTexture) return null;

  return (
    <group ref={groupRef} position={[0, 0.48, 0.72]} rotation={[0, 0, 0]}>
      <mesh position={[0, -0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.62, 0.78, 96]} />
        <meshBasicMaterial ref={ringRef} color="#ffe37d" transparent opacity={0.24} side={DoubleSide} depthWrite={false} />
      </mesh>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[TILE_WIDTH * 1.12, TILE_HEIGHT * 1.12, TILE_DEPTH * 1.12]} />
        <meshStandardMaterial color={skin.colors.tileGoldFace} emissive="#3b2905" roughness={0.52} metalness={0.04} />
      </mesh>
      <mesh position={[0, TILE_HEIGHT / 2 + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[TILE_WIDTH * 0.92, TILE_DEPTH * 0.9]} />
        <meshBasicMaterial map={tileTexture} transparent />
      </mesh>
      <mesh position={[0, TILE_HEIGHT / 2 + 0.018, -0.58]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.98, 0.31]} />
        <meshBasicMaterial ref={labelRef} map={labelTexture} transparent opacity={0.92} depthWrite={false} />
      </mesh>
    </group>
  );
}

function SettlementCue({ settlement }: { settlement?: SettlementView }) {
  const groupRef = useRef<Group>(null);
  const plaqueRef = useRef<MeshBasicMaterial>(null);
  const ringRef = useRef<MeshBasicMaterial>(null);
  const accent = settlement?.type === "draw" ? "#cfd7c2" : "#ffe37d";
  const isEnglish = Boolean(settlement && /East|South|West|North|wall draw|wins/i.test(`${settlement.winnerLabel ?? ""} ${settlement.summary}`));
  const label = settlement?.type === "draw" ? (isEnglish ? "Wall Draw" : "流局") : settlement ? `${settlement.winnerLabel ?? ""} ${isEnglish ? "Wins" : "胡牌"}` : "";
  const texture = useMemo(() => (settlement ? makeLabelTexture(label, accent) : undefined), [accent, label, settlement]);

  useEffect(() => {
    return () => texture?.dispose();
  }, [texture]);

  useFrame(({ clock }) => {
    if (!settlement) return;
    const pulse = (Math.sin(clock.elapsedTime * 2.8) + 1) / 2;
    if (groupRef.current) {
      groupRef.current.position.y = 0.2 + pulse * 0.025;
      groupRef.current.scale.setScalar(0.98 + pulse * 0.035);
    }
    if (plaqueRef.current) plaqueRef.current.opacity = 0.9 + pulse * 0.08;
    if (ringRef.current) ringRef.current.opacity = 0.25 + pulse * 0.18;
  });

  if (!settlement || !texture) return null;

  return (
    <group ref={groupRef} position={[0, 0.2, 0.7]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh position={[0, 0, -0.006]}>
        <ringGeometry args={[0.86, 1.02, 96]} />
        <meshBasicMaterial ref={ringRef} color={accent} transparent opacity={0.34} side={DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0, 0.006]}>
        <planeGeometry args={[1.64, 0.48]} />
        <meshBasicMaterial ref={plaqueRef} map={texture} transparent opacity={0.96} depthWrite={false} />
      </mesh>
    </group>
  );
}

function responseAccentColor(accent: ResponseCueView["accent"]) {
  if (accent === "win" || accent === "special") return "#ffe37d";
  if (accent === "kong") return "#f1c45f";
  if (accent === "pass") return "#c7d2c7";
  return "#87e5bd";
}

function ResponseCue({ responseCue }: { responseCue?: ResponseCueView }) {
  const groupRef = useRef<Group>(null);
  const labelRef = useRef<MeshBasicMaterial>(null);
  const ringRef = useRef<MeshBasicMaterial>(null);
  const skin = useSceneSkin();
  const accent = responseCue ? responseAccentColor(responseCue.accent) : "#f6e8b8";
  const labelTexture = useMemo(
    () => (responseCue ? makeResponseLabelTexture(responseCue.title, responseCue.detail, accent) : undefined),
    [accent, responseCue?.detail, responseCue?.title],
  );
  const tileTexture = useTileFaceTexture(responseCue?.tile?.label, responseCue?.tile?.kind ?? "normal", skin.id);

  useEffect(() => {
    return () => {
      labelTexture?.dispose();
    };
  }, [labelTexture]);

  useFrame(({ clock }) => {
    if (!responseCue) return;
    const pulse = (Math.sin(clock.elapsedTime * 3.2) + 1) / 2;
    if (groupRef.current) {
      groupRef.current.position.y = 0.3 + pulse * 0.025;
      groupRef.current.scale.setScalar(0.98 + pulse * 0.025);
    }
    if (labelRef.current) labelRef.current.opacity = 0.88 + pulse * 0.08;
    if (ringRef.current) ringRef.current.opacity = 0.22 + pulse * 0.18;
  });

  if (!responseCue || !labelTexture) return null;

  return (
    <group ref={groupRef} position={[0, 0.3, -0.92]}>
      <mesh position={[0, -0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.94, 1.1, 96]} />
        <meshBasicMaterial ref={ringRef} color={accent} transparent opacity={0.3} side={DoubleSide} depthWrite={false} />
      </mesh>
      {responseCue.tile && tileTexture && (
        <group position={[-0.92, 0.005, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[TILE_WIDTH * 0.92, TILE_HEIGHT * 0.92, TILE_DEPTH * 0.92]} />
            <meshStandardMaterial
              color={
                responseCue.tile.kind === "gold"
                  ? skin.colors.tileGoldFace
                  : responseCue.tile.kind === "flower"
                    ? skin.colors.tileFlowerFace
                    : skin.colors.tileFace
              }
              roughness={0.58}
              metalness={0.03}
            />
          </mesh>
          <mesh position={[0, TILE_HEIGHT / 2 + 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[TILE_WIDTH * 0.74, TILE_DEPTH * 0.76]} />
            <meshBasicMaterial map={tileTexture} transparent />
          </mesh>
        </group>
      )}
      <mesh position={[0.28, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.72, 0.54]} />
        <meshBasicMaterial ref={labelRef} map={labelTexture} transparent opacity={0.94} depthWrite={false} />
      </mesh>
    </group>
  );
}

function TileContactShadow({
  isStanding,
  dimmed,
  lifted,
  hovered,
}: {
  isStanding: boolean;
  dimmed: boolean;
  lifted: number;
  hovered: boolean;
}) {
  const skin = useSceneSkin();
  const shadowY = isStanding ? -TILE_DEPTH / 2 - 0.011 : -TILE_HEIGHT / 2 - 0.011;
  const shadowWidth = TILE_WIDTH * (isStanding ? 0.96 : 1.08) + lifted * 0.42;
  const shadowDepth = (isStanding ? TILE_HEIGHT * 1.35 : TILE_DEPTH * 1.02) + lifted * 0.34;
  const baseOpacity = isStanding ? 0.18 : 0.2;
  const opacity = Math.max(0.06, (baseOpacity + (hovered ? 0.04 : 0) - lifted * 0.24) * (dimmed ? 0.62 : 1));
  const color = isRealTableSkinId(skin.id) ? "#061a12" : "#020d09";

  return (
    <mesh position={[0, shadowY, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[shadowWidth, shadowDepth, 1]}>
      <circleGeometry args={[0.5, 48]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} side={DoubleSide} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
    </mesh>
  );
}

function TileFaceInsetRim({ dimmed }: { dimmed: boolean }) {
  const skin = useSceneSkin();
  const highlightColor = isRealTableSkinId(skin.id) ? "#fffaf0" : "#fff3dc";
  const shadowColor = isRealTableSkinId(skin.id) ? "#c6bea8" : "#b8a282";
  const opacity = dimmed ? 0.2 : 0.32;
  const width = TILE_WIDTH * 0.84;
  const depth = TILE_DEPTH * 0.86;
  const line = 0.008;

  return (
    <group>
      <mesh position={[0, depth / 2, 0.001]}>
        <planeGeometry args={[width, line]} />
        <meshBasicMaterial color={highlightColor} transparent opacity={opacity} depthWrite={false} side={DoubleSide} />
      </mesh>
      <mesh position={[0, -depth / 2, 0.001]}>
        <planeGeometry args={[width, line]} />
        <meshBasicMaterial color={shadowColor} transparent opacity={opacity * 0.72} depthWrite={false} side={DoubleSide} />
      </mesh>
    </group>
  );
}

function TileFaceGlazeOverlay({ dimmed }: { dimmed: boolean }) {
  const skin = useSceneSkin();
  const shineOpacity = dimmed ? 0.08 : isRealTableSkinId(skin.id) ? 0.18 : 0.14;
  const scratchOpacity = dimmed ? 0.06 : isRealTableSkinId(skin.id) ? 0.14 : 0.1;
  const shadowOpacity = dimmed ? 0.04 : 0.08;
  const scratchColor = isRealTableSkinId(skin.id) ? "#cfc8b6" : "#d0bfa3";

  return (
    <group>
      <mesh position={[-TILE_WIDTH * 0.16, TILE_DEPTH * 0.3, 0.002]} rotation={[0, 0, -0.18]}>
        <planeGeometry args={[TILE_WIDTH * 0.52, 0.014]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={shineOpacity} depthWrite={false} side={DoubleSide} />
      </mesh>
      <mesh position={[TILE_WIDTH * 0.04, TILE_DEPTH * 0.22, 0.002]} rotation={[0, 0, -0.12]}>
        <planeGeometry args={[TILE_WIDTH * 0.34, 0.007]} />
        <meshBasicMaterial color="#fff9e8" transparent opacity={shineOpacity * 0.58} depthWrite={false} side={DoubleSide} />
      </mesh>
      <mesh position={[TILE_WIDTH * 0.1, -TILE_DEPTH * 0.12, 0.002]} rotation={[0, 0, 0.08]}>
        <planeGeometry args={[TILE_WIDTH * 0.44, 0.005]} />
        <meshBasicMaterial color={scratchColor} transparent opacity={scratchOpacity} depthWrite={false} side={DoubleSide} />
      </mesh>
      <mesh position={[-TILE_WIDTH * 0.08, -TILE_DEPTH * 0.27, 0.002]} rotation={[0, 0, -0.05]}>
        <planeGeometry args={[TILE_WIDTH * 0.28, 0.004]} />
        <meshBasicMaterial color="#7c715f" transparent opacity={shadowOpacity} depthWrite={false} side={DoubleSide} />
      </mesh>
    </group>
  );
}

const TileMesh = memo(function TileMesh({
  tile,
  faceUp,
  position,
  rotationY,
  posture = "flat",
  scale = 1,
  dimmed = false,
  interactive = false,
  selected = false,
  animate = true,
  onTileClick,
}: {
  tile: ViewTile;
  faceUp: boolean;
  position: Vec3;
  rotationY: number;
  posture?: "flat" | "standing";
  scale?: number;
  dimmed?: boolean;
  interactive?: boolean;
  selected?: boolean;
  animate?: boolean;
  onTileClick?: (tileId: string) => void;
}) {
  const skin = useSceneSkin();
  const groupRef = useRef<Group>(null);
  const cueMaterialRef = useRef<MeshBasicMaterial>(null);
  const standingYOffset = posture === "standing" ? (TILE_DEPTH - TILE_HEIGHT) / 2 : 0;
  const initialY = position[1] + standingYOffset;
  const animatedPositionRef = useRef(new Vector3(position[0], initialY + (animate ? 0.34 : 0), position[2]));
  const targetPositionRef = useRef(new Vector3(position[0], initialY, position[2]));
  const animatedScaleRef = useRef(animate ? scale * 0.92 : scale);
  const [hovered, setHovered] = useState(false);
  const { texture, bumpTexture } = useTileFaceTextures(faceUp ? tile.label : undefined, tile.kind, skin.id);
  const isStanding = posture === "standing";
  const facePanelColor = tile.kind === "gold" ? skin.colors.tileGoldFace : tile.kind === "flower" ? skin.colors.tileFlowerFace : skin.colors.tileFace;
  const bodyGeometry = isStanding ? STANDING_TILE_GEOMETRY : FLAT_TILE_GEOMETRY;
  const hitGeometry = isStanding ? STANDING_TILE_HIT_GEOMETRY : FLAT_TILE_HIT_GEOMETRY;
  const lifted = selected ? 0.22 : interactive && hovered ? 0.12 : 0;
    const visualScale = interactive && hovered ? scale * 1.035 : scale;
  const facePlaneSize: [number, number] = faceUp ? [TILE_WIDTH * 0.96, TILE_DEPTH * 0.98] : [TILE_WIDTH * 0.94, TILE_DEPTH * 0.94];
  const facePanelPosition: Vec3 = isStanding ? [0, 0, TILE_HEIGHT / 2 + 0.003] : [0, TILE_HEIGHT / 2 + 0.003, 0];
  const faceTexturePosition: Vec3 = isStanding ? [0, 0, TILE_HEIGHT / 2 + 0.007] : [0, TILE_HEIGHT / 2 + 0.007, 0];
  const faceRotation: [number, number, number] = isStanding ? [0, 0, 0] : [-Math.PI / 2, 0, 0];
  const faceBumpScale = isRealTableSkinId(skin.id) ? 0.018 : 0.014;

  useFrame(({ clock }, delta) => {
    const positionEase = Math.min(1, delta * 9);
    const scaleEase = Math.min(1, delta * 10);
    const cuePulse = (Math.sin(clock.elapsedTime * 4.2) + 1) / 2;
    targetPositionRef.current.set(position[0], position[1] + standingYOffset + lifted, position[2]);
    if (animate) {
      animatedPositionRef.current.lerp(targetPositionRef.current, positionEase);
      animatedScaleRef.current += (visualScale - animatedScaleRef.current) * scaleEase;
    } else {
      animatedPositionRef.current.copy(targetPositionRef.current);
      animatedScaleRef.current = visualScale;
    }

    if (groupRef.current) {
      groupRef.current.position.copy(animatedPositionRef.current);
      groupRef.current.scale.setScalar(animatedScaleRef.current);
    }
    if (cueMaterialRef.current) {
      cueMaterialRef.current.opacity = selected ? 0.42 : hovered ? 0.3 : 0.12 + cuePulse * 0.08;
    }
  });

  useEffect(() => {
    if (!interactive || !hovered) return;
    const previousCursor = document.body.style.cursor;
    document.body.style.cursor = "pointer";
    return () => {
      document.body.style.cursor = previousCursor;
    };
  }, [hovered, interactive]);

  function handleClick(event: { stopPropagation: () => void }) {
    if (!interactive) return;
    event.stopPropagation();
    onTileClick?.(tile.id);
  }

  return (
    <group
      ref={groupRef}
      position={animatedPositionRef.current}
      rotation={[0, rotationY, 0]}
      scale={animatedScaleRef.current}
      onClick={handleClick}
      onPointerEnter={(event) => {
        if (!interactive) return;
        event.stopPropagation();
        setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
    >
      {interactive && (
        <mesh>
          <primitive object={hitGeometry} attach="geometry" />
          <meshStandardMaterial
            color={selected ? "#f7d75d" : "#fff0a6"}
            emissive={selected ? "#9a6f0d" : "#5f4a12"}
            roughness={0.5}
            transparent
            opacity={selected ? 0.24 : hovered ? 0.16 : 0.08}
            depthWrite={false}
          />
        </mesh>
      )}
      {interactive && (
        <mesh
          position={isStanding ? [0, 0, TILE_HEIGHT / 2 + 0.01] : [0, TILE_HEIGHT / 2 + 0.01, -TILE_DEPTH * 0.38]}
          rotation={isStanding ? [0, 0, 0] : [-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[TILE_WIDTH * 0.72, TILE_DEPTH * 0.055]} />
          <meshBasicMaterial ref={cueMaterialRef} color={selected ? "#fff0a6" : "#f7d75d"} transparent opacity={0.16} depthWrite={false} />
        </mesh>
      )}
      <TileContactShadow isStanding={isStanding} dimmed={dimmed} lifted={lifted} hovered={hovered} />
      <mesh castShadow receiveShadow>
        <primitive object={bodyGeometry} attach="geometry" />
        <meshStandardMaterial color={skin.colors.tileSide} roughness={0.58} metalness={0.025} transparent opacity={dimmed ? 0.62 : 1} />
      </mesh>
      <TileSideLayers faceUp={faceUp} isStanding={isStanding} dimmed={dimmed} />
      {faceUp ? (
        <>
          <mesh position={facePanelPosition} rotation={faceRotation}>
            <planeGeometry args={[TILE_WIDTH * 0.96, TILE_DEPTH * 0.98]} />
            <meshBasicMaterial color={facePanelColor} transparent opacity={dimmed ? 0.72 : 1} depthWrite={false} />
          </mesh>
          <mesh position={faceTexturePosition} rotation={faceRotation}>
            <planeGeometry args={facePlaneSize} />
            <meshStandardMaterial
              map={texture}
              bumpMap={bumpTexture}
              bumpScale={faceBumpScale}
              color="#fffaf0"
              roughness={isRealTableSkinId(skin.id) ? 0.78 : 0.72}
              metalness={0.015}
              transparent
              opacity={dimmed ? 0.78 : 1}
              depthWrite={false}
            />
          </mesh>
          <group position={isStanding ? [0, 0, TILE_HEIGHT / 2 + 0.01] : [0, TILE_HEIGHT / 2 + 0.01, 0]} rotation={faceRotation}>
            <TileFaceInsetRim dimmed={dimmed} />
            <TileFaceGlazeOverlay dimmed={dimmed} />
          </group>
        </>
      ) : (
        <group position={faceTexturePosition} rotation={faceRotation}>
          <TileBackRelief dimmed={dimmed} />
        </group>
      )}
      {tile.kind === "gold" && (
        <mesh position={isStanding ? [0, 0, TILE_HEIGHT / 2 + 0.012] : [0, TILE_HEIGHT / 2 + 0.012, 0]} rotation={faceRotation}>
          <ringGeometry args={isStanding ? [0.23, 0.26, 48] : [0.29, 0.32, 48]} />
          <meshBasicMaterial color="#d99a24" transparent opacity={0.78} />
        </mesh>
      )}
    </group>
  );
});

function TileLine({
  tiles,
  start,
  step,
  rotationY,
  faceUp,
  posture = "flat",
  scale,
  dimmed,
  interactiveTileIds = [],
  selectedTileId,
  onTileClick,
}: {
  tiles: ViewTile[];
  start: Vec3;
  step: Vec3;
  rotationY: number;
  faceUp: boolean;
  posture?: "flat" | "standing";
  scale?: number;
  dimmed?: boolean;
  interactiveTileIds?: string[];
  selectedTileId?: string;
  onTileClick?: (tileId: string) => void;
}) {
  const interactiveSet = useMemo(() => new Set(interactiveTileIds), [interactiveTileIds]);
  return (
    <>
      {tiles.map((tile, index) => {
        const interactive = interactiveSet.has(tile.id);
        return (
          <TileMesh
            key={tile.id}
            tile={tile}
            position={addVec(start, step, index)}
            rotationY={rotationY}
            faceUp={faceUp}
            posture={posture}
            scale={scale}
            dimmed={dimmed}
            interactive={interactive}
            selected={selectedTileId === tile.id}
            onTileClick={interactive ? onTileClick : undefined}
          />
        );
      })}
    </>
  );
}

type TileGroup = {
  key: string;
  tiles: ViewTile[];
};

function chunkTileGroups(tiles: ViewTile[], groupSize: number, keyPrefix: string): TileGroup[] {
  const groups: TileGroup[] = [];
  for (let index = 0; index < tiles.length; index += groupSize) {
    groups.push({
      key: `${keyPrefix}-${index}-${tiles[index]?.id ?? "empty"}`,
      tiles: tiles.slice(index, index + groupSize),
    });
  }
  return groups;
}

function normalizedLineStep(step: Vec3): Vec3 {
  const length = Math.hypot(step[0], step[2]) || 1;
  return [step[0] / length, 0, step[2] / length];
}

function offsetAlongLine(position: Vec3, direction: Vec3, distance: number): Vec3 {
  return [position[0] + direction[0] * distance, position[1], position[2] + direction[2] * distance];
}

function MeldGroupTray({ start, step, tileCount, scale = 1 }: { start: Vec3; step: Vec3; tileCount: number; scale?: number }) {
  const skin = useSceneSkin();
  const isRealTableSkin = isRealTableSkinId(skin.id);
  const lastIndex = Math.max(0, tileCount - 1);
  const end = addVec(start, step, lastIndex);
  const center: Vec3 = [(start[0] + end[0]) / 2, 0.095, (start[2] + end[2]) / 2];
  const isHorizontal = Math.abs(step[0]) >= Math.abs(step[2]);
  const stepLength = Math.hypot(step[0], step[2]);
  const length = Math.max(0.72, stepLength * lastIndex + TILE_WIDTH * scale + 0.18);
  const width = TILE_DEPTH * scale + 0.12;
  const baseArgs: [number, number, number] = isHorizontal ? [length, 0.024, width] : [width, 0.024, length];
  const railArgs: [number, number, number] = isHorizontal ? [length + 0.04, 0.024, 0.018] : [0.018, 0.024, length + 0.04];
  const endStopArgs: [number, number, number] = isHorizontal ? [0.018, 0.026, width + 0.02] : [width + 0.02, 0.026, 0.018];
  const baseColor = isRealTableSkin ? "#d4d5c8" : "#08271f";
  const railColor = isRealTableSkin ? "#a8aaa0" : "#8b6121";
  const shadowColor = isRealTableSkin ? "#23342c" : "#020f0b";
  const sideOffset = width / 2;
  const lineDirection = normalizedLineStep(step);
  const sideRailPositions: Vec3[] = isHorizontal
    ? [
        [center[0], center[1] + 0.021, center[2] - sideOffset],
        [center[0], center[1] + 0.021, center[2] + sideOffset],
      ]
    : [
        [center[0] - sideOffset, center[1] + 0.021, center[2]],
        [center[0] + sideOffset, center[1] + 0.021, center[2]],
      ];
  const endStopPositions = [offsetAlongLine(start, lineDirection, -0.22), offsetAlongLine(end, lineDirection, 0.22)].map((position): Vec3 => [
    position[0],
    center[1] + 0.023,
    position[2],
  ]);

  return (
    <group>
      <mesh position={[center[0], center[1] - 0.011, center[2]]} receiveShadow>
        <boxGeometry args={baseArgs} />
        <meshStandardMaterial color={shadowColor} roughness={0.86} metalness={0.01} transparent opacity={isRealTableSkin ? 0.3 : 0.24} />
      </mesh>
      <mesh position={center} castShadow receiveShadow>
        <boxGeometry args={baseArgs} />
        <meshStandardMaterial color={baseColor} roughness={0.7} metalness={isRealTableSkin ? 0.04 : 0.03} transparent opacity={isRealTableSkin ? 0.5 : 0.42} />
      </mesh>
      {sideRailPositions.map((position, index) => (
        <mesh key={`meld-tray-rail-${index}`} position={position} castShadow receiveShadow>
          <boxGeometry args={railArgs} />
          <meshStandardMaterial color={railColor} roughness={isRealTableSkin ? 0.62 : 0.4} metalness={isRealTableSkin ? 0.06 : 0.24} transparent opacity={0.42} />
        </mesh>
      ))}
      {endStopPositions.map((position, index) => (
        <mesh key={`meld-tray-stop-${index}`} position={position} castShadow receiveShadow>
          <boxGeometry args={endStopArgs} />
          <meshStandardMaterial color={railColor} roughness={isRealTableSkin ? 0.64 : 0.42} metalness={isRealTableSkin ? 0.04 : 0.18} transparent opacity={0.36} />
        </mesh>
      ))}
    </group>
  );
}

function GroupedTileLine({
  groups,
  start,
  step,
  rotationY,
  faceUp,
  scale,
  dimmed,
  showTray = true,
}: {
  groups: TileGroup[];
  start: Vec3;
  step: Vec3;
  rotationY: number;
  faceUp: boolean;
  scale?: number;
  dimmed?: boolean;
  showTray?: boolean;
}) {
  const direction = normalizedLineStep(step);
  let tileOffset = 0;

  return (
    <>
      {groups.map((group, groupIndex) => {
        const groupStart = offsetAlongLine(addVec(start, step, tileOffset), direction, groupIndex * MELD_GROUP_GAP);
        tileOffset += group.tiles.length;
        return (
          <group key={group.key}>
            {showTray && <MeldGroupTray start={groupStart} step={step} tileCount={group.tiles.length} scale={scale} />}
            <TileLine tiles={group.tiles} start={groupStart} step={step} rotationY={rotationY} faceUp={faceUp} scale={scale} dimmed={dimmed} />
          </group>
        );
      })}
    </>
  );
}

function TileGrid({
  tiles,
  pendingTile,
  origin,
  colStep,
  rowStep,
  rotationY,
}: {
  tiles: ViewTile[];
  pendingTile?: ViewTile;
  origin: Vec3;
  colStep: Vec3;
  rowStep: Vec3;
  rotationY: number;
}) {
  return (
    <>
      {tiles.map((tile, index) => {
        const position = gridPosition(origin, colStep, rowStep, index);
        const jitter = discardPlacementJitter(tile, index, colStep, rowStep);
        return (
          <TileMesh
            key={tile.id}
            tile={tile}
            position={[position[0] + jitter.offset[0], position[1], position[2] + jitter.offset[2]]}
            rotationY={rotationY + jitter.rotation}
            faceUp
            scale={DISCARD_TILE_SCALE}
          />
        );
      })}
      {pendingTile && <PendingDiscardTile tile={pendingTile} position={gridPosition(origin, colStep, rowStep, tiles.length)} rotationY={rotationY} />}
    </>
  );
}

function gridPosition(origin: Vec3, colStep: Vec3, rowStep: Vec3, index: number): Vec3 {
  const col = index % DISCARD_GRID_COLUMNS;
  const row = Math.floor(index / DISCARD_GRID_COLUMNS);
  return [
    origin[0] + colStep[0] * col + rowStep[0] * row,
    origin[1],
    origin[2] + colStep[2] * col + rowStep[2] * row,
  ];
}

function stableUnit(seed: string, salt: number) {
  let hash = 2166136261 ^ salt;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return ((hash >>> 0) % 2001) / 1000 - 1;
}

function discardPlacementJitter(tile: ViewTile, index: number, colStep: Vec3, rowStep: Vec3) {
  const seed = `${tile.id}:${tile.label}:${index}`;
  const colLength = Math.hypot(colStep[0], colStep[2]) || 1;
  const rowLength = Math.hypot(rowStep[0], rowStep[2]) || 1;
  const colUnit: Vec3 = [colStep[0] / colLength, 0, colStep[2] / colLength];
  const rowUnit: Vec3 = [rowStep[0] / rowLength, 0, rowStep[2] / rowLength];
  const alongCol = stableUnit(seed, 11) * 0.018;
  const alongRow = stableUnit(seed, 29) * 0.014;
  return {
    offset: [colUnit[0] * alongCol + rowUnit[0] * alongRow, 0, colUnit[2] * alongCol + rowUnit[2] * alongRow] as Vec3,
    rotation: stableUnit(seed, 47) * 0.036,
  };
}

function DiscardZoneMat({
  origin,
  colStep,
  rowStep,
}: {
  origin: Vec3;
  colStep: Vec3;
  rowStep: Vec3;
}) {
  const skin = useSceneSkin();
  const isRealTableSkin = isRealTableSkinId(skin.id);
  const center: Vec3 = [
    origin[0] + colStep[0] * ((DISCARD_GRID_COLUMNS - 1) / 2) + rowStep[0] * ((DISCARD_MAT_ROWS - 1) / 2),
    0.066,
    origin[2] + colStep[2] * ((DISCARD_GRID_COLUMNS - 1) / 2) + rowStep[2] * ((DISCARD_MAT_ROWS - 1) / 2),
  ];
  const columnsRunOnX = Math.abs(colStep[0]) >= Math.abs(colStep[2]);
  const tileFootprintX = columnsRunOnX ? TILE_WIDTH : TILE_DEPTH;
  const tileFootprintZ = columnsRunOnX ? TILE_DEPTH : TILE_WIDTH;
  const sizeX = Math.abs(colStep[0]) * (DISCARD_GRID_COLUMNS - 1) + Math.abs(rowStep[0]) * (DISCARD_MAT_ROWS - 1) + tileFootprintX + 0.2;
  const sizeZ = Math.abs(colStep[2]) * (DISCARD_GRID_COLUMNS - 1) + Math.abs(rowStep[2]) * (DISCARD_MAT_ROWS - 1) + tileFootprintZ + 0.2;
  const railThickness = 0.026;
  const railHeight = 0.016;
  const matColor = isRealTableSkin ? "#0f6040" : "#0b3027";
  const railColor = isRealTableSkin ? "#d6d7c8" : "#b98a31";
  const grooveHeight = 0.009;
  const grooveThickness = 0.01;
  const grooveY = center[1] + 0.017;
  const grooveColor = isRealTableSkin ? "#d9ddc9" : "#c69a3a";
  const grooveShadowColor = isRealTableSkin ? "#053a28" : "#02170f";
  const slotLineLengthX = Math.max(0.2, sizeX - 0.26);
  const slotLineLengthZ = Math.max(0.2, sizeZ - 0.26);
  const colDividerArgs: [number, number, number] = columnsRunOnX ? [grooveThickness, grooveHeight, slotLineLengthZ] : [slotLineLengthX, grooveHeight, grooveThickness];
  const rowDividerArgs: [number, number, number] = columnsRunOnX ? [slotLineLengthX, grooveHeight, grooveThickness] : [grooveThickness, grooveHeight, slotLineLengthZ];
  const colDividerPositions = Array.from({ length: DISCARD_GRID_COLUMNS - 1 }, (_, index): Vec3 => [
    origin[0] + colStep[0] * (index + 0.5) + rowStep[0] * ((DISCARD_MAT_ROWS - 1) / 2),
    grooveY,
    origin[2] + colStep[2] * (index + 0.5) + rowStep[2] * ((DISCARD_MAT_ROWS - 1) / 2),
  ]);
  const rowDividerPositions = Array.from({ length: DISCARD_MAT_ROWS - 1 }, (_, index): Vec3 => [
    origin[0] + colStep[0] * ((DISCARD_GRID_COLUMNS - 1) / 2) + rowStep[0] * (index + 0.5),
    grooveY + 0.001,
    origin[2] + colStep[2] * ((DISCARD_GRID_COLUMNS - 1) / 2) + rowStep[2] * (index + 0.5),
  ]);

  return (
    <group>
      <mesh position={center} receiveShadow>
        <boxGeometry args={[sizeX, 0.016, sizeZ]} />
        <meshStandardMaterial color={matColor} roughness={0.78} metalness={0.01} transparent opacity={isRealTableSkin ? 0.52 : 0.42} />
      </mesh>
      {colDividerPositions.map((position, index) => (
        <mesh key={`discard-col-divider-${index}`} position={position} receiveShadow>
          <boxGeometry args={colDividerArgs} />
          <meshStandardMaterial color={index % 2 === 0 ? grooveColor : grooveShadowColor} roughness={0.72} metalness={0.02} transparent opacity={index % 2 === 0 ? 0.22 : 0.16} />
        </mesh>
      ))}
      {rowDividerPositions.map((position, index) => (
        <mesh key={`discard-row-divider-${index}`} position={position} receiveShadow>
          <boxGeometry args={rowDividerArgs} />
          <meshStandardMaterial color={index % 2 === 0 ? grooveShadowColor : grooveColor} roughness={0.72} metalness={0.02} transparent opacity={index % 2 === 0 ? 0.15 : 0.2} />
        </mesh>
      ))}
      {[
        { key: "front", position: [center[0], center[1] + 0.015, center[2] - sizeZ / 2], args: [sizeX, railHeight, railThickness] },
        { key: "back", position: [center[0], center[1] + 0.015, center[2] + sizeZ / 2], args: [sizeX, railHeight, railThickness] },
        { key: "left", position: [center[0] - sizeX / 2, center[1] + 0.015, center[2]], args: [railThickness, railHeight, sizeZ] },
        { key: "right", position: [center[0] + sizeX / 2, center[1] + 0.015, center[2]], args: [railThickness, railHeight, sizeZ] },
      ].map((rail) => (
        <mesh key={rail.key} position={rail.position as Vec3} receiveShadow>
          <boxGeometry args={rail.args as [number, number, number]} />
          <meshStandardMaterial color={railColor} roughness={isRealTableSkin ? 0.58 : 0.36} metalness={isRealTableSkin ? 0.06 : 0.32} transparent opacity={0.5} />
        </mesh>
      ))}
    </group>
  );
}

function PendingDiscardTile({ tile, position, rotationY }: { tile: ViewTile; position: Vec3; rotationY: number }) {
  const ringRef = useRef<MeshBasicMaterial>(null);

  useFrame(({ clock }) => {
    if (!ringRef.current) return;
    const pulse = (Math.sin(clock.elapsedTime * 4.8) + 1) / 2;
    ringRef.current.opacity = 0.24 + pulse * 0.34;
  });

  return (
    <>
      <TileMesh tile={tile} position={position} rotationY={rotationY} faceUp scale={DISCARD_TILE_SCALE} />
      <mesh position={[position[0], position[1] + TILE_HEIGHT / 2 + 0.024, position[2]]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.3, 0.38, 72]} />
        <meshBasicMaterial ref={ringRef} color="#ffe37d" transparent opacity={0.36} depthWrite={false} side={DoubleSide} />
      </mesh>
    </>
  );
}

function HandRack({ seat, start, step, tileCount, scale = 1 }: { seat: Seat; start: Vec3; step: Vec3; tileCount: number; scale?: number }) {
  const skin = useSceneSkin();
  const lastIndex = Math.max(0, tileCount - 1);
  const end = addVec(start, step, lastIndex);
  const isHumanRack = seat === "east";
  const rackY = isHumanRack ? 0.072 : 0.105;
  const center: Vec3 = [(start[0] + end[0]) / 2, rackY, (start[2] + end[2]) / 2];
  const isHorizontal = Math.abs(step[0]) >= Math.abs(step[2]);
  const stepLength = Math.hypot(step[0], step[2]);
  const length = Math.max(0.85, stepLength * lastIndex + TILE_WIDTH * scale + 0.24);
  const outward = HAND_RACK_OUTWARD[seat];
  const isRealTableSkin = isRealTableSkinId(skin.id);
  const baseHeight = isHumanRack ? 0.05 : 0.07;
  const rearLipHeight = isHumanRack ? 0.034 : 0.1;
  const frontLipHeight = isHumanRack ? 0.024 : 0.035;
  const baseArgs: [number, number, number] = isHorizontal ? [length, baseHeight, 0.31] : [0.31, baseHeight, length];
  const rearLipArgs: [number, number, number] = isHorizontal ? [length + 0.1, rearLipHeight, 0.045] : [0.045, rearLipHeight, length + 0.1];
  const frontLipArgs: [number, number, number] = isHorizontal ? [length + 0.02, frontLipHeight, 0.032] : [0.032, frontLipHeight, length + 0.02];
  const rearLipPosition: Vec3 = [
    center[0] + outward[0] * 0.145,
    center[1] + (isHumanRack ? 0.019 : 0.078),
    center[2] + outward[2] * 0.145,
  ];
  const frontLipPosition: Vec3 = [
    center[0] - outward[0] * 0.128,
    center[1] + (isHumanRack ? 0.014 : 0.044),
    center[2] - outward[2] * 0.128,
  ];
  const baseColor = isRealTableSkin ? "#d9dbcf" : "#06251d";
  const rearLipColor = isRealTableSkin ? "#83b8e8" : "#b98a31";
  const frontLipColor = isRealTableSkin ? "#a8a79b" : "#6d4a18";
  const slotCount = Math.max(0, Math.floor(tileCount));
  const grooveArgs: [number, number, number] = isHorizontal ? [0.012, 0.016, 0.22] : [0.22, 0.016, 0.012];
  const grooveHighlightArgs: [number, number, number] = isHorizontal ? [0.006, 0.018, 0.18] : [0.18, 0.018, 0.006];
  const grooveColor = isRealTableSkin ? "#838579" : "#02120d";
  const grooveHighlightColor = isRealTableSkin ? "#f4f1df" : "#d7a63a";
  const groovePositions = Array.from({ length: Math.max(0, slotCount - 1) }, (_, index) => addVec(start, step, index + 0.5));
  const highlightOffset: Vec3 = [outward[0] * 0.052, 0, outward[2] * 0.052];

  return (
    <group>
      <mesh position={center} castShadow receiveShadow>
        <boxGeometry args={baseArgs} />
        <meshStandardMaterial color={baseColor} roughness={0.62} metalness={isRealTableSkin ? 0.04 : 0.02} />
      </mesh>
      <mesh position={rearLipPosition} castShadow receiveShadow>
        <boxGeometry args={rearLipArgs} />
        <meshStandardMaterial color={rearLipColor} roughness={isRealTableSkin ? 0.42 : 0.32} metalness={isRealTableSkin ? 0.1 : 0.42} />
      </mesh>
      <mesh position={frontLipPosition} castShadow receiveShadow>
        <boxGeometry args={frontLipArgs} />
        <meshStandardMaterial color={frontLipColor} roughness={0.58} metalness={isRealTableSkin ? 0.08 : 0.16} />
      </mesh>
      {groovePositions.map((position, index) => (
        <group key={`hand-rack-groove-${seat}-${index}`} position={[position[0], center[1] + (isHumanRack ? 0.018 : 0.044), position[2]]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={grooveArgs} />
            <meshStandardMaterial color={grooveColor} roughness={0.68} metalness={isRealTableSkin ? 0.05 : 0.02} transparent opacity={isRealTableSkin ? 0.42 : 0.36} />
          </mesh>
          <mesh position={highlightOffset} castShadow receiveShadow>
            <boxGeometry args={grooveHighlightArgs} />
            <meshStandardMaterial
              color={grooveHighlightColor}
              roughness={0.46}
              metalness={isRealTableSkin ? 0.04 : 0.28}
              transparent
              opacity={isRealTableSkin ? 0.34 : 0.28}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function DrawnTileDock({ seat, position, occupied }: { seat: Seat; position: Vec3; occupied: boolean }) {
  const skin = useSceneSkin();
  const isRealTableSkin = isRealTableSkinId(skin.id);
  const outward = HAND_RACK_OUTWARD[seat];
  const isHumanDock = seat === "east";
  const isHorizontal = seat === "east" || seat === "west";
  const lateral: Vec3 = isHorizontal ? [1, 0, 0] : [0, 0, 1];
  const center: Vec3 = [position[0], isHumanDock ? 0.072 : 0.105, position[2]];
  const baseHeight = isHumanDock ? 0.052 : 0.072;
  const rearLipHeight = isHumanDock ? 0.034 : 0.108;
  const frontLipHeight = isHumanDock ? 0.024 : 0.04;
  const stopHeight = isHumanDock ? 0.042 : 0.082;
  const baseArgs: [number, number, number] = isHorizontal ? [TILE_WIDTH * 1.42, baseHeight, 0.34] : [0.34, baseHeight, TILE_WIDTH * 1.42];
  const padArgs: [number, number, number] = isHorizontal ? [TILE_WIDTH * 1.16, 0.014, 0.2] : [0.2, 0.014, TILE_WIDTH * 1.16];
  const rearLipArgs: [number, number, number] = isHorizontal ? [TILE_WIDTH * 1.5, rearLipHeight, 0.046] : [0.046, rearLipHeight, TILE_WIDTH * 1.5];
  const frontLipArgs: [number, number, number] = isHorizontal ? [TILE_WIDTH * 1.34, frontLipHeight, 0.034] : [0.034, frontLipHeight, TILE_WIDTH * 1.34];
  const stopArgs: [number, number, number] = isHorizontal ? [0.042, stopHeight, 0.28] : [0.28, stopHeight, 0.042];
  const grooveArgs: [number, number, number] = isHorizontal ? [0.012, 0.016, 0.18] : [0.18, 0.016, 0.012];
  const rearLipPosition: Vec3 = [
    center[0] + outward[0] * 0.148,
    center[1] + (isHumanDock ? 0.019 : 0.08),
    center[2] + outward[2] * 0.148,
  ];
  const frontLipPosition: Vec3 = [
    center[0] - outward[0] * 0.132,
    center[1] + (isHumanDock ? 0.014 : 0.046),
    center[2] - outward[2] * 0.132,
  ];
  const baseColor = isRealTableSkin ? "#d9dbcf" : "#06251d";
  const padColor = isRealTableSkin ? "#b9bbb0" : "#082b21";
  const rearLipColor = isRealTableSkin ? "#83b8e8" : "#b98a31";
  const frontLipColor = isRealTableSkin ? "#a8a79b" : "#6d4a18";
  const grooveColor = isRealTableSkin ? "#70766e" : "#02120d";
  const stopPositions = [-1, 1].map(
    (side) => [center[0] + lateral[0] * side * TILE_WIDTH * 0.72, center[1] + (isHumanDock ? 0.022 : 0.055), center[2] + lateral[2] * side * TILE_WIDTH * 0.72] as Vec3,
  );
  const groovePositions = [-1, 1].map(
    (side) => [center[0] + lateral[0] * side * TILE_WIDTH * 0.34, center[1] + (isHumanDock ? 0.018 : 0.043), center[2] + lateral[2] * side * TILE_WIDTH * 0.34] as Vec3,
  );

  return (
    <group>
      <mesh position={center} castShadow receiveShadow>
        <boxGeometry args={baseArgs} />
        <meshStandardMaterial color={baseColor} roughness={0.62} metalness={isRealTableSkin ? 0.04 : 0.02} transparent opacity={occupied ? 1 : 0.9} />
      </mesh>
      <mesh position={[center[0], center[1] + 0.048, center[2]]} castShadow receiveShadow>
        <boxGeometry args={padArgs} />
        <meshStandardMaterial color={padColor} roughness={0.76} metalness={0.02} transparent opacity={occupied ? 0.34 : 0.48} />
      </mesh>
      <mesh position={rearLipPosition} castShadow receiveShadow>
        <boxGeometry args={rearLipArgs} />
        <meshStandardMaterial color={rearLipColor} roughness={isRealTableSkin ? 0.42 : 0.32} metalness={isRealTableSkin ? 0.1 : 0.42} />
      </mesh>
      <mesh position={frontLipPosition} castShadow receiveShadow>
        <boxGeometry args={frontLipArgs} />
        <meshStandardMaterial color={frontLipColor} roughness={0.58} metalness={isRealTableSkin ? 0.08 : 0.16} />
      </mesh>
      {stopPositions.map((stopPosition, index) => (
        <mesh key={`drawn-dock-stop-${seat}-${index}`} position={stopPosition} castShadow receiveShadow>
          <boxGeometry args={stopArgs} />
          <meshStandardMaterial color={frontLipColor} roughness={0.6} metalness={isRealTableSkin ? 0.06 : 0.18} transparent opacity={0.9} />
        </mesh>
      ))}
      {groovePositions.map((groovePosition, index) => (
        <mesh key={`drawn-dock-groove-${seat}-${index}`} position={groovePosition} castShadow receiveShadow>
          <boxGeometry args={grooveArgs} />
          <meshStandardMaterial color={grooveColor} roughness={0.7} metalness={0.02} transparent opacity={isRealTableSkin ? 0.36 : 0.3} />
        </mesh>
      ))}
    </group>
  );
}

function TableLabel({ text, position, rotationY }: { text: string; position: Vec3; rotationY: number }) {
  const texture = useMemo(() => makeLabelTexture(text), [text]);
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, rotationY]}>
      <planeGeometry args={[1.58, 0.5]} />
      <meshBasicMaterial map={texture} transparent />
    </mesh>
  );
}

function ActiveSeatMarker({ seat }: { seat: Seat }) {
  const ringRef = useRef<Mesh>(null);
  const pulseRef = useRef<MeshBasicMaterial>(null);
  const position = seatConfig[seat].markerPosition;
  const rotationZ = seatConfig[seat].labelRotation;

  useFrame(({ clock }, delta) => {
    if (ringRef.current) ringRef.current.rotation.z += delta * 0.55;
    if (pulseRef.current) {
      const wave = (Math.sin(clock.elapsedTime * 2.7) + 1) / 2;
      pulseRef.current.opacity = 0.14 + wave * 0.18;
    }
  });

  return (
    <group position={position} rotation={[-Math.PI / 2, 0, rotationZ]}>
      <mesh position={[0, 0, -0.002]}>
        <circleGeometry args={[0.92, 96]} />
        <meshBasicMaterial ref={pulseRef} color="#f4c441" transparent opacity={0.18} depthWrite={false} side={DoubleSide} />
      </mesh>
      <mesh ref={ringRef}>
        <ringGeometry args={[0.58, 0.66, 96]} />
        <meshBasicMaterial color="#f4c441" transparent opacity={0.9} side={DoubleSide} />
      </mesh>
      <mesh>
        <ringGeometry args={[0.9, 0.94, 96]} />
        <meshBasicMaterial color="#fff0a6" transparent opacity={0.42} side={DoubleSide} />
      </mesh>
      {[-0.72, 0.72].map((x) => (
        <mesh key={x} position={[x, 0, 0.001]}>
          <boxGeometry args={[0.32, 0.035, 0.001]} />
          <meshBasicMaterial color="#fff0a6" transparent opacity={0.72} />
        </mesh>
      ))}
    </group>
  );
}

function SeatWindPlaqueLight({ seat, plaqueSeat, dealer }: { seat: Seat; plaqueSeat: Seat; dealer: Seat }) {
  const active = seat === plaqueSeat;
  const color = seat === "south" || seat === "north" ? "#e94d4d" : "#f5f1d8";
  const index = WIND_LIGHT_ORDER.indexOf(seat);
  const angle = index * (Math.PI / 2);
  const x = Math.sin(angle) * 0.19;
  const z = -Math.cos(angle) * 0.075;

  return (
    <group position={[x, 0.026, z]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[active ? 0.052 : 0.038, active ? 0.052 : 0.038, 0.022, 32]} />
        <meshStandardMaterial
          color={active ? color : "#59615b"}
          emissive={active ? color : "#000000"}
          emissiveIntensity={active ? (dealer === plaqueSeat ? 0.18 : 0.08) : 0}
          roughness={0.38}
          metalness={0.08}
        />
      </mesh>
      {active && (
        <mesh position={[0, 0.013, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.062, 0.07, 36]} />
          <meshBasicMaterial color={color} transparent opacity={dealer === plaqueSeat ? 0.58 : 0.34} depthWrite={false} side={DoubleSide} />
        </mesh>
      )}
    </group>
  );
}

function SeatWindPlaque({ seat, dealer }: { seat: Seat; dealer: Seat }) {
  const skin = useSceneSkin();
  const isRealTableSkin = isRealTableSkinId(skin.id);
  const config = SEAT_WIND_PLAQUES[seat];
  const isDealer = dealer === seat;
  const baseColor = isRealTableSkin ? "#d6d2c4" : "#3d2414";
  const insetColor = isRealTableSkin ? "#1f3430" : "#0b211a";
  const railColor = isRealTableSkin ? "#9d998d" : skin.colors.tableTrim;
  const dealerColor = isRealTableSkin ? "#f3df76" : "#d8a942";

  return (
    <group position={config.position} rotation={[0, config.rotationY, 0]}>
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.78, 0.046, 0.32]} />
        <meshStandardMaterial color={baseColor} roughness={isRealTableSkin ? 0.6 : 0.38} metalness={isRealTableSkin ? 0.08 : 0.22} />
      </mesh>
      <mesh position={[0, 0.026, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.64, 0.018, 0.21]} />
        <meshStandardMaterial color={insetColor} roughness={0.72} metalness={0.04} transparent opacity={0.82} />
      </mesh>
      <mesh position={[0, 0.04, -0.142]} castShadow receiveShadow>
        <boxGeometry args={[0.7, 0.018, 0.022]} />
        <meshStandardMaterial color={railColor} roughness={isRealTableSkin ? 0.54 : 0.32} metalness={isRealTableSkin ? 0.08 : 0.36} transparent opacity={0.58} />
      </mesh>
      <mesh position={[0, 0.04, 0.142]} castShadow receiveShadow>
        <boxGeometry args={[0.7, 0.018, 0.022]} />
        <meshStandardMaterial color={railColor} roughness={isRealTableSkin ? 0.54 : 0.32} metalness={isRealTableSkin ? 0.08 : 0.36} transparent opacity={0.58} />
      </mesh>
      <mesh position={[0, 0.048, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.18, 0.188, 48]} />
        <meshBasicMaterial color={railColor} transparent opacity={0.42} depthWrite={false} side={DoubleSide} />
      </mesh>
      {WIND_LIGHT_ORDER.map((windSeat) => (
        <SeatWindPlaqueLight key={`${seat}-${windSeat}`} seat={windSeat} plaqueSeat={seat} dealer={dealer} />
      ))}
      {isDealer && (
        <group position={[0.31, 0.057, 0]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.078, 0.078, 0.034, 36]} />
            <meshStandardMaterial color={dealerColor} emissive={dealerColor} emissiveIntensity={0.12} roughness={0.38} metalness={isRealTableSkin ? 0.14 : 0.38} />
          </mesh>
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.048, 0.058, 32]} />
            <meshBasicMaterial color="#fff8d8" transparent opacity={0.62} depthWrite={false} side={DoubleSide} />
          </mesh>
        </group>
      )}
      <mesh position={[0, -0.028, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.86, 0.42]} />
        <meshBasicMaterial color="#03120d" transparent opacity={isRealTableSkin ? 0.18 : 0.24} depthWrite={false} side={DoubleSide} />
      </mesh>
    </group>
  );
}

function SeatWindPlaques({ dealer }: { dealer: Seat }) {
  return (
    <group>
      {SEAT_ORDER.map((seat) => (
        <SeatWindPlaque key={`seat-wind-plaque-${seat}`} seat={seat} dealer={dealer} />
      ))}
    </group>
  );
}

function CenterButton({ position, color, active = false }: { position: Vec3; color: string; active?: boolean }) {
  return (
    <mesh position={position} castShadow>
      <cylinderGeometry args={[0.07, 0.07, 0.028, 32]} />
      <meshStandardMaterial color={color} emissive={active ? color : "#000000"} emissiveIntensity={active ? 0.18 : 0} roughness={0.34} metalness={0.08} />
    </mesh>
  );
}

function DealerWindIndicator({ dealer }: { dealer: Seat }) {
  const skin = useSceneSkin();
  const indicator = CENTER_SEAT_LIGHTS[dealer];
  return (
    <group rotation={[-Math.PI / 2, 0, indicator.rotationZ]}>
      <mesh position={[0, 0, 0.004]}>
        <ringGeometry args={[0.49, 0.505, 96, 1, 0.16, 0.62]} />
        <meshBasicMaterial color={skin.colors.centerAccent} transparent opacity={0.72} side={DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.47, 0.008]}>
        <circleGeometry args={[0.065, 32]} />
        <meshBasicMaterial color="#f3df76" transparent opacity={0.94} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.35, 0.01]}>
        <circleGeometry args={[0.032, 32]} />
        <meshBasicMaterial color="#fbf8d7" transparent opacity={0.82} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.535, 0.012]}>
        <circleGeometry args={[0.018, 24]} />
        <meshBasicMaterial color="#fffaf0" transparent opacity={0.88} depthWrite={false} />
      </mesh>
    </group>
  );
}

function dicePipOffsets(value: number) {
  const offset = TABLE_DICE_SIZE * 0.23;
  const left = -offset;
  const right = offset;
  const top = offset;
  const bottom = -offset;
  const middle = 0;
  const patterns: Record<number, [number, number][]> = {
    1: [[middle, middle]],
    2: [
      [left, top],
      [right, bottom],
    ],
    3: [
      [left, top],
      [middle, middle],
      [right, bottom],
    ],
    4: [
      [left, top],
      [right, top],
      [left, bottom],
      [right, bottom],
    ],
    5: [
      [left, top],
      [right, top],
      [middle, middle],
      [left, bottom],
      [right, bottom],
    ],
    6: [
      [left, top],
      [left, middle],
      [left, bottom],
      [right, top],
      [right, middle],
      [right, bottom],
    ],
  };
  return patterns[value] ?? patterns[1];
}

function normalizeDiceValue(value: number) {
  return Math.min(6, Math.max(1, Math.round(value)));
}

function sideDiceValue(topValue: number, offset: number) {
  const opposite: Record<number, number> = {
    1: 6,
    2: 5,
    3: 4,
    4: 3,
    5: 2,
    6: 1,
  };
  const candidates = [1, 2, 3, 4, 5, 6].filter((value) => value !== topValue && value !== opposite[topValue]);
  return candidates[offset % candidates.length] ?? 1;
}

function diceRollEase(progress: number) {
  const clamped = Math.min(1, Math.max(0, progress));
  return 1 - clamped * clamped * clamped;
}

function DicePipFace({ value, face }: { value: number; face: "top" | "front" | "right" }) {
  const half = TABLE_DICE_SIZE / 2 + 0.002;
  const radius = TABLE_DICE_SIZE * 0.052;
  return (
    <>
      {dicePipOffsets(value).map(([u, v], index) => {
        const position: Vec3 = face === "top" ? [u, half, v] : face === "front" ? [u, v, half] : [half, v, u];
        const rotation: [number, number, number] = face === "top" ? [-Math.PI / 2, 0, 0] : face === "front" ? [0, 0, 0] : [0, Math.PI / 2, 0];
        return (
          <mesh key={`${face}-${index}`} position={position} rotation={rotation}>
            <circleGeometry args={[radius, 18]} />
            <meshBasicMaterial color="#171512" depthWrite={false} />
          </mesh>
        );
      })}
    </>
  );
}

function DiceRollHitArea({ rolling = false, onDiceRoll }: { rolling?: boolean; onDiceRoll?: () => void }) {
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (!onDiceRoll || !hovered) return;
    const previousCursor = document.body.style.cursor;
    document.body.style.cursor = "pointer";
    return () => {
      document.body.style.cursor = previousCursor;
    };
  }, [hovered, onDiceRoll]);

  if (!onDiceRoll) return null;

  return (
    <group position={[0, 0.18, 0]}>
      <mesh
        onClick={(event) => {
          event.stopPropagation();
          onDiceRoll();
        }}
        onPointerEnter={(event) => {
          event.stopPropagation();
          setHovered(true);
        }}
        onPointerLeave={() => setHovered(false)}
      >
        <cylinderGeometry args={[0.41, 0.41, 0.18, 72]} />
        <meshBasicMaterial color="#f6dc76" transparent opacity={rolling ? 0.14 : hovered ? 0.09 : 0.02} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.092, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.34, 0.39, 72]} />
        <meshBasicMaterial color="#f6dc76" transparent opacity={rolling ? 0.58 : hovered ? 0.46 : 0.16} depthWrite={false} side={DoubleSide} />
      </mesh>
    </group>
  );
}

function TableDie({
  position,
  rotation,
  topValue,
  frontValue,
  rightValue,
  rollKey = 0,
  rollPhase = 0,
}: {
  position: Vec3;
  rotation: [number, number, number];
  topValue: number;
  frontValue: number;
  rightValue: number;
  rollKey?: number;
  rollPhase?: number;
}) {
  const ref = useRef<Group>(null);
  const lastRollKeyRef = useRef(rollKey);
  const rollStartRef = useRef(-DICE_ROLL_DURATION_SECONDS);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    if (lastRollKeyRef.current !== rollKey) {
      lastRollKeyRef.current = rollKey;
      rollStartRef.current = clock.elapsedTime;
    }

    const elapsed = clock.elapsedTime - rollStartRef.current;
    if (elapsed >= 0 && elapsed < DICE_ROLL_DURATION_SECONDS) {
      const energy = diceRollEase(elapsed / DICE_ROLL_DURATION_SECONDS);
      const hop = Math.abs(Math.sin((elapsed * 13.5 + rollPhase) * Math.PI)) * 0.086 * energy;
      const shakeX = Math.sin(elapsed * 21 + rollPhase * 3.1) * 0.036 * energy;
      const shakeZ = Math.cos(elapsed * 18 + rollPhase * 2.4) * 0.034 * energy;
      ref.current.position.set(position[0] + shakeX, position[1] + hop, position[2] + shakeZ);
      ref.current.rotation.set(
        rotation[0] + elapsed * 15.6 + Math.sin(elapsed * 8 + rollPhase) * 0.58 * energy,
        rotation[1] + elapsed * 19.2 + Math.cos(elapsed * 7 + rollPhase) * 0.72 * energy,
        rotation[2] + elapsed * 14.4 + Math.sin(elapsed * 11 + rollPhase) * 0.64 * energy,
      );
      return;
    }

    ref.current.position.set(position[0], position[1], position[2]);
    ref.current.rotation.set(rotation[0], rotation[1], rotation[2]);
  });

  return (
    <group ref={ref} position={position} rotation={rotation}>
      <mesh castShadow receiveShadow>
        <primitive object={TABLE_DICE_GEOMETRY} attach="geometry" />
        <meshStandardMaterial color="#f8f4e6" roughness={0.38} metalness={0.015} />
      </mesh>
      <mesh position={[-0.028, TABLE_DICE_SIZE / 2 + 0.003, -0.035]} rotation={[-Math.PI / 2, 0, -0.34]}>
        <planeGeometry args={[0.058, 0.016]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.28} depthWrite={false} />
      </mesh>
      <DicePipFace value={topValue} face="top" />
      <DicePipFace value={frontValue} face="front" />
      <DicePipFace value={rightValue} face="right" />
    </group>
  );
}

function ConsoleScrew({ position, rotationY }: { position: Vec3; rotationY: number }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.028, 0.028, 0.012, 24]} />
        <meshStandardMaterial color="#c3c5bd" roughness={0.38} metalness={0.36} />
      </mesh>
      <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.042, 0.006]} />
        <meshBasicMaterial color="#454946" transparent opacity={0.58} depthWrite={false} />
      </mesh>
    </group>
  );
}

function DiceWellDetails() {
  const skin = useSceneSkin();
  const isRealTableSkin = isRealTableSkinId(skin.id);
  return (
    <group>
      <mesh position={[0, 0.071, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.36, 72]} />
        <meshBasicMaterial color="#37b9ff" transparent opacity={isRealTableSkin ? 0.24 : 0.16} depthWrite={false} side={DoubleSide} />
      </mesh>
      <mesh position={[0, 0.074, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.23, 0.35, 72]} />
        <meshBasicMaterial color={isRealTableSkin ? "#9fe6ff" : "#6cc8ff"} transparent opacity={isRealTableSkin ? 0.3 : 0.22} depthWrite={false} side={DoubleSide} />
      </mesh>
      <mesh position={[0, 0.145, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.28, 0.36, 0.132, 72, 1, true]} />
        <meshStandardMaterial color="#d9f6ff" roughness={0.12} metalness={0.02} transparent opacity={0.22} side={DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.214, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.27, 0.33, 72]} />
        <meshBasicMaterial color="#f8ffff" transparent opacity={0.34} depthWrite={false} side={DoubleSide} />
      </mesh>
      <mesh position={[-0.12, 0.217, -0.11]} rotation={[-Math.PI / 2, 0, -0.58]}>
        <planeGeometry args={[0.15, 0.02]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.35} depthWrite={false} />
      </mesh>
      {[
        { position: [-0.41, 0.087, -0.28] as Vec3, rotationY: -0.24 },
        { position: [0.41, 0.087, -0.28] as Vec3, rotationY: 0.28 },
        { position: [-0.41, 0.087, 0.28] as Vec3, rotationY: 0.35 },
        { position: [0.41, 0.087, 0.28] as Vec3, rotationY: -0.32 },
      ].map((screw, index) => (
        <ConsoleScrew key={index} position={screw.position} rotationY={screw.rotationY} />
      ))}
    </group>
  );
}

function DealerToken({
  dealer,
  dice,
  diceRollKey,
  diceRolling,
  onDiceRoll,
}: {
  dealer: Seat;
  dice: DicePair;
  diceRollKey: number;
  diceRolling?: boolean;
  onDiceRoll?: () => void;
}) {
  const ref = useRef<Group>(null);
  const skin = useSceneSkin();
  const firstDieTop = normalizeDiceValue(dice[0]);
  const secondDieTop = normalizeDiceValue(dice[1]);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * (diceRolling ? 2.45 : 0.18);
  });
  return (
    <group position={[0, CENTER_CONSOLE_RECESSED_Y, 0]}>
      <mesh receiveShadow castShadow>
        <cylinderGeometry args={[0.72, 0.72, 0.08, 96]} />
        <meshStandardMaterial color={skin.colors.centerOuter} roughness={skin.colors.tableTrimRoughness} metalness={skin.colors.tableTrimMetalness} />
      </mesh>
      <mesh position={[0, 0.046, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.56, 0.56, 0.035, 96]} />
        <meshStandardMaterial color={skin.colors.centerPanel} roughness={0.42} metalness={0.24} />
      </mesh>
      <mesh position={[0, 0.067, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.42, 0.47, 96]} />
        <meshBasicMaterial color={skin.colors.centerAccent} transparent opacity={0.46} side={DoubleSide} />
      </mesh>
      <group position={[0, 0.074, 0]}>
        <DealerWindIndicator dealer={dealer} />
      </group>
      <mesh position={[0, 0.071, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.2, 64]} />
        <meshBasicMaterial color="#dce9ed" transparent opacity={0.82} />
      </mesh>
      <DiceWellDetails />
      <group ref={ref} position={[0, 0.083, 0]}>
        <TableDie
          position={[-0.072, 0.04, 0.03]}
          rotation={[0.08, 0.32, -0.05]}
          topValue={firstDieTop}
          frontValue={sideDiceValue(firstDieTop, 0)}
          rightValue={sideDiceValue(firstDieTop, 1)}
          rollKey={diceRollKey}
          rollPhase={0.25}
        />
        <TableDie
          position={[0.078, 0.04, -0.026]}
          rotation={[-0.04, 0.88, 0.06]}
          topValue={secondDieTop}
          frontValue={sideDiceValue(secondDieTop, 2)}
          rightValue={sideDiceValue(secondDieTop, 3)}
          rollKey={diceRollKey}
          rollPhase={1.35}
        />
      </group>
      <DiceRollHitArea rolling={diceRolling} onDiceRoll={onDiceRoll} />
      <CenterButton position={CENTER_SEAT_LIGHTS.south.position} color="#e94d4d" active={dealer === "south"} />
      <CenterButton position={CENTER_SEAT_LIGHTS.north.position} color="#e94d4d" active={dealer === "north"} />
      <CenterButton position={CENTER_SEAT_LIGHTS.east.position} color="#f5f1d8" active={dealer === "east"} />
      <CenterButton position={CENTER_SEAT_LIGHTS.west.position} color="#f5f1d8" active={dealer === "west"} />
      <CenterButton position={[0.24, 0.096, 0.24]} color="#f5f1d8" />
      <CenterButton position={[-0.24, 0.096, -0.24]} color="#f5f1d8" />
    </group>
  );
}

function FeltGuideLine({
  position,
  size,
  opacity,
  accent = false,
}: {
  position: Vec3;
  size: [number, number];
  opacity: number;
  accent?: boolean;
}) {
  const skin = useSceneSkin();
  const isRealTableSkin = isRealTableSkinId(skin.id);
  const color = accent ? (isRealTableSkin ? "#f3eee0" : "#f2cf69") : isRealTableSkin ? "#d7d8c5" : skin.colors.tableTrim;

  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={size} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={opacity}
        depthWrite={false}
        side={DoubleSide}
        polygonOffset
        polygonOffsetFactor={-2}
        polygonOffsetUnits={-2}
      />
    </mesh>
  );
}

function FeltGuideArc({ rotationZ = 0 }: { rotationZ?: number }) {
  const skin = useSceneSkin();
  const color = isRealTableSkinId(skin.id) ? "#edf0dc" : skin.colors.tableTrim;
  return (
    <mesh position={[0, 0.052, 0]} rotation={[-Math.PI / 2, 0, rotationZ]}>
      <ringGeometry args={[1.52, 1.535, 96, 1, 0.15, 1.0]} />
      <meshBasicMaterial color={color} transparent opacity={isRealTableSkinId(skin.id) ? 0.22 : 0.2} depthWrite={false} side={DoubleSide} />
    </mesh>
  );
}

function FeltWearLine({ position, size, rotationZ = 0, light = false }: { position: Vec3; size: [number, number]; rotationZ?: number; light?: boolean }) {
  const skin = useSceneSkin();
  const isRealTableSkin = isRealTableSkinId(skin.id);
  const color = light ? (isRealTableSkin ? "#b9d7b1" : "#6fa88b") : isRealTableSkin ? "#063a28" : "#021a14";

  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, rotationZ]}>
      <planeGeometry args={size} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={light ? (isRealTableSkin ? 0.11 : 0.08) : isRealTableSkin ? 0.12 : 0.1}
        depthWrite={false}
        side={DoubleSide}
        polygonOffset
        polygonOffsetFactor={-1}
        polygonOffsetUnits={-1}
      />
    </mesh>
  );
}

function FeltWearPatch({ position, scale, rotationZ = 0 }: { position: Vec3; scale: [number, number]; rotationZ?: number }) {
  const skin = useSceneSkin();
  const isRealTableSkin = isRealTableSkinId(skin.id);
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, rotationZ]} scale={[scale[0], scale[1], 1]}>
      <circleGeometry args={[0.5, 64]} />
      <meshBasicMaterial
        color={isRealTableSkin ? "#031e16" : "#010f0b"}
        transparent
        opacity={isRealTableSkin ? 0.08 : 0.07}
        depthWrite={false}
        side={DoubleSide}
        polygonOffset
        polygonOffsetFactor={-1}
        polygonOffsetUnits={-1}
      />
    </mesh>
  );
}

function FeltWearOverlay() {
  const y = 0.049;
  const scuffs: Array<{ position: Vec3; size: [number, number]; rotationZ?: number; light?: boolean }> = [
    { position: [-1.55, y, 0.94], size: [1.48, 0.012], rotationZ: 0.02 },
    { position: [1.12, y, 0.88], size: [1.18, 0.01], rotationZ: -0.04, light: true },
    { position: [-1.18, y, -0.92], size: [1.22, 0.012], rotationZ: -0.03 },
    { position: [1.46, y, -0.86], size: [1.4, 0.01], rotationZ: 0.05, light: true },
    { position: [2.08, y, 0.22], size: [1.18, 0.012], rotationZ: Math.PI / 2 + 0.02 },
    { position: [-2.06, y, -0.12], size: [1.08, 0.01], rotationZ: Math.PI / 2 - 0.04, light: true },
    { position: [-0.48, y, 2.02], size: [1.52, 0.009], rotationZ: 0.04 },
    { position: [0.72, y, -2.02], size: [1.38, 0.009], rotationZ: -0.05 },
    { position: [-2.18, y, 1.84], size: [0.9, 0.008], rotationZ: -0.16, light: true },
    { position: [2.28, y, -1.82], size: [0.86, 0.008], rotationZ: 0.14, light: true },
  ];
  const patches: Array<{ position: Vec3; scale: [number, number]; rotationZ?: number }> = [
    { position: [0, y - 0.001, 1.02], scale: [2.9, 0.74], rotationZ: 0.03 },
    { position: [0, y - 0.001, -1.02], scale: [2.9, 0.72], rotationZ: -0.03 },
    { position: [1.56, y - 0.001, 0], scale: [0.78, 2.34], rotationZ: -0.02 },
    { position: [-1.56, y - 0.001, 0], scale: [0.78, 2.34], rotationZ: 0.02 },
    { position: [0, y - 0.002, 0], scale: [1.56, 1.28], rotationZ: 0.18 },
  ];

  return (
    <group>
      {patches.map((patch, index) => (
        <FeltWearPatch key={`felt-wear-patch-${index}`} {...patch} />
      ))}
      {scuffs.map((scuff, index) => (
        <FeltWearLine key={`felt-wear-line-${index}`} {...scuff} />
      ))}
    </group>
  );
}

function TableGuideLines() {
  const guideY = 0.052;
  const wallLines: Array<{ position: Vec3; size: [number, number]; opacity: number; accent?: boolean }> = [
    { position: [0, guideY, 2.56], size: [6.18, 0.024], opacity: 0.34, accent: true },
    { position: [0, guideY, 1.64], size: [5.72, 0.016], opacity: 0.2 },
    { position: [0, guideY, -2.56], size: [6.18, 0.024], opacity: 0.34, accent: true },
    { position: [0, guideY, -1.64], size: [5.72, 0.016], opacity: 0.2 },
    { position: [3.22, guideY, 0], size: [0.024, 5.36], opacity: 0.34, accent: true },
    { position: [2.38, guideY, 0], size: [0.016, 4.82], opacity: 0.2 },
    { position: [-3.22, guideY, 0], size: [0.024, 5.36], opacity: 0.34, accent: true },
    { position: [-2.38, guideY, 0], size: [0.016, 4.82], opacity: 0.2 },
  ];
  const discardLines: Array<{ position: Vec3; size: [number, number]; opacity: number }> = [
    { position: [0, guideY + 0.002, 1.34], size: [3.32, 0.014], opacity: 0.2 },
    { position: [0, guideY + 0.002, -1.34], size: [3.32, 0.014], opacity: 0.2 },
    { position: [1.72, guideY + 0.002, 0], size: [0.014, 2.62], opacity: 0.2 },
    { position: [-1.72, guideY + 0.002, 0], size: [0.014, 2.62], opacity: 0.2 },
  ];
  const cornerTicks: Array<{ position: Vec3; size: [number, number]; opacity: number }> = [
    { position: [-3.02, guideY + 0.003, 2.56], size: [0.44, 0.026], opacity: 0.42 },
    { position: [3.02, guideY + 0.003, 2.56], size: [0.44, 0.026], opacity: 0.42 },
    { position: [-3.02, guideY + 0.003, -2.56], size: [0.44, 0.026], opacity: 0.42 },
    { position: [3.02, guideY + 0.003, -2.56], size: [0.44, 0.026], opacity: 0.42 },
    { position: [3.22, guideY + 0.003, 2.28], size: [0.026, 0.44], opacity: 0.42 },
    { position: [3.22, guideY + 0.003, -2.28], size: [0.026, 0.44], opacity: 0.42 },
    { position: [-3.22, guideY + 0.003, 2.28], size: [0.026, 0.44], opacity: 0.42 },
    { position: [-3.22, guideY + 0.003, -2.28], size: [0.026, 0.44], opacity: 0.42 },
  ];

  return (
    <group>
      {wallLines.map((line) => (
        <FeltGuideLine key={`wall-${line.position.join("-")}`} {...line} />
      ))}
      {discardLines.map((line) => (
        <FeltGuideLine key={`discard-${line.position.join("-")}`} {...line} />
      ))}
      {cornerTicks.map((line) => (
        <FeltGuideLine key={`corner-${line.position.join("-")}`} {...line} accent />
      ))}
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((rotation) => (
        <FeltGuideArc key={rotation} rotationZ={rotation} />
      ))}
    </group>
  );
}

function CameraControls() {
  const { camera, gl } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const skin = useSceneSkin();

  useEffect(() => {
    const isRealTableSkin = isRealTableSkinId(skin.id);
    const controls = new OrbitControlsImpl(camera, gl.domElement);
    camera.position.set(...(isRealTableSkin ? ([0.18, 4.45, 6.05] as Vec3) : ([0, 6.8, 7.3] as Vec3)));
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = isRealTableSkin ? 4.25 : 5.5;
    controls.maxDistance = isRealTableSkin ? 8.4 : 10.5;
    controls.minPolarAngle = isRealTableSkin ? 0.62 : 0.4;
    controls.maxPolarAngle = isRealTableSkin ? 1.2 : 1.15;
    controls.target.set(0, 0.2, isRealTableSkin ? 0.76 : 0);
    controlsRef.current = controls;
    return () => {
      controls.dispose();
      controlsRef.current = null;
    };
  }, [camera, gl, skin.id]);

  useFrame(() => controlsRef.current?.update());
  return null;
}

const WALL_STACKS_PER_SIDE = 18;
const WALL_TILES_PER_SIDE = WALL_STACKS_PER_SIDE * 2;
const WALL_TOTAL_TILES = WALL_TILES_PER_SIDE * 4;
const WALL_TILE_SCALE = 0.78;
const WALL_STACK_STEP = TILE_WIDTH * WALL_TILE_SCALE + 0.012;
const WALL_LAYER_Y = TILE_HEIGHT * WALL_TILE_SCALE + 0.006;
const WALL_HORIZONTAL_Z = 3.02;
const WALL_VERTICAL_X = 2.7;
const WALL_CORNER_CLEARANCE = 0.035;
const WALL_CORNER_CENTER_GAP = ((TILE_WIDTH + TILE_DEPTH) * WALL_TILE_SCALE) / 2 + WALL_CORNER_CLEARANCE;
const WALL_CONSUME_ORDER: Seat[] = ["west", "north", "east", "south"];

type WallRevealPlacement = {
  side: Seat;
  stackIndex: number;
  position: Vec3;
  rotationY: number;
};

function wallSideStartIndex(side: Seat) {
  return WALL_CONSUME_ORDER.indexOf(side) * WALL_TILES_PER_SIDE;
}

function wallTileIndexForStack(side: Seat, stackIndex: number, layer: 0 | 1) {
  return wallSideStartIndex(side) + stackIndex * 2 + layer;
}

function isWallTileVisible(tileIndex: number, wallHeadIndex: number, wallTailIndex: number) {
  return tileIndex >= wallHeadIndex && tileIndex <= wallTailIndex;
}

function visibleWallStackIndexes(side: Seat, wallHeadIndex: number, wallTailIndex: number, goldReveal?: GameView["goldReveal"]) {
  const indexes: number[] = [];
  const revealPlacement = goldReveal ? wallRevealPlacement(goldReveal.wallIndex) : undefined;

  for (let stackIndex = 0; stackIndex < WALL_STACKS_PER_SIDE; stackIndex += 1) {
    const bottomIndex = wallTileIndexForStack(side, stackIndex, 0);
    const topIndex = wallTileIndexForStack(side, stackIndex, 1);
    const hasGold = revealPlacement?.side === side && revealPlacement.stackIndex === stackIndex;
    if (hasGold || isWallTileVisible(bottomIndex, wallHeadIndex, wallTailIndex) || isWallTileVisible(topIndex, wallHeadIndex, wallTailIndex)) {
      indexes.push(stackIndex);
    }
  }

  return indexes;
}

function wallTileRotationY(side: Seat) {
  const isHorizontal = side === "east" || side === "west";
  return isHorizontal ? (side === "east" ? 0 : Math.PI) : side === "south" ? Math.PI / 2 : -Math.PI / 2;
}

function wallRevealPlacement(wallIndex: number): WallRevealPlacement | undefined {
  if (!Number.isFinite(wallIndex)) return undefined;

  const normalized = Math.max(0, Math.min(WALL_TOTAL_TILES - 1, Math.trunc(wallIndex)));
  const side = WALL_CONSUME_ORDER[Math.floor(normalized / WALL_TILES_PER_SIDE)];
  if (!side) return undefined;

  const tileOffset = normalized % WALL_TILES_PER_SIDE;
  const stackIndex = Math.floor(tileOffset / 2);
  const { start, step } = pinwheelWallLayout(side);
  const base = addVec(start, step, stackIndex);

  return {
    side,
    stackIndex,
    position: [base[0], base[1] + WALL_LAYER_Y, base[2]],
    rotationY: wallTileRotationY(side),
  };
}

function WallTray({ start, step, stackCount, isHorizontal }: { start: Vec3; step: Vec3; stackCount: number; isHorizontal: boolean }) {
  const skin = useSceneSkin();
  if (stackCount <= 0) return null;

  const isRealTableSkin = isRealTableSkinId(skin.id);
  const last = addVec(start, step, stackCount - 1);
  const center: Vec3 = [(start[0] + last[0]) / 2, 0.066, (start[2] + last[2]) / 2];
  const span = WALL_STACK_STEP * Math.max(0, stackCount - 1) + TILE_WIDTH * WALL_TILE_SCALE;
  const trayLength = span + 0.34;
  const trayWidth = TILE_DEPTH * WALL_TILE_SCALE + 0.25;
  const trayArgs: [number, number, number] = isHorizontal ? [trayLength, 0.026, trayWidth] : [trayWidth, 0.026, trayLength];
  const shadowArgs: [number, number] = isHorizontal ? [trayLength + 0.2, trayWidth + 0.16] : [trayWidth + 0.16, trayLength + 0.2];
  const railOffset = trayWidth / 2 - 0.028;
  const railArgs: [number, number, number] = isHorizontal ? [trayLength, 0.028, 0.026] : [0.026, 0.028, trayLength];
  const railPositions: Vec3[] = isHorizontal
    ? [
        [center[0], center[1] + 0.02, center[2] - railOffset],
        [center[0], center[1] + 0.02, center[2] + railOffset],
      ]
    : [
        [center[0] - railOffset, center[1] + 0.02, center[2]],
        [center[0] + railOffset, center[1] + 0.02, center[2]],
      ];
  const endOffset = trayLength / 2 - 0.04;
  const stopArgs: [number, number, number] = isHorizontal ? [0.072, 0.07, trayWidth + 0.08] : [trayWidth + 0.08, 0.07, 0.072];
  const stopHighlightArgs: [number, number, number] = isHorizontal ? [0.052, 0.01, trayWidth * 0.72] : [trayWidth * 0.72, 0.01, 0.052];
  const stopPositions: Vec3[] = isHorizontal
    ? [
        [center[0] - endOffset, center[1] + 0.032, center[2]],
        [center[0] + endOffset, center[1] + 0.032, center[2]],
      ]
    : [
        [center[0], center[1] + 0.032, center[2] - endOffset],
        [center[0], center[1] + 0.032, center[2] + endOffset],
      ];

  return (
    <group>
      <mesh position={[center[0], 0.054, center[2]]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={shadowArgs} />
        <meshBasicMaterial color="#03120d" transparent opacity={isRealTableSkin ? 0.22 : 0.26} depthWrite={false} side={DoubleSide} />
      </mesh>
      <mesh position={center} castShadow receiveShadow>
        <boxGeometry args={trayArgs} />
        <meshStandardMaterial color={isRealTableSkin ? "#0f5635" : "#092a21"} roughness={0.9} metalness={0.01} />
      </mesh>
      {railPositions.map((position, index) => (
        <mesh key={index} position={position} castShadow receiveShadow>
          <boxGeometry args={railArgs} />
          <meshStandardMaterial
            color={skin.colors.tableTrim}
            roughness={skin.colors.tableTrimRoughness}
            metalness={skin.colors.tableTrimMetalness}
            transparent
            opacity={isRealTableSkin ? 0.55 : 0.62}
          />
        </mesh>
      ))}
      {stopPositions.map((position, index) => (
        <group key={`wall-tray-stop-${index}`} position={position}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={stopArgs} />
            <meshStandardMaterial
              color={isRealTableSkin ? "#b9b4a7" : "#7b5120"}
              roughness={isRealTableSkin ? 0.54 : 0.38}
              metalness={isRealTableSkin ? 0.1 : 0.34}
            />
          </mesh>
          <mesh position={[0, 0.041, 0]} castShadow receiveShadow>
            <boxGeometry args={stopHighlightArgs} />
            <meshStandardMaterial color={isRealTableSkin ? "#f0eddf" : "#d8a942"} roughness={0.42} metalness={isRealTableSkin ? 0.08 : 0.42} transparent opacity={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function WallBreakMarker({ position, isHorizontal }: { position: Vec3; isHorizontal: boolean }) {
  const skin = useSceneSkin();
  const isRealTableSkin = isRealTableSkinId(skin.id);
  const markerArgs: [number, number, number] = isHorizontal ? [0.05, 0.11, TILE_DEPTH * WALL_TILE_SCALE + 0.44] : [TILE_DEPTH * WALL_TILE_SCALE + 0.44, 0.11, 0.05];
  const highlightArgs: [number, number, number] = isHorizontal ? [0.018, 0.018, TILE_DEPTH * WALL_TILE_SCALE + 0.36] : [TILE_DEPTH * WALL_TILE_SCALE + 0.36, 0.018, 0.018];

  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={markerArgs} />
        <meshStandardMaterial color={isRealTableSkin ? "#dbc46f" : "#d6a63b"} roughness={0.38} metalness={isRealTableSkin ? 0.16 : 0.42} transparent opacity={0.78} />
      </mesh>
      <mesh position={[0, 0.064, 0]} castShadow receiveShadow>
        <boxGeometry args={highlightArgs} />
        <meshStandardMaterial color={isRealTableSkin ? "#fff3bb" : "#ffe08a"} roughness={0.28} metalness={isRealTableSkin ? 0.08 : 0.28} transparent opacity={0.58} />
      </mesh>
      <mesh position={[0, -0.064, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.22, 40]} />
        <meshBasicMaterial color="#03120d" transparent opacity={0.26} depthWrite={false} side={DoubleSide} />
      </mesh>
    </group>
  );
}

function pinwheelWallLayout(side: Seat): { start: Vec3; step: Vec3 } {
  switch (side) {
    case "east":
      return {
        start: [-WALL_VERTICAL_X + WALL_CORNER_CENTER_GAP, 0.14, WALL_HORIZONTAL_Z],
        step: [WALL_STACK_STEP, 0, 0],
      };
    case "south":
      return {
        start: [WALL_VERTICAL_X, 0.14, WALL_HORIZONTAL_Z - WALL_CORNER_CENTER_GAP],
        step: [0, 0, -WALL_STACK_STEP],
      };
    case "west":
      return {
        start: [WALL_VERTICAL_X - WALL_CORNER_CENTER_GAP, 0.14, -WALL_HORIZONTAL_Z],
        step: [-WALL_STACK_STEP, 0, 0],
      };
    case "north":
      return {
        start: [-WALL_VERTICAL_X, 0.14, -WALL_HORIZONTAL_Z + WALL_CORNER_CENTER_GAP],
        step: [0, 0, WALL_STACK_STEP],
      };
  }

  throw new Error(`Unknown wall side: ${side}`);
}

function WallSegment({
  side,
  wallHeadIndex,
  wallTailIndex,
  goldReveal,
}: {
  side: Seat;
  wallHeadIndex: number;
  wallTailIndex: number;
  goldReveal?: GameView["goldReveal"];
}) {
  const visibleStacks = visibleWallStackIndexes(side, wallHeadIndex, wallTailIndex, goldReveal);
  const firstVisibleStack = visibleStacks[0] ?? 0;
  const lastVisibleStack = visibleStacks[visibleStacks.length - 1] ?? -1;
  const stackCount = visibleStacks.length > 0 ? lastVisibleStack - firstVisibleStack + 1 : 0;
  const isHorizontal = side === "east" || side === "west";
  const rotationY = wallTileRotationY(side);
  const { start, step } = pinwheelWallLayout(side);
  const visibleStart = addVec(start, step, firstVisibleStack);
  const revealPlacement = goldReveal ? wallRevealPlacement(goldReveal.wallIndex) : undefined;
  const showBreakMarker = visibleStacks.length > 0 && firstVisibleStack > 0;
  const breakMarkerPosition = addVec(start, step, Math.max(0, firstVisibleStack) - 0.5);

  return (
    <>
      <WallTray start={visibleStart} step={step} stackCount={stackCount} isHorizontal={isHorizontal} />
      {showBreakMarker && <WallBreakMarker position={[breakMarkerPosition[0], 0.18, breakMarkerPosition[2]]} isHorizontal={isHorizontal} />}
      {Array.from({ length: stackCount }, (_, stackIndex) => {
        const base = addVec(visibleStart, step, stackIndex);
        const absoluteStackIndex = firstVisibleStack + stackIndex;
        const bottomIndex = wallTileIndexForStack(side, absoluteStackIndex, 0);
        const topIndex = wallTileIndexForStack(side, absoluteStackIndex, 1);
        const hasBottomTile = isWallTileVisible(bottomIndex, wallHeadIndex, wallTailIndex);
        const bottomTile = { id: `${side}-wall-${stackIndex}-bottom`, label: "背", kind: "normal" as const };
        const topTile = { id: `${side}-wall-${stackIndex}-top`, label: "背", kind: "normal" as const };
        const isRevealedGoldStack = revealPlacement?.side === side && revealPlacement.stackIndex === absoluteStackIndex;
        const hasTopTile = isWallTileVisible(topIndex, wallHeadIndex, wallTailIndex) && !isRevealedGoldStack;

        return (
          <group key={`${side}-wall-stack-${stackIndex}`}>
            {hasBottomTile && <TileMesh tile={bottomTile} position={base} rotationY={rotationY} faceUp={false} scale={WALL_TILE_SCALE} />}
            {hasTopTile && (
              <TileMesh
                tile={topTile}
                position={[base[0], base[1] + WALL_LAYER_Y, base[2]]}
                rotationY={rotationY}
                faceUp={false}
                scale={WALL_TILE_SCALE}
              />
            )}
          </group>
        );
      })}
    </>
  );
}

function WallGoldRevealTile({ goldReveal }: { goldReveal?: GameView["goldReveal"] }) {
  const markerRef = useRef<MeshBasicMaterial>(null);
  const placement = useMemo(() => (goldReveal ? wallRevealPlacement(goldReveal.wallIndex) : undefined), [goldReveal]);

  useFrame(({ clock }) => {
    if (!markerRef.current || !goldReveal) return;
    markerRef.current.opacity = 0.18 + (Math.sin(clock.elapsedTime * 4.2) + 1) * 0.08;
  });

  if (!goldReveal || !placement) return null;

  return (
    <group>
      <mesh position={[placement.position[0], placement.position[1] - 0.038, placement.position[2]]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.24, 0.31, 52]} />
        <meshBasicMaterial ref={markerRef} color="#ffe37d" transparent opacity={0.22} side={DoubleSide} depthWrite={false} />
      </mesh>
      <TileMesh tile={goldReveal.tile} position={placement.position} rotationY={placement.rotationY} faceUp scale={WALL_TILE_SCALE} animate={false} />
    </group>
  );
}

function TexturedTable({ showTableGuides = true }: { showTableGuides?: boolean }) {
  const pbr = usePbrAssets();
  const { table } = useModelAssets();
  const skin = useSceneSkin();
  const showFeltTexture = showTableGuides;
  const materials = useMemo(
    () => ({
      wood: new MeshStandardMaterial({
        map: pbr.wood.map,
        normalMap: pbr.wood.normalMap,
        roughnessMap: pbr.wood.roughnessMap,
        color: skin.colors.tableFrame,
        roughness: isRealTableSkinId(skin.id) ? 0.64 : 0.48,
        metalness: 0.03,
        normalScale: TABLE_WOOD_NORMAL_SCALE,
      }),
      felt: new MeshStandardMaterial({
        map: showFeltTexture ? pbr.felt.map : null,
        normalMap: showFeltTexture ? pbr.felt.normalMap : null,
        roughnessMap: showFeltTexture ? pbr.felt.roughnessMap : null,
        color: skin.colors.tableFelt,
        roughness: 0.94,
        metalness: 0.01,
        normalScale: showFeltTexture ? FELT_NORMAL_SCALE : undefined,
      }),
      gold: new MeshStandardMaterial({
        map: pbr.gold.map,
        roughnessMap: pbr.gold.roughnessMap,
        color: skin.colors.tableTrim,
        roughness: skin.colors.tableTrimRoughness,
        metalness: skin.colors.tableTrimMetalness,
      }),
      centerRing: new MeshStandardMaterial({
        map: pbr.gold.map,
        roughnessMap: pbr.gold.roughnessMap,
        color: skin.colors.centerOuter,
        roughness: skin.colors.tableTrimRoughness,
        metalness: skin.colors.tableTrimMetalness,
        transparent: true,
        opacity: isRealTableSkinId(skin.id) ? 0.62 : 0.46,
        depthWrite: false,
      }),
    }),
    [
      pbr.felt.map,
      pbr.felt.normalMap,
      pbr.felt.roughnessMap,
      pbr.gold.map,
      pbr.gold.roughnessMap,
      pbr.wood.map,
      pbr.wood.normalMap,
      pbr.wood.roughnessMap,
      showFeltTexture,
      skin.colors.centerOuter,
      skin.colors.tableFelt,
      skin.colors.tableFrame,
      skin.colors.tableTrim,
      skin.colors.tableTrimMetalness,
      skin.colors.tableTrimRoughness,
      skin.id,
    ],
  );
  const model = useMemo(() => {
    const clone = table.scene.clone(true);
    clone.traverse((object) => {
      if (!isSceneMesh(object)) return;
      const materialKey = sourceMaterialName(object);
      object.castShadow = true;
      object.receiveShadow = true;
      if (materialKey.includes("felt")) object.material = materials.felt;
      else if (materialKey.includes("center-ring")) object.material = materials.centerRing;
      else if (materialKey.includes("gold")) object.material = materials.gold;
      else object.material = materials.wood;
    });
    return clone;
  }, [materials, table.scene]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((material) => material.dispose());
    };
  }, [materials]);

  return <primitive object={model} />;
}

function RoomEnvironment() {
  const pbr = usePbrAssets();
  const skin = useSceneSkin();
  const isRealTableSkin = isRealTableSkinId(skin.id);
  const floorColor = isRealTableSkin ? "#6b5544" : "#271811";
  const wallColor = isRealTableSkin ? "#1b2b24" : "#0f1712";
  const baseboardColor = isRealTableSkin ? "#b8b0a0" : "#5a341a";
  const pedestalColor = isRealTableSkin ? "#4b4d49" : "#1b1009";

  return (
    <group>
      <mesh position={[0, -0.255, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[16, 13]} />
        <meshStandardMaterial
          map={pbr.wood.map}
          normalMap={pbr.wood.normalMap}
          roughnessMap={pbr.wood.roughnessMap}
          color={floorColor}
          roughness={0.82}
          metalness={0.01}
          side={DoubleSide}
        />
      </mesh>
      <mesh position={[0, -0.248, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[5.8, 96]} />
        <meshBasicMaterial color="#03100c" transparent opacity={isRealTableSkin ? 0.28 : 0.34} depthWrite={false} side={DoubleSide} />
      </mesh>
      <mesh position={[0, -0.145, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.02, 1.18, 0.22, 96]} />
        <meshStandardMaterial color={pedestalColor} roughness={0.78} metalness={isRealTableSkin ? 0.06 : 0.12} />
      </mesh>
      <mesh position={[0, -0.03, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.78, 0.94, 0.08, 96]} />
        <meshStandardMaterial color={isRealTableSkin ? "#c9c2b1" : skin.colors.tableTrim} roughness={isRealTableSkin ? 0.5 : 0.34} metalness={isRealTableSkin ? 0.08 : 0.32} />
      </mesh>
      {[
        { position: [0, 0.76, -5.78] as Vec3, rotation: [0, 0, 0] as [number, number, number], size: [15.5, 2.05] as [number, number] },
        { position: [-6.72, 0.72, 0] as Vec3, rotation: [0, Math.PI / 2, 0] as [number, number, number], size: [12, 1.9] as [number, number] },
        { position: [6.72, 0.72, 0] as Vec3, rotation: [0, -Math.PI / 2, 0] as [number, number, number], size: [12, 1.9] as [number, number] },
      ].map((wall, index) => (
        <mesh key={`room-wall-${index}`} position={wall.position} rotation={wall.rotation}>
          <planeGeometry args={wall.size} />
          <meshBasicMaterial color={wallColor} transparent opacity={isRealTableSkin ? 0.36 : 0.3} depthWrite={false} side={DoubleSide} />
        </mesh>
      ))}
      {[
        { position: [0, -0.16, -5.74] as Vec3, args: [15.4, 0.08, 0.045] as [number, number, number] },
        { position: [-6.68, -0.16, 0] as Vec3, args: [0.045, 0.08, 11.4] as [number, number, number] },
        { position: [6.68, -0.16, 0] as Vec3, args: [0.045, 0.08, 11.4] as [number, number, number] },
      ].map((board, index) => (
        <mesh key={`room-baseboard-${index}`} position={board.position} castShadow receiveShadow>
          <boxGeometry args={board.args} />
          <meshStandardMaterial color={baseboardColor} roughness={0.62} metalness={isRealTableSkin ? 0.04 : 0.12} transparent opacity={0.72} />
        </mesh>
      ))}
      <pointLight position={[0, 2.2, -5.35]} color={isRealTableSkin ? "#ffe3b4" : "#f0b15a"} intensity={isRealTableSkin ? 0.36 : 0.22} distance={7} />
    </group>
  );
}

function TableSidePanel({ position, rotationY }: { position: Vec3; rotationY: number }) {
  const skin = useSceneSkin();
  const isRealTableSkin = isRealTableSkinId(skin.id);
  const panelColor = isRealTableSkin ? "#d7d1be" : "#533017";
  const insetColor = isRealTableSkin ? "#202a2f" : "#160c06";
  const buttonColors = isRealTableSkin ? ["#e94d4d", "#f1f3df", "#77aee0"] : ["#b82020", "#f1d17a", "#1f6654"];
  const screenGlow = isRealTableSkin ? "#8de5ff" : "#f1d17a";

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.92, 0.038, 0.22]} />
        <meshStandardMaterial color={panelColor} roughness={0.58} metalness={isRealTableSkin ? 0.04 : 0.08} />
      </mesh>
      <mesh position={[0, 0.024, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.72, 0.014, 0.12]} />
        <meshStandardMaterial color={insetColor} roughness={0.46} metalness={0.18} />
      </mesh>
      <mesh position={[0.255, 0.043, -0.038]} castShadow receiveShadow>
        <boxGeometry args={[0.22, 0.014, 0.05]} />
        <meshStandardMaterial color={isRealTableSkin ? "#14242b" : "#100804"} roughness={0.36} metalness={0.2} />
      </mesh>
      <mesh position={[0.255, 0.052, -0.038]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.16, 0.014]} />
        <meshBasicMaterial color={screenGlow} transparent opacity={0.42} depthWrite={false} />
      </mesh>
      <mesh position={[0.255, 0.053, -0.006]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.14, 0.008]} />
        <meshBasicMaterial color={screenGlow} transparent opacity={0.2} depthWrite={false} />
      </mesh>
      {[-0.38, 0.38].flatMap((x) =>
        [-0.078, 0.078].map((z) => (
          <ConsoleScrew key={`${x}-${z}`} position={[x, 0.044, z]} rotationY={x * 0.8 + z * 1.5} />
        )),
      )}
      {[-0.28, -0.06, 0.16].map((x, index) => (
        <mesh key={`button-slot-${index}`} position={[x, 0.038, 0.002]} castShadow receiveShadow>
          <cylinderGeometry args={[0.057, 0.057, 0.008, 32]} />
          <meshStandardMaterial color={isRealTableSkin ? "#a6a295" : "#1b0e07"} roughness={0.62} metalness={isRealTableSkin ? 0.05 : 0.12} />
        </mesh>
      ))}
      {buttonColors.map((color, index) => (
        <mesh key={color} position={[-0.28 + index * 0.22, 0.048, 0.002]} castShadow>
          <cylinderGeometry args={[0.045, 0.045, 0.018, 28]} />
          <meshStandardMaterial color={color} emissive={index === 0 ? color : "#000000"} emissiveIntensity={index === 0 ? 0.08 : 0} roughness={0.34} metalness={0.04} />
        </mesh>
      ))}
      <mesh position={[0.39, 0.05, 0.052]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.022, 24]} />
        <meshBasicMaterial color="#57d77b" transparent opacity={0.72} depthWrite={false} />
      </mesh>
      <mesh position={[0.33, 0.05, 0.052]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.016, 24]} />
        <meshBasicMaterial color={isRealTableSkin ? "#f3df76" : "#e2b54b"} transparent opacity={0.5} depthWrite={false} />
      </mesh>
    </group>
  );
}

function CornerServiceCap({ position }: { position: Vec3 }) {
  const skin = useSceneSkin();
  const isRealTableSkin = isRealTableSkinId(skin.id);
  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.29, 0.29, 0.035, 64]} />
        <meshStandardMaterial color={skin.colors.tableTrim} roughness={skin.colors.tableTrimRoughness} metalness={skin.colors.tableTrimMetalness} />
      </mesh>
      <mesh position={[0, 0.021, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.21, 0.21, 0.018, 64]} />
        <meshStandardMaterial color={isRealTableSkin ? "#bfc0b4" : "#2a170b"} roughness={0.62} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.034, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.14, 0.17, 64]} />
        <meshBasicMaterial color={isRealTableSkin ? "#eff0dc" : "#f1d17a"} transparent opacity={0.42} depthWrite={false} side={DoubleSide} />
      </mesh>
    </group>
  );
}

function RailCupHolder({ position }: { position: Vec3 }) {
  const skin = useSceneSkin();
  const isRealTableSkin = isRealTableSkinId(skin.id);
  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.28, 0.28, 0.026, 72]} />
        <meshStandardMaterial color={isRealTableSkin ? "#c9c6b9" : skin.colors.tableTrim} roughness={isRealTableSkin ? 0.5 : 0.28} metalness={isRealTableSkin ? 0.12 : 0.52} />
      </mesh>
      <mesh position={[0, 0.018, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.205, 0.218, 0.026, 72]} />
        <meshStandardMaterial color={isRealTableSkin ? "#2f3434" : "#130a05"} roughness={0.76} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.034, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.19, 0.205, 72]} />
        <meshBasicMaterial color={isRealTableSkin ? "#f1eee0" : "#f4c65f"} transparent opacity={0.48} depthWrite={false} side={DoubleSide} />
      </mesh>
      <mesh position={[-0.075, 0.038, -0.075]} rotation={[-Math.PI / 2, 0, -0.55]}>
        <planeGeometry args={[0.12, 0.018]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={isRealTableSkin ? 0.18 : 0.12} depthWrite={false} />
      </mesh>
    </group>
  );
}

function RailSeam({ position, size }: { position: Vec3; size: [number, number, number] }) {
  const skin = useSceneSkin();
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={isRealTableSkinId(skin.id) ? "#9f9b8f" : "#2a170b"} roughness={0.7} metalness={0.02} transparent opacity={0.52} />
    </mesh>
  );
}

function OuterRailBevelStrip({ position, geometry, highlight = false }: { position: Vec3; geometry: BufferGeometry; highlight?: boolean }) {
  const skin = useSceneSkin();
  const isRealTableSkin = isRealTableSkinId(skin.id);
  const color = highlight ? (isRealTableSkin ? "#f5f1df" : "#f0bd4e") : isRealTableSkin ? "#8f8b82" : "#2b170b";

  return (
    <mesh position={position} castShadow receiveShadow>
      <primitive object={geometry} attach="geometry" />
      <meshStandardMaterial color={color} roughness={isRealTableSkin ? 0.5 : 0.36} metalness={isRealTableSkin ? 0.08 : 0.28} transparent opacity={highlight ? 0.48 : 0.55} />
    </mesh>
  );
}

function PlayerArmRestPanel({ position, rotationY }: { position: Vec3; rotationY: number }) {
  const skin = useSceneSkin();
  const isRealTableSkin = isRealTableSkinId(skin.id);
  const panelColor = isRealTableSkin ? "#ded8c7" : "#5a3219";
  const panelHighlight = isRealTableSkin ? "#fff8e8" : "#d8a942";
  const recessColor = isRealTableSkin ? "#70756f" : "#1b0e07";

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh castShadow receiveShadow>
        <primitive object={PLAYER_ARM_REST_GEOMETRY} attach="geometry" />
        <meshStandardMaterial color={panelColor} roughness={isRealTableSkin ? 0.62 : 0.42} metalness={isRealTableSkin ? 0.04 : 0.12} />
      </mesh>
      <mesh position={[0, 0.024, -0.018]} castShadow receiveShadow>
        <boxGeometry args={[1.42, 0.01, 0.06]} />
        <meshStandardMaterial color={recessColor} roughness={0.76} metalness={0.03} transparent opacity={isRealTableSkin ? 0.42 : 0.62} />
      </mesh>
      <mesh position={[0, 0.031, 0.13]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.82, 0.016]} />
        <meshBasicMaterial color={panelHighlight} transparent opacity={isRealTableSkin ? 0.4 : 0.28} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.032, -0.132]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.68, 0.012]} />
        <meshBasicMaterial color={isRealTableSkin ? "#9f9b90" : "#25150c"} transparent opacity={isRealTableSkin ? 0.34 : 0.42} depthWrite={false} />
      </mesh>
      {[-0.86, 0.86].map((x) => (
        <ConsoleScrew key={x} position={[x, 0.034, 0.12]} rotationY={x * 1.2} />
      ))}
    </group>
  );
}

function RealTableOuterRimDetails() {
  return (
    <group>
      <OuterRailBevelStrip position={[0, 0.394, 4.13]} geometry={OUTER_RAIL_LONG_BEVEL_GEOMETRY} highlight />
      <OuterRailBevelStrip position={[0, 0.394, -4.13]} geometry={OUTER_RAIL_LONG_BEVEL_GEOMETRY} highlight />
      <OuterRailBevelStrip position={[5.08, 0.394, 0]} geometry={OUTER_RAIL_SHORT_BEVEL_GEOMETRY} highlight />
      <OuterRailBevelStrip position={[-5.08, 0.394, 0]} geometry={OUTER_RAIL_SHORT_BEVEL_GEOMETRY} highlight />
      <OuterRailBevelStrip position={[0, 0.2, 3.48]} geometry={OUTER_RAIL_LONG_BEVEL_GEOMETRY} />
      <OuterRailBevelStrip position={[0, 0.342, -3.48]} geometry={OUTER_RAIL_LONG_BEVEL_GEOMETRY} />
      <OuterRailBevelStrip position={[4.44, 0.342, 0]} geometry={OUTER_RAIL_SHORT_BEVEL_GEOMETRY} />
      <OuterRailBevelStrip position={[-4.44, 0.342, 0]} geometry={OUTER_RAIL_SHORT_BEVEL_GEOMETRY} />
      <PlayerArmRestPanel position={[0, 0.396, 4.0]} rotationY={0} />
      <PlayerArmRestPanel position={[0, 0.396, -4.0]} rotationY={Math.PI} />
      <PlayerArmRestPanel position={[4.94, 0.396, 0]} rotationY={Math.PI / 2} />
      <PlayerArmRestPanel position={[-4.94, 0.396, 0]} rotationY={-Math.PI / 2} />
    </group>
  );
}

function InnerRailCushions() {
  const skin = useSceneSkin();
  const isRealTableSkin = isRealTableSkinId(skin.id);
  const cushionColor = isRealTableSkin ? "#373a35" : "#25150c";
  const outerTrimColor = isRealTableSkin ? "#b7b2a5" : "#a97924";
  const highlightColor = isRealTableSkin ? "#f4f0df" : "#f1d17a";
  const rails: Array<{ key: string; position: Vec3; geometry: typeof INNER_RAIL_LONG_GEOMETRY }> = [
    { key: "front", position: [0, 0.14, 3.46], geometry: INNER_RAIL_LONG_GEOMETRY },
    { key: "back", position: [0, 0.334, -3.46], geometry: INNER_RAIL_LONG_GEOMETRY },
    { key: "right", position: [4.45, 0.334, 0], geometry: INNER_RAIL_SHORT_GEOMETRY },
    { key: "left", position: [-4.45, 0.334, 0], geometry: INNER_RAIL_SHORT_GEOMETRY },
  ];
  const highlightLines: Array<{ key: string; position: Vec3; size: [number, number, number] }> = [
    { key: "front-highlight", position: [0, 0.096, 3.355], size: [8.02, 0.008, 0.024] },
    { key: "back-highlight", position: [0, 0.376, -3.355], size: [8.02, 0.012, 0.024] },
    { key: "right-highlight", position: [4.345, 0.376, 0], size: [0.024, 0.012, 5.78] },
    { key: "left-highlight", position: [-4.345, 0.376, 0], size: [0.024, 0.012, 5.78] },
  ];
  const cornerBlocks: Vec3[] = [
    [-4.45, 0.357, 3.46],
    [4.45, 0.357, 3.46],
    [-4.45, 0.357, -3.46],
    [4.45, 0.357, -3.46],
  ];

  return (
    <group>
      {rails.map((rail) => (
        <mesh key={rail.key} position={rail.position} castShadow receiveShadow>
          <primitive object={rail.geometry} attach="geometry" />
          <meshStandardMaterial color={cushionColor} roughness={0.78} metalness={0.02} />
        </mesh>
      ))}
      {highlightLines.map((line) => (
        <mesh key={line.key} position={line.position} castShadow receiveShadow>
          <boxGeometry args={line.size} />
          <meshStandardMaterial color={highlightColor} roughness={0.5} metalness={isRealTableSkin ? 0.04 : 0.18} transparent opacity={isRealTableSkin ? 0.38 : 0.44} />
        </mesh>
      ))}
      {cornerBlocks.map((position, index) => (
        <mesh key={`inner-rail-corner-${index}`} position={position} castShadow receiveShadow>
          <cylinderGeometry args={[0.15, 0.15, 0.028, 48]} />
          <meshStandardMaterial color={outerTrimColor} roughness={isRealTableSkin ? 0.52 : 0.34} metalness={isRealTableSkin ? 0.08 : 0.38} transparent opacity={0.64} />
        </mesh>
      ))}
    </group>
  );
}

function RailGrooveLine({
  position,
  size,
  rotationZ = 0,
  highlight = false,
}: {
  position: Vec3;
  size: [number, number];
  rotationZ?: number;
  highlight?: boolean;
}) {
  const skin = useSceneSkin();
  const isRealTableSkin = isRealTableSkinId(skin.id);
  const color = highlight ? (isRealTableSkin ? "#f1eedf" : "#d7a63a") : isRealTableSkin ? "#8e8a80" : "#25150c";
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, rotationZ]}>
      <planeGeometry args={size} />
      <meshBasicMaterial color={color} transparent opacity={highlight ? 0.24 : 0.34} depthWrite={false} side={DoubleSide} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-3} />
    </mesh>
  );
}

function RailMoldedGrooves() {
  const y = 0.384;
  const horizontal: Array<{ position: Vec3; size: [number, number] }> = [
    { position: [-2.62, y, 3.91], size: [2.7, 0.026] },
    { position: [2.62, y, 3.91], size: [2.7, 0.026] },
    { position: [-2.62, y, 3.62], size: [2.44, 0.018] },
    { position: [2.62, y, 3.62], size: [2.44, 0.018] },
    { position: [-2.62, y, -3.91], size: [2.7, 0.026] },
    { position: [2.62, y, -3.91], size: [2.7, 0.026] },
    { position: [-2.62, y, -3.62], size: [2.44, 0.018] },
    { position: [2.62, y, -3.62], size: [2.44, 0.018] },
  ];
  const vertical: Array<{ position: Vec3; size: [number, number] }> = [
    { position: [4.93, y, -1.58], size: [2.32, 0.026] },
    { position: [4.93, y, 1.58], size: [2.32, 0.026] },
    { position: [4.58, y, -1.58], size: [2.06, 0.018] },
    { position: [4.58, y, 1.58], size: [2.06, 0.018] },
    { position: [-4.93, y, -1.58], size: [2.32, 0.026] },
    { position: [-4.93, y, 1.58], size: [2.32, 0.026] },
    { position: [-4.58, y, -1.58], size: [2.06, 0.018] },
    { position: [-4.58, y, 1.58], size: [2.06, 0.018] },
  ];
  const highlights: Array<{ position: Vec3; size: [number, number]; rotationZ?: number }> = [
    { position: [-2.62, y + 0.002, 3.875], size: [2.45, 0.01] },
    { position: [2.62, y + 0.002, 3.875], size: [2.45, 0.01] },
    { position: [-2.62, y + 0.002, -3.875], size: [2.45, 0.01] },
    { position: [2.62, y + 0.002, -3.875], size: [2.45, 0.01] },
    { position: [4.89, y + 0.002, -1.58], size: [2.05, 0.01], rotationZ: Math.PI / 2 },
    { position: [4.89, y + 0.002, 1.58], size: [2.05, 0.01], rotationZ: Math.PI / 2 },
    { position: [-4.89, y + 0.002, -1.58], size: [2.05, 0.01], rotationZ: Math.PI / 2 },
    { position: [-4.89, y + 0.002, 1.58], size: [2.05, 0.01], rotationZ: Math.PI / 2 },
  ];

  return (
    <group>
      {horizontal.map((line, index) => (
        <RailGrooveLine key={`outer-rail-horizontal-${index}`} position={line.position} size={line.size} />
      ))}
      {vertical.map((line, index) => (
        <RailGrooveLine key={`outer-rail-vertical-${index}`} position={line.position} size={line.size} rotationZ={Math.PI / 2} />
      ))}
      {highlights.map((line, index) => (
        <RailGrooveLine key={`outer-rail-highlight-${index}`} position={line.position} size={line.size} rotationZ={line.rotationZ ?? 0} highlight />
      ))}
    </group>
  );
}

function TableHardwareDetails({ showTableGuides = true }: { showTableGuides?: boolean }) {
  return (
    <group>
      {showTableGuides && <RailMoldedGrooves />}
      <RealTableOuterRimDetails />
      <InnerRailCushions />
      <TableSidePanel position={[0, 0.336, 3.77]} rotationY={0} />
      <TableSidePanel position={[0, 0.336, -3.77]} rotationY={Math.PI} />
      <TableSidePanel position={[4.86, 0.336, 0]} rotationY={Math.PI / 2} />
      <TableSidePanel position={[-4.86, 0.336, 0]} rotationY={-Math.PI / 2} />
      {[
        [-4.34, 0.326, -3.28],
        [4.34, 0.326, -3.28],
        [-4.34, 0.326, 3.28],
        [4.34, 0.326, 3.28],
      ].map((position, index) => (
        <CornerServiceCap key={index} position={position as Vec3} />
      ))}
      {[
        [-4.8, 0.348, -2.72],
        [4.8, 0.348, -2.72],
        [-4.8, 0.348, 2.72],
        [4.8, 0.348, 2.72],
      ].map((position, index) => (
        <RailCupHolder key={`cup-${index}`} position={position as Vec3} />
      ))}
      {[-2.5, 2.5].map((x) => (
        <RailSeam key={`front-${x}`} position={[x, 0.342, 3.66]} size={[0.035, 0.044, 0.16]} />
      ))}
      {[-2.5, 2.5].map((x) => (
        <RailSeam key={`back-${x}`} position={[x, 0.342, -3.66]} size={[0.035, 0.044, 0.16]} />
      ))}
      {[-1.9, 1.9].map((z) => (
        <RailSeam key={`right-${z}`} position={[4.68, 0.342, z]} size={[0.16, 0.044, 0.035]} />
      ))}
      {[-1.9, 1.9].map((z) => (
        <RailSeam key={`left-${z}`} position={[-4.68, 0.342, z]} size={[0.16, 0.044, 0.035]} />
      ))}
    </group>
  );
}

function PlayerAreas({
  player,
  activeSeat,
  revealRobots,
  playableTileIds,
  selectedTileId,
  showTableGuides,
  onTileClick,
}: {
  player: PlayerView;
  activeSeat: Seat;
  revealRobots: boolean;
  playableTileIds: string[];
  selectedTileId?: string;
  showTableGuides: boolean;
  onTileClick?: (tileId: string) => void;
}) {
  const config = seatConfig[player.seat];
  const isHumanSeat = player.seat === "east";
  const revealPrivateTiles = isHumanSeat || revealRobots;
  const concealedVisible = isHumanSeat || revealRobots;
  const exposedGroups = [...chunkTileGroups(player.peng, 3, `${player.seat}-peng`), ...chunkTileGroups(player.openKong, 4, `${player.seat}-open-kong`)];
  const concealedKongGroups = chunkTileGroups(player.concealedKong, 4, `${player.seat}-concealed-kong`);
  const interactiveTileIds = isHumanSeat ? playableTileIds : [];
  const drawnTileInteractive = Boolean(player.drawnTile && interactiveTileIds.includes(player.drawnTile.id));
  const opponentLayout = getOpponentHandLayout(player.seat);
  const handPosture = opponentLayout || isHumanSeat ? "standing" : "flat";
  const handRotation = opponentLayout ? opponentLayout.rotationY : config.handRotation;
  const handScale = opponentLayout ? OPPONENT_HAND_SCALE : 0.98;
  const handStep = opponentLayout ? opponentLayout.step : config.handStep;
  const privateSlotCount = player.hand.length + (player.drawnTile ? 1 + OPPONENT_DRAWN_SLOT_GAP : 0);
  const humanSlotCount = player.hand.length + (player.drawnTile ? 1 + HUMAN_DRAWN_EMPTY_SLOT_COUNT : 0);
  const humanHandCenter: Vec3 = [0, config.handStart[1], config.handStart[2]];
  const handStart = opponentLayout ? lineStartFromCenter(opponentLayout.center, handStep, privateSlotCount) : lineStartFromCenter(humanHandCenter, handStep, humanSlotCount);
  const humanDrawnPosition = addVec(handStart, handStep, player.hand.length + HUMAN_DRAWN_EMPTY_SLOT_COUNT);
  const drawnPosition = opponentLayout ? addVec(handStart, handStep, player.hand.length + OPPONENT_DRAWN_SLOT_GAP) : humanDrawnPosition;

  return (
    <>
      <TableLabel text={`${player.seatLabel} ${player.role}`} position={config.labelPosition} rotationY={config.labelRotation} />
      <HandRack seat={player.seat} start={handStart} step={handStep} tileCount={isHumanSeat ? player.hand.length : privateSlotCount} scale={handScale} />
      {isHumanSeat && <DrawnTileDock seat={player.seat} position={drawnPosition} occupied={Boolean(player.drawnTile)} />}
      <TileLine
        tiles={player.hand}
        start={handStart}
        step={handStep}
        rotationY={handRotation}
        faceUp={revealPrivateTiles}
        posture={handPosture}
        scale={handScale}
        dimmed={player.seat !== activeSeat}
        interactiveTileIds={interactiveTileIds}
        selectedTileId={selectedTileId}
        onTileClick={onTileClick}
      />
      {player.drawnTile && (
        <TileMesh
          tile={player.drawnTile}
          position={drawnPosition}
          rotationY={handRotation}
          faceUp={revealPrivateTiles}
          posture={handPosture}
          scale={handScale}
          dimmed={player.seat !== activeSeat}
          interactive={drawnTileInteractive}
          selected={selectedTileId === player.drawnTile.id}
          onTileClick={drawnTileInteractive ? onTileClick : undefined}
        />
      )}
      <TileLine tiles={player.flowers} start={config.flowerStart} step={config.flowerStep} rotationY={config.flowerRotation} faceUp scale={0.82} />
      <GroupedTileLine
        groups={exposedGroups}
        start={config.meldStart}
        step={config.meldStep}
        rotationY={config.meldRotation}
        faceUp
        scale={0.84}
        showTray={showTableGuides}
      />
      <GroupedTileLine
        groups={concealedKongGroups}
        start={config.concealedStart}
        step={config.concealedStep}
        rotationY={config.meldRotation}
        faceUp={concealedVisible}
        scale={0.84}
        showTray={showTableGuides}
      />
      {showTableGuides && <DiscardZoneMat origin={config.discardOrigin} colStep={config.discardColStep} rowStep={config.discardRowStep} />}
      <TileGrid
        tiles={player.discards}
        pendingTile={player.pendingDiscard}
        origin={config.discardOrigin}
        colStep={config.discardColStep}
        rowStep={config.discardRowStep}
        rotationY={config.discardRotation}
      />
    </>
  );
}

export function MahjongScene({
  skinId = DEFAULT_MAHJONG_SKIN_ID,
  players,
  activeSeat,
  dealer,
  revealRobots,
  goldTile,
  goldReveal,
  settlement,
  responseCue,
  actionCue,
  wallCount,
  wallHeadIndex,
  wallTailIndex,
  latestLog,
  latestLogId,
  playableTileIds = [],
  selectedTileId,
  dice = [5, 3],
  diceRollKey = 0,
  diceRolling = false,
  showTableGuides = true,
  onTileClick,
  onDiceRoll,
  onClearTileSelection,
}: {
  skinId?: MahjongSkinId;
  players: Record<Seat, PlayerView>;
  activeSeat: Seat;
  dealer: Seat;
  revealRobots: boolean;
  goldTile?: ViewTile;
  goldReveal?: GameView["goldReveal"];
  settlement?: SettlementView;
  responseCue?: ResponseCueView;
  actionCue?: ActionCueView;
  wallCount: number;
  wallHeadIndex: number;
  wallTailIndex: number;
  latestLog?: string;
  latestLogId?: number;
  playableTileIds?: string[];
  selectedTileId?: string;
  dice?: DicePair;
  diceRollKey?: number;
  diceRolling?: boolean;
  showTableGuides?: boolean;
  onTileClick?: (tileId: string) => void;
  onDiceRoll?: () => void;
  onClearTileSelection?: () => void;
}) {
  const sceneSkin = getMahjongSkin(skinId);
  const isRealTableSkin = isRealTableSkinId(sceneSkin.id);

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: isRealTableSkin ? [0.18, 4.45, 6.05] : [0, 6.8, 7.3], fov: isRealTableSkin ? 52 : 43 }}
      onPointerMissed={onClearTileSelection}
      onCreated={({ gl }) => {
        gl.shadowMap.type = PCFSoftShadowMap;
        gl.toneMapping = ACESFilmicToneMapping;
        gl.toneMappingExposure = isRealTableSkin ? 1.1 : 0.96;
      }}
    >
      <color attach="background" args={[sceneSkin.colors.sceneBackground]} />
      <fog attach="fog" args={[sceneSkin.colors.sceneBackground, 8, isRealTableSkin ? 20 : 18]} />
      <ambientLight intensity={isRealTableSkin ? 0.42 : 0.25} />
      <hemisphereLight args={[isRealTableSkin ? "#fff3dd" : "#ffe6b0", "#071411", isRealTableSkin ? 0.46 : 0.34]} />
      <spotLight
        position={[0, 7.4, 2.25]}
        angle={0.58}
        penumbra={0.62}
        intensity={isRealTableSkin ? 5.35 : 4.7}
        distance={12}
        decay={1.15}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.00018}
        shadow-normalBias={0.018}
      />
      <directionalLight
        position={[3.8, 6.8, 4.2]}
        intensity={isRealTableSkin ? 0.86 : 0.72}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-bias={-0.00022}
        shadow-normalBias={0.02}
      />
      <pointLight position={[-4.2, 1.2, -3.2]} color="#a86b2c" intensity={0.38} distance={5.5} />
      <pointLight position={[4.3, 1.1, 3.4]} color="#f0c06a" intensity={0.28} distance={5.5} />
      <SceneSkinContext.Provider value={getMahjongSkin(skinId)}>
        <ScenePbrProvider skinId={skinId}>
          <SceneModelProvider>
            <RoomEnvironment />
            <TexturedTable showTableGuides={showTableGuides} />
            <TableHardwareDetails showTableGuides={showTableGuides} />
            {showTableGuides && <FeltWearOverlay />}
            {showTableGuides && <TableGuideLines />}
            <DealerToken dealer={dealer} dice={dice} diceRollKey={diceRollKey} diceRolling={diceRolling} onDiceRoll={onDiceRoll} />
            <SeatWindPlaques dealer={dealer} />
            {showTableGuides && <ActiveSeatMarker seat={activeSeat} />}
            {showTableGuides && <ActionTrailCue actionCue={actionCue} latestLogId={latestLogId} />}
            {showTableGuides && <ActionCue actionCue={actionCue} latestLogId={latestLogId} />}
            <GoldRevealCue goldTile={goldReveal ? undefined : goldTile} latestLog={latestLog} latestLogId={latestLogId} />
            <SettlementCue settlement={settlement} />
            <ResponseCue responseCue={settlement ? undefined : responseCue} />
            {SEAT_ORDER.map((seat) => (
              <PlayerAreas
                key={seat}
                player={players[seat]}
                activeSeat={activeSeat}
                revealRobots={revealRobots}
                playableTileIds={playableTileIds}
                selectedTileId={selectedTileId}
                showTableGuides={showTableGuides}
                onTileClick={onTileClick}
              />
            ))}
            {SEAT_ORDER.map((seat) => (
              <WallSegment key={`wall-${seat}`} side={seat} wallHeadIndex={wallHeadIndex} wallTailIndex={wallTailIndex} goldReveal={goldReveal} />
            ))}
            <WallGoldRevealTile goldReveal={goldReveal} />
            <CameraControls />
          </SceneModelProvider>
        </ScenePbrProvider>
      </SceneSkinContext.Provider>
    </Canvas>
  );
}
