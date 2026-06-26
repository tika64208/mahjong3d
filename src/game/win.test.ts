import { describe, expect, it } from "vitest";
import { createLongyanDeck } from "./tiles";
import type { Tile } from "./types";
import { analyzeWin, canWin, canWinWithGoldPair, hasThreeGold } from "./win";

describe("winning hand detection", () => {
  it("accepts a standard four-melds-and-pair hand", () => {
    const hand = tiles(["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "red", "red"]);

    expect(canWin(hand)).toBe(true);
  });

  it("accepts seven pairs", () => {
    const hand = tiles(["1m", "1m", "2m", "2m", "3p", "3p", "4p", "4p", "5s", "5s", "east", "east", "white", "white"]);

    expect(canWin(hand)).toBe(true);
  });

  it("uses one gold tile to complete seven pairs", () => {
    const deck = createLongyanDeck();
    const gold = takeTile(deck, "red");
    const hand = ["1m", "1m", "2m", "2m", "3p", "3p", "4p", "4p", "5s", "5s", "east", "east", "green"].map((code) =>
      takeTile(deck, code),
    );

    expect(analyzeWin([...hand, gold], [], gold)).toEqual({ canWin: true, pattern: "sevenPairs" });
  });

  it("detects a gold-completed seven-pairs pair as a You Jin candidate", () => {
    const deck = createLongyanDeck();
    const gold = takeTile(deck, "red");
    const hand = ["1m", "1m", "2m", "2m", "3p", "3p", "4p", "4p", "5s", "5s", "east", "east", "green"].map((code) =>
      takeTile(deck, code),
    );
    const green = hand.find((candidate) => candidate.honor === "green");

    if (!green) throw new Error("Missing scripted tile");
    expect(canWinWithGoldPair([...hand, gold], [], gold, green)).toBe(true);
  });

  it("reports the winning pattern for standard and seven-pairs hands", () => {
    const standard = tiles(["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "red", "red"]);
    const sevenPairs = tiles(["1m", "1m", "2m", "2m", "3p", "3p", "4p", "4p", "5s", "5s", "east", "east", "white", "white"]);

    expect(analyzeWin(standard)).toEqual({ canWin: true, pattern: "standard" });
    expect(analyzeWin(sevenPairs)).toEqual({ canWin: true, pattern: "sevenPairs" });
  });

  it("uses gold as wildcard for a missing sequence tile", () => {
    const gold = tile("8p");
    const hand = [
      ...tiles(["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "red"]),
      gold,
    ];

    expect(canWin(hand, [], gold)).toBe(true);
  });

  it("uses gold as an edge wait below the first natural sequence tile", () => {
    const gold = tile("5p");
    const hand = [...tiles(["8m", "9m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "red", "red"]), gold];

    expect(canWin(hand, [], gold)).toBe(true);
  });

  it("uses White as the original gold tile when the gold tile is not White", () => {
    const gold = tile("8p");
    const hand = tiles(["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "6p", "7p", "white", "east", "east"]);

    expect(canWin(hand, [], gold)).toBe(true);
  });

  it("uses White as the original gold tile for pairs", () => {
    const gold = tile("8p");
    const hand = tiles(["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "8p", "white"]);

    expect(canWin(hand, [], gold)).toBe(true);
  });

  it("treats White itself as gold when White is the revealed gold tile", () => {
    const gold = tile("white");
    const hand = tiles(["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "red", "white"]);

    expect(canWin(hand, [], gold)).toBe(true);
  });

  it("detects three-gold instant win independent of regular hand shape", () => {
    const deck = createLongyanDeck();
    const gold = takeTile(deck, "red");
    const hand = ["red", "red", "red", "1m", "4m", "7m", "2p", "5p", "8p", "1s", "4s", "7s", "east", "south"].map((code) =>
      takeTile(deck, code),
    );

    expect(canWin(hand, [], gold)).toBe(false);
    expect(hasThreeGold(hand, gold)).toBe(true);
  });

  it("detects when a gold tile can be one half of the winning pair for You Jin", () => {
    const deck = createLongyanDeck();
    const gold = takeTile(deck, "red");
    const hand = ["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "red", "green"].map((code) =>
      takeTile(deck, code),
    );
    const green = hand.find((candidate) => candidate.honor === "green");
    const twoWan = hand.find((candidate) => candidate.suit === "wan" && candidate.rank === 2);

    if (!green || !twoWan) throw new Error("Missing scripted tiles");
    expect(canWinWithGoldPair(hand, [], gold, green)).toBe(true);
    expect(canWinWithGoldPair(hand, [], gold, twoWan)).toBe(false);
  });

  it("rejects incomplete hands", () => {
    const hand = tiles(["1m", "2m", "4m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "red", "white"]);

    expect(canWin(hand)).toBe(false);
  });
});

function tiles(codes: string[]): Tile[] {
  const deck = createLongyanDeck();
  return codes.map((code) => {
    const selected = takeTile(deck, code);
    return selected;
  });
}

function tile(code: string): Tile {
  return tiles([code])[0];
}

function takeTile(deck: Tile[], code: string): Tile {
  const index = deck.findIndex((candidate) => matches(candidate, code));
  if (index < 0) throw new Error(`Missing tile ${code}`);
  const [selected] = deck.splice(index, 1);
  return selected;
}

function matches(tile: Tile, code: string): boolean {
  const rank = Number(code[0]);
  if (code.endsWith("m")) return tile.suit === "wan" && tile.rank === rank;
  if (code.endsWith("p")) return tile.suit === "tong" && tile.rank === rank;
  if (code.endsWith("s")) return tile.suit === "tiao" && tile.rank === rank;
  if (code === "east") return tile.honor === "east";
  if (code === "south") return tile.honor === "south";
  if (code === "west") return tile.honor === "west";
  if (code === "north") return tile.honor === "north";
  if (code === "red") return tile.honor === "red";
  if (code === "green") return tile.honor === "green";
  if (code === "white") return tile.honor === "white";
  return false;
}
