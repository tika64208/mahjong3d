import type { GamePhase, GameState, PlayerState, Seat, Tile } from "./types";
import { isGoldOrWhiteReplacement, SEAT_ORDER, seatLabel, sortTiles, tileLabel } from "./tiles";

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
  pendingDiscard?: ViewTile;
  score: number;
  hosted: boolean;
  tileCount: number;
};

export type GameView = {
  round: number;
  activeSeat: Seat;
  dealer: Seat;
  phaseLabel: string;
  goldLabel: string;
  goldTile?: ViewTile;
  goldReveal?: {
    tile: ViewTile;
    wallIndex: number;
  };
  wallCount: number;
  wallHeadIndex: number;
  wallTailIndex: number;
  revealHands: boolean;
  players: Record<Seat, PlayerView>;
  logs: string[];
  settlement?: SettlementView;
  responseCue?: ResponseCueView;
  actionCue?: ActionCueView;
};

export type SettlementView = {
  type: "win" | "draw";
  winner?: Seat;
  winnerLabel?: string;
  summary: string;
  nextDealerLabel: string;
  dealerContinues: boolean;
  rows: {
    seat: Seat;
    seatLabel: string;
    delta: number;
    reason: string;
    score: number;
  }[];
};

export type ResponseCueView = {
  responder: Seat;
  responderLabel: string;
  title: string;
  detail: string;
  tile?: ViewTile;
  accent: "win" | "kong" | "peng" | "special" | "pass";
};

export type ActionCueView = {
  kind: "win" | "kong" | "peng" | "discard" | "flow" | "pass" | "system";
  label: string;
  accent: string;
  text: string;
  seat?: Seat;
  seatLabel?: string;
};

export function toGameView(state: GameState): GameView {
  const players = Object.fromEntries(SEAT_ORDER.map((seat) => [seat, toPlayerView(state.players[seat], state)])) as Record<Seat, PlayerView>;
  return {
    round: state.round,
    activeSeat: state.currentSeat,
    dealer: state.dealer,
    phaseLabel: phaseLabel(state.phase, state.currentSeat),
    goldLabel: state.goldTile ? tileLabel(state.goldTile) : "未翻金",
    goldTile: state.goldTile ? toViewTile(state.goldTile, state.goldTile) : undefined,
    goldReveal:
      state.goldReveal && state.goldTile
        ? {
            tile: toViewTile(state.goldReveal.tile, state.goldTile),
            wallIndex: state.goldReveal.wallIndex,
          }
        : undefined,
    wallCount: state.wall.length,
    wallHeadIndex: state.wallHeadIndex,
    wallTailIndex: state.wallTailIndex,
    revealHands: state.phase === "roundEnded" || Boolean(state.settlement),
    players,
    logs: state.logs.map((entry) => entry.text),
    settlement: toSettlementView(state),
    responseCue: toResponseCueView(state),
    actionCue: toActionCueView(state.logs[0]?.text),
  };
}

function toSettlementView(state: GameState): SettlementView | undefined {
  if (!state.settlement) return undefined;
  return {
    type: state.settlement.type,
    winner: state.settlement.winner,
    winnerLabel: state.settlement.winner ? seatLabel(state.settlement.winner) : undefined,
    summary: state.settlement.summary,
    nextDealerLabel: seatLabel(state.settlement.nextDealer),
    dealerContinues: state.settlement.dealerContinues,
    rows: state.settlement.scoreDeltas.map((delta) => ({
      seat: delta.seat,
      seatLabel: seatLabel(delta.seat),
      delta: delta.delta,
      reason: delta.reason,
      score: state.players[delta.seat].score,
    })),
  };
}

