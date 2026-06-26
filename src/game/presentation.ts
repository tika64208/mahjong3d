import type { GamePhase, GameState, PlayerState, Seat, Tile } from "./types";
import { sameTileType, SEAT_ORDER, seatLabel, tileLabel } from "./tiles";

export type ViewTile = {
  id: string;
  label: string;
  kind: "normal" | "gold" | "flower";
};

export type PlayerView = {
  seat: Seat;
  name: string;
  seatLabel: string;
  role: string;
  hand: ViewTile[];
  drawnTile?: ViewTile;
  flowers: ViewTile[];
  peng: ViewTile[];
  openKong: ViewTile[];
  concealedKong: ViewTile[];
  discards: ViewTile[];
  score: number;
  hosted: boolean;
  tileCount: number;
};

export type GameView = {
  activeSeat: Seat;
  dealer: Seat;
  phaseLabel: string;
  goldLabel: string;
  wallCount: number;
  players: Record<Seat, PlayerView>;
  logs: string[];
};

export function toGameView(state: GameState): GameView {
  const players = Object.fromEntries(SEAT_ORDER.map((seat) => [seat, toPlayerView(state.players[seat], state)])) as Record<Seat, PlayerView>;
  return {
    activeSeat: state.currentSeat,
    dealer: state.dealer,
    phaseLabel: phaseLabel(state.phase, state.currentSeat),
    goldLabel: state.goldTile ? tileLabel(state.goldTile) : "未翻金",
    wallCount: state.wall.length,
    players,
    logs: state.logs.map((entry) => entry.text),
  };
}

function toPlayerView(player: PlayerState, state: GameState): PlayerView {
  const peng = player.melds.filter((meld) => meld.type === "peng").flatMap((meld) => meld.tiles);
  const openKong = player.melds.filter((meld) => meld.type === "openKong").flatMap((meld) => meld.tiles);
  const concealedKong = player.melds.filter((meld) => meld.type === "concealedKong").flatMap((meld) => meld.tiles);

  return {
    seat: player.seat,
    name: player.name,
    seatLabel: seatLabel(player.seat),
    role: player.seat === state.dealer ? "庄" : "闲",
    hand: player.hand.map((tile) => toViewTile(tile, state.goldTile)),
    drawnTile: player.drawnTile ? toViewTile(player.drawnTile, state.goldTile) : undefined,
    flowers: player.flowers.map((tile) => toViewTile(tile, state.goldTile)),
    peng: peng.map((tile) => toViewTile(tile, state.goldTile)),
    openKong: openKong.map((tile) => toViewTile(tile, state.goldTile)),
    concealedKong: concealedKong.map((tile) => toViewTile(tile, state.goldTile)),
    discards: player.discards.map((tile) => toViewTile(tile, state.goldTile)),
    score: player.score,
    hosted: player.hosted,
    tileCount: player.hand.length + (player.drawnTile ? 1 : 0),
  };
}

function toViewTile(tile: Tile, goldTile?: Tile): ViewTile {
  return {
    id: tile.id,
    label: tileLabel(tile),
    kind: tile.suit === "flower" ? "flower" : goldTile && sameTileType(tile, goldTile) ? "gold" : "normal",
  };
}

function phaseLabel(phase: GamePhase, seat: Seat): string {
  const prefix = seatLabel(seat);
  const labels: Record<GamePhase, string> = {
    setup: "准备开局",
    openingFlowerReplacement: "开局补花",
    goldReveal: "翻金",
    dealerDiscard: `${prefix}等待出牌`,
    draw: `${prefix}等待摸牌`,
    flowerReplacement: `${prefix}补花`,
    discard: `${prefix}等待出牌`,
    discardResponse: `${prefix}等待响应`,
    drawn: `${prefix}摸牌后决策`,
    roundEnded: "本局结束",
  };
  return labels[phase];
}
