import type { MahjongSkinId } from "./mahjongSkins";
import photoReferenceTileFaceBumpAtlasUrl from "./assets/skins/photo-reference/tile-face-bump-atlas.svg?url";
import photoReferenceTileFaceAtlasUrl from "./assets/skins/photo-reference/tile-face-atlas.svg?url";
import realBlueTileFaceBumpAtlasUrl from "./assets/skins/real-blue/tile-face-bump-atlas.svg?url";
import realBlueTileFaceAtlasUrl from "./assets/skins/real-blue/tile-face-atlas.svg?url";
import tileFaceBumpAtlasUrl from "./assets/tiles/tile-face-bump-atlas.svg?url";
import tileFaceAtlasUrl from "./assets/tiles/tile-face-atlas.svg?url";

export const tileFaceAtlasUrls: Record<MahjongSkinId, string> = {
  "photo-reference": photoReferenceTileFaceAtlasUrl,
  "jade-gold": tileFaceAtlasUrl,
  "real-blue": realBlueTileFaceAtlasUrl,
};

export const tileFaceBumpAtlasUrls: Record<MahjongSkinId, string> = {
  "photo-reference": photoReferenceTileFaceBumpAtlasUrl,
  "jade-gold": tileFaceBumpAtlasUrl,
  "real-blue": realBlueTileFaceBumpAtlasUrl,
};