function toResponseCueView(state: GameState): ResponseCueView | undefined {
  if (state.phase !== "discardResponse") return undefined;

  const specialWin = state.pendingSpecialWins?.[0];
  if (specialWin) {
    const title = specialWin.winType === "threeGold" ? "三金倒已禁用" : "抢金已禁用";
    return {
      responder: specialWin.seat,
      responderLabel: seatLabel(specialWin.seat),
      title,
      detail: `${seatLabel(specialWin.seat)} 半自磨规则只能过`,
      accent: "pass",
    };
  }

  const response = state.pendingResponses[0];
  if (!response) return undefined;

  const responseTile = state.pendingAddedKong?.tile ?? state.lastDiscard?.tile;
  const sourceLabel = state.pendingAddedKong
    ? `${seatLabel(state.pendingAddedKong.seat)}补杠`
    : state.lastDiscard
      ? `${seatLabel(state.lastDiscard.fromSeat)}打出`
      : "等待响应";
  const allowedActions = response.actions.filter((action) => action !== "hu");
  const actions = allowedActions.map(responseActionLabel).join(" / ");

  return {
    responder: response.seat,
    responderLabel: seatLabel(response.seat),
    title: `${seatLabel(response.seat)}响应`,
    detail: `${sourceLabel}${responseTile ? ` ${tileLabel(responseTile)}` : ""} · ${actions ? `${actions} / ` : ""}过`,
    tile: responseTile ? toViewTile(responseTile, state.goldTile) : undefined,
    accent: allowedActions.includes("openKong") ? "kong" : allowedActions.includes("peng") ? "peng" : "pass",
  };
}

function responseActionLabel(action: "hu" | "peng" | "openKong"): string {
  if (action === "hu") return "胡";
  if (action === "openKong") return "公杠";
  return "碰";
}

function toActionCueView(logText?: string): ActionCueView | undefined {
  if (!logText || logText.includes("翻金")) return undefined;

  const seat = seatFromLog(logText);
  const base = { text: logText, seat, seatLabel: seat ? seatLabel(seat) : undefined };
  if (logText.includes("胡") || logText.includes("三金倒") || logText.includes("抢金")) {
    return { ...base, kind: "win", label: "胡", accent: "#ffe37d" };
  }
  if (logText.includes("公杠") || logText.includes("暗杠") || logText.includes("补杠") || logText.includes("抢杠") || logText.includes("花杠")) {
    return { ...base, kind: "kong", label: "杠", accent: "#f1c45f" };
  }
  if (logText.includes("碰")) return { ...base, kind: "peng", label: "碰", accent: "#87e5bd" };
  if (logText.includes("打出")) return { ...base, kind: "discard", label: "出", accent: "#f39a7d" };
  if (logText.includes("摸牌") || logText.includes("补花")) return { ...base, kind: "flow", label: "流", accent: "#9dd7ff" };
  if (logText.includes("过")) return { ...base, kind: "pass", label: "过", accent: "#d6d0bf" };
  return { ...base, kind: "system", label: "系", accent: "#f6e8b8" };
}

function seatFromLog(logText: string): Seat | undefined {
  if (logText.startsWith("东家")) return "east";
  if (logText.startsWith("南家")) return "south";
  if (logText.startsWith("西家")) return "west";
  if (logText.startsWith("北家")) return "north";
  return undefined;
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
    hand: sortTiles(player.hand, state.goldTile).map((tile) => toViewTile(tile, state.goldTile)),
    drawnTile: player.drawnTile ? toViewTile(player.drawnTile, state.goldTile) : undefined,
    flowers: player.flowers.map((tile) => toViewTile(tile, state.goldTile)),
    peng: peng.map((tile) => toViewTile(tile, state.goldTile)),
    openKong: openKong.map((tile) => toViewTile(tile, state.goldTile)),
    concealedKong: concealedKong.map((tile) => toViewTile(tile, state.goldTile)),
    discards: player.discards.map((tile) => toViewTile(tile, state.goldTile)),
    pendingDiscard:
      state.phase === "discardResponse" && state.lastDiscard?.fromSeat === player.seat ? toViewTile(state.lastDiscard.tile, state.goldTile) : undefined,
    score: player.score,
    hosted: player.hosted,
    tileCount: player.hand.length + (player.drawnTile ? 1 : 0),
  };
}

function toViewTile(tile: Tile, goldTile?: Tile): ViewTile {
  return {
    id: tile.id,
    label: tileLabel(tile),
    kind: tile.suit === "flower" ? "flower" : isGoldOrWhiteReplacement(tile, goldTile) ? "gold" : "normal",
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
