import { useLoader } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { ClampToEdgeWrapping, LinearFilter, SRGBColorSpace, TextureLoader } from "three";
import type { MahjongSkinId } from "../../mahjongSkins";
import type { ViewTile } from "../../game/presentation";
import { sceneSkinAssets } from "./skinAssets";

const ATLAS_COLUMNS = 7;
const ATLAS_ROWS = 6;

const NUMBER_PREFIX: Record<string, number> = {
  "一": 1,
  "二": 2,
  "三": 3,
  "四": 4,
  "五": 5,
  "六": 6,
  "七": 7,
  "八": 8,
  "九": 9,
};

const HONOR_INDEX: Record<string, number> = {
  "东": 27,
  "南": 28,
  "西": 29,
  "北": 30,
  "红中": 31,
  "发财": 32,
  "白": 33,
};

const FLOWER_INDEX: Record<string, number> = {
  "春": 34,
  "夏": 35,
  "秋": 36,
  "冬": 37,
  "梅": 38,
  "兰": 39,
  "竹": 40,
  "菊": 41,
};

function tileFaceIndex(label: string) {
  const rank = NUMBER_PREFIX[label[0]];
  if (rank && label.endsWith("万")) return rank - 1;
  if (rank && label.endsWith("筒")) return 9 + rank - 1;
  if (rank && label.endsWith("条")) return 18 + rank - 1;
  return HONOR_INDEX[label] ?? FLOWER_INDEX[label] ?? 33;
}

export function useTileFaceTexture(label: string | undefined, kind: ViewTile["kind"], skinId: MahjongSkinId) {
  const atlas = useLoader(TextureLoader, sceneSkinAssets[skinId].faceAtlasUrl);
  const texture = useMemo(() => {
    if (!label) return undefined;
    const index = tileFaceIndex(label);
    const col = index % ATLAS_COLUMNS;
    const row = Math.floor(index / ATLAS_COLUMNS);
    const clone = atlas.clone();
    clone.colorSpace = SRGBColorSpace;
    clone.wrapS = ClampToEdgeWrapping;
    clone.wrapT = ClampToEdgeWrapping;
    clone.magFilter = LinearFilter;
    clone.minFilter = LinearFilter;
    clone.repeat.set(1 / ATLAS_COLUMNS, 1 / ATLAS_ROWS);
    clone.offset.set(col / ATLAS_COLUMNS, 1 - (row + 1) / ATLAS_ROWS);
    clone.needsUpdate = true;
    return clone;
  }, [atlas, label, kind, skinId]);

  useEffect(() => {
    return () => texture?.dispose();
  }, [texture]);

  return texture;
}
