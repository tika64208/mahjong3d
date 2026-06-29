import type {
  FlowerKongSet,
  GameAction,
  GameLogEntry,
  GameState,
  KongDrawType,
  LegalAction,
  Meld,
  PendingResponse,
  PlayerState,
  ResponseActionType,
  RoundSettlement,
  ScoreDelta,
  Seat,
  Tile,
  WinPattern,
  WinType,
  YouJinLevel,
} from "./types";
import { createLongyanDeck, isFlower, isWhiteReplacementForGold, nextSeat, sameTileType, SEAT_ORDER, sortTiles, tileLabel } from "./tiles";
import { buildWinDeltas, getLongyanWinBasePoints } from "./scoring";
import { analyzeWin, canWin, canWinWithGoldPair } from "./win";

const STARTING_SCORES: Record<Seat, number> = {
  east: 120,
  south: 96,
  west: 104,
  north: 88,
};

const PLAYER_NAMES: Record<Seat, string> = {
  east: "你",
  south: "机器人 A",
  west: "机器人 B",
  north: "机器人 C",
};

const WALL_TOTAL_TILES = 144;

type NewRoundOptions = {
  dealer?: Seat;
  round?: number;
  scores?: Record<Seat, number>;
  seed?: number;
  wallOffset?: number;
};

