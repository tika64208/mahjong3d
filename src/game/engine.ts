import type { GameAction, GameLogEntry, GameState, LegalAction, Meld, PendingResponse, PlayerState, ResponseActionType, Seat, Tile } from "./types";
import { createLongyanDeck, isFlower, nextSeat, sameTileType, SEAT_ORDER, sortTiles, tileLabel } from "./tiles";
import { canWin } from "./win";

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

function createPlayers(hosted: Record<Seat, boolean>): Record<Seat, PlayerState> {
  return {
    east: createPlayer("east", hosted.east),
    south: createPlayer("south", hosted.south),
    west: createPlayer("west", hosted.west),
    north: createPlayer("north", hosted.north),
  };
}

function createPlayer(seat: Seat, hosted: boolean): PlayerState {
  return {
    seat,
    name: PLAYER_NAMES[seat],
    score: STARTING_SCORES[seat],
    hosted,
    hand: [],
    flowers: [],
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
  const [tile, ...wall] = state.wall;
  return [{ ...state, wall }, tile];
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

function seatHasFlower(player: PlayerState): boolean {
  return player.hand.some(isFlower) || Boolean(player.drawnTile && isFlower(player.drawnTile));
}

function nextSeatWithFlower(state: GameState): Seat | undefined {
  return SEAT_ORDER.find((seat) => seatHasFlower(state.players[seat]));
}

function createInitialState(hosted: Record<Seat, boolean>, seed = 20260715): GameState {
  return createInitialStateFromWall(hosted, shuffle(createLongyanDeck(), seed));
}

function createInitialStateFromWall(hosted: Record<Seat, boolean>, wall: Tile[]): GameState {
  return {
    round: 1,
    dealer: "east",
    currentSeat: "east",
    phase: "setup",
    wall,
    reservedTiles: [],
    pendingResponses: [],
    players: createPlayers(hosted),
    logs: [],
    step: 0,
  };
}

function dealTiles(state: GameState): GameState {
  let next = state;
  for (let drawIndex = 0; drawIndex < 13; drawIndex += 1) {
    for (const seat of SEAT_ORDER) {
      const [drawnState, tile] = drawFromWall(next);
      next = drawnState;
      if (tile) {
        next = updatePlayer(next, seat, (player) => normalizeHand({ ...player, hand: [...player.hand, tile] }));
      }
    }
  }

  const [drawnState, dealerTile] = drawFromWall(next);
  next = drawnState;
  if (dealerTile) {
    next = updatePlayer(next, next.dealer, (player) => normalizeHand({ ...player, drawnTile: dealerTile }));
  }

  next = { ...next, phase: "openingFlowerReplacement", currentSeat: next.dealer };
  return log(next, "系统：洗牌发牌完成，庄家 14 张，闲家 13 张。");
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

  return log(next, `${seatLabelForLog(seat)}：补花 ${tileLabel(flower)}。`);
}

function revealGold(state: GameState): GameState {
  let next = state;
  let indicator: Tile | undefined;

  while (!indicator && next.wall.length > 0) {
    const [drawnState, tile] = drawFromWall(next);
    next = drawnState;
    if (!tile) break;
    if (isFlower(tile)) {
      next = updatePlayer(next, next.dealer, (player) => ({ ...player, flowers: [...player.flowers, tile] }));
      next = log(next, `系统：翻到花牌 ${tileLabel(tile)}，归庄家后重新翻金。`);
    } else {
      indicator = tile;
    }
  }

  const currentSeat = next.dealer;
  const phase = "dealerDiscard";
  next = { ...next, goldIndicator: indicator, goldTile: indicator, phase, currentSeat };
  return log(next, indicator ? `系统：翻金为 ${tileLabel(indicator)}。` : "系统：牌墙为空，无法翻金。");
}

function drawTileForSeat(state: GameState, seat: Seat): GameState {
  const [drawnState, tile] = drawFromWall(state);
  let next = drawnState;
  if (!tile) {
    return log({ ...next, phase: "roundEnded" }, "系统：牌墙为空，本局流局。");
  }

  next = updatePlayer(next, seat, (player) => ({ ...player, drawnTile: tile }));
  next = {
    ...next,
    currentSeat: seat,
    phase: isFlower(tile) ? "flowerReplacement" : "discard",
  };
  return log(next, `${seatLabelForLog(seat)}：摸牌${isFlower(tile) ? ` ${tileLabel(tile)}` : ""}。`);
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
    if (tile) nextPlayer = normalizeHand({ ...player, hand });
  }

  if (!discarded) return log(state, `${seatLabelForLog(seat)}：出牌失败，未找到牌。`);

  const responseState = {
    ...state,
    players: { ...state.players, [seat]: nextPlayer },
    lastDiscard: { tile: discarded, fromSeat: seat },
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

export function createGame(hosted: Record<Seat, boolean>, seed?: number): GameState {
  return dealTiles(createInitialState(hosted, seed));
}

export function createGameFromWall(hosted: Record<Seat, boolean>, wall: Tile[]): GameState {
  return dealTiles(createInitialStateFromWall(hosted, wall));
}

export function setHosted(state: GameState, seat: Seat, hosted: boolean): GameState {
  return updatePlayer(state, seat, (player) => ({ ...player, hosted }));
}

export function getLegalActions(state: GameState): LegalAction[] {
  const seat = state.currentSeat;
  const player = state.players[seat];

  if (state.phase === "openingFlowerReplacement" || state.phase === "flowerReplacement") {
    if (seatHasFlower(player)) return [{ type: "replaceFlower", seat, label: "补花" }];
    return [];
  }

  if (state.phase === "goldReveal") return [{ type: "revealGold", label: "翻金" }];
  if (state.phase === "draw") return [{ type: "draw", seat, label: "摸牌" }];

  if (state.phase === "discardResponse") {
    const response = state.pendingResponses[0];
    if (!response || response.seat !== seat) return [];
    return [
      ...response.actions.map((action) => responseActionToLegalAction(action, seat)),
      { type: "pass" as const, seat, label: "过" },
    ];
  }

  if (state.phase === "dealerDiscard" || state.phase === "discard") {
    const tileIds = [...player.hand, ...(player.drawnTile ? [player.drawnTile] : [])].filter((tile) => !isFlower(tile)).map((tile) => tile.id);
    const actions: LegalAction[] = [];
    if (canWin(concealedTiles(player), player.melds, state.goldTile)) actions.push({ type: "hu", seat, label: "胡" });
    for (const option of findConcealedKongOptions(player, state.goldTile)) {
      actions.push({ type: "concealedKong", seat, label: "暗杠", tileIds: option.tiles.map((tile) => tile.id) });
    }
    for (const option of findAddedKongOptions(player, state.goldTile)) {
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
  if (action.type === "pass") return passResponse(nextStep, action.seat);
  if (action.type === "startRound") return createGame(hostedMapFromState(state), state.step + 20260715);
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
  const hu = legalActions.find((action) => action.type === "hu");
  if (hu) return { type: "hu", seat };

  const openKong = legalActions.find((action) => action.type === "openKong");
  if (openKong) return { type: "openKong", seat };

  const concealedKong = legalActions.find((action) => action.type === "concealedKong");
  if (concealedKong?.type === "concealedKong") return { type: "concealedKong", seat, tileIds: concealedKong.tileIds };

  const addedKong = legalActions.find((action) => action.type === "addedKong");
  if (addedKong?.type === "addedKong") return { type: "addedKong", seat, tileId: addedKong.tileId, meldId: addedKong.meldId };

  const peng = legalActions.find((action) => action.type === "peng");
  if (peng) return { type: "peng", seat };

  const draw = legalActions.find((action) => action.type === "draw");
  if (draw) return { type: "draw", seat };

  const discard = legalActions.find((action) => action.type === "discard");
  if (discard?.type === "discard") {
    const tileId = chooseDiscardTileId(state.players[seat], state.goldTile);
    if (tileId) return { type: "discard", seat, tileId };
  }

  const pass = legalActions.find((action) => action.type === "pass");
  if (pass) return { type: "pass", seat };

  return undefined;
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

export function hostedMapFromState(state: GameState): Record<Seat, boolean> {
  return {
    east: state.players.east.hosted,
    south: state.players.south.hosted,
    west: state.players.west.hosted,
    north: state.players.north.hosted,
  };
}

function chooseDiscardTileId(player: PlayerState, goldTile?: Tile): string | undefined {
  const candidates = [...player.hand, ...(player.drawnTile ? [player.drawnTile] : [])].filter((tile) => !isFlower(tile));
  if (candidates.length === 0) return undefined;

  const counts = new Map<string, number>();
  for (const tile of candidates) {
    const key = tileTypeKey(tile);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const scored = candidates.map((tile) => {
    let score = 0;
    if (goldTile && sameTileType(tile, goldTile)) score += 100;
    if (tile.suit === "wind" || tile.suit === "dragon") score += 8;
    if (tile.rank === 1 || tile.rank === 9) score += 5;
    if ((counts.get(tileTypeKey(tile)) ?? 0) > 1) score += 25;
    return { tile, score };
  });

  scored.sort((a, b) => a.score - b.score || a.tile.id.localeCompare(b.tile.id));
  return scored[0]?.tile.id;
}

function tileTypeKey(tile: Tile): string {
  return `${tile.suit}-${tile.rank ?? ""}-${tile.honor ?? ""}-${tile.flower ?? ""}`;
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
    .filter((meld) => meld.type === "peng")
    .flatMap((meld) => {
      const baseTile = meld.tiles[0];
      const tile = concealed.find((candidate) => sameTileType(candidate, baseTile) && !(goldTile && sameTileType(candidate, goldTile)));
      return tile ? [{ meld, tile }] : [];
    });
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
  const responses: PendingResponse[] = [];
  let seat = nextSeat(fromSeat);
  for (let offset = 0; offset < 3; offset += 1) {
    const player = state.players[seat];
    const actions: ResponseActionType[] = [];

    if (canWin(concealedTiles(player, discarded), player.melds, state.goldTile)) actions.push("hu");

    if (!isFlower(discarded) && !sameTileType(discarded, state.goldTile)) {
      const matchingCount = player.hand.filter((tile) => sameTileType(tile, discarded)).length;
      if (matchingCount >= 3) actions.push("openKong");
      if (matchingCount >= 2) actions.push("peng");
    }

    if (actions.length > 0) responses.push({ seat, actions });
    seat = nextSeat(seat);
  }
  return responses;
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
  if (state.phase !== "discardResponse" || state.pendingResponses[0]?.seat !== seat) {
    return log(state, `${seatLabelForLog(seat)}：过牌失败，当前不在响应窗口。`);
  }

  const remainingResponses = state.pendingResponses.slice(1);
  const passed = log({ ...state, pendingResponses: remainingResponses }, `${seatLabelForLog(seat)}：过。`);
  if (remainingResponses.length > 0) {
    return { ...passed, currentSeat: remainingResponses[0].seat };
  }
  return commitLastDiscard(passed);
}

function claimHu(state: GameState, seat: Seat): GameState {
  const player = state.players[seat];
  const winningTile = state.phase === "discardResponse" ? state.lastDiscard?.tile : undefined;
  if (!canWin(concealedTiles(player, winningTile), player.melds, state.goldTile)) {
    return log(state, `${seatLabelForLog(seat)}：胡牌失败，牌型不成立。`);
  }

  return log(
    {
      ...state,
      phase: "roundEnded",
      currentSeat: seat,
      pendingResponses: [],
      lastDiscard: undefined,
      winner: seat,
      winType: winningTile ? "discard" : "selfDraw",
    },
    `${seatLabelForLog(seat)}：胡牌。`,
  );
}

function claimPeng(state: GameState, seat: Seat): GameState {
  const discard = state.lastDiscard;
  if (state.phase !== "discardResponse" || !discard) return state;

  const player = state.players[seat];
  const matchingTiles = player.hand.filter((tile) => sameTileType(tile, discard.tile));
  if (matchingTiles.length < 2) return log(state, `${seatLabelForLog(seat)}：碰牌失败。`);

  const claimed = matchingTiles.slice(0, 2);
  let hand = player.hand;
  for (const tile of claimed) [hand] = removeTile(hand, tile.id);

  const meld = {
    id: `peng-${discard.tile.id}-${state.step}`,
    type: "peng" as const,
    tiles: [...claimed, discard.tile],
    fromSeat: discard.fromSeat,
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

  const next = updatePlayer(
    {
      ...state,
      lastDiscard: undefined,
      pendingResponses: [],
      currentSeat: seat,
      phase: "draw",
    },
    seat,
    (nextPlayer) => normalizeHand({ ...nextPlayer, hand, melds: [...nextPlayer.melds, meld] }),
  );
  return log(next, `${seatLabelForLog(seat)}：公杠 ${tileLabel(discard.tile)}。`);
}

function claimConcealedKong(state: GameState, seat: Seat, tileIds: string[]): GameState {
  if (state.phase !== "dealerDiscard" && state.phase !== "discard") {
    return log(state, `${seatLabelForLog(seat)}：暗杠失败，当前不能杠。`);
  }

  const player = state.players[seat];
  const [nextPlayer, claimed] = removeTilesFromConcealed(player, tileIds);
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

  const next = updatePlayer(
    {
      ...state,
      currentSeat: seat,
      phase: "draw",
    },
    seat,
    (playerState) => ({ ...nextPlayer, melds: [...playerState.melds, meld] }),
  );
  return log(next, `${seatLabelForLog(seat)}：暗杠 ${tileLabel(baseTile)}。`);
}

function claimAddedKong(state: GameState, seat: Seat, meldId: string, tileId: string): GameState {
  if (state.phase !== "dealerDiscard" && state.phase !== "discard") {
    return log(state, `${seatLabelForLog(seat)}：补杠失败，当前不能杠。`);
  }

  const player = state.players[seat];
  const meld = player.melds.find((candidate) => candidate.id === meldId && candidate.type === "peng");
  const addedTile = concealedTiles(player).find((tile) => tile.id === tileId);
  const baseTile = meld?.tiles[0];
  const isValid =
    Boolean(meld) &&
    Boolean(addedTile) &&
    Boolean(baseTile) &&
    addedTile !== undefined &&
    baseTile !== undefined &&
    sameTileType(addedTile, baseTile) &&
    !(state.goldTile && sameTileType(addedTile, state.goldTile));

  if (!isValid || !meld || !addedTile) return log(state, `${seatLabelForLog(seat)}：补杠失败。`);

  const [nextPlayer] = removeTilesFromConcealed(player, [addedTile.id]);
  const nextMelds = nextPlayer.melds.map((candidate) =>
    candidate.id === meld.id
      ? {
          ...candidate,
          type: "openKong" as const,
          tiles: [...candidate.tiles, addedTile],
        }
      : candidate,
  );

  const next = updatePlayer(
    {
      ...state,
      currentSeat: seat,
      phase: "draw",
    },
    seat,
    (playerState) => normalizeHand({ ...playerState, hand: nextPlayer.hand, drawnTile: nextPlayer.drawnTile, melds: nextMelds }),
  );
  return log(next, `${seatLabelForLog(seat)}：补杠 ${tileLabel(addedTile)}。`);
}
