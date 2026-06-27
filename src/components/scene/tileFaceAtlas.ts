import { useLoader } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { ClampToEdgeWrapping, LinearFilter, SRGBColorSpace, TextureLoader, type Texture } from "three";
import type { MahjongSkinId } from "../../mahjongSkins";
import type { ViewTile } from "../../game/presentation";
import { TILE_FACE_ATLAS_COLUMNS, TILE_FACE_ATLAS_ROWS, tileFaceIndex } from "../../game/tileFaceAtlasIndex";
import { sceneSkinAssets } from "./skinAssets";

function cloneTileFaceCell(atlas: Texture, label: string | undefined, colorManaged: boolean) {
  if (!label) return undefined;
  const index = tileFaceIndex(label);
  const col = index % TILE_FACE_ATLAS_COLUMNS;
  const row = Math.floor(index / TILE_FACE_ATLAS_COLUMNS);
  const clone = atlas.clone();
  if (colorManaged) clone.colorSpace = SRGBColorSpace;
  clone.wrapS = ClampToEdgeWrapping;
  clone.wrapT = ClampToEdgeWrapping;
  clone.magFilter = LinearFilter;
  clone.minFilter = LinearFilter;
  clone.repeat.set(1 / TILE_FACE_ATLAS_COLUMNS, 1 / TILE_FACE_ATLAS_ROWS);
  clone.offset.set(col / TILE_FACE_ATLAS_COLUMNS, 1 - (row + 1) / TILE_FACE_ATLAS_ROWS);
  clone.needsUpdate = true;
  return clone;
}

export function useTileFaceTexture(label: string | undefined, kind: ViewTile["kind"], skinId: MahjongSkinId) {
  const atlas = useLoader(TextureLoader, sceneSkinAssets[skinId].faceAtlasUrl);
  const texture = useMemo(() => {
    return cloneTileFaceCell(atlas, label, true);
  }, [atlas, label, kind, skinId]);

  useEffect(() => {
    return () => texture?.dispose();
  }, [texture]);

  return texture;
}

export function useTileFaceTextures(label: string | undefined, kind: ViewTile["kind"], skinId: MahjongSkinId) {
  const atlas = useLoader(TextureLoader, sceneSkinAssets[skinId].faceAtlasUrl);
  const bumpAtlas = useLoader(TextureLoader, sceneSkinAssets[skinId].faceBumpAtlasUrl);
  const texture = useMemo(() => cloneTileFaceCell(atlas, label, true), [atlas, label, kind, skinId]);
  const bumpTexture = useMemo(() => cloneTileFaceCell(bumpAtlas, label, false), [bumpAtlas, label, kind, skinId]);

  useEffect(() => {
    return () => {
      texture?.dispose();
      bumpTexture?.dispose();
    };
  }, [bumpTexture, texture]);

  return { texture, bumpTexture };
}
