export const TILE_FACE_ATLAS_COLUMNS = 7;
export const TILE_FACE_ATLAS_ROWS = 6;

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

export function tileFaceIndex(label: string) {
  const rank = NUMBER_PREFIX[label[0]];
  if (rank && label.endsWith("万")) return rank - 1;
  if (rank && label.endsWith("筒")) return 9 + rank - 1;
  if (rank && label.endsWith("条")) return 18 + rank - 1;
  return HONOR_INDEX[label] ?? FLOWER_INDEX[label] ?? 33;
}

export function tileFaceAtlasCell(label: string) {
  const index = tileFaceIndex(label);
  return {
    col: index % TILE_FACE_ATLAS_COLUMNS,
    row: Math.floor(index / TILE_FACE_ATLAS_COLUMNS),
  };
}
