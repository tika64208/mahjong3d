import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { CanvasTexture, DoubleSide, RepeatWrapping, SRGBColorSpace, Vector3, type Group, type Mesh, type MeshBasicMaterial } from "three";
import { OrbitControls as OrbitControlsImpl } from "three/examples/jsm/controls/OrbitControls.js";
import { seatConfig, TILE_DEPTH, TILE_HEIGHT, TILE_WIDTH, type Vec3 } from "../../demoData/seatLayout";
import type { ActionCueView, PlayerView, ResponseCueView, SettlementView, ViewTile } from "../../game/presentation";
import type { Seat } from "../../game/types";
import { SEAT_ORDER } from "../../game/tiles";

function addVec(base: Vec3, step: Vec3, index: number): Vec3 {
  return [base[0] + step[0] * index, base[1] + step[1] * index, base[2] + step[2] * index];
}

function lineStartFromCenter(center: Vec3, step: Vec3, tileCount: number): Vec3 {
  const lastIndex = Math.max(0, tileCount - 1);
  return addVec(center, step, -lastIndex / 2);
}

type OpponentSeat = Exclude<Seat, "east">;

const OPPONENT_HAND_SCALE = 0.72;
const OPPONENT_HAND_STEP = 0.28;
const OPPONENT_DRAWN_SLOT_GAP = 0.34;
const OPPONENT_HAND_LAYOUT: Record<OpponentSeat, { center: Vec3; step: Vec3; rotationY: number }> = {
  south: {
    center: [3.52, 0.17, 0],
    step: [0, 0, OPPONENT_HAND_STEP],
    rotationY: -Math.PI / 2,
  },
  west: {
    center: [0, 0.17, -3.12],
    step: [-OPPONENT_HAND_STEP, 0, 0],
    rotationY: 0,
  },
  north: {
    center: [-3.52, 0.17, 0],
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

function seededNoise(index: number) {
  const value = Math.sin(index * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

function makeFeltTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const gradient = ctx.createRadialGradient(256, 220, 40, 256, 256, 360);
  gradient.addColorStop(0, "#287156");
  gradient.addColorStop(0.55, "#1b5c46");
  gradient.addColorStop(1, "#123d32");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let index = 0; index < 1800; index += 1) {
    const x = seededNoise(index) * canvas.width;
    const y = seededNoise(index + 91) * canvas.height;
    const length = 8 + seededNoise(index + 17) * 22;
    const angle = -0.4 + seededNoise(index + 37) * 0.8;
    const alpha = 0.035 + seededNoise(index + 53) * 0.055;
    ctx.strokeStyle = `rgba(244, 236, 197, ${alpha})`;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    ctx.stroke();
  }

  for (let index = 0; index < 420; index += 1) {
    const radius = 0.4 + seededNoise(index + 171) * 1.6;
    ctx.fillStyle = `rgba(0, 0, 0, ${0.03 + seededNoise(index + 29) * 0.05})`;
    ctx.beginPath();
    ctx.arc(seededNoise(index + 11) * canvas.width, seededNoise(index + 73) * canvas.height, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(3.2, 2.6);
  texture.anisotropy = 8;
  return texture;
}

function makeWoodTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, "#7b472b");
  gradient.addColorStop(0.44, "#4f2b1e");
  gradient.addColorStop(1, "#8a4f2c");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < canvas.height; y += 4) {
    const wobble = Math.sin(y * 0.045) * 18;
    ctx.strokeStyle = `rgba(28, 12, 6, ${0.16 + (y % 24) / 180})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= canvas.width; x += 14) {
      const grainY = y + Math.sin((x + wobble) * 0.025) * 8 + Math.sin(x * 0.08 + y * 0.02) * 2;
      if (x === 0) ctx.moveTo(x, grainY);
      else ctx.lineTo(x, grainY);
    }
    ctx.stroke();
  }

  for (let index = 0; index < 42; index += 1) {
    const x = seededNoise(index + 201) * canvas.width;
    const y = seededNoise(index + 303) * canvas.height;
    ctx.strokeStyle = "rgba(20, 8, 4, 0.22)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(x, y, 16 + seededNoise(index) * 34, 4 + seededNoise(index + 4) * 9, seededNoise(index + 9) * Math.PI, 0, Math.PI * 2);
    ctx.stroke();
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(2.4, 1.2);
  texture.anisotropy = 8;
  return texture;
}

function makeBrushedGoldTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;

  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, "#7c5317");
  gradient.addColorStop(0.24, "#e2b84d");
  gradient.addColorStop(0.5, "#fff0a6");
  gradient.addColorStop(0.78, "#b27a20");
  gradient.addColorStop(1, "#5e3a0c");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < canvas.height; y += 3) {
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.05 + (y % 15) / 220})`;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y + Math.sin(y * 0.14) * 2);
    ctx.stroke();
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(2, 1);
  texture.anisotropy = 8;
  return texture;
}

function makeTileTexture(label: string, faceUp: boolean, kind: ViewTile["kind"] = "normal") {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 360;
  const ctx = canvas.getContext("2d")!;

  if (!faceUp) {
    const gradient = ctx.createLinearGradient(0, 0, 256, 360);
    gradient.addColorStop(0, "#2e8b71");
    gradient.addColorStop(1, "#155444");
    ctx.fillStyle = gradient;
    drawRoundedRect(ctx, 12, 12, 232, 336, 22);
    ctx.fill();
    ctx.strokeStyle = "rgba(232, 210, 148, 0.68)";
    ctx.lineWidth = 8;
    drawRoundedRect(ctx, 42, 50, 172, 260, 18);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(128, 180, 28 + i * 24, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = kind === "gold" ? "#f6df94" : kind === "flower" ? "#fff1c9" : "#f8f0df";
    drawRoundedRect(ctx, 10, 10, 236, 340, 20);
    ctx.fill();
    ctx.strokeStyle = kind === "gold" ? "#ba7a18" : kind === "flower" ? "#b45f77" : "#d3b985";
    ctx.lineWidth = 9;
    drawRoundedRect(ctx, 23, 23, 210, 314, 16);
    ctx.stroke();

    const suitColor = label.includes("万")
      ? "#b42920"
      : label.includes("筒")
        ? "#155db3"
        : label.includes("条")
          ? "#147246"
          : label === "金"
            ? "#8c5200"
            : label === "白"
              ? "#3f4e55"
              : label === "发财"
                ? "#0c7b46"
                : label === "红中"
                  ? "#ba1f1a"
                  : kind === "flower"
                    ? "#a83c6c"
                    : "#232a2b";

    ctx.fillStyle = suitColor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const fontSize = label.length >= 3 ? 58 : label.length === 2 ? 82 : 112;
    ctx.font = `800 ${fontSize}px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif`;

    if (label.length === 1) {
      ctx.fillText(label, 128, 178);
    } else {
      const chars = Array.from(label);
      chars.forEach((char, index) => {
        const offset = (index - (chars.length - 1) / 2) * (fontSize * 0.78);
        ctx.fillText(char, 128, 178 + offset);
      });
    }

    if (kind === "gold") {
      ctx.fillStyle = "rgba(140, 82, 0, 0.13)";
      ctx.beginPath();
      ctx.arc(128, 178, 104, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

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
  const startTimeRef = useRef(0);
  const [visible, setVisible] = useState(false);
  const isGoldReveal = Boolean(goldTile && latestLog?.includes("翻金"));
  const tileTexture = useMemo(() => (goldTile ? makeTileTexture(goldTile.label, true, "gold") : undefined), [goldTile?.id, goldTile?.label]);
  const labelTexture = useMemo(() => makeLabelTexture("翻金", "#ffe37d"), []);

  useEffect(() => {
    startTimeRef.current = 0;
    setVisible(isGoldReveal);
  }, [isGoldReveal, latestLogId]);

  useEffect(() => {
    return () => {
      tileTexture?.dispose();
    };
  }, [tileTexture]);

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
        <meshStandardMaterial color="#f5d77b" emissive="#3b2905" roughness={0.52} metalness={0.04} />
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
  const label = settlement?.type === "draw" ? "流局" : settlement ? `${settlement.winnerLabel ?? ""} 胡牌` : "";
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
  return "#87e5bd";
}

function ResponseCue({ responseCue }: { responseCue?: ResponseCueView }) {
  const groupRef = useRef<Group>(null);
  const labelRef = useRef<MeshBasicMaterial>(null);
  const ringRef = useRef<MeshBasicMaterial>(null);
  const accent = responseCue ? responseAccentColor(responseCue.accent) : "#f6e8b8";
  const labelTexture = useMemo(
    () => (responseCue ? makeResponseLabelTexture(responseCue.title, responseCue.detail, accent) : undefined),
    [accent, responseCue?.detail, responseCue?.title],
  );
  const tileTexture = useMemo(
    () => (responseCue?.tile ? makeTileTexture(responseCue.tile.label, true, responseCue.tile.kind) : undefined),
    [responseCue?.tile?.id, responseCue?.tile?.kind, responseCue?.tile?.label],
  );

  useEffect(() => {
    return () => {
      labelTexture?.dispose();
      tileTexture?.dispose();
    };
  }, [labelTexture, tileTexture]);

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
              color={responseCue.tile.kind === "gold" ? "#f5d77b" : responseCue.tile.kind === "flower" ? "#f6e4ad" : "#efe2c6"}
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
  onTileClick?: (tileId: string) => void;
}) {
  const groupRef = useRef<Group>(null);
  const cueMaterialRef = useRef<MeshBasicMaterial>(null);
  const standingYOffset = posture === "standing" ? (TILE_DEPTH - TILE_HEIGHT) / 2 : 0;
  const initialY = position[1] + standingYOffset;
  const animatedPositionRef = useRef(new Vector3(position[0], initialY + 0.34, position[2]));
  const targetPositionRef = useRef(new Vector3(position[0], initialY, position[2]));
  const animatedScaleRef = useRef(scale * 0.92);
  const [hovered, setHovered] = useState(false);
  const texture = useMemo(() => makeTileTexture(tile.label, faceUp, tile.kind), [faceUp, tile.kind, tile.label]);
  const isStanding = posture === "standing";
  const baseColor = faceUp
    ? tile.kind === "gold"
      ? "#f5d77b"
      : tile.kind === "flower"
        ? "#f6e4ad"
        : "#efe2c6"
    : "#1f6654";
  const lifted = selected ? 0.22 : interactive && hovered ? 0.12 : 0;
  const visualScale = interactive && hovered ? scale * 1.035 : scale;
  const facePlaneSize: [number, number] = faceUp ? [TILE_WIDTH * 0.82, TILE_DEPTH * 0.84] : [TILE_WIDTH * 0.94, TILE_DEPTH * 0.94];

  useFrame(({ clock }, delta) => {
    const positionEase = Math.min(1, delta * 9);
    const scaleEase = Math.min(1, delta * 10);
    const cuePulse = (Math.sin(clock.elapsedTime * 4.2) + 1) / 2;
    targetPositionRef.current.set(position[0], position[1] + standingYOffset + lifted, position[2]);
    animatedPositionRef.current.lerp(targetPositionRef.current, positionEase);
    animatedScaleRef.current += (visualScale - animatedScaleRef.current) * scaleEase;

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
          <boxGeometry
            args={
              isStanding
                ? [TILE_WIDTH * 1.1, TILE_DEPTH * 1.08, TILE_HEIGHT * 1.1]
                : [TILE_WIDTH * 1.1, TILE_HEIGHT * 1.08, TILE_DEPTH * 1.1]
            }
          />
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
      <mesh castShadow receiveShadow>
        <boxGeometry args={isStanding ? [TILE_WIDTH, TILE_DEPTH, TILE_HEIGHT] : [TILE_WIDTH, TILE_HEIGHT, TILE_DEPTH]} />
        <meshStandardMaterial color={baseColor} roughness={0.64} metalness={0.03} transparent opacity={dimmed ? 0.62 : 1} />
      </mesh>
      <mesh
        position={isStanding ? [0, 0, TILE_HEIGHT / 2 + 0.004] : [0, TILE_HEIGHT / 2 + 0.004, 0]}
        rotation={isStanding ? [0, 0, 0] : [-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={facePlaneSize} />
        <meshBasicMaterial map={texture} transparent opacity={dimmed ? 0.72 : 1} />
      </mesh>
      {tile.kind === "gold" && (
        <mesh
          position={isStanding ? [0, 0, TILE_HEIGHT / 2 + 0.008] : [0, TILE_HEIGHT / 2 + 0.008, 0]}
          rotation={isStanding ? [0, 0, 0] : [-Math.PI / 2, 0, 0]}
        >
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
        return <TileMesh key={tile.id} tile={tile} position={position} rotationY={rotationY} faceUp scale={0.88} />;
      })}
      {pendingTile && <PendingDiscardTile tile={pendingTile} position={gridPosition(origin, colStep, rowStep, tiles.length)} rotationY={rotationY} />}
    </>
  );
}

function gridPosition(origin: Vec3, colStep: Vec3, rowStep: Vec3, index: number): Vec3 {
  const col = index % 6;
  const row = Math.floor(index / 6);
  return [
    origin[0] + colStep[0] * col + rowStep[0] * row,
    origin[1],
    origin[2] + colStep[2] * col + rowStep[2] * row,
  ];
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
      <TileMesh tile={tile} position={position} rotationY={rotationY} faceUp scale={0.9} />
      <mesh position={[position[0], position[1] + TILE_HEIGHT / 2 + 0.024, position[2]]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.34, 0.42, 72]} />
        <meshBasicMaterial ref={ringRef} color="#ffe37d" transparent opacity={0.36} depthWrite={false} side={DoubleSide} />
      </mesh>
    </>
  );
}

function HandRack({ start, step, tileCount, scale = 1 }: { start: Vec3; step: Vec3; tileCount: number; scale?: number }) {
  const lastIndex = Math.max(0, tileCount - 1);
  const end = addVec(start, step, lastIndex);
  const center: Vec3 = [(start[0] + end[0]) / 2, 0.105, (start[2] + end[2]) / 2];
  const isHorizontal = Math.abs(step[0]) >= Math.abs(step[2]);
  const stepLength = Math.hypot(step[0], step[2]);
  const length = Math.max(0.85, stepLength * lastIndex + TILE_WIDTH * scale + 0.24);
  const baseArgs: [number, number, number] = isHorizontal ? [length, 0.075, 0.24] : [0.24, 0.075, length];
  const lipArgs: [number, number, number] = isHorizontal ? [length + 0.08, 0.045, 0.045] : [0.045, 0.045, length + 0.08];

  return (
    <group>
      <mesh position={center} castShadow receiveShadow>
        <boxGeometry args={baseArgs} />
        <meshStandardMaterial color="#06251d" roughness={0.68} metalness={0.02} />
      </mesh>
      <mesh position={[center[0], center[1] + 0.065, center[2]]} castShadow>
        <boxGeometry args={lipArgs} />
        <meshStandardMaterial color="#b98a31" roughness={0.32} metalness={0.42} />
      </mesh>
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

function DealerToken() {
  const ref = useRef<Group>(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta;
  });
  return (
    <group ref={ref} position={[0, 0.24, 0]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.42, 0.42, 0.08, 64]} />
        <meshStandardMaterial color="#dbb14a" roughness={0.36} metalness={0.22} />
      </mesh>
      <mesh position={[0, 0.046, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.34, 64]} />
        <meshBasicMaterial color="#513217" transparent opacity={0.92} />
      </mesh>
    </group>
  );
}

function CameraControls() {
  const { camera, gl } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  useEffect(() => {
    const controls = new OrbitControlsImpl(camera, gl.domElement);
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 5.5;
    controls.maxDistance = 10.5;
    controls.minPolarAngle = 0.4;
    controls.maxPolarAngle = 1.15;
    controls.target.set(0, 0.2, 0);
    controlsRef.current = controls;
    return () => {
      controls.dispose();
      controlsRef.current = null;
    };
  }, [camera, gl]);

  useFrame(() => controlsRef.current?.update());
  return null;
}

function WallSegment({ side, wallCount }: { side: Seat; wallCount: number }) {
  const perSide = Math.max(0, Math.ceil(wallCount / 4));
  const tiles = Array.from({ length: Math.min(36, perSide) }, (_, index) => ({ id: `${side}-wall-${index}`, label: "背", kind: "normal" as const }));
  const isHorizontal = side === "east" || side === "west";
  const length = 18;
  const spacing = 0.35;
  const rotationY = isHorizontal ? 0 : Math.PI / 2;
  const start: Vec3 =
    side === "east"
      ? [-3.9, 0.14, 1.85]
      : side === "west"
        ? [3.9, 0.14, -1.85]
        : side === "south"
          ? [2.55, 0.14, -2.46]
          : [-2.55, 0.14, 2.46];
  const step: Vec3 =
    side === "east"
      ? [spacing, 0, 0]
      : side === "west"
        ? [-spacing, 0, 0]
        : side === "south"
          ? [0, 0, spacing]
          : [0, 0, -spacing];

  return (
    <>
      {tiles.map((tile, index) => {
        const stackIndex = index % length;
        const layer = Math.floor(index / length);
        const base = addVec(start, step, stackIndex);
        const position: Vec3 = [base[0], base[1] + layer * 0.14, base[2]];
        return <TileMesh key={tile.id} tile={tile} position={position} rotationY={rotationY} faceUp={false} scale={0.78} />;
      })}
    </>
  );
}

function TableRim({ woodTexture, goldTexture }: { woodTexture: CanvasTexture; goldTexture: CanvasTexture }) {
  return (
    <>
      <mesh position={[0, 0.12, 3.77]} castShadow receiveShadow>
        <boxGeometry args={[9.7, 0.26, 0.24]} />
        <meshStandardMaterial map={woodTexture} color="#704021" roughness={0.48} metalness={0.04} />
      </mesh>
      <mesh position={[0, 0.12, -3.77]} castShadow receiveShadow>
        <boxGeometry args={[9.7, 0.26, 0.24]} />
        <meshStandardMaterial map={woodTexture} color="#704021" roughness={0.48} metalness={0.04} />
      </mesh>
      <mesh position={[4.86, 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.24, 0.26, 7.75]} />
        <meshStandardMaterial map={woodTexture} color="#704021" roughness={0.48} metalness={0.04} />
      </mesh>
      <mesh position={[-4.86, 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.24, 0.26, 7.75]} />
        <meshStandardMaterial map={woodTexture} color="#704021" roughness={0.48} metalness={0.04} />
      </mesh>
      <mesh position={[0, 0.28, 3.61]} castShadow>
        <boxGeometry args={[9.35, 0.055, 0.07]} />
        <meshStandardMaterial map={goldTexture} color="#d6a63b" roughness={0.24} metalness={0.72} />
      </mesh>
      <mesh position={[0, 0.28, -3.61]} castShadow>
        <boxGeometry args={[9.35, 0.055, 0.07]} />
        <meshStandardMaterial map={goldTexture} color="#d6a63b" roughness={0.24} metalness={0.72} />
      </mesh>
      <mesh position={[4.66, 0.28, 0]} castShadow>
        <boxGeometry args={[0.07, 0.055, 7.15]} />
        <meshStandardMaterial map={goldTexture} color="#d6a63b" roughness={0.24} metalness={0.72} />
      </mesh>
      <mesh position={[-4.66, 0.28, 0]} castShadow>
        <boxGeometry args={[0.07, 0.055, 7.15]} />
        <meshStandardMaterial map={goldTexture} color="#d6a63b" roughness={0.24} metalness={0.72} />
      </mesh>
      {[
        [-4.66, 0.31, -3.61],
        [4.66, 0.31, -3.61],
        [-4.66, 0.31, 3.61],
        [4.66, 0.31, 3.61],
      ].map((position, index) => (
        <mesh key={`corner-cap-${index}`} position={position as Vec3} castShadow>
          <cylinderGeometry args={[0.16, 0.16, 0.06, 32]} />
          <meshStandardMaterial map={goldTexture} color="#e6bd55" roughness={0.22} metalness={0.78} />
        </mesh>
      ))}
    </>
  );
}

function TexturedTable() {
  const feltTexture = useMemo(() => makeFeltTexture(), []);
  const woodTexture = useMemo(() => makeWoodTexture(), []);
  const goldTexture = useMemo(() => makeBrushedGoldTexture(), []);

  return (
    <>
      <mesh position={[0, -0.16, 0]} receiveShadow castShadow>
        <boxGeometry args={[9.85, 0.26, 8.05]} />
        <meshStandardMaterial map={woodTexture} color="#5f351f" roughness={0.5} metalness={0.03} />
      </mesh>
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[8.98, 0.1, 7.25]} />
        <meshStandardMaterial map={feltTexture} color="#1e664e" roughness={0.94} metalness={0.01} />
      </mesh>
      <mesh position={[0, 0.084, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.24, 1.31, 96]} />
        <meshBasicMaterial color="#dfc26f" transparent opacity={0.28} />
      </mesh>
      <TableRim woodTexture={woodTexture} goldTexture={goldTexture} />
    </>
  );
}

function PlayerAreas({
  player,
  activeSeat,
  revealRobots,
  playableTileIds,
  selectedTileId,
  onTileClick,
}: {
  player: PlayerView;
  activeSeat: Seat;
  revealRobots: boolean;
  playableTileIds: string[];
  selectedTileId?: string;
  onTileClick?: (tileId: string) => void;
}) {
  const config = seatConfig[player.seat];
  const isHumanSeat = player.seat === "east";
  const revealPrivateTiles = isHumanSeat || revealRobots;
  const concealedVisible = isHumanSeat || revealRobots;
  const exposed = [...player.peng, ...player.openKong];
  const interactiveTileIds = isHumanSeat ? playableTileIds : [];
  const drawnTileInteractive = Boolean(player.drawnTile && interactiveTileIds.includes(player.drawnTile.id));
  const opponentLayout = getOpponentHandLayout(player.seat);
  const handPosture = opponentLayout ? "standing" : "flat";
  const handRotation = opponentLayout ? opponentLayout.rotationY : config.handRotation;
  const handScale = opponentLayout ? OPPONENT_HAND_SCALE : 1;
  const handStep = opponentLayout ? opponentLayout.step : config.handStep;
  const privateSlotCount = player.hand.length + (player.drawnTile ? 1 + OPPONENT_DRAWN_SLOT_GAP : 0);
  const handStart = opponentLayout ? lineStartFromCenter(opponentLayout.center, handStep, privateSlotCount) : config.handStart;
  const drawnPosition = opponentLayout ? addVec(handStart, handStep, player.hand.length + OPPONENT_DRAWN_SLOT_GAP) : config.drawnPosition;

  return (
    <>
      <TableLabel text={`${player.seatLabel} ${player.role}`} position={config.labelPosition} rotationY={config.labelRotation} />
      {!isHumanSeat && <HandRack start={handStart} step={handStep} tileCount={privateSlotCount} scale={handScale} />}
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
      <TileLine tiles={exposed} start={config.meldStart} step={config.meldStep} rotationY={config.meldRotation} faceUp scale={0.84} />
      <TileLine
        tiles={player.concealedKong}
        start={config.concealedStart}
        step={config.concealedStep}
        rotationY={config.meldRotation}
        faceUp={concealedVisible}
        scale={0.84}
      />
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
  players,
  activeSeat,
  revealRobots,
  goldTile,
  settlement,
  responseCue,
  actionCue,
  wallCount,
  latestLog,
  latestLogId,
  playableTileIds = [],
  selectedTileId,
  onTileClick,
  onClearTileSelection,
}: {
  players: Record<Seat, PlayerView>;
  activeSeat: Seat;
  revealRobots: boolean;
  goldTile?: ViewTile;
  settlement?: SettlementView;
  responseCue?: ResponseCueView;
  actionCue?: ActionCueView;
  wallCount: number;
  latestLog?: string;
  latestLogId?: number;
  playableTileIds?: string[];
  selectedTileId?: string;
  onTileClick?: (tileId: string) => void;
  onClearTileSelection?: () => void;
}) {
  return (
    <Canvas shadows camera={{ position: [0, 6.8, 7.3], fov: 43 }} onPointerMissed={onClearTileSelection}>
      <color attach="background" args={["#101915"]} />
      <fog attach="fog" args={["#101915", 8, 18]} />
      <ambientLight intensity={0.46} />
      <hemisphereLight args={["#f6e2ad", "#0b1814", 0.45]} />
      <spotLight position={[0, 7.2, 3.1]} angle={0.58} penumbra={0.48} intensity={3.8} castShadow shadow-mapSize={[2048, 2048]} />
      <directionalLight position={[3.8, 6.8, 4.2]} intensity={1.35} castShadow shadow-mapSize={[2048, 2048]} />
      <TexturedTable />
      <DealerToken />
      <ActiveSeatMarker seat={activeSeat} />
      <ActionTrailCue actionCue={actionCue} latestLogId={latestLogId} />
      <ActionCue actionCue={actionCue} latestLogId={latestLogId} />
      <GoldRevealCue goldTile={goldTile} latestLog={latestLog} latestLogId={latestLogId} />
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
          onTileClick={onTileClick}
        />
      ))}
      {SEAT_ORDER.map((seat) => (
        <WallSegment key={`wall-${seat}`} side={seat} wallCount={wallCount} />
      ))}
      <mesh position={[0, -0.22, 0]} receiveShadow>
        <planeGeometry args={[14, 12]} />
        <shadowMaterial opacity={0.28} />
      </mesh>
      <CameraControls />
    </Canvas>
  );
}
