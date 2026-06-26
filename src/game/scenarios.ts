import { advanceSystemUntilDecision, createGame } from "./engine";
import { createLongyanDeck, sortTiles } from "./tiles";
import type { GameState, Seat, Tile } from "./types";

const hosted: Record<Seat, boolean> = {
  east: false,
  south: true,
  west: true,
  north: true,
};

export function createEastResponseDemoGame(): GameState {
  const deck = createLongyanDeck();
  const discard = takeTileByCode(deck, "5m");
  const eastTiles = ["5m", "5m", "5m", "1m", "2m", "3m", "1p", "2p", "3p", "1s", "2s", "3s", "east"].map((code) =>
    takeTileByCode(deck, code),
  );
  const state = advanceSystemUntilDecision(createGame(hosted, 20260715));

  return {
    ...state,
    goldTile: undefined,
    goldIndicator: undefined,
    phase: "discardResponse",
    currentSeat: "east",
    lastDiscard: {
      tile: discard,
      fromSeat: "south",
    },
    pendingResponses: [{ seat: "east", actions: ["openKong", "peng"] }],
    players: {
      ...state.players,
      east: {
        ...state.players.east,
        hand: sortTiles(eastTiles),
        drawnTile: undefined,
        melds: [],
        discards: [],
        hosted: false,
      },
      south: {
        ...state.players.south,
        hand: [],
        drawnTile: undefined,
        discards: [],
        hosted: true,
      },
    },
  };
}

export function createEastSelfHuDemoGame(): GameState {
  const deck = createLongyanDeck();
  const eastTiles = ["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "red", "red"].map((code) =>
    takeTileByCode(deck, code),
  );
  const state = advanceSystemUntilDecision(createGame(hosted, 20260715));

  return {
    ...state,
    goldTile: undefined,
    goldIndicator: undefined,
    phase: "dealerDiscard",
    currentSeat: "east",
    pendingResponses: [],
    lastDiscard: undefined,
    players: {
      ...state.players,
      east: {
        ...state.players.east,
        hand: sortTiles(eastTiles),
        drawnTile: undefined,
        melds: [],
        discards: [],
        hosted: false,
      },
    },
  };
}

function takeTileByCode(deck: Tile[], code: string): Tile {
  const index = deck.findIndex((tile) => matchesCode(tile, code));
  if (index < 0) throw new Error(`Missing scripted tile: ${code}`);
  const [tile] = deck.splice(index, 1);
  return tile;
}

function matchesCode(tile: Tile, code: string): boolean {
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
