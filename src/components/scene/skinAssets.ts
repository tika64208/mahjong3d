import type { MahjongSkinId } from "../../mahjongSkins";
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
import realBlueFeltBaseUrl from "../../assets/skins/real-blue/felt-base.svg";
import realBlueFeltNormalUrl from "../../assets/skins/real-blue/felt-normal.svg";
import realBlueFeltRoughnessUrl from "../../assets/skins/real-blue/felt-roughness.svg";
import realBlueTableFrameBaseUrl from "../../assets/skins/real-blue/table-frame-base.svg";
import realBlueTableFrameNormalUrl from "../../assets/skins/real-blue/table-frame-normal.svg";
import realBlueTableFrameRoughnessUrl from "../../assets/skins/real-blue/table-frame-roughness.svg";
import realBlueTileBackBaseUrl from "../../assets/skins/real-blue/tile-back-base.svg";
import realBlueTileBackNormalUrl from "../../assets/skins/real-blue/tile-back-normal.svg";
import realBlueTileBackRoughnessUrl from "../../assets/skins/real-blue/tile-back-roughness.svg";
import realBlueTrimBaseUrl from "../../assets/skins/real-blue/trim-base.svg";
import realBlueTrimRoughnessUrl from "../../assets/skins/real-blue/trim-roughness.svg";
import { tileFaceAtlasUrls, tileFaceBumpAtlasUrls } from "../../tileFaceAtlasAssets";

export type SceneSkinAssetSet = {
  faceAtlasUrl: string;
  faceBumpAtlasUrl: string;
  felt: {
    baseUrl: string;
    normalUrl: string;
    roughnessUrl: string;
  };
  wood: {
    baseUrl: string;
    normalUrl: string;
    roughnessUrl: string;
  };
  gold: {
    baseUrl: string;
    roughnessUrl: string;
  };
  tileBack: {
    baseUrl: string;
    normalUrl: string;
    roughnessUrl: string;
  };
};

export const sceneSkinAssets: Record<MahjongSkinId, SceneSkinAssetSet> = {
  "photo-reference": {
    faceAtlasUrl: tileFaceAtlasUrls["photo-reference"],
    faceBumpAtlasUrl: tileFaceBumpAtlasUrls["photo-reference"],
    felt: {
      baseUrl: realBlueFeltBaseUrl,
      normalUrl: realBlueFeltNormalUrl,
      roughnessUrl: realBlueFeltRoughnessUrl,
    },
    wood: {
      baseUrl: woodBaseUrl,
      normalUrl: woodNormalUrl,
      roughnessUrl: woodRoughnessUrl,
    },
    gold: {
      baseUrl: goldBaseUrl,
      roughnessUrl: goldRoughnessUrl,
    },
    tileBack: {
      baseUrl: realBlueTileBackBaseUrl,
      normalUrl: realBlueTileBackNormalUrl,
      roughnessUrl: realBlueTileBackRoughnessUrl,
    },
  },
  "jade-gold": {
    faceAtlasUrl: tileFaceAtlasUrls["jade-gold"],
    faceBumpAtlasUrl: tileFaceBumpAtlasUrls["jade-gold"],
    felt: {
      baseUrl: feltBaseUrl,
      normalUrl: feltNormalUrl,
      roughnessUrl: feltRoughnessUrl,
    },
    wood: {
      baseUrl: realBlueTableFrameBaseUrl,
      normalUrl: realBlueTableFrameNormalUrl,
      roughnessUrl: realBlueTableFrameRoughnessUrl,
    },
    gold: {
      baseUrl: realBlueTrimBaseUrl,
      roughnessUrl: realBlueTrimRoughnessUrl,
    },
    tileBack: {
      baseUrl: tileBackBaseUrl,
      normalUrl: tileBackNormalUrl,
      roughnessUrl: tileBackRoughnessUrl,
    },
  },
  "real-blue": {
    faceAtlasUrl: tileFaceAtlasUrls["real-blue"],
    faceBumpAtlasUrl: tileFaceBumpAtlasUrls["real-blue"],
    felt: {
      baseUrl: realBlueFeltBaseUrl,
      normalUrl: realBlueFeltNormalUrl,
      roughnessUrl: realBlueFeltRoughnessUrl,
    },
    wood: {
      baseUrl: woodBaseUrl,
      normalUrl: woodNormalUrl,
      roughnessUrl: woodRoughnessUrl,
    },
    gold: {
      baseUrl: goldBaseUrl,
      roughnessUrl: goldRoughnessUrl,
    },
    tileBack: {
      baseUrl: realBlueTileBackBaseUrl,
      normalUrl: realBlueTileBackNormalUrl,
      roughnessUrl: realBlueTileBackRoughnessUrl,
    },
  },
};
