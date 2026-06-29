export type Seat = "east" | "south" | "west" | "north";

export type TileSuit = "wan" | "tong" | "tiao" | "wind" | "dragon" | "flower";

export type YouJinLevel = 1 | 2 | 3;

export type KongDrawType = "openKong" | "concealedKong" | "addedKong";

export type WinType = "selfDraw" | "discard" | "robKong" | "threeGold" | "qiangJin" | "youJin" | "doubleYou" | "tripleYou";

export type WinPattern = "standard" | "sevenPairs";

export type FlowerKongSet = "season" | "plant";

export type TileZone =
  | "wall"
  | "hand"
  | "drawnTile"
  | "flowers"
  | "peng"
  | "openKong"
  | "concealedKong"
  | "discards"
  | "goldIndicator";

export type Tile = {
  id: string;
  suit: TileSuit;
  rank?: number;
  honor?: "east" | "south" | "west" | "north" | "red" | "green" | "white";
  flower?: "spring" | "summer" | "autumn" | "winter" | "plum" | "orchid" | "bamboo" | "chrysanthemum";
};

export type Meld = {
  id: string;
  type: "peng" | "openKong" | "concealedKong";
  tiles: Tile[];
  fromSeat?: Seat;
  addedKongForbidden?: boolean;
};

export type PlayerState = {
  seat: Seat;
  name: string;
  score: number;
  hosted: boolean;
  hand: Tile[];
  drawnTile?: Tile;
  flowers: Tile[];
  flowerKongSets: FlowerKongSet[];
  melds: Meld[];
  discards: Tile[];
};

export type GamePhase =
  | "setup"
  | "openingFlowerReplacement"
  | "goldReveal"
  | "dealerDiscard"
  | "draw"
  | "flowerReplacement"
  | "discard"
  | "discardResponse"
  | "drawn"
  | "roundEnded";

export type ResponseActionType = "hu" | "peng" | "openKong";

export type PendingResponse = {
  seat: Seat;
  actions: ResponseActionType[];
};

export type PendingAddedKong = {
  seat: Seat;
  tile: Tile;
  meldId: string;
};

export type PendingSpecialWin = {
  seat: Seat;
  winType: Extract<WinType, "threeGold" | "qiangJin">;
};

export type YouJinState = {
  seat: Seat;
  level: YouJinLevel;
};

export type PendingDraw = {
  seat: Seat;
  source: "kongReplacement";
  kongType: KongDrawType;
};

export type LastDraw = {
  seat: Seat;
  source: "wall" | "kongReplacement";
  kongType?: KongDrawType;
};

export type GoldReveal = {
  tile: Tile;
  wallIndex: number;
};

export type GameAction =
  | { type: "startRound" }
  | { type: "replaceFlower"; seat: Seat }
  | { type: "revealGold" }
  | { type: "draw"; seat: Seat }
  | { type: "discard"; seat: Seat; tileId: string }
  | { type: "hu"; seat: Seat }
  | { type: "peng"; seat: Seat }
  | { type: "openKong"; seat: Seat }
  | { type: "concealedKong"; seat: Seat; tileIds: string[] }
  | { type: "addedKong"; seat: Seat; tileId: string; meldId: string }
  | { type: "youJin"; seat: Seat; tileId: string; level: YouJinLevel }
  | { type: "pass"; seat: Seat };

export type GameLogEntry = {
  id: number;
  text: string;
};

export type ScoreDelta = {
  seat: Seat;
  delta: number;
  reason: string;
};

export type RoundSettlement = {
  type: "win" | "draw";
  winner?: Seat;
  winType?: WinType;
  winPattern?: WinPattern;
  discarder?: Seat;
  basePoints: number;
  scoreDeltas: ScoreDelta[];
  nextDealer: Seat;
  dealerContinues: boolean;
  summary: string;
};

export type GameState = {
  round: number;
  dealer: Seat;
  currentSeat: Seat;
  phase: GamePhase;
  wall: Tile[];
  reservedTiles: Tile[];
  wallHeadIndex: number;
  wallTailIndex: number;
  lastDiscard?: {
    tile: Tile;
    fromSeat: Seat;
  };
  pendingAddedKong?: PendingAddedKong;
  pendingResponses: PendingResponse[];
  pendingSpecialWins?: PendingSpecialWin[];
  youJin?: YouJinState;
  pendingDraw?: PendingDraw;
  lastDraw?: LastDraw;
  goldReveal?: GoldReveal;
  goldIndicator?: Tile;
  goldTile?: Tile;
  winner?: Seat;
  winType?: WinType;
  settlement?: RoundSettlement;
  players: Record<Seat, PlayerState>;
  logs: GameLogEntry[];
  step: number;
};

export type LegalAction =
  | { type: "startRound"; label: string }
  | { type: "draw"; seat: Seat; label: string }
  | { type: "discard"; seat: Seat; label: string; tileIds: string[] }
  | { type: "hu"; seat: Seat; label: string }
  | { type: "peng"; seat: Seat; label: string }
  | { type: "openKong"; seat: Seat; label: string }
  | { type: "concealedKong"; seat: Seat; label: string; tileIds: string[] }
  | { type: "addedKong"; seat: Seat; label: string; tileId: string; meldId: string }
  | { type: "youJin"; seat: Seat; label: string; tileIds: string[]; level: YouJinLevel }
  | { type: "replaceFlower"; seat: Seat; label: string }
  | { type: "revealGold"; label: string }
  | { type: "pass"; seat: Seat; label: string };
