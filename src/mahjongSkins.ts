export const mahjongSkins = [
  {
    id: "photo-reference",
    label: "照片牌面",
    description: "从真实牌面图片裁切生成的贴图图集，配合蓝背实战桌面。",
    swatches: ["#ffffff", "#b61e2b", "#1b693e"],
    colors: {
      tileFace: "#f4ead7",
      tileGoldFace: "#f7df92",
      tileFlowerFace: "#fff0c8",
      tileSide: "#d9d2bd",
      tileEdge: "#a9a18e",
      tileBack: "#7fb7e8",
      tileBackAccent: "#3f78bf",
      tileBackAccentMetalness: 0.08,
      tileBackAccentRoughness: 0.42,
      tableFrame: "#d8d2c0",
      tableFelt: "#167246",
      tableTrim: "#b8b3a4",
      tableTrimMetalness: 0.12,
      tableTrimRoughness: 0.46,
      centerOuter: "#c8c8c0",
      centerPanel: "#1f3140",
      centerAccent: "#e9f5ff",
      sceneBackground: "#122019",
    },
  },
  {
    id: "jade-gold",
    label: "翡翠金边",
    description: "深绿牌背、金色浮雕和暗场桌布。",
    swatches: ["#0b5b48", "#d6b15a", "#f5e8c8"],
    colors: {
      tileFace: "#efe2c6",
      tileGoldFace: "#f5d77b",
      tileFlowerFace: "#f6e4ad",
      tileSide: "#d8cbb0",
      tileEdge: "#b5aa92",
      tileBack: "#1f6654",
      tileBackAccent: "#d6b15a",
      tileBackAccentMetalness: 0.46,
      tileBackAccentRoughness: 0.32,
      tableFrame: "#5f351f",
      tableFelt: "#1e664e",
      tableTrim: "#d6a63b",
      tableTrimMetalness: 0.82,
      tableTrimRoughness: 0.22,
      centerOuter: "#d6a63b",
      centerPanel: "#513217",
      centerAccent: "#ffe6a1",
      sceneBackground: "#101915",
    },
  },
  {
    id: "real-blue",
    label: "蓝背实战",
    description: "参考真实麻将桌的奶白牌面、浅蓝牌背和明亮绿毡。",
    swatches: ["#86bcea", "#f3e5c8", "#167246"],
    colors: {
      tileFace: "#f3e5c8",
      tileGoldFace: "#f7df92",
      tileFlowerFace: "#fff0c8",
      tileSide: "#d9d2bd",
      tileEdge: "#a9a18e",
      tileBack: "#7fb7e8",
      tileBackAccent: "#3f78bf",
      tileBackAccentMetalness: 0.08,
      tileBackAccentRoughness: 0.42,
      tableFrame: "#d8d2c0",
      tableFelt: "#167246",
      tableTrim: "#b8b3a4",
      tableTrimMetalness: 0.12,
      tableTrimRoughness: 0.46,
      centerOuter: "#c8c8c0",
      centerPanel: "#1f3140",
      centerAccent: "#e9f5ff",
      sceneBackground: "#122019",
    },
  },
] as const;

export type MahjongSkin = (typeof mahjongSkins)[number];
export type MahjongSkinId = MahjongSkin["id"];

export const DEFAULT_MAHJONG_SKIN_ID: MahjongSkinId = "photo-reference";

export function isMahjongSkinId(value: string | null | undefined): value is MahjongSkinId {
  return mahjongSkins.some((skin) => skin.id === value);
}

export function getMahjongSkin(id: MahjongSkinId): MahjongSkin {
  return mahjongSkins.find((skin) => skin.id === id) ?? mahjongSkins.find((skin) => skin.id === DEFAULT_MAHJONG_SKIN_ID) ?? mahjongSkins[0];
}
