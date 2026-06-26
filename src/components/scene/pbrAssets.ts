import { useLoader } from "@react-three/fiber";
import { useMemo } from "react";
import { RepeatWrapping, SRGBColorSpace, TextureLoader, type Texture } from "three";
import feltBaseUrl from "../../assets/pbr/felt-base.svg";
import feltNormalUrl from "../../assets/pbr/felt-normal.svg";
import feltRoughnessUrl from "../../assets/pbr/felt-roughness.svg";
import goldBaseUrl from "../../assets/pbr/brushed-gold-base.svg";
import goldRoughnessUrl from "../../assets/pbr/brushed-gold-roughness.svg";
import tileBackBaseUrl from "../../assets/pbr/tile-back-base.svg";
import tileBackNormalUrl from "../../assets/pbr/tile-back-normal.svg";
import tileBackRoughnessUrl from "../../assets/pbr/tile-back-roughness.svg";
import woodBaseUrl from "../../assets/pbr/wood-base.svg";
import woodNormalUrl from "../../assets/pbr/wood-normal.svg";
import woodRoughnessUrl from "../../assets/pbr/wood-roughness.svg";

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

export function useScenePbrAssets(): ScenePbrAssets {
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
    feltBaseUrl,
    feltNormalUrl,
    feltRoughnessUrl,
    woodBaseUrl,
    woodNormalUrl,
    woodRoughnessUrl,
    goldBaseUrl,
    goldRoughnessUrl,
    tileBackBaseUrl,
    tileBackNormalUrl,
    tileBackRoughnessUrl,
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
    ],
  );
}
