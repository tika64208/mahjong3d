import type { Meld, Tile, WinPattern } from "./types";
import { isFlower, sameTileType } from "./tiles";

type TilePattern = {
  suit: Tile["suit"];
  rank?: number;
  honor?: Tile["honor"];
  flower?: Tile["flower"];
};

export type WinAnalysis = { canWin: true; pattern: WinPattern } | { canWin: false };

export function canWin(concealedTiles: Tile[], melds: Meld[] = [], goldTile?: Tile): boolean {
  return analyzeWin(concealedTiles, melds, goldTile).canWin;
}

export function analyzeWin(concealedTiles: Tile[], melds: Meld[] = [], goldTile?: Tile): WinAnalysis {
  const tiles = concealedTiles.filter((tile) => !isFlower(tile));
  const completedMelds = melds.length;
  const requiredMelds = 4 - completedMelds;

  if (requiredMelds < 0) return { canWin: false };
  if (tiles.length !== requiredMelds * 3 + 2) return { canWin: false };

  const goldCount = goldTile ? tiles.filter((tile) => sameTileType(tile, goldTile)).length : 0;
  const normalTiles = goldTile ? tiles.filter((tile) => !sameTileType(tile, goldTile)) : tiles;
  const counts = countTiles(normalTiles, goldTile);

  if (completedMelds === 0 && canWinSevenPairs(counts, goldCount, tiles.length)) return { canWin: true, pattern: "sevenPairs" };
  if (canWinStandard(counts, goldCount, requiredMelds)) return { canWin: true, pattern: "standard" };
  return { canWin: false };
}

export function hasThreeGold(concealedTiles: Tile[], goldTile?: Tile): boolean {
  if (!goldTile) return false;
  return concealedTiles.filter((tile) => !isFlower(tile) && sameTileType(tile, goldTile)).length >= 3;
}

export function canWinWithGoldPair(concealedTiles: Tile[], melds: Meld[] = [], goldTile: Tile | undefined, pairTile: Tile): boolean {
  if (!goldTile || sameTileType(pairTile, goldTile) || isFlower(pairTile)) return false;

  const tiles = concealedTiles.filter((tile) => !isFlower(tile));
  const completedMelds = melds.length;
  const requiredMelds = 4 - completedMelds;
  if (requiredMelds < 0) return false;
  if (tiles.length !== requiredMelds * 3 + 2) return false;

  const pairIndex = tiles.findIndex((tile) => tile.id === pairTile.id);
  const goldIndex = tiles.findIndex((tile) => sameTileType(tile, goldTile));
  if (pairIndex < 0 || goldIndex < 0) return false;

  const remaining = tiles.filter((_, index) => index !== pairIndex && index !== goldIndex);
  const goldCount = remaining.filter((tile) => sameTileType(tile, goldTile)).length;
  const normalTiles = remaining.filter((tile) => !sameTileType(tile, goldTile));
  const counts = countTiles(normalTiles, goldTile);
  if (completedMelds === 0 && canFormPairs(counts, goldCount, 6)) return true;
  return canFormMelds(counts, goldCount, requiredMelds);
}

function canWinSevenPairs(counts: Map<string, number>, goldCount: number, tileCount: number): boolean {
  if (tileCount !== 14) return false;
  return canFormPairs(counts, goldCount, 7);
}

function canFormPairs(counts: Map<string, number>, goldCount: number, pairsNeeded: number): boolean {
  let pairs = 0;
  let singleNeeds = 0;
  for (const count of counts.values()) {
    pairs += Math.floor(count / 2);
    if (count % 2 === 1) singleNeeds += 1;
  }

  if (goldCount < singleNeeds) return false;
  pairs += singleNeeds;
  const remainingGold = goldCount - singleNeeds;
  pairs += Math.floor(remainingGold / 2);
  return pairs >= pairsNeeded;
}

function canWinStandard(counts: Map<string, number>, goldCount: number, requiredMelds: number): boolean {
  const pairOptions = collectPairOptions(counts, goldCount);

  for (const option of pairOptions) {
    const nextCounts = new Map(counts);
    if (option.key) decrement(nextCounts, option.key, option.tilesUsed);
    if (canFormMelds(nextCounts, goldCount - option.goldUsed, requiredMelds)) return true;
  }

  return false;
}

