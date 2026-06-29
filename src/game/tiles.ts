import type { Seat, Tile } from "./types";

export const SEAT_ORDER: Seat[] = ["east", "south", "west", "north"];

const numberLabels = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"];

const honorLabels: Record<NonNullable<Tile["honor"]>, string> = {
  east: "东",
  south: "南",
  west: "西",
  north: "北",
  red: "红中",
  green: "发财",
  white: "白",
};

const flowerLabels: Record<NonNullable<Tile["flower"]>, string> = {
  spring: "春",
  summer: "夏",
  autumn: "秋",
  winter: "冬",
  plum: "梅",
  orchid: "兰",
  bamboo: "竹",
  chrysanthemum: "菊",
};

export function tileLabel(tile: Tile): string {
  if (tile.suit === "wan") return `${numberLabels[tile.rank ?? 0]}万`;
  if (tile.suit === "tong") return `${numberLabels[tile.rank ?? 0]}筒`;
  if (tile.suit === "tiao") return `${numberLabels[tile.rank ?? 0]}条`;
  if (tile.suit === "wind" || tile.suit === "dragon") return honorLabels[tile.honor!];
  return flowerLabels[tile.flower!];
}

export function isFlower(tile: Tile): boolean {
  return tile.suit === "flower";
}

export function sameTileType(a?: Tile, b?: Tile): boolean {
  if (!a || !b) return false;
  return a.suit === b.suit && a.rank === b.rank && a.honor === b.honor && a.flower === b.flower;
}

export function isWhiteDragon(tile: Tile): boolean {
  return tile.suit === "dragon" && tile.honor === "white";
}

export function isWhiteReplacementForGold(tile: Tile, goldTile?: Tile): boolean {
  return Boolean(goldTile) && isWhiteDragon(tile) && !isWhiteDragon(goldTile!);
}

export function isGoldOrWhiteReplacement(tile: Tile, goldTile?: Tile): boolean {
  return Boolean(goldTile) && (sameTileType(tile, goldTile) || isWhiteReplacementForGold(tile, goldTile));
}

export function createLongyanDeck(): Tile[] {
  const tiles: Tile[] = [];
  const pushCopies = (base: Omit<Tile, "id">, count: number) => {
    for (let copy = 0; copy < count; copy += 1) {
      const rank = base.rank ? `-${base.rank}` : "";
      const honor = base.honor ? `-${base.honor}` : "";
      const flower = base.flower ? `-${base.flower}` : "";
      tiles.push({ ...base, id: `${base.suit}${rank}${honor}${flower}-${copy + 1}` });
    }
  };

  for (const suit of ["wan", "tong", "tiao"] as const) {
    for (let rank = 1; rank <= 9; rank += 1) pushCopies({ suit, rank }, 4);
  }

  for (const honor of ["east", "south", "west", "north"] as const) pushCopies({ suit: "wind", honor }, 4);
  for (const honor of ["red", "green", "white"] as const) pushCopies({ suit: "dragon", honor }, 4);

  for (const flower of ["spring", "summer", "autumn", "winter", "plum", "orchid", "bamboo", "chrysanthemum"] as const) {
    pushCopies({ suit: "flower", flower }, 1);
  }

  return tiles;
}

export function sortTiles(tiles: Tile[], goldTile?: Tile): Tile[] {
  const suitOrder: Record<Tile["suit"], number> = {
    wan: 1,
    tong: 2,
    tiao: 3,
    wind: 4,
    dragon: 5,
    flower: 6,
  };
  const honorOrder: Record<string, number> = {
    east: 1,
    south: 2,
    west: 3,
    north: 4,
    red: 5,
    green: 6,
    white: 7,
  };
  const flowerOrder: Record<string, number> = {
    spring: 1,
    summer: 2,
    autumn: 3,
    winter: 4,
    plum: 5,
    orchid: 6,
    bamboo: 7,
    chrysanthemum: 8,
  };

  const sortPattern = (tile: Tile) => (isWhiteReplacementForGold(tile, goldTile) ? goldTile! : tile);
  const goldRelationOrder = (tile: Tile) => (goldTile && sameTileType(tile, goldTile) ? 0 : isWhiteReplacementForGold(tile, goldTile) ? 1 : 2);

  return [...tiles].sort((a, b) => {
    const aPattern = sortPattern(a);
    const bPattern = sortPattern(b);
    const suitDiff = suitOrder[aPattern.suit] - suitOrder[bPattern.suit];
    if (suitDiff !== 0) return suitDiff;
    const aValue = aPattern.rank ?? honorOrder[aPattern.honor ?? ""] ?? flowerOrder[aPattern.flower ?? ""] ?? 0;
    const bValue = bPattern.rank ?? honorOrder[bPattern.honor ?? ""] ?? flowerOrder[bPattern.flower ?? ""] ?? 0;
    return aValue - bValue || goldRelationOrder(a) - goldRelationOrder(b) || a.id.localeCompare(b.id);
  });
}

export function nextSeat(seat: Seat): Seat {
  const index = SEAT_ORDER.indexOf(seat);
  return SEAT_ORDER[(index + 1) % SEAT_ORDER.length];
}

export function seatLabel(seat: Seat): string {
  return { east: "东家", south: "南家", west: "西家", north: "北家" }[seat];
}
