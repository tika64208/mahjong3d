import { useLoader } from "@react-three/fiber";
import { useMemo } from "react";
import { RepeatWrapping, SRGBColorSpace, TextureLoader, type Texture } from "three";
import type { MahjongSkinId } from "../../mahjongSkins";
import { sceneSkinAssets } from "./skinAssets";

export type PbrMaterialMaps = {
  map: Texture;
  normalMap?: Texture;
  roughnessMap?: Texture;
};

export type ScenePbrAssets = {
  felt: PbrMaterialMaps;
  wood: PbrMaterialMaps;
  gold: PbrMaterialMaps;
  tileBack: PbrMaterialMaps;
};

function configureTexture(texture: Texture, repeat: [number, number], color = false) {
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(...repeat);
  texture.anisotropy = 8;
  if (color) texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function useScenePbrAssets(skinId: MahjongSkinId): ScenePbrAssets {
  const skinAssets = sceneSkinAssets[skinId];
  const [
    feltBase,
    feltNormal,
    feltRoughness,
    woodBase,
    woodNormal,
    woodRoughness,
    goldBase,
    goldRoughness,
    tileBackBase,
    tileBackNormal,
    tileBackRoughness,
  ] = useLoader(TextureLoader, [
    skinAssets.felt.baseUrl,
    skinAssets.felt.normalUrl,
    skinAssets.felt.roughnessUrl,
    skinAssets.wood.baseUrl,
    skinAssets.wood.normalUrl,
    skinAssets.wood.roughnessUrl,
    skinAssets.gold.baseUrl,
    skinAssets.gold.roughnessUrl,
    skinAssets.tileBack.baseUrl,
    skinAssets.tileBack.normalUrl,
    skinAssets.tileBack.roughnessUrl,
  ]);

  return useMemo(
    () => ({
      felt: {
        map: configureTexture(feltBase, [3.2, 2.6], true),
        normalMap: configureTexture(feltNormal, [3.2, 2.6]),
        roughnessMap: configureTexture(feltRoughness, [3.2, 2.6]),
      },
      wood: {
        map: configureTexture(woodBase, [2.4, 1.2], true),
        normalMap: configureTexture(woodNormal, [2.4, 1.2]),
        roughnessMap: configureTexture(woodRoughness, [2.4, 1.2]),
      },
      gold: {
        map: configureTexture(goldBase, [2, 1], true),
        roughnessMap: configureTexture(goldRoughness, [2, 1]),
      },
      tileBack: {
        map: configureTexture(tileBackBase, [1, 1], true),
        normalMap: configureTexture(tileBackNormal, [1, 1]),
        roughnessMap: configureTexture(tileBackRoughness, [1, 1]),
      },
    }),
    [
      feltBase,
      feltNormal,
      feltRoughness,
      woodBase,
      woodNormal,
      woodRoughness,
      goldBase,
      goldRoughness,
      tileBackBase,
      tileBackNormal,
      tileBackRoughness,
      skinId,
    ],
  );
}