function collectPairOptions(counts: Map<string, number>, goldCount: number) {
  const options: Array<{ key?: string; tilesUsed: number; goldUsed: number }> = [];

  for (const [key, count] of counts.entries()) {
    if (count >= 2) options.push({ key, tilesUsed: 2, goldUsed: 0 });
    if (count >= 1 && goldCount >= 1) options.push({ key, tilesUsed: 1, goldUsed: 1 });
  }

  if (goldCount >= 2) options.push({ tilesUsed: 0, goldUsed: 2 });
  return options;
}

function canFormMelds(counts: Map<string, number>, goldCount: number, meldsRemaining: number): boolean {
  if (meldsRemaining === 0) {
    return totalCount(counts) === 0 && goldCount === 0;
  }

  const key = firstNonEmptyKey(counts);
  if (!key) return goldCount === meldsRemaining * 3;

  const count = counts.get(key) ?? 0;
  const tripletNeed = 3 - Math.min(3, count);
  if (tripletNeed <= goldCount) {
    const nextCounts = new Map(counts);
    decrement(nextCounts, key, Math.min(3, count));
    if (canFormMelds(nextCounts, goldCount - tripletNeed, meldsRemaining - 1)) return true;
  }

  for (const sequenceKeys of collectSequenceOptions(parseKey(key))) {
    const missing = sequenceKeys.filter((sequenceKey) => (counts.get(sequenceKey) ?? 0) <= 0).length;
    if (missing <= goldCount) {
      const nextCounts = new Map(counts);
      for (const sequenceKey of sequenceKeys) {
        if ((nextCounts.get(sequenceKey) ?? 0) > 0) decrement(nextCounts, sequenceKey, 1);
      }
      if (canFormMelds(nextCounts, goldCount - missing, meldsRemaining - 1)) return true;
    }
  }

  return false;
}

function collectSequenceOptions(pattern: TilePattern): string[][] {
  if (!pattern.rank || !["wan", "tong", "tiao"].includes(pattern.suit)) return [];

  const starts = [pattern.rank - 2, pattern.rank - 1, pattern.rank].filter((start) => start >= 1 && start <= 7);
  return starts.map((start) => [
    tileTypeKey({ suit: pattern.suit, rank: start }),
    tileTypeKey({ suit: pattern.suit, rank: start + 1 }),
    tileTypeKey({ suit: pattern.suit, rank: start + 2 }),
  ]);
}

function countTiles(tiles: Tile[], goldTile?: Tile): Map<string, number> {
  const counts = new Map<string, number>();
  for (const tile of tiles) {
    const key = tileTypeKey(tilePatternForWin(tile, goldTile));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

function tilePatternForWin(tile: Tile, goldTile?: Tile): TilePattern {
  if (isWhite(tile) && goldTile && !isWhite(goldTile)) {
    return {
      suit: goldTile.suit,
      rank: goldTile.rank,
      honor: goldTile.honor,
      flower: goldTile.flower,
    };
  }
  return tile;
}

function isWhite(tile: Tile): boolean {
  return tile.suit === "dragon" && tile.honor === "white";
}

function firstNonEmptyKey(counts: Map<string, number>): string | undefined {
  return [...counts.entries()]
    .filter(([, count]) => count > 0)
    .map(([key]) => key)
    .sort()[0];
}

function decrement(counts: Map<string, number>, key: string, amount: number) {
  const next = (counts.get(key) ?? 0) - amount;
  if (next <= 0) counts.delete(key);
  else counts.set(key, next);
}

function totalCount(counts: Map<string, number>) {
  return [...counts.values()].reduce((sum, count) => sum + count, 0);
}

function tileTypeKey(tile: TilePattern): string {
  return `${tile.suit}-${tile.rank ?? ""}-${tile.honor ?? ""}-${tile.flower ?? ""}`;
}

function parseKey(key: string): TilePattern {
  const [suit, rank, honor] = key.split("-");
  return {
    suit: suit as Tile["suit"],
    rank: rank ? Number(rank) : undefined,
    honor: honor ? (honor as Tile["honor"]) : undefined,
  };
}