function seededRandom(seed: number) {
  let value = seed % 2147483647;
  if (value <= 0) value += 2147483646;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

function shuffle<T>(items: T[], seed: number): T[] {
  const random = seededRandom(seed);
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function rotateWall(wall: Tile[], offset = 0): Tile[] {
  if (wall.length === 0) return wall;
  const normalizedOffset = ((Math.trunc(offset) % wall.length) + wall.length) % wall.length;
  if (normalizedOffset === 0) return wall;
  return [...wall.slice(normalizedOffset), ...wall.slice(0, normalizedOffset)];
}

function createPlayers(hosted: Record<Seat, boolean>, scores: Record<Seat, number> = STARTING_SCORES): Record<Seat, PlayerState> {
  return {
    east: createPlayer("east", hosted.east, scores.east),
    south: createPlayer("south", hosted.south, scores.south),
    west: createPlayer("west", hosted.west, scores.west),
    north: createPlayer("north", hosted.north, scores.north),
  };
}

function createPlayer(seat: Seat, hosted: boolean, score: number): PlayerState {
  return {
    seat,
    name: PLAYER_NAMES[seat],
    score,
    hosted,
    hand: [],
    flowers: [],
    flowerKongSets: [],
    melds: [],
    discards: [],
  };
}

function log(state: GameState, text: string): GameState {
  const entry: GameLogEntry = { id: state.step + state.logs.length + 1, text };
  return { ...state, logs: [entry, ...state.logs].slice(0, 12) };
}

function updatePlayer(state: GameState, seat: Seat, updater: (player: PlayerState) => PlayerState): GameState {
  return {
    ...state,
    players: {
      ...state.players,
      [seat]: updater(state.players[seat]),
    },
  };
}

function drawFromWall(state: GameState): [GameState, Tile | undefined] {
  if (state.wall.length === 0) return [state, undefined];
  const [tile, ...wall] = state.wall;
  return [{ ...state, wall, wallHeadIndex: Math.min(state.wallHeadIndex + 1, WALL_TOTAL_TILES) }, tile];
}

function drawFromWallTail(state: GameState): [GameState, Tile | undefined, number | undefined] {
  if (state.wall.length === 0) return [state, undefined, undefined];
  const tile = state.wall[state.wall.length - 1];
  const wall = state.wall.slice(0, -1);
  return [{ ...state, wall }, tile, state.wallTailIndex];
}

function removeTile(tiles: Tile[], tileId: string): [Tile[], Tile | undefined] {
  const index = tiles.findIndex((tile) => tile.id === tileId);
  if (index < 0) return [tiles, undefined];
  const next = [...tiles];
  const [tile] = next.splice(index, 1);
  return [next, tile];
}

function normalizeHand(player: PlayerState): PlayerState {
  return { ...player, hand: sortTiles(player.hand) };
}

function mergeDrawnTileIntoHand(player: PlayerState): PlayerState {
  if (!player.drawnTile) return normalizeHand(player);
  return normalizeHand({ ...player, hand: [...player.hand, player.drawnTile], drawnTile: undefined });
}

function seatHasFlower(player: PlayerState): boolean {
  return player.hand.some(isFlower) || Boolean(player.drawnTile && isFlower(player.drawnTile));
}

const flowerKongGroups: Record<FlowerKongSet, NonNullable<Tile["flower"]>[]> = {
  season: ["spring", "summer", "autumn", "winter"],
  plant: ["plum", "orchid", "bamboo", "chrysanthemum"],
};

function completedFlowerKongSets(flowers: Tile[]): FlowerKongSet[] {
  const flowerNames = new Set(flowers.map((tile) => tile.flower).filter(Boolean));
  return (Object.keys(flowerKongGroups) as FlowerKongSet[]).filter((set) => flowerKongGroups[set].every((flower) => flowerNames.has(flower)));
}

function flowerKongLabel(set: FlowerKongSet): string {
  return set === "season" ? "春夏秋冬" : "梅兰竹菊";
}

function nextSeatWithFlower(state: GameState): Seat | undefined {
  const order = state.phase === "openingFlowerReplacement" ? turnOrderFrom(state.dealer) : SEAT_ORDER;
  return order.find((seat) => seatHasFlower(state.players[seat]));
}

function turnOrderFrom(seat: Seat): Seat[] {
  const startIndex = SEAT_ORDER.indexOf(seat);
  return Array.from({ length: SEAT_ORDER.length }, (_, offset) => SEAT_ORDER[(startIndex + offset) % SEAT_ORDER.length]);
}

function createInitialState(hosted: Record<Seat, boolean>, options: NewRoundOptions = {}): GameState {
  return createInitialStateFromWall(hosted, shuffle(createLongyanDeck(), options.seed ?? 20260715), options);
}

function createInitialStateFromWall(hosted: Record<Seat, boolean>, wall: Tile[], options: NewRoundOptions = {}): GameState {
  const rotatedWall = rotateWall(wall, options.wallOffset);
  return {
    round: options.round ?? 1,
    dealer: options.dealer ?? "east",
    currentSeat: options.dealer ?? "east",
    phase: "setup",
    wall: rotatedWall,
    reservedTiles: [],
    wallHeadIndex: 0,
    wallTailIndex: Math.max(0, rotatedWall.length - 1),
    pendingResponses: [],
    players: createPlayers(hosted, options.scores),
    logs: [],
    step: 0,
  };
}

function dealTiles(state: GameState): GameState {
  let next = state;
  const dealOrder = turnOrderFrom(state.dealer);
  const drawToHand = (seat: Seat) => {
    const [drawnState, tile] = drawFromWall(next);
    next = drawnState;
    if (tile) {
      next = updatePlayer(next, seat, (player) => normalizeHand({ ...player, hand: [...player.hand, tile] }));
    }
  };

  for (let batch = 0; batch < 3; batch += 1) {
    for (const seat of dealOrder) {
      for (let count = 0; count < 4; count += 1) drawToHand(seat);
    }
  }

  for (const seat of dealOrder) {
    drawToHand(seat);
  }

  const [drawnState, dealerTile] = drawFromWall(next);
  next = drawnState;
  if (dealerTile) {
    next = updatePlayer(next, next.dealer, (player) => normalizeHand({ ...player, drawnTile: dealerTile }));
  }

  next = { ...next, phase: "openingFlowerReplacement", currentSeat: next.dealer };
  return log(next, `系统：从牌头按${seatLabelForLog(next.dealer)}起抓牌，三轮每家各抓 4 张，再各抓 1 张，庄家补抓 1 张。`);
}

function replaceOneFlower(state: GameState, seat: Seat): GameState {
  const player = state.players[seat];
  const flowerFromDrawn = player.drawnTile && isFlower(player.drawnTile) ? player.drawnTile : undefined;
  const flowerFromHand = player.hand.find(isFlower);
  const flower = flowerFromDrawn ?? flowerFromHand;

  if (!flower) return state;

  let next = state;
  let updatedPlayer = player;

  if (flowerFromDrawn) {
    updatedPlayer = { ...updatedPlayer, drawnTile: undefined, flowers: [...updatedPlayer.flowers, flowerFromDrawn] };
  } else if (flowerFromHand) {
    const [hand] = removeTile(updatedPlayer.hand, flowerFromHand.id);
    updatedPlayer = { ...updatedPlayer, hand, flowers: [...updatedPlayer.flowers, flowerFromHand] };
  }

  const [drawnState, replacement] = drawFromWall(next);
  next = drawnState;
  if (replacement) {
    if (isFlower(replacement)) {
      updatedPlayer = normalizeHand({ ...updatedPlayer, hand: [...updatedPlayer.hand, replacement] });
    } else if (updatedPlayer.drawnTile) {
      updatedPlayer = normalizeHand({ ...updatedPlayer, hand: [...updatedPlayer.hand, replacement] });
    } else {
      updatedPlayer = normalizeHand({ ...updatedPlayer, drawnTile: replacement });
    }
  }

  next = {
    ...next,
    currentSeat: seat,
    players: { ...next.players, [seat]: updatedPlayer },
  };

  next = log(next, `${seatLabelForLog(seat)}：补花 ${tileLabel(flower)}。`);
  return applyNewFlowerKongScores(next, seat);
}

function revealGold(state: GameState): GameState {
  let next = state;
  let indicator: Tile | undefined;
  let revealWallIndex: number | undefined;

  while (!indicator && next.wall.length > 0) {
    const [drawnState, tile, wallIndex] = drawFromWallTail(next);
    next = drawnState;
    if (!tile) break;
    if (isFlower(tile)) {
      next = { ...next, wallTailIndex: Math.max(next.wallHeadIndex, next.wallTailIndex - 1) };
      next = updatePlayer(next, next.dealer, (player) => ({ ...player, flowers: [...player.flowers, tile] }));
      next = log(next, `系统：墙尾翻到花牌 ${tileLabel(tile)}，归庄家后继续从墙尾翻金。`);
      next = applyNewFlowerKongScores(next, next.dealer);
    } else {
      indicator = tile;
      revealWallIndex = wallIndex;
      next = {
        ...next,
        reservedTiles: [...next.reservedTiles, tile],
        wallTailIndex: wallIndex ?? next.wallTailIndex,
      };
    }
  }

  const currentSeat = next.dealer;
  const phase = "dealerDiscard";
  next = {
    ...next,
    goldReveal: indicator && revealWallIndex !== undefined ? { tile: indicator, wallIndex: revealWallIndex } : undefined,
    goldIndicator: indicator,
    goldTile: indicator,
    phase,
    currentSeat,
  };
  const logged = log(next, indicator ? `系统：墙尾翻金为 ${tileLabel(indicator)}，作为金牌固定不再抓取。` : "系统：牌墙为空，无法翻金。");
  return logged;
}

function drawTileForSeat(state: GameState, seat: Seat): GameState {
  const [drawnState, tile] = drawFromWall(state);
  let next = drawnState;
  if (!tile) {
    return settleDraw(next);
  }

  next = updatePlayer(next, seat, (player) => ({ ...mergeDrawnTileIntoHand(player), drawnTile: tile }));
  const drawSource = state.pendingDraw?.seat === seat ? state.pendingDraw : undefined;
  next = {
    ...next,
    currentSeat: seat,
    phase: isFlower(tile) ? "flowerReplacement" : "discard",
    pendingDraw: undefined,
    lastDraw: drawSource
      ? { seat, source: "kongReplacement", kongType: drawSource.kongType }
      : { seat, source: "wall" },
  };
  return log(next, `${seatLabelForLog(seat)}：摸牌${isFlower(tile) ? ` ${tileLabel(tile)}` : ""}。`);
}

function pendingKongDraw(seat: Seat, kongType: KongDrawType) {
  return { seat, source: "kongReplacement" as const, kongType };
}

function discardTile(state: GameState, seat: Seat, tileId: string): GameState {
  const player = state.players[seat];
  let discarded: Tile | undefined;
  let nextPlayer = player;

  if (player.drawnTile?.id === tileId) {
    discarded = player.drawnTile;
    nextPlayer = { ...player, drawnTile: undefined };
  } else {
    const [hand, tile] = removeTile(player.hand, tileId);
    discarded = tile;
    if (tile) nextPlayer = mergeDrawnTileIntoHand({ ...player, hand });
  }

  if (!discarded) return log(state, `${seatLabelForLog(seat)}：出牌失败，未找到牌。`);

  const responseState = {
    ...state,
    players: { ...state.players, [seat]: nextPlayer },
    lastDiscard: { tile: discarded, fromSeat: seat },
    youJin: state.youJin?.seat === seat ? undefined : state.youJin,
    lastDraw: undefined,
  };
  const pendingResponses = collectDiscardResponses(responseState, seat, discarded);
  const next = {
    ...responseState,
    pendingResponses,
    currentSeat: pendingResponses[0]?.seat ?? nextSeat(seat),
    phase: pendingResponses.length > 0 ? ("discardResponse" as const) : ("draw" as const),
  };
  const logged = log(next, `${seatLabelForLog(seat)}：打出 ${tileLabel(discarded)}。`);
  return pendingResponses.length > 0 ? logged : commitLastDiscard(logged);
}

function seatLabelForLog(seat: Seat): string {
  return { east: "东家", south: "南家", west: "西家", north: "北家" }[seat];
}

export function createReadyGame(hosted: Record<Seat, boolean>, options: NewRoundOptions = {}): GameState {
  return createInitialState(hosted, options);
}

export function createGame(hosted: Record<Seat, boolean>, seedOrOptions?: number | NewRoundOptions): GameState {
  const options = typeof seedOrOptions === "number" ? { seed: seedOrOptions } : (seedOrOptions ?? {});
  return dealTiles(createInitialState(hosted, options));
}

export function createGameFromWall(hosted: Record<Seat, boolean>, wall: Tile[], options?: NewRoundOptions): GameState {
  return dealTiles(createInitialStateFromWall(hosted, wall, options));
}

export function createNextReadyRound(state: GameState): GameState {
  const nextDealer = state.settlement?.nextDealer ?? state.dealer;
  const next = createInitialState(hostedMapFromState(state), {
    dealer: nextDealer,
    round: state.round + 1,
    scores: scoreMapFromState(state),
    seed: state.step + 20260715,
  });
  return log(next, `系统：第 ${next.round} 局开始，${seatLabelForLog(nextDealer)}坐庄。`);
}

export function setHosted(state: GameState, seat: Seat, hosted: boolean): GameState {
  return updatePlayer(state, seat, (player) => ({ ...player, hosted }));
}

function setHostedMap(state: GameState, hosted: Record<Seat, boolean>): GameState {
  return SEAT_ORDER.reduce((next, seat) => setHosted(next, seat, hosted[seat]), state);
}

export function getLegalActions(state: GameState): LegalAction[] {
  const seat = state.currentSeat;
  const player = state.players[seat];

  if (state.phase === "roundEnded") return [{ type: "startRound", label: "下一局" }];

  if (state.phase === "openingFlowerReplacement" || state.phase === "flowerReplacement") {
    if (seatHasFlower(player)) return [{ type: "replaceFlower", seat, label: "补花" }];
    return [];
  }

  if (state.phase === "goldReveal") return [{ type: "revealGold", label: "翻金" }];
  if (state.phase === "draw") return [{ type: "draw", seat, label: "摸牌" }];

  if (state.phase === "discardResponse") {
    const specialWin = state.pendingSpecialWins?.[0];
    if (specialWin) {
      if (specialWin.seat !== seat) return [];
      return [{ type: "pass" as const, seat, label: "过" }];
    }

    const response = state.pendingResponses[0];
    if (!response || response.seat !== seat) return [];
    const allowedResponseActions = response.actions.filter((action) => action !== "hu");
    return [
      ...allowedResponseActions.map((action) => responseActionToLegalAction(action, seat)),
      { type: "pass" as const, seat, label: "过" },
    ];
  }

  if (state.phase === "dealerDiscard" || state.phase === "discard") {
    const tileIds = [...player.hand, ...(player.drawnTile ? [player.drawnTile] : [])].filter((tile) => !isFlower(tile)).map((tile) => tile.id);
    const actions: LegalAction[] = [];
    const canSelfHu =
      canClaimYouJinHu(state, seat) ||
      (!blocksOtherSelfHuByYouJin(state, seat) && canWin(concealedTiles(player), player.melds, state.goldTile));
    if (canSelfHu) {
      actions.push({ type: "hu", seat, label: "胡" });
    }
    for (const option of findYouJinOptions(state, seat)) {
      actions.push({
        type: "youJin",
        seat,
        label: youJinActionLabel(option.level),
        tileIds: option.tiles.map((tile) => tile.id),
        level: option.level,
      });
    }
    for (const option of findConcealedKongOptions(player, state.goldTile)) {
      actions.push({ type: "concealedKong", seat, label: "暗杠", tileIds: option.tiles.map((tile) => tile.id) });
    }
    for (const option of blocksOtherAddedKongByYouJin(state, seat) ? [] : findAddedKongOptions(player, state.goldTile)) {
      actions.push({ type: "addedKong", seat, label: "补杠", tileId: option.tile.id, meldId: option.meld.id });
    }
    actions.push({ type: "discard", seat, label: "出牌", tileIds });
    return actions;
  }

  return [];
}

export function reduceGame(state: GameState, action: GameAction): GameState {
  const nextStep = { ...state, step: state.step + 1 };

  if (action.type === "replaceFlower") return replaceOneFlower(nextStep, action.seat);
  if (action.type === "revealGold") return revealGold(nextStep);
  if (action.type === "draw") return drawTileForSeat(nextStep, action.seat);
  if (action.type === "discard") return discardTile(nextStep, action.seat, action.tileId);
  if (action.type === "hu") return claimHu(nextStep, action.seat);
  if (action.type === "peng") return claimPeng(nextStep, action.seat);
  if (action.type === "openKong") return claimOpenKong(nextStep, action.seat);
  if (action.type === "concealedKong") return claimConcealedKong(nextStep, action.seat, action.tileIds);
  if (action.type === "addedKong") return claimAddedKong(nextStep, action.seat, action.meldId, action.tileId);
  if (action.type === "youJin") return claimYouJin(nextStep, action.seat, action.tileId, action.level);
  if (action.type === "pass") return passResponse(nextStep, action.seat);
  if (action.type === "startRound") return startNextRound(nextStep);
  return nextStep;
}

export function advanceMandatory(state: GameState): GameState {
  if (state.phase === "openingFlowerReplacement") {
    const seat = nextSeatWithFlower(state);
    if (seat) return reduceGame({ ...state, currentSeat: seat }, { type: "replaceFlower", seat });
    return { ...state, phase: "goldReveal", currentSeat: state.dealer };
  }

  if (state.phase === "flowerReplacement") {
    const seat = state.currentSeat;
    if (seatHasFlower(state.players[seat])) return reduceGame(state, { type: "replaceFlower", seat });
    return { ...state, phase: "discard" };
  }

  if (state.phase === "goldReveal") return reduceGame(state, { type: "revealGold" });

  return state;
}

export function advanceOpeningToGoldReveal(state: GameState): GameState {
  let next = state;
  for (let guard = 0; guard < 80; guard += 1) {
    if (next.phase !== "openingFlowerReplacement") return next;
    const seat = nextSeatWithFlower(next);
    if (seat) {
      next = reduceGame({ ...next, currentSeat: seat }, { type: "replaceFlower", seat });
    } else {
      return { ...next, phase: "goldReveal", currentSeat: next.dealer };
    }
  }
  return log(next, "系统：开局补花超过保护步数，已暂停。");
}

export function advanceSystemUntilDecision(state: GameState): GameState {
  let next = state;
  for (let guard = 0; guard < 80; guard += 1) {
    const advanced = advanceMandatory(next);
    if (advanced === next) return next;
    next = advanced;
  }
  return log(next, "系统：自动流程超过保护步数，已暂停。");
}

export function chooseRobotAction(state: GameState, seat: Seat): GameAction | undefined {
  const legalActions = getLegalActions(state).filter((action) => "seat" in action && action.seat === seat);
  const youJin = legalActions.find((action) => action.type === "youJin");
  if (youJin?.type === "youJin") return { type: "youJin", seat, tileId: youJin.tileIds[0], level: youJin.level };

  const hu = legalActions.find((action) => action.type === "hu");
  if (hu) return { type: "hu", seat };

  const openKong = legalActions.find((action) => action.type === "openKong");
  if (openKong && shouldClaimPengOrOpenKong(state, seat)) return { type: "openKong", seat };

  const concealedKong = legalActions.find((action) => action.type === "concealedKong");
  if (concealedKong?.type === "concealedKong") return { type: "concealedKong", seat, tileIds: concealedKong.tileIds };

  const addedKong = legalActions.find((action) => action.type === "addedKong");
  if (addedKong?.type === "addedKong") return { type: "addedKong", seat, tileId: addedKong.tileId, meldId: addedKong.meldId };

  const peng = legalActions.find((action) => action.type === "peng");
  if (peng && shouldClaimPengOrOpenKong(state, seat)) return { type: "peng", seat };

  const draw = legalActions.find((action) => action.type === "draw");
  if (draw) return { type: "draw", seat };

  const discard = legalActions.find((action) => action.type === "discard");
  if (discard?.type === "discard") {
    const tileId = chooseDiscardTileId(state, seat);
    if (tileId) return { type: "discard", seat, tileId };
  }

  const pass = legalActions.find((action) => action.type === "pass");
  if (pass) return { type: "pass", seat };

  return undefined;
}

function shouldClaimPengOrOpenKong(state: GameState, seat: Seat): boolean {
  const discarded = state.lastDiscard?.tile;
  if (!discarded) return true;
  if (state.goldTile && sameTileType(discarded, state.goldTile)) return false;
  if (discarded.suit === "wind" || discarded.suit === "dragon") return true;
  if (!isNumberedTile(discarded)) return true;

  const rank = discarded.rank ?? 0;
  if (rank === 1 || rank === 9) return true;

  const concealed = concealedTiles(state.players[seat]);
  const hasLeftRun = hasNumberedTile(concealed, discarded.suit, rank - 2) && hasNumberedTile(concealed, discarded.suit, rank - 1);
  const hasMiddleRun = hasNumberedTile(concealed, discarded.suit, rank - 1) && hasNumberedTile(concealed, discarded.suit, rank + 1);
  const hasRightRun = hasNumberedTile(concealed, discarded.suit, rank + 1) && hasNumberedTile(concealed, discarded.suit, rank + 2);

  return !(hasLeftRun || hasMiddleRun || hasRightRun);
}

export function stepHosted(state: GameState): GameState {
  const systemAdvanced = advanceSystemUntilDecision(state);
  if (systemAdvanced.phase === "roundEnded") return systemAdvanced;
  const player = systemAdvanced.players[systemAdvanced.currentSeat];
  if (!player.hosted) return systemAdvanced;

  const action = chooseRobotAction(systemAdvanced, player.seat);
  if (!action) return log(systemAdvanced, `${seatLabelForLog(player.seat)}托管：当前无可执行动作。`);
  return advanceSystemUntilDecision(reduceGame(systemAdvanced, action));
}

export function completeRoundByHostedRobots(state: GameState, maxSteps = 600): GameState {
  const originalHosted = hostedMapFromState(state);
  const allHosted = Object.fromEntries(SEAT_ORDER.map((seat) => [seat, true])) as Record<Seat, boolean>;
  let next = advanceSystemUntilDecision(setHostedMap(state, allHosted));

  if (next.phase === "roundEnded") return setHostedMap(next, originalHosted);

  next = log(next, "系统：本局进入快速托管，自动推进至结算。");
  for (let guard = 0; guard < maxSteps && next.phase !== "roundEnded"; guard += 1) {
    next = stepHosted(next);
  }

  if (next.phase !== "roundEnded") {
    next = log(next, "系统：完成本局超过保护步数，已暂停。");
  }

  return setHostedMap(next, originalHosted);
}

export function hostedMapFromState(state: GameState): Record<Seat, boolean> {
  return {
    east: state.players.east.hosted,
    south: state.players.south.hosted,
    west: state.players.west.hosted,
    north: state.players.north.hosted,
  };
}

function scoreMapFromState(state: GameState): Record<Seat, number> {
  return {
    east: state.players.east.score,
    south: state.players.south.score,
    west: state.players.west.score,
    north: state.players.north.score,
  };
}

function startNextRound(state: GameState): GameState {
  const ready = createNextReadyRound(state);
  const next = dealTiles({ ...ready, logs: ready.logs.slice(1) });
  return log(next, ready.logs[0]?.text ?? `系统：第 ${next.round} 局开始，${seatLabelForLog(next.dealer)}坐庄。`);
}

function applyScoreDeltas(state: GameState, deltas: ScoreDelta[]): GameState {
  return deltas.reduce(
    (next, delta) => updatePlayer(next, delta.seat, (player) => ({ ...player, score: player.score + delta.delta })),
    state,
  );
}

function logScoreDeltas(state: GameState, deltas: ScoreDelta[]): GameState {
  if (deltas.every((delta) => delta.delta === 0)) return state;
  const summary = deltas
    .map((delta) => {
      const signedDelta = delta.delta > 0 ? `+${delta.delta}` : `${delta.delta}`;
      return `${seatLabelForLog(delta.seat)} ${signedDelta}（${delta.reason}）`;
    })
    .join("，");
  return log(state, `系统：计分 ${summary}。`);
}

function settleWin(state: GameState, winner: Seat, winType: WinType, discarder?: Seat, winPattern?: WinPattern): GameState {
  const dealerContinues = winner === state.dealer;
  const nextDealer = winner;
  const basePoints = getLongyanWinBasePoints(winType);
  const scoreDeltas = buildWinDeltas({ winner, dealer: state.dealer, winType, discarder });
  const patternPrefix = winPatternLabel(winPattern);
  const summary =
    winType === "selfDraw"
      ? `${seatLabelForLog(winner)}${patternPrefix}自摸，${dealerContinues ? "庄家连庄" : `${seatLabelForLog(nextDealer)}下局坐庄`}。`
      : winType === "youJin" || winType === "doubleYou" || winType === "tripleYou"
        ? `${seatLabelForLog(winner)}${winTypeLabel(winType)}，${dealerContinues ? "庄家连庄" : `${seatLabelForLog(nextDealer)}下局坐庄`}。`
      : winType === "threeGold"
        ? `${seatLabelForLog(winner)}三金倒，${dealerContinues ? "庄家连庄" : `${seatLabelForLog(nextDealer)}下局坐庄`}。`
      : winType === "qiangJin"
        ? `${seatLabelForLog(winner)}抢金，${dealerContinues ? "庄家连庄" : `${seatLabelForLog(nextDealer)}下局坐庄`}。`
      : winType === "robKong"
        ? `${seatLabelForLog(winner)}${patternPrefix}抢杠胡 ${discarder ? seatLabelForLog(discarder) : ""} 补杠，${
            dealerContinues ? "庄家连庄" : `${seatLabelForLog(nextDealer)}下局坐庄`
          }。`
      : `${seatLabelForLog(winner)}${patternPrefix}胡 ${discarder ? seatLabelForLog(discarder) : ""} 点炮，${
          dealerContinues ? "庄家连庄" : `${seatLabelForLog(nextDealer)}下局坐庄`
        }。`;
  const settlement: RoundSettlement = {
    type: "win",
    winner,
    winType,
    winPattern,
    discarder,
    basePoints,
    scoreDeltas,
    nextDealer,
    dealerContinues,
    summary,
  };

  return log(
    {
      ...applyScoreDeltas(state, scoreDeltas),
      phase: "roundEnded",
      currentSeat: winner,
      pendingResponses: [],
      pendingSpecialWins: [],
      youJin: undefined,
      lastDiscard: undefined,
      pendingAddedKong: undefined,
      winner,
      winType,
      settlement,
    },
    `系统：${summary}`,
  );
}

function settleDraw(state: GameState): GameState {
  const scoreDeltas = SEAT_ORDER.map((seat) => ({ seat, delta: 0, reason: "流局" }));
  const settlement: RoundSettlement = {
    type: "draw",
    basePoints: 0,
    scoreDeltas,
    nextDealer: state.dealer,
    dealerContinues: true,
    summary: "牌墙为空，本局流局，庄家连庄。",
  };

  return log(
    {
      ...state,
      phase: "roundEnded",
      currentSeat: state.dealer,
      pendingResponses: [],
      pendingSpecialWins: [],
      youJin: undefined,
      lastDiscard: undefined,
      settlement,
    },
    `系统：${settlement.summary}`,
  );
}

function isYouJinWinType(winType: WinType): boolean {
  return winType === "youJin" || winType === "doubleYou" || winType === "tripleYou";
}

function winTypeLabel(winType: WinType): string {
  if (winType === "youJin") return "单游";
  if (winType === "doubleYou") return "双游";
  if (winType === "tripleYou") return "三游";
  return "胡牌";
}

function winPatternLabel(winPattern?: WinPattern): string {
  if (winPattern === "sevenPairs") return "七对";
  return "";
}

function winTypeFromYouJinLevel(level: YouJinLevel): Extract<WinType, "youJin" | "doubleYou" | "tripleYou"> {
  if (level === 3) return "tripleYou";
  if (level === 2) return "doubleYou";
  return "youJin";
}

function youJinActionLabel(level: YouJinLevel): string {
  if (level === 3) return "三游";
  if (level === 2) return "双游";
  return "游金";
}

function applyKongScore(state: GameState, konger: Seat, kongType: "openKong" | "concealedKong"): GameState {
  const deltas = buildKongDeltas(konger, state.dealer, kongType);
  return logScoreDeltas(applyScoreDeltas(state, deltas), deltas);
}

function applyNewFlowerKongScores(state: GameState, seat: Seat): GameState {
  let next = state;
  const player = next.players[seat];
  const completedSets = completedFlowerKongSets(player.flowers);
  const alreadyScored = new Set(player.flowerKongSets);
  const newSets = completedSets.filter((set) => !alreadyScored.has(set));

  for (const set of newSets) {
    const deltas = buildFlowerKongDeltas(seat, next.dealer, set);
    next = logScoreDeltas(applyScoreDeltas(next, deltas), deltas);
    next = updatePlayer(next, seat, (current) => ({ ...current, flowerKongSets: [...current.flowerKongSets, set] }));
    next = log(next, `${seatLabelForLog(seat)}：花杠 ${flowerKongLabel(set)}。`);
  }

  return next;
}

function buildKongDeltas(konger: Seat, dealer: Seat, kongType: "openKong" | "concealedKong"): ScoreDelta[] {
  const multiplier = kongType === "concealedKong" ? 2 : 1;
  const label = kongType === "concealedKong" ? "暗杠" : "明杠";
  let income = 0;

  const deltas = SEAT_ORDER.map((seat) => {
    if (seat === konger) return { seat, delta: 0, reason: `${label}收入` };
    const payment = (konger === dealer || seat === dealer ? 2 : 1) * multiplier;
    income += payment;
    return { seat, delta: -payment, reason: `${label}支付` };
  });

  return deltas.map((delta) => (delta.seat === konger ? { ...delta, delta: income } : delta));
}

function buildFlowerKongDeltas(konger: Seat, dealer: Seat, set: FlowerKongSet): ScoreDelta[] {
  const payment = konger === dealer ? 2 : 1;
  const label = `${flowerKongLabel(set)}花杠`;
  let income = 0;

  const deltas = SEAT_ORDER.map((seat) => {
    if (seat === konger) return { seat, delta: 0, reason: `${label}收入` };
    income += payment;
    return { seat, delta: -payment, reason: `${label}支付` };
  });

  return deltas.map((delta) => (delta.seat === konger ? { ...delta, delta: income } : delta));
}

function chooseDiscardTileId(state: GameState, seat: Seat): string | undefined {
  const player = state.players[seat];
  const candidates = [...player.hand, ...(player.drawnTile ? [player.drawnTile] : [])].filter((tile) => !isFlower(tile));
  if (candidates.length === 0) return undefined;

  const counts = new Map<string, number>();
  for (const tile of candidates) {
    const key = tileTypeKey(tile);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const visibleCounts = collectPublicTileCounts(state);
  const scored = candidates.map((tile) => {
    return { tile, score: scoreTileKeepValue(tile, candidates, counts, state.goldTile, visibleCounts.get(tileTypeKey(tile)) ?? 0) };
  });

  scored.sort((a, b) => a.score - b.score || a.tile.id.localeCompare(b.tile.id));
  return scored[0]?.tile.id;
}

function collectPublicTileCounts(state: GameState): Map<string, number> {
  const counts = new Map<string, number>();
  const addTile = (tile?: Tile) => {
    if (!tile || isFlower(tile)) return;
    const key = tileTypeKey(tile);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  };

  addTile(state.goldIndicator);
  if (state.lastDiscard) addTile(state.lastDiscard.tile);

  for (const player of SEAT_ORDER.map((seat) => state.players[seat])) {
    for (const tile of player.discards) addTile(tile);
    for (const meld of player.melds) {
      if (meld.type === "concealedKong") continue;
      for (const tile of meld.tiles) addTile(tile);
    }
  }

  return counts;
}

function tileTypeKey(tile: Tile): string {
  return `${tile.suit}-${tile.rank ?? ""}-${tile.honor ?? ""}-${tile.flower ?? ""}`;
}

function scoreTileKeepValue(tile: Tile, candidates: Tile[], counts: Map<string, number>, goldTile?: Tile, publicVisibleCount = 0): number {
  let score = 0;
  const sameCount = counts.get(tileTypeKey(tile)) ?? 1;

  if (goldTile && sameTileType(tile, goldTile)) score += 1000;
  if (isWhiteReplacementForGold(tile, goldTile)) score += 90;
  if (sameCount >= 4) score += 132;
  else if (sameCount === 3) score += 96;
  else if (sameCount === 2) score += 54;

  if (isNumberedTile(tile)) {
    const rank = tile.rank ?? 0;
    const hasLeft = hasNumberedTile(candidates, tile.suit, rank - 1);
    const hasRight = hasNumberedTile(candidates, tile.suit, rank + 1);
    const hasGapLeft = hasNumberedTile(candidates, tile.suit, rank - 2);
    const hasGapRight = hasNumberedTile(candidates, tile.suit, rank + 2);

    if (hasLeft && hasRight) score += 74;
    if (hasLeft) score += 30;
    if (hasRight) score += 30;
    if (hasGapLeft) score += 14;
    if (hasGapRight) score += 14;
    if ((rank === 1 && hasRight) || (rank === 9 && hasLeft)) score += 8;
    if (!hasLeft && !hasRight && !hasGapLeft && !hasGapRight && (rank === 1 || rank === 9)) score -= 4;
  } else if (tile.suit === "wind" || tile.suit === "dragon") {
    score += sameCount > 1 ? 12 : 1;
  }

  score -= publicVisibleCount * 11;
  if (publicVisibleCount >= 3) score -= 8;

  return score;
}

function isNumberedTile(tile: Tile): boolean {
  return tile.suit === "wan" || tile.suit === "tong" || tile.suit === "tiao";
}

function hasNumberedTile(tiles: Tile[], suit: Tile["suit"], rank: number): boolean {
  return rank >= 1 && rank <= 9 && tiles.some((tile) => tile.suit === suit && tile.rank === rank);
}

function concealedTiles(player: PlayerState, extraTile?: Tile): Tile[] {
  return [...player.hand, ...(player.drawnTile ? [player.drawnTile] : []), ...(extraTile ? [extraTile] : [])].filter((tile) => !isFlower(tile));
}

function findConcealedKongOptions(player: PlayerState, goldTile?: Tile): { tiles: Tile[] }[] {
  const groups = new Map<string, Tile[]>();
  for (const tile of concealedTiles(player)) {
    if (goldTile && sameTileType(tile, goldTile)) continue;
    const key = tileTypeKey(tile);
    groups.set(key, [...(groups.get(key) ?? []), tile]);
  }

  return [...groups.values()].filter((tiles) => tiles.length >= 4).map((tiles) => ({ tiles: tiles.slice(0, 4) }));
}

function findAddedKongOptions(player: PlayerState, goldTile?: Tile): { meld: Meld; tile: Tile }[] {
  const concealed = concealedTiles(player);
  return player.melds
    .filter((meld) => meld.type === "peng" && !meld.addedKongForbidden)
    .flatMap((meld) => {
      const baseTile = meld.tiles[0];
      const tile = concealed.find((candidate) => sameTileType(candidate, baseTile) && !(goldTile && sameTileType(candidate, goldTile)));
      return tile ? [{ meld, tile }] : [];
    });
}

function findYouJinOptions(state: GameState, seat: Seat): { level: YouJinLevel; tiles: Tile[] }[] {
  const player = state.players[seat];
  const activeYouJin = state.youJin?.seat === seat ? state.youJin : undefined;
  if (!state.goldTile) return [];

  if (activeYouJin) {
    if (activeYouJin.level >= 3 || !player.drawnTile || !sameTileType(player.drawnTile, state.goldTile)) return [];
    return [{ level: (activeYouJin.level + 1) as YouJinLevel, tiles: [player.drawnTile] }];
  }

  const concealed = concealedTiles(player);
  if (!canWin(concealed, player.melds, state.goldTile)) return [];

  const tiles = concealed.filter((tile) => canWinWithGoldPair(concealed, player.melds, state.goldTile, tile));
  return tiles.length > 0 ? [{ level: 1, tiles }] : [];
}

function canClaimYouJinHu(state: GameState, seat: Seat): boolean {
  return state.youJin?.seat === seat && (state.phase === "dealerDiscard" || state.phase === "discard");
}

function isRestrictedByOtherYouJin(state: GameState, seat: Seat): boolean {
  return Boolean(state.youJin && state.youJin.level >= 2 && state.youJin.seat !== seat);
}

function blocksOtherSelfHuByYouJin(state: GameState, seat: Seat): boolean {
  if (!isRestrictedByOtherYouJin(state, seat)) return false;
  if (state.lastDraw?.seat !== seat || state.lastDraw.source !== "kongReplacement") return true;
  if (state.youJin?.level === 3) return state.lastDraw.kongType !== "concealedKong";
  return false;
}

function blocksOtherPengByYouJin(state: GameState, seat: Seat): boolean {
  return isRestrictedByOtherYouJin(state, seat);
}

function blocksOtherOpenKongByYouJin(state: GameState, seat: Seat): boolean {
  return Boolean(state.youJin && state.youJin.level >= 3 && state.youJin.seat !== seat);
}

function blocksOtherAddedKongByYouJin(state: GameState, seat: Seat): boolean {
  return blocksOtherOpenKongByYouJin(state, seat);
}

function removeTilesFromConcealed(player: PlayerState, tileIds: string[]): [PlayerState, Tile[]] {
  const remainingIds = new Set(tileIds);
  const removed: Tile[] = [];
  let hand = player.hand;
  let drawnTile = player.drawnTile;

  if (drawnTile && remainingIds.has(drawnTile.id)) {
    removed.push(drawnTile);
    remainingIds.delete(drawnTile.id);
    drawnTile = undefined;
  }

  for (const tileId of [...remainingIds]) {
    const [nextHand, tile] = removeTile(hand, tileId);
    hand = nextHand;
    if (tile) {
      removed.push(tile);
      remainingIds.delete(tileId);
    }
  }

  return [normalizeHand({ ...player, hand, drawnTile }), removed];
}

function responseActionToLegalAction(action: ResponseActionType, seat: Seat): LegalAction {
  if (action === "hu") return { type: "hu", seat, label: "胡" };
  if (action === "openKong") return { type: "openKong", seat, label: "公杠" };
  return { type: "peng", seat, label: "碰" };
}

function collectDiscardResponses(state: GameState, fromSeat: Seat, discarded: Tile): PendingResponse[] {
  const kongResponses: PendingResponse[] = [];
  const pengResponses: PendingResponse[] = [];
  let seat = nextSeat(fromSeat);
  for (let offset = 0; offset < 3; offset += 1) {
    const player = state.players[seat];
    const actions: ResponseActionType[] = [];

    if (!isFlower(discarded) && !sameTileType(discarded, state.goldTile)) {
      const matchingCount = player.hand.filter((tile) => sameTileType(tile, discarded)).length;
      if (!blocksOtherOpenKongByYouJin(state, seat) && matchingCount >= 3) actions.push("openKong");
      if (!blocksOtherPengByYouJin(state, seat) && matchingCount >= 2) actions.push("peng");
    }

    if (actions.includes("openKong")) {
      kongResponses.push({ seat, actions });
    } else if (actions.includes("peng")) {
      pengResponses.push({ seat, actions });
    }
    seat = nextSeat(seat);
  }
  return [...kongResponses, ...pengResponses];
}

function collectRobKongResponses(state: GameState, fromSeat: Seat, addedTile: Tile): PendingResponse[] {
  void state;
  void fromSeat;
  void addedTile;
  return [];
}

function commitLastDiscard(state: GameState): GameState {
  if (!state.lastDiscard) return state;
  const { tile, fromSeat } = state.lastDiscard;
  return {
    ...updatePlayer(state, fromSeat, (player) => ({ ...player, discards: [...player.discards, tile] })),
    lastDiscard: undefined,
    pendingResponses: [],
    currentSeat: nextSeat(fromSeat),
    phase: "draw",
  };
}

function passResponse(state: GameState, seat: Seat): GameState {
  const specialWin = state.pendingSpecialWins?.[0];
  if (state.phase === "discardResponse" && specialWin) {
    if (specialWin.seat !== seat) return log(state, `${seatLabelForLog(seat)}：过牌失败，当前不在响应窗口。`);
    const remainingSpecialWins = state.pendingSpecialWins?.slice(1) ?? [];
    const passed = log({ ...state, pendingSpecialWins: remainingSpecialWins }, `${seatLabelForLog(seat)}：过。`);
    if (remainingSpecialWins.length > 0) {
      return { ...passed, currentSeat: remainingSpecialWins[0].seat };
    }
    return {
      ...passed,
      phase: "dealerDiscard",
      currentSeat: passed.dealer,
      pendingResponses: [],
      pendingSpecialWins: [],
    };
  }

  if (state.phase !== "discardResponse" || state.pendingResponses[0]?.seat !== seat) {
    return log(state, `${seatLabelForLog(seat)}：过牌失败，当前不在响应窗口。`);
  }

  const remainingResponses = state.pendingResponses.slice(1);
  const passed = log({ ...state, pendingResponses: remainingResponses }, `${seatLabelForLog(seat)}：过。`);
  if (remainingResponses.length > 0) {
    return { ...passed, currentSeat: remainingResponses[0].seat };
  }
  if (passed.pendingAddedKong) {
    return finalizeAddedKong(passed, passed.pendingAddedKong.seat, passed.pendingAddedKong.meldId, passed.pendingAddedKong.tile.id, "补杠成功");
  }
  return commitLastDiscard(passed);
}

function currentResponseAllows(state: GameState, seat: Seat, action: ResponseActionType): boolean {
  const response = state.pendingResponses[0];
  return state.phase === "discardResponse" && response?.seat === seat && response.actions.includes(action);
}

function claimHu(state: GameState, seat: Seat): GameState {
  const specialWin = state.pendingSpecialWins?.[0];
  if (state.phase === "discardResponse" && specialWin) {
    if (specialWin.seat !== seat) return log(state, `${seatLabelForLog(seat)}：胡牌失败，当前不在响应窗口。`);
    return log(state, `${seatLabelForLog(seat)}：胡牌失败，半自磨规则下不能开局抢金胡。`);
  }
  if (state.phase === "discardResponse" && !currentResponseAllows(state, seat, "hu")) {
    return log(state, `${seatLabelForLog(seat)}：胡牌失败，当前不在胡牌响应窗口。`);
  }
  if (state.phase === "discardResponse") {
    return log(state, `${seatLabelForLog(seat)}：胡牌失败，半自磨规则下不能胡别人打出的牌或抢杠胡。`);
  }
  if (state.phase !== "dealerDiscard" && state.phase !== "discard") {
    return log(state, `${seatLabelForLog(seat)}：胡牌失败，当前不能胡牌。`);
  }

  const player = state.players[seat];
  const youJinWin = state.youJin?.seat === seat ? state.youJin : undefined;
  const selfHuBlocked = blocksOtherSelfHuByYouJin(state, seat);
  const winAnalysis = analyzeWin(concealedTiles(player), player.melds, state.goldTile);
  const standardWin = winAnalysis.canWin;
  if (selfHuBlocked && !youJinWin) {
    return log(state, `${seatLabelForLog(seat)}：胡牌失败，双游/三游限制下不能普通自摸。`);
  }
  if (!standardWin && !youJinWin) {
    return log(state, `${seatLabelForLog(seat)}：胡牌失败，牌型不成立。`);
  }

  const winType: WinType = youJinWin ? winTypeFromYouJinLevel(youJinWin.level) : "selfDraw";
  const winPattern = standardWin && winType === "selfDraw" ? winAnalysis.pattern : undefined;
  return log(settleWin(state, seat, winType, undefined, winPattern), `${seatLabelForLog(seat)}：胡牌。`);
}

function claimPeng(state: GameState, seat: Seat): GameState {
  const discard = state.lastDiscard;
  if (state.phase !== "discardResponse" || !discard) return state;
  if (!currentResponseAllows(state, seat, "peng")) return log(state, `${seatLabelForLog(seat)}：碰牌失败，当前不在碰牌响应窗口。`);
  if (blocksOtherPengByYouJin(state, seat)) return log(state, `${seatLabelForLog(seat)}：碰牌失败，双游/三游限制下不能碰。`);

  const player = state.players[seat];
  const matchingTiles = player.hand.filter((tile) => sameTileType(tile, discard.tile));
  if (matchingTiles.length < 2) return log(state, `${seatLabelForLog(seat)}：碰牌失败。`);
  const hadOpenKongChoice = matchingTiles.length >= 3;

  const claimed = matchingTiles.slice(0, 2);
  let hand = player.hand;
  for (const tile of claimed) [hand] = removeTile(hand, tile.id);

  const meld = {
    id: `peng-${discard.tile.id}-${state.step}`,
    type: "peng" as const,
    tiles: [...claimed, discard.tile],
    fromSeat: discard.fromSeat,
    addedKongForbidden: hadOpenKongChoice,
  };

  const next = updatePlayer(
    {
      ...state,
      lastDiscard: undefined,
      pendingResponses: [],
      currentSeat: seat,
      phase: "discard",
    },
    seat,
    (nextPlayer) => normalizeHand({ ...nextPlayer, hand, melds: [...nextPlayer.melds, meld] }),
  );
  return log(next, `${seatLabelForLog(seat)}：碰 ${tileLabel(discard.tile)}。`);
}

function claimOpenKong(state: GameState, seat: Seat): GameState {
  const discard = state.lastDiscard;
  if (state.phase !== "discardResponse" || !discard) return state;
  if (!currentResponseAllows(state, seat, "openKong")) return log(state, `${seatLabelForLog(seat)}：公杠失败，当前不在公杠响应窗口。`);
  if (blocksOtherOpenKongByYouJin(state, seat)) return log(state, `${seatLabelForLog(seat)}：公杠失败，三游限制下只能暗杠。`);

  const player = state.players[seat];
  const matchingTiles = player.hand.filter((tile) => sameTileType(tile, discard.tile));
  if (matchingTiles.length < 3) return log(state, `${seatLabelForLog(seat)}：公杠失败。`);

  const claimed = matchingTiles.slice(0, 3);
  let hand = player.hand;
  for (const tile of claimed) [hand] = removeTile(hand, tile.id);

  const meld = {
    id: `open-kong-${discard.tile.id}-${state.step}`,
    type: "openKong" as const,
    tiles: [...claimed, discard.tile],
    fromSeat: discard.fromSeat,
  };

  const next = applyKongScore(
    updatePlayer(
      {
        ...state,
        lastDiscard: undefined,
        pendingResponses: [],
        currentSeat: seat,
        phase: "draw",
        pendingDraw: pendingKongDraw(seat, "openKong"),
        lastDraw: undefined,
      },
      seat,
      (nextPlayer) => normalizeHand({ ...nextPlayer, hand, melds: [...nextPlayer.melds, meld] }),
    ),
    seat,
    "openKong",
  );
  return log(next, `${seatLabelForLog(seat)}：公杠 ${tileLabel(discard.tile)}。`);
}

function claimConcealedKong(state: GameState, seat: Seat, tileIds: string[]): GameState {
  if (state.phase !== "dealerDiscard" && state.phase !== "discard") {
    return log(state, `${seatLabelForLog(seat)}：暗杠失败，当前不能杠。`);
  }

  const player = state.players[seat];
  const [updatedPlayer, claimed] = removeTilesFromConcealed(player, tileIds);
  const nextPlayer = mergeDrawnTileIntoHand(updatedPlayer);
  const baseTile = claimed[0];
  const isValid =
    claimed.length === 4 &&
    Boolean(baseTile) &&
    claimed.every((tile) => sameTileType(tile, baseTile)) &&
    !(baseTile && state.goldTile && sameTileType(baseTile, state.goldTile));

  if (!isValid || !baseTile) return log(state, `${seatLabelForLog(seat)}：暗杠失败。`);

  const meld = {
    id: `concealed-kong-${baseTile.id}-${state.step}`,
    type: "concealedKong" as const,
    tiles: claimed,
  };

  const next = applyKongScore(
    updatePlayer(
      {
        ...state,
        currentSeat: seat,
        phase: "draw",
        pendingDraw: pendingKongDraw(seat, "concealedKong"),
        lastDraw: undefined,
      },
      seat,
      (playerState) => ({ ...nextPlayer, melds: [...playerState.melds, meld] }),
    ),
    seat,
    "concealedKong",
  );
  return log(next, `${seatLabelForLog(seat)}：暗杠 ${tileLabel(baseTile)}。`);
}

function claimAddedKong(state: GameState, seat: Seat, meldId: string, tileId: string): GameState {
  if (state.phase !== "dealerDiscard" && state.phase !== "discard") {
    return log(state, `${seatLabelForLog(seat)}：补杠失败，当前不能杠。`);
  }
  if (blocksOtherAddedKongByYouJin(state, seat)) return log(state, `${seatLabelForLog(seat)}：补杠失败，三游限制下只能暗杠。`);

  const player = state.players[seat];
  const meld = player.melds.find((candidate) => candidate.id === meldId && candidate.type === "peng");
  const addedTile = concealedTiles(player).find((tile) => tile.id === tileId);
  const baseTile = meld?.tiles[0];
  const isValid =
    Boolean(meld) &&
    !meld?.addedKongForbidden &&
    Boolean(addedTile) &&
    Boolean(baseTile) &&
    addedTile !== undefined &&
    baseTile !== undefined &&
    sameTileType(addedTile, baseTile) &&
    !(state.goldTile && sameTileType(addedTile, state.goldTile));

  if (!isValid || !meld || !addedTile) return log(state, `${seatLabelForLog(seat)}：补杠失败。`);

  const pendingResponses = collectRobKongResponses(state, seat, addedTile);
  if (pendingResponses.length > 0) {
    return log(
      {
        ...state,
        currentSeat: pendingResponses[0].seat,
        phase: "discardResponse",
        pendingResponses,
        pendingAddedKong: { seat, tile: addedTile, meldId },
        lastDiscard: undefined,
      },
      `${seatLabelForLog(seat)}：补杠 ${tileLabel(addedTile)}，等待抢杠。`,
    );
  }

  return finalizeAddedKong(state, seat, meldId, tileId, "补杠");
}

function claimYouJin(state: GameState, seat: Seat, tileId: string, level: YouJinLevel): GameState {
  if (state.phase !== "dealerDiscard" && state.phase !== "discard") {
    return log(state, `${seatLabelForLog(seat)}：${youJinActionLabel(level)}失败，当前不能游金。`);
  }

  const option = findYouJinOptions(state, seat).find((candidate) => candidate.level === level && candidate.tiles.some((tile) => tile.id === tileId));
  if (!option) return log(state, `${seatLabelForLog(seat)}：${youJinActionLabel(level)}失败。`);

  const player = state.players[seat];
  const [updatedPlayer, removed] = removeTilesFromConcealed(player, [tileId]);
  const nextPlayer = mergeDrawnTileIntoHand(updatedPlayer);
  const declaredTile = removed[0];
  if (!declaredTile) return log(state, `${seatLabelForLog(seat)}：${youJinActionLabel(level)}失败，未找到牌。`);

  const next = updatePlayer(
    {
      ...state,
      currentSeat: nextSeat(seat),
      phase: "draw",
      pendingResponses: [],
      pendingSpecialWins: [],
      pendingAddedKong: undefined,
      lastDiscard: undefined,
      pendingDraw: undefined,
      lastDraw: undefined,
      youJin: { seat, level },
    },
    seat,
    () => normalizeHand({ ...nextPlayer, discards: [...nextPlayer.discards, declaredTile] }),
  );

  return log(next, `${seatLabelForLog(seat)}：${youJinActionLabel(level)}，打出 ${tileLabel(declaredTile)}。`);
}

function finalizeAddedKong(state: GameState, seat: Seat, meldId: string, tileId: string, logAction: string): GameState {
  const player = state.players[seat];
  const meld = player.melds.find((candidate) => candidate.id === meldId && candidate.type === "peng");
  const addedTile = concealedTiles(player).find((tile) => tile.id === tileId);
  const baseTile = meld?.tiles[0];
  if (!meld || meld.addedKongForbidden || !addedTile || !baseTile || !sameTileType(addedTile, baseTile)) {
    return log(state, `${seatLabelForLog(seat)}：补杠失败。`);
  }

  const [updatedPlayer] = removeTilesFromConcealed(player, [addedTile.id]);
  const nextPlayer = mergeDrawnTileIntoHand(updatedPlayer);
  const nextMelds = nextPlayer.melds.map((candidate) =>
    candidate.id === meld.id
      ? {
          ...candidate,
          type: "openKong" as const,
          tiles: [...candidate.tiles, addedTile],
        }
      : candidate,
  );

  const next = applyKongScore(
    updatePlayer(
      {
        ...state,
        currentSeat: seat,
        phase: "draw",
        pendingResponses: [],
        pendingAddedKong: undefined,
        pendingDraw: pendingKongDraw(seat, "addedKong"),
        lastDraw: undefined,
      },
      seat,
      (playerState) => normalizeHand({ ...playerState, hand: nextPlayer.hand, drawnTile: nextPlayer.drawnTile, melds: nextMelds }),
    ),
    seat,
    "openKong",
  );
  return log(next, `${seatLabelForLog(seat)}：${logAction} ${tileLabel(addedTile)}。`);
}
