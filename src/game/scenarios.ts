import { advanceSystemUntilDecision, createGame, reduceGame } from "./engine";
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

export function createEastPengDemoGame(): GameState {
  const deck = createLongyanDeck();
  const discard = takeTileByCode(deck, "5m");
  const eastTiles = ["5m", "5m", "1m", "2m", "3m", "1p", "2p", "3p", "1s", "2s", "3s", "east", "red"].map((code) =>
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
    pendingResponses: [{ seat: "east", actions: ["peng"] }],
    pendingSpecialWins: [],
    logs: [{ id: state.step + 1, text: "系统：碰牌演示，南家打出五万，东家可碰后出牌。" }],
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

export function createEastOpenKongDemoGame(): GameState {
  const deck = createLongyanDeck();
  const discard = takeTileByCode(deck, "5m");
  const replacement = takeTileByCode(deck, "9m");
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
    pendingSpecialWins: [],
    wall: [replacement, ...deck],
    logs: [{ id: state.step + 1, text: "系统：公杠计分演示，南家打出五万，东家可公杠后补牌。" }],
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

export function createEastSevenPairsDemoGame(): GameState {
  const deck = createLongyanDeck();
  const eastTiles = ["1m", "1m", "2m", "2m", "3p", "3p", "4p", "4p", "5s", "5s", "east", "east", "white", "white"].map((code) =>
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
    logs: [{ id: state.step + 1, text: "系统：七对自摸演示，东家可直接胡牌。" }],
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

export function createEastGoldSevenPairsDemoGame(): GameState {
  const deck = createLongyanDeck();
  const goldTile = takeTileByCode(deck, "red");
  const eastTiles = ["1m", "1m", "2m", "2m", "3p", "3p", "4p", "4p", "5s", "5s", "east", "east", "green"].map((code) =>
    takeTileByCode(deck, code),
  );
  const state = advanceSystemUntilDecision(createGame(hosted, 20260715));

  return {
    ...state,
    goldTile,
    goldIndicator: goldTile,
    phase: "dealerDiscard",
    currentSeat: "east",
    pendingResponses: [],
    pendingSpecialWins: [],
    lastDiscard: undefined,
    logs: [{ id: state.step + 1, text: "系统：金补七对演示，红中作金补成发财对子。" }],
    players: {
      ...state.players,
      east: {
        ...state.players.east,
        hand: sortTiles([...eastTiles, goldTile]),
        drawnTile: undefined,
        melds: [],
        discards: [],
        hosted: false,
      },
    },
  };
}

export function createEastConcealedKongDemoGame(): GameState {
  const deck = createLongyanDeck();
  const replacement = takeTileByCode(deck, "9m");
  const eastTiles = ["5m", "5m", "5m", "5m", "1p", "2p", "3p", "1s", "2s", "3s", "east", "east", "red", "green"].map((code) =>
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
    pendingSpecialWins: [],
    lastDiscard: undefined,
    wall: [replacement, ...deck],
    logs: [{ id: state.step + 1, text: "系统：暗杠计分演示，东家可暗杠五万后补牌。" }],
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

export function createEastAddedKongDemoGame(): GameState {
  const deck = createLongyanDeck();
  const replacement = takeTileByCode(deck, "9m");
  const pengTiles = ["5m", "5m", "5m"].map((code) => takeTileByCode(deck, code));
  const eastTiles = ["5m", "1m", "2m", "3m", "1p", "2p", "3p", "1s", "2s", "3s", "east"].map((code) => takeTileByCode(deck, code));
  const state = advanceSystemUntilDecision(createGame(hosted, 20260715));

  return {
    ...state,
    goldTile: undefined,
    goldIndicator: undefined,
    phase: "dealerDiscard",
    currentSeat: "east",
    pendingResponses: [],
    pendingSpecialWins: [],
    pendingAddedKong: undefined,
    lastDiscard: undefined,
    wall: [replacement, ...deck],
    logs: [{ id: state.step + 1, text: "系统：补杠计分演示，东家已碰五万，可用第四张五万补杠。" }],
    players: {
      ...state.players,
      east: {
        ...state.players.east,
        hand: sortTiles(eastTiles),
        drawnTile: undefined,
        melds: [
          {
            id: "scenario-east-peng-5m",
            type: "peng",
            tiles: pengTiles,
            fromSeat: "south",
          },
        ],
        discards: [],
        hosted: false,
      },
      south: {
        ...state.players.south,
        hand: [],
        drawnTile: undefined,
      },
      west: {
        ...state.players.west,
        hand: [],
        drawnTile: undefined,
      },
      north: {
        ...state.players.north,
        hand: [],
        drawnTile: undefined,
      },
    },
  };
}

export function createEastThreeGoldDemoGame(): GameState {
  const deck = createLongyanDeck();
  const goldTile = takeTileByCode(deck, "red");
  const eastTiles = ["red", "red", "red", "1m", "4m", "7m", "2p", "5p", "8p", "1s", "4s", "7s", "east", "south"].map((code) =>
    takeTileByCode(deck, code),
  );
  const state = advanceSystemUntilDecision(createGame(hosted, 20260715));

  return {
    ...state,
    goldTile,
    goldIndicator: goldTile,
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

export function createEastYouJinDemoGame(): GameState {
  const deck = createLongyanDeck();
  const goldTile = takeTileByCode(deck, "red");
  const eastTiles = ["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "red", "green"].map((code) =>
    takeTileByCode(deck, code),
  );
  const state = advanceSystemUntilDecision(createGame(hosted, 20260715));

  return {
    ...state,
    goldTile,
    goldIndicator: goldTile,
    phase: "dealerDiscard",
    currentSeat: "east",
    pendingResponses: [],
    pendingSpecialWins: [],
    lastDiscard: undefined,
    logs: [{ id: state.step + 1, text: "系统：游金演示，金牌为 红中。" }],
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

export function createEastDoubleYouDemoGame(): GameState {
  const deck = createLongyanDeck();
  const goldTile = takeTileByCode(deck, "red");
  const upgradeGold = takeTileByCode(deck, "red");
  const eastTiles = ["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "red"].map((code) =>
    takeTileByCode(deck, code),
  );
  const state = advanceSystemUntilDecision(createGame(hosted, 20260715));

  return {
    ...state,
    goldTile,
    goldIndicator: goldTile,
    phase: "dealerDiscard",
    currentSeat: "east",
    youJin: { seat: "east", level: 1 },
    pendingResponses: [],
    pendingSpecialWins: [],
    lastDiscard: undefined,
    logs: [{ id: state.step + 1, text: "系统：双游演示，东家单游后又摸到金牌，可选择双游。" }],
    players: {
      ...state.players,
      east: {
        ...state.players.east,
        hand: sortTiles(eastTiles),
        drawnTile: upgradeGold,
        melds: [],
        discards: [],
        hosted: false,
      },
    },
  };
}

export function createEastTripleYouDemoGame(): GameState {
  const deck = createLongyanDeck();
  const goldTile = takeTileByCode(deck, "red");
  const upgradeGold = takeTileByCode(deck, "red");
  const eastTiles = ["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "red"].map((code) =>
    takeTileByCode(deck, code),
  );
  const state = advanceSystemUntilDecision(createGame(hosted, 20260715));

  return {
    ...state,
    goldTile,
    goldIndicator: goldTile,
    phase: "dealerDiscard",
    currentSeat: "east",
    youJin: { seat: "east", level: 2 },
    pendingResponses: [],
    pendingSpecialWins: [],
    lastDiscard: undefined,
    logs: [{ id: state.step + 1, text: "系统：三游演示，东家双游后又摸到金牌，可选择三游。" }],
    players: {
      ...state.players,
      east: {
        ...state.players.east,
        hand: sortTiles(eastTiles),
        drawnTile: upgradeGold,
        melds: [],
        discards: [],
        hosted: false,
      },
    },
  };
}

export function createEastDoubleYouHuDemoGame(): GameState {
  return createEastYouJinHuDemoGame(2, "系统：双游结算演示，东家已双游，可直接胡牌。");
}

export function createEastTripleYouHuDemoGame(): GameState {
  return createEastYouJinHuDemoGame(3, "系统：三游结算演示，东家已三游，可直接胡牌。");
}

function createEastYouJinHuDemoGame(level: 2 | 3, logText: string): GameState {
  const deck = createLongyanDeck();
  const goldTile = takeTileByCode(deck, "red");
  const eastTiles = ["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "red"].map((code) =>
    takeTileByCode(deck, code),
  );
  const state = advanceSystemUntilDecision(createGame(hosted, 20260715));

  return {
    ...state,
    goldTile,
    goldIndicator: goldTile,
    phase: "dealerDiscard",
    currentSeat: "east",
    youJin: { seat: "east", level },
    pendingResponses: [],
    pendingSpecialWins: [],
    lastDiscard: undefined,
    logs: [{ id: state.step + 1, text: logText }],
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

export function createEastFlowerKongDemoGame(): GameState {
  const deck = createLongyanDeck();
  const spring = takeTileByCode(deck, "spring");
  const summer = takeTileByCode(deck, "summer");
  const autumn = takeTileByCode(deck, "autumn");
  const winter = takeTileByCode(deck, "winter");
  const replacement = takeTileByCode(deck, "9m");
  const eastTiles = ["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "red", "green", "spring"].map((code) =>
    code === "spring" ? spring : takeTileByCode(deck, code),
  );
  const state = advanceSystemUntilDecision(createGame(hosted, 20260715));

  return {
    ...state,
    goldTile: undefined,
    goldIndicator: undefined,
    phase: "flowerReplacement",
    currentSeat: "east",
    pendingResponses: [],
    pendingSpecialWins: [],
    lastDiscard: undefined,
    wall: [replacement, ...deck],
    logs: [{ id: state.step + 1, text: "系统：花杠演示，东家补春后完成春夏秋冬。" }],
    players: {
      ...state.players,
      east: {
        ...state.players.east,
        hand: sortTiles(eastTiles),
        drawnTile: undefined,
        flowers: [summer, autumn, winter],
        flowerKongSets: [],
        melds: [],
        discards: [],
        hosted: false,
      },
    },
  };
}

export function createEastQiangJinDemoGame(): GameState {
  const deck = createLongyanDeck();
  const goldTile = takeTileByCode(deck, "red");
  const eastTiles = ["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "green", "white"].map((code) =>
    takeTileByCode(deck, code),
  );
  const state = advanceSystemUntilDecision(createGame(hosted, 20260715));

  return {
    ...state,
    goldTile,
    goldIndicator: goldTile,
    phase: "discardResponse",
    currentSeat: "east",
    pendingResponses: [],
    pendingSpecialWins: [{ seat: "east", winType: "qiangJin" }],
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

export function createEastRobKongDemoGame(): GameState {
  const deck = createLongyanDeck();
  const pendingTile = takeTileByCode(deck, "5m");
  const southMeldTiles = ["5m", "5m", "5m"].map((code) => takeTileByCode(deck, code));
  const eastTiles = ["3m", "4m", "1p", "2p", "3p", "5s", "6s", "7s", "east", "east", "east", "red", "red"].map((code) =>
    takeTileByCode(deck, code),
  );
  const state = advanceSystemUntilDecision(createGame(hosted, 20260715));

  return {
    ...state,
    goldTile: undefined,
    goldIndicator: undefined,
    phase: "discardResponse",
    currentSeat: "east",
    pendingResponses: [{ seat: "east", actions: ["hu"] }],
    pendingAddedKong: {
      seat: "south",
      tile: pendingTile,
      meldId: "scenario-peng-5m",
    },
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
      south: {
        ...state.players.south,
        hand: [pendingTile],
        drawnTile: undefined,
        melds: [
          {
            id: "scenario-peng-5m",
            type: "peng",
            tiles: southMeldTiles,
            fromSeat: "east",
          },
        ],
        discards: [],
        hosted: true,
      },
    },
  };
}

export function createGoldFlowerRerollDemoGame(): GameState {
  const deck = createLongyanDeck();
  const flowerIndicator = takeTileByCode(deck, "spring");
  const goldTile = takeTileByCode(deck, "red");
  const existingFlowers = ["summer", "autumn", "winter"].map((code) => takeTileByCode(deck, code));
  const eastTiles = ["1m", "2m", "4m", "5m", "7m", "8m", "1p", "2p", "4p", "5p", "7p", "8p", "east", "south"].map((code) =>
    takeTileByCode(deck, code),
  );
  const state = advanceSystemUntilDecision(createGame(hosted, 20260715));

  return {
    ...state,
    goldTile: undefined,
    goldIndicator: undefined,
    phase: "goldReveal",
    currentSeat: "east",
    pendingResponses: [],
    pendingSpecialWins: [],
    pendingAddedKong: undefined,
    lastDiscard: undefined,
    goldReveal: undefined,
    reservedTiles: [],
    wall: [...deck, goldTile, flowerIndicator],
    wallHeadIndex: 0,
    wallTailIndex: deck.length + 1,
    logs: [{ id: state.step + 1, text: "系统：翻金花牌重翻演示，先翻春，归庄家后继续翻金。" }],
    players: {
      ...state.players,
      east: {
        ...state.players.east,
        hand: sortTiles(eastTiles),
        drawnTile: undefined,
        flowers: existingFlowers,
        flowerKongSets: [],
        melds: [],
        discards: [],
        hosted: false,
      },
      south: {
        ...state.players.south,
        hand: [],
        drawnTile: undefined,
        melds: [],
        discards: [],
        hosted: true,
      },
      west: {
        ...state.players.west,
        hand: [],
        drawnTile: undefined,
        melds: [],
        discards: [],
        hosted: true,
      },
      north: {
        ...state.players.north,
        hand: [],
        drawnTile: undefined,
        melds: [],
        discards: [],
        hosted: true,
      },
    },
  };
}

export function createWallDrawDemoGame(): GameState {
  const state = advanceSystemUntilDecision(createGame(hosted, 20260715));
  return reduceGame(
    {
      ...state,
      phase: "draw",
      currentSeat: "south",
      pendingResponses: [],
      pendingAddedKong: undefined,
      lastDiscard: undefined,
      wall: [],
    },
    { type: "draw", seat: "south" },
  );
}

function takeTileByCode(deck: Tile[], code: string): Tile {
  const index = deck.findIndex((tile) => matchesCode(tile, code));
  if (index < 0) throw new Error(`Missing scripted tile: ${code}`);
  const [tile] = deck.splice(index, 1);
  return tile;
}

function matchesCode(tile: Tile, code: string): boolean {
  const rank = Number(code[0]);
  if (code === "spring") return tile.flower === "spring";
  if (code === "summer") return tile.flower === "summer";
  if (code === "autumn") return tile.flower === "autumn";
  if (code === "winter") return tile.flower === "winter";
  if (code === "plum") return tile.flower === "plum";
  if (code === "orchid") return tile.flower === "orchid";
  if (code === "bamboo") return tile.flower === "bamboo";
  if (code === "chrysanthemum") return tile.flower === "chrysanthemum";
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
