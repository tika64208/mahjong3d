import { useLoader } from "@react-three/fiber";
import { useMemo } from "react";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import mahjongTableUrl from "../../assets/models/mahjong-table.glb?url";
import tileBackReliefUrl from "../../assets/models/tile-back-relief.glb?url";

export type SceneModelAssets = {
  table: GLTF;
  tileBackRelief: GLTF;
};

export function useSceneModelAssets(): SceneModelAssets {
  const [table, tileBackRelief] = useLoader(GLTFLoader, [mahjongTableUrl, tileBackReliefUrl]);
  return useMemo(() => ({ table, tileBackRelief }), [table, tileBackRelief]);
}
