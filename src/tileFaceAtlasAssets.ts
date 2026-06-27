import type { MahjongSkinId } from "./mahjongSkins";
import realBlueTileFaceAtlasUrl from "./assets/skins/real-blue/tile-face-atlas.svg?url";
import tileFaceAtlasUrl from "./assets/tiles/tile-face-atlas.svg?url";

export const tileFaceAtlasUrls: Record<MahjongSkinId, string> = {
  "jade-gold": tileFaceAtlasUrl,
  "real-blue": realBlueTileFaceAtlasUrl,
};
