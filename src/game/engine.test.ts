import { describe, expect, it } from "vitest";
import { advanceSystemUntilDecision, chooseRobotAction, createGame, createGameFromWall, getLegalActions, reduceGame, stepHosted } from "./engine";
import { createLongyanDeck, isFlower, SEAT_ORDER, tileLabel } from "./tiles";
import type { Seat, Tile } from "./types";

const hosted: Record<Seat, boolean> = {
  east: true,
  south: true,
  west: true,
  north: true,
};

describe("Longyan Mahjong deck", () => {
  it("creates the confirmed 144-tile set", () => {
    const deck = createLongyanDeck();

    expect(deck).toHaveLength(144);
    expect(deck.filter((tile) => tile.suit === "wan")).toHaveLength(36);
    expect(deck.filter((tile) => tile.suit === "tong")).toHaveLength(36);
    expect(deck.filter((tile) => tile.suit === "tiao")).toHaveLength(36);
    expect(deck.filter((tile) => tile.suit === "wind")).toHaveLength(16);
    expect(deck.filter((tile) => tile.suit === "dragon")).toHaveLength(12);
    expect(deck.filter((tile) => tile.suit === "flower")).toHaveLength(8);
  });

  it("has unique physical tile ids", () => {
    const deck = createLongyanDeck();
    expect(new Set(deck.map((tile) => tile.id)).size).toBe(144);
  });
});

describe("rules engine state machine", () => {
  it("deals four players, completes mandatory opening steps, and reveals gold", () => {
    const state = advanceSystemUntilDecision(createGame(hosted, 20260715));

    expect(state.phase).toBe("dealerDiscard");
    expect(state.goldTile).toBeDefined();
    expect(state.currentSeat).toBe("east");
    expect(state.players.east.hand.length + (state.players.east.drawnTile ? 1 : 0)).toBe(14);
    expect(state.players.south.hand.length + (state.players.south.drawnTile ? 1 : 0)).toBe(13);
    expect(state.players.west.hand.length + (state.players.west.drawnTile ? 1 : 0)).toBe(13);
    expect(state.players.north.hand.length + (state.players.north.drawnTile ? 1 : 0)).toBe(13);
    expect(state.logs.some((entry) => entry.text.includes("翻金"))).toBe(true);
  });

  it("advances hosted robot play through actual discard state", () => {
    const initial = advanceSystemUntilDecision(createGame(hosted, 20260715));
    const afterStep = stepHosted(initial);

    expect(afterStep.players.east.discards.length).toBe(1);
    expect(afterStep.currentSeat).toBe("south");
    expect(afterStep.phase).toBe("draw");
    expect(afterStep.logs[0].text).toContain("东家：打出");
  });

  it("robot discard strategy preserves sequences and pairs before isolated honors", () => {
    const state = robotDiscardScenario({
      eastHand: ["1m", "2m", "3m", "4p", "5p", "6p", "7s", "8s", "9s", "east", "east", "2s", "3s", "red"],
    });

    const action = chooseRobotAction(state, "east");

    expect(action).toMatchObject({ type: "discard", seat: "east" });
    if (action?.type !== "discard") throw new Error("Expected discard action");
    expect(tileLabel(state.players.east.hand.find((tile) => tile.id === action.tileId)!)).toBe("红中");
  });

  it("robot discard strategy protects gold even when it is otherwise isolated", () => {
    const state = robotDiscardScenario({
      eastHand: ["1m", "2m", "4m", "4p", "5p", "6p", "7s", "8s", "9s", "east", "east", "east", "red", "green"],
      goldCode: "red",
    });

    const action = chooseRobotAction(state, "east");

    expect(action).toMatchObject({ type: "discard", seat: "east" });
    if (action?.type !== "discard") throw new Error("Expected discard action");
    expect(tileLabel(state.players.east.hand.find((tile) => tile.id === action.tileId)!)).toBe("发财");
  });

  it("robot discard strategy protects White when it can represent the original gold tile", () => {
    const state = robotDiscardScenario({
      eastHand: ["1m", "2m", "4m", "4p", "5p", "6p", "7s", "8s", "9s", "east", "east", "east", "white", "green"],
      goldCode: "8p",
    });

    const action = chooseRobotAction(state, "east");

    expect(action).toMatchObject({ type: "discard", seat: "east" });
    if (action?.type !== "discard") throw new Error("Expected discard action");
    expect(tileLabel(state.players.east.hand.find((tile) => tile.id === action.tileId)!)).toBe("发财");
  });

  it("robot discard strategy prefers safer tiles already visible in public discards", () => {
    const state = robotDiscardScenario({
      eastHand: ["1m", "2m", "3m", "4p", "5p", "6p", "7s", "8s", "9s", "east", "east", "red", "green", "white"],
      visibleDiscards: {
        south: ["white"],
        west: ["white"],
        north: ["white"],
      },
    });

    const action = chooseRobotAction(state, "east");

    expect(action).toMatchObject({ type: "discard", seat: "east" });
    if (action?.type !== "discard") throw new Error("Expected discard action");
    expect(tileLabel(state.players.east.hand.find((tile) => tile.id === action.tileId)!)).toBe("白");
  });

  it("uses scripted walls for deterministic flower replacement scenarios", () => {
    const wall = scriptedWallWithEastOpeningFlower();
    const state = passOpeningSpecialWins(advanceSystemUntilDecision(createGameFromWall(hosted, wall)));

    expect(state.players.east.flowers.map(tileLabel)).toContain("春");
    expect(state.phase).toBe("dealerDiscard");
    expect(state.goldTile).toBeDefined();
    expect(state.players.east.hand.some(isFlower)).toBe(false);
    expect(state.players.east.drawnTile && isFlower(state.players.east.drawnTile)).toBe(false);
  });

  it("rerolls flower tiles revealed during gold reveal and assigns them to the dealer", () => {
    const deck = createLongyanDeck();
    const spring = takeTileByCode(deck, "spring");
    const red = takeTileByCode(deck, "red");
    const existingFlowers = ["summer", "autumn", "winter"].map((code) => takeTileByCode(deck, code));
    const eastTiles = ["1m", "2m", "4m", "5m", "7m", "8m", "1p", "2p", "4p", "5p", "7p", "8p", "east", "south"].map((code) =>
      takeTileByCode(deck, code),
    );
    const base = advanceSystemUntilDecision(createGame(hosted, 20260715));
    const state = {
      ...base,
      phase: "goldReveal" as const,
      currentSeat: "east" as const,
      goldTile: undefined,
      goldIndicator: undefined,
      pendingResponses: [],
      pendingSpecialWins: [],
      lastDiscard: undefined,
      wall: [spring, red],
      players: {
        ...base.players,
        east: {
          ...base.players.east,
          hand: eastTiles,
          drawnTile: undefined,
          flowers: existingFlowers,
          flowerKongSets: [],
        },
        south: { ...base.players.south, hand: [], drawnTile: undefined, melds: [], discards: [] },
        west: { ...base.players.west, hand: [], drawnTile: undefined, melds: [], discards: [] },
        north: { ...base.players.north, hand: [], drawnTile: undefined, melds: [], discards: [] },
      },
    };

    const afterReveal = reduceGame(state, { type: "revealGold" });

    expect(afterReveal.phase).toBe("dealerDiscard");
    expect(afterReveal.goldTile).toMatchObject({ honor: "red" });
    expect(afterReveal.goldIndicator).toMatchObject({ honor: "red" });
    expect(afterReveal.players.east.flowers.map(tileLabel)).toEqual(["夏", "秋", "冬", "春"]);
    expect(afterReveal.players.east.flowerKongSets).toEqual(["season"]);
    expect(afterReveal.players.east.score).toBe(126);
    expect(afterReveal.players.south.score).toBe(94);
    expect(afterReveal.players.west.score).toBe(102);
    expect(afterReveal.players.north.score).toBe(86);
    expect(afterReveal.logs.some((entry) => entry.text.includes("翻到花牌 春"))).toBe(true);
    expect(afterReveal.logs.some((entry) => entry.text.includes("花杠 春夏秋冬"))).toBe(true);
    expect(afterReveal.logs.some((entry) => entry.text.includes("翻金为 红中"))).toBe(true);
  });

  it("scores a non-dealer flower Kong when a flower group is completed", () => {
    const deck = createLongyanDeck();
    const spring = takeTileByCode(deck, "spring");
    const summer = takeTileByCode(deck, "summer");
    const autumn = takeTileByCode(deck, "autumn");
    const winter = takeTileByCode(deck, "winter");
    const replacement = takeTileByCode(deck, "1m");
    const base = advanceSystemUntilDecision(createGame(hosted, 20260715));
    const state = {
      ...base,
      phase: "flowerReplacement" as const,
      currentSeat: "south" as const,
      wall: [replacement],
      players: {
        ...base.players,
        south: {
          ...base.players.south,
          hand: [spring],
          drawnTile: undefined,
          flowers: [summer, autumn, winter],
          flowerKongSets: [],
        },
      },
    };

    const afterFlower = reduceGame(state, { type: "replaceFlower", seat: "south" });

    expect(afterFlower.players.south.flowerKongSets).toEqual(["season"]);
    expect(afterFlower.players.south.score).toBe(99);
    expect(afterFlower.players.east.score).toBe(119);
    expect(afterFlower.players.west.score).toBe(103);
    expect(afterFlower.players.north.score).toBe(87);
    expect(afterFlower.logs.some((entry) => entry.text.includes("花杠 春夏秋冬"))).toBe(true);
    expect(afterFlower.logs.some((entry) => entry.text.includes("系统：计分") && entry.text.includes("南家 +3（春夏秋冬花杠收入）"))).toBe(true);
  });

  it("scores a dealer flower Kong at the dealer payment rate", () => {
    const deck = createLongyanDeck();
    const plum = takeTileByCode(deck, "plum");
    const orchid = takeTileByCode(deck, "orchid");
    const bamboo = takeTileByCode(deck, "bamboo");
    const chrysanthemum = takeTileByCode(deck, "chrysanthemum");
    const replacement = takeTileByCode(deck, "1m");
    const base = advanceSystemUntilDecision(createGame(hosted, 20260715));
    const state = {
      ...base,
      phase: "flowerReplacement" as const,
      currentSeat: "east" as const,
      wall: [replacement],
      players: {
        ...base.players,
        east: {
          ...base.players.east,
          hand: [plum],
          drawnTile: undefined,
          flowers: [orchid, bamboo, chrysanthemum],
          flowerKongSets: [],
        },
      },
    };

    const afterFlower = reduceGame(state, { type: "replaceFlower", seat: "east" });

    expect(afterFlower.players.east.flowerKongSets).toEqual(["plant"]);
    expect(afterFlower.players.east.score).toBe(126);
    expect(afterFlower.players.south.score).toBe(94);
    expect(afterFlower.players.west.score).toBe(102);
    expect(afterFlower.players.north.score).toBe(86);
    expect(afterFlower.logs.some((entry) => entry.text.includes("系统：计分") && entry.text.includes("东家 +6（梅兰竹菊花杠收入）"))).toBe(true);
  });

  it("does not rescore an already recorded flower Kong set", () => {
    const deck = createLongyanDeck();
    const spring = takeTileByCode(deck, "spring");
    const summer = takeTileByCode(deck, "summer");
    const autumn = takeTileByCode(deck, "autumn");
    const winter = takeTileByCode(deck, "winter");
    const plum = takeTileByCode(deck, "plum");
    const replacement = takeTileByCode(deck, "1m");
    const base = advanceSystemUntilDecision(createGame(hosted, 20260715));
    const state = {
      ...base,
      phase: "flowerReplacement" as const,
      currentSeat: "south" as const,
      wall: [replacement],
      players: {
        ...base.players,
        south: {
          ...base.players.south,
          hand: [plum],
          drawnTile: undefined,
          flowers: [spring, summer, autumn, winter],
          flowerKongSets: ["season" as const],
        },
      },
    };

    const afterFlower = reduceGame(state, { type: "replaceFlower", seat: "south" });

    expect(afterFlower.players.south.flowerKongSets).toEqual(["season"]);
    expect(afterFlower.players.east.score).toBe(120);
    expect(afterFlower.players.south.score).toBe(96);
    expect(afterFlower.players.west.score).toBe(104);
    expect(afterFlower.players.north.score).toBe(88);
    expect(afterFlower.logs.filter((entry) => entry.text.includes("花杠")).length).toBe(0);
  });

  it("exposes legal discard action after opening automation", () => {
    const state = advanceSystemUntilDecision(createGame(hosted, 20260715));
    const actions = getLegalActions(state);

    expect(actions).toHaveLength(1);
    expect(actions[0]).toMatchObject({ type: "discard", seat: "east", label: "出牌" });
  });

  it("opens a Peng response window after a matching discard", () => {
    const { state, discard } = responseScenario({
      eastHand: ["5m"],
      southHand: ["5m", "5m"],
    });

    const response = reduceGame(state, { type: "discard", seat: "east", tileId: discard.id });

    expect(response.phase).toBe("discardResponse");
    expect(response.currentSeat).toBe("south");
    expect(getLegalActions(response).map((action) => action.label)).toEqual(["碰", "过"]);
  });

  it("prioritizes Hu responses over lower-priority Peng and open Kong claims", () => {
    const { state, discard } = responseScenario({
      eastHand: ["5m"],
      southHand: ["5m", "5m", "5m"],
      westHand: ["3m", "4m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "red", "red"],
    });

    const response = reduceGame(state, { type: "discard", seat: "east", tileId: discard.id });

    expect(response.phase).toBe("discardResponse");
    expect(response.currentSeat).toBe("west");
    expect(response.pendingResponses).toEqual([{ seat: "west", actions: ["hu"] }]);
    expect(getLegalActions(response).map((action) => action.label)).toEqual(["胡", "过"]);
  });

  it("prioritizes open Kong responses over lower-priority Peng claims", () => {
    const { state: baseState, discard } = responseScenario({
      eastHand: ["5m"],
      southHand: [],
      westHand: [],
    });
    // A legal four-copy deck cannot naturally produce both another player's Peng and a third player's open Kong on the same discard.
    const state = {
      ...baseState,
      players: {
        ...baseState.players,
        south: { ...baseState.players.south, hand: [uniqueTile("5m", "south-peng-1"), uniqueTile("5m", "south-peng-2")] },
        west: {
          ...baseState.players.west,
          hand: [uniqueTile("5m", "west-kong-1"), uniqueTile("5m", "west-kong-2"), uniqueTile("5m", "west-kong-3")],
        },
      },
    };

    const response = reduceGame(state, { type: "discard", seat: "east", tileId: discard.id });

    expect(response.phase).toBe("discardResponse");
    expect(response.currentSeat).toBe("west");
    expect(response.pendingResponses).toEqual([
      { seat: "west", actions: ["openKong", "peng"] },
      { seat: "south", actions: ["peng"] },
    ]);
    expect(getLegalActions(response).map((action) => action.label)).toEqual(["公杠", "碰", "过"]);

    const illegalSouthPeng = reduceGame(response, { type: "peng", seat: "south" });
    expect(illegalSouthPeng.currentSeat).toBe("west");
    expect(illegalSouthPeng.players.south.melds).toHaveLength(0);
    expect(illegalSouthPeng.pendingResponses).toEqual(response.pendingResponses);
    expect(illegalSouthPeng.logs[0].text).toContain("当前不在碰牌响应窗口");

    const afterWestPass = reduceGame(response, { type: "pass", seat: "west" });
    expect(afterWestPass.currentSeat).toBe("south");
    expect(getLegalActions(afterWestPass).map((action) => action.label)).toEqual(["碰", "过"]);
  });

  it("rejects response actions that are not offered to the current responder", () => {
    const { state, discard } = responseScenario({
      eastHand: ["5m"],
      southHand: ["5m", "5m"],
    });
    const response = reduceGame(state, { type: "discard", seat: "east", tileId: discard.id });

    expect(getLegalActions(response).map((action) => action.label)).toEqual(["碰", "过"]);

    const illegalHu = reduceGame(response, { type: "hu", seat: "south" });
    expect(illegalHu.phase).toBe("discardResponse");
    expect(illegalHu.winner).toBeUndefined();
    expect(illegalHu.pendingResponses).toEqual(response.pendingResponses);
    expect(illegalHu.logs[0].text).toContain("当前不在胡牌响应窗口");
  });

  it("claims Peng and makes the responder discard next", () => {
    const { state, discard } = responseScenario({
      eastHand: ["5m"],
      southHand: ["5m", "5m"],
    });
    const response = reduceGame(state, { type: "discard", seat: "east", tileId: discard.id });
    const afterPeng = reduceGame(response, { type: "peng", seat: "south" });

    expect(afterPeng.phase).toBe("discard");
    expect(afterPeng.currentSeat).toBe("south");
    expect(afterPeng.players.south.melds[0]).toMatchObject({ type: "peng", fromSeat: "east" });
    expect(afterPeng.players.south.melds[0].tiles).toHaveLength(3);
  });

  it("hosted robot claims an isolated honor Peng", () => {
    const { state, discard } = responseScenario({
      eastHand: ["red"],
      southHand: ["red", "red"],
    });
    const response = reduceGame(state, { type: "discard", seat: "east", tileId: discard.id });
    const action = chooseRobotAction(response, "south");

    expect(action).toEqual({ type: "peng", seat: "south" });
  });

  it("hosted robot passes a low-value Peng when the pair supports a sequence", () => {
    const { state, discard } = responseScenario({
      eastHand: ["5m"],
      southHand: ["4m", "5m", "5m", "6m"],
    });
    const response = reduceGame(state, { type: "discard", seat: "east", tileId: discard.id });
    const action = chooseRobotAction(response, "south");

    expect(action).toEqual({ type: "pass", seat: "south" });
  });

  it("hosted robot claims an isolated honor open Kong", () => {
    const { state, discard } = responseScenario({
      eastHand: ["red"],
      southHand: ["red", "red", "red"],
    });
    const response = reduceGame(state, { type: "discard", seat: "east", tileId: discard.id });
    const action = chooseRobotAction(response, "south");

    expect(action).toEqual({ type: "openKong", seat: "south" });
  });

  it("hosted robot passes a low-value open Kong when the triplet supports a sequence", () => {
    const { state, discard } = responseScenario({
      eastHand: ["5m"],
      southHand: ["4m", "5m", "5m", "5m", "6m"],
    });
    const response = reduceGame(state, { type: "discard", seat: "east", tileId: discard.id });
    const action = chooseRobotAction(response, "south");

    expect(getLegalActions(response).map((candidate) => candidate.label)).toEqual(["公杠", "碰", "过"]);
    expect(action).toEqual({ type: "pass", seat: "south" });
  });

  it("claims open Kong and makes the responder draw a replacement next", () => {
    const { state, discard } = responseScenario({
      eastHand: ["5m"],
      southHand: ["5m", "5m", "5m"],
    });
    const response = reduceGame(state, { type: "discard", seat: "east", tileId: discard.id });
    const afterKong = reduceGame(response, { type: "openKong", seat: "south" });

    expect(afterKong.phase).toBe("draw");
    expect(afterKong.currentSeat).toBe("south");
    expect(afterKong.pendingDraw).toEqual({ seat: "south", source: "kongReplacement", kongType: "openKong" });
    expect(afterKong.players.south.melds[0]).toMatchObject({ type: "openKong", fromSeat: "east" });
    expect(afterKong.players.south.melds[0].tiles).toHaveLength(4);
    expect(afterKong.players.east.score).toBe(118);
    expect(afterKong.players.south.score).toBe(100);
    expect(afterKong.players.west.score).toBe(103);
    expect(afterKong.players.north.score).toBe(87);
    expect(afterKong.logs.some((entry) => entry.text.includes("系统：计分") && entry.text.includes("南家 +4（明杠收入）"))).toBe(true);

    const afterReplacementDraw = reduceGame({ ...afterKong, wall: [uniqueTile("9m", "open-kong-replacement")] }, { type: "draw", seat: "south" });
    expect(afterReplacementDraw.pendingDraw).toBeUndefined();
    expect(afterReplacementDraw.lastDraw).toEqual({ seat: "south", source: "kongReplacement", kongType: "openKong" });
  });

  it("claims concealed Kong from the active concealed tiles", () => {
    const { state } = responseScenario({
      eastHand: ["5m", "5m", "5m", "5m", "1p", "2p", "3p", "4s", "5s", "6s", "east", "south", "red", "green"],
      southHand: [],
    });
    const legalKong = getLegalActions(state).find((action) => action.type === "concealedKong");

    expect(legalKong).toMatchObject({ label: "暗杠", seat: "east" });
    if (legalKong?.type !== "concealedKong") throw new Error("Missing concealed Kong action");

    const afterKong = reduceGame(state, { type: "concealedKong", seat: "east", tileIds: legalKong.tileIds });

    expect(afterKong.phase).toBe("draw");
    expect(afterKong.currentSeat).toBe("east");
    expect(afterKong.pendingDraw).toEqual({ seat: "east", source: "kongReplacement", kongType: "concealedKong" });
    expect(afterKong.players.east.melds[0]).toMatchObject({ type: "concealedKong" });
    expect(afterKong.players.east.melds[0].tiles).toHaveLength(4);
    expect(afterKong.players.east.hand.filter((tile) => tile.rank === 5 && tile.suit === "wan")).toHaveLength(0);
    expect(afterKong.players.east.score).toBe(132);
    expect(afterKong.players.south.score).toBe(92);
    expect(afterKong.players.west.score).toBe(100);
    expect(afterKong.players.north.score).toBe(84);
    expect(afterKong.logs.some((entry) => entry.text.includes("系统：计分") && entry.text.includes("东家 +12（暗杠收入）"))).toBe(true);
  });

  it("upgrades Peng to added Kong and makes the player draw a replacement next", () => {
    const { state, discard } = responseScenario({
      eastHand: ["5m"],
      southHand: ["5m", "5m"],
    });
    const response = reduceGame(state, { type: "discard", seat: "east", tileId: discard.id });
    const afterPeng = reduceGame(response, { type: "peng", seat: "south" });
    const deck = createLongyanDeck();
    const fourthTile = takeTileByCode(deck, "5m");
    const readyToKong = {
      ...afterPeng,
      players: {
        ...afterPeng.players,
        south: {
          ...afterPeng.players.south,
          hand: [...afterPeng.players.south.hand, fourthTile],
        },
      },
    };
    const legalKong = getLegalActions(readyToKong).find((action) => action.type === "addedKong");

    expect(legalKong).toMatchObject({ label: "补杠", seat: "south" });
    if (legalKong?.type !== "addedKong") throw new Error("Missing added Kong action");

    const afterKong = reduceGame(readyToKong, {
      type: "addedKong",
      seat: "south",
      tileId: legalKong.tileId,
      meldId: legalKong.meldId,
    });

    expect(afterKong.phase).toBe("draw");
    expect(afterKong.currentSeat).toBe("south");
    expect(afterKong.pendingDraw).toEqual({ seat: "south", source: "kongReplacement", kongType: "addedKong" });
    expect(afterKong.players.south.melds[0]).toMatchObject({ type: "openKong", fromSeat: "east" });
    expect(afterKong.players.south.melds[0].tiles).toHaveLength(4);
    expect(afterKong.players.south.hand.filter((tile) => tile.rank === 5 && tile.suit === "wan")).toHaveLength(0);
    expect(afterKong.players.east.score).toBe(118);
    expect(afterKong.players.south.score).toBe(100);
    expect(afterKong.players.west.score).toBe(103);
    expect(afterKong.players.north.score).toBe(87);
    expect(afterKong.logs.some((entry) => entry.text.includes("系统：计分") && entry.text.includes("南家 +4（明杠收入）"))).toBe(true);
  });

  it("prevents added Kong after passing an available open Kong by choosing Peng", () => {
    const { state, discard } = responseScenario({
      eastHand: ["5m"],
      southHand: ["5m", "5m", "5m"],
    });
    const response = reduceGame(state, { type: "discard", seat: "east", tileId: discard.id });
    expect(getLegalActions(response).map((action) => action.label)).toEqual(["公杠", "碰", "过"]);

    const afterPeng = reduceGame(response, { type: "peng", seat: "south" });
    const legalKong = getLegalActions(afterPeng).find((action) => action.type === "addedKong");

    expect(afterPeng.players.south.melds[0]).toMatchObject({ type: "peng", addedKongForbidden: true });
    expect(legalKong).toBeUndefined();

    const afterKongAttempt = reduceGame(afterPeng, {
      type: "addedKong",
      seat: "south",
      tileId: afterPeng.players.south.hand[0].id,
      meldId: afterPeng.players.south.melds[0].id,
    });

    expect(afterKongAttempt.players.south.melds[0]).toMatchObject({ type: "peng", addedKongForbidden: true });
    expect(afterKongAttempt.logs[0].text).toContain("补杠失败");
  });

  it("opens a rob-kong Hu response before completing an added Kong", () => {
    const { state, discard } = responseScenario({
      eastHand: ["5m"],
      southHand: ["5m", "5m"],
    });
    const response = reduceGame(state, { type: "discard", seat: "east", tileId: discard.id });
    const afterPeng = reduceGame(response, { type: "peng", seat: "south" });
    const readyToKong = addConcealedTile(
      setConcealedHand(afterPeng, "west", ["3m", "4m", "1p", "2p", "3p", "5s", "6s", "7s", "east", "east", "east", "red", "red"]),
      "south",
      "5m",
    );
    const legalKong = getLegalActions(readyToKong).find((action) => action.type === "addedKong");
    if (legalKong?.type !== "addedKong") throw new Error("Missing added Kong action");

    const robWindow = reduceGame(readyToKong, {
      type: "addedKong",
      seat: "south",
      tileId: legalKong.tileId,
      meldId: legalKong.meldId,
    });

    expect(robWindow.phase).toBe("discardResponse");
    expect(robWindow.currentSeat).toBe("west");
    expect(robWindow.pendingAddedKong).toMatchObject({ seat: "south", meldId: legalKong.meldId });
    expect(robWindow.players.south.melds[0]).toMatchObject({ type: "peng" });
    expect(robWindow.players.east.score).toBe(120);
    expect(robWindow.players.south.score).toBe(96);
    expect(robWindow.players.west.score).toBe(104);
    expect(robWindow.players.north.score).toBe(88);
    expect(getLegalActions(robWindow).map((action) => action.label)).toEqual(["胡", "过"]);

    const afterHu = reduceGame(robWindow, { type: "hu", seat: "west" });
    expect(afterHu.phase).toBe("roundEnded");
    expect(afterHu.winner).toBe("west");
    expect(afterHu.winType).toBe("robKong");
    expect(afterHu.settlement).toMatchObject({ type: "win", winner: "west", winType: "robKong", discarder: "south" });
    expect(afterHu.players.west.score).toBe(112);
    expect(afterHu.players.south.score).toBe(88);
  });

  it("finalizes added Kong after rob-kong responders pass", () => {
    const { state, discard } = responseScenario({
      eastHand: ["5m"],
      southHand: ["5m", "5m"],
    });
    const response = reduceGame(state, { type: "discard", seat: "east", tileId: discard.id });
    const afterPeng = reduceGame(response, { type: "peng", seat: "south" });
    const readyToKong = addConcealedTile(
      setConcealedHand(afterPeng, "west", ["3m", "4m", "1p", "2p", "3p", "5s", "6s", "7s", "east", "east", "east", "red", "red"]),
      "south",
      "5m",
    );
    const legalKong = getLegalActions(readyToKong).find((action) => action.type === "addedKong");
    if (legalKong?.type !== "addedKong") throw new Error("Missing added Kong action");
    const robWindow = reduceGame(readyToKong, {
      type: "addedKong",
      seat: "south",
      tileId: legalKong.tileId,
      meldId: legalKong.meldId,
    });

    const afterPass = reduceGame(robWindow, { type: "pass", seat: "west" });

    expect(afterPass.phase).toBe("draw");
    expect(afterPass.currentSeat).toBe("south");
    expect(afterPass.pendingAddedKong).toBeUndefined();
    expect(afterPass.pendingResponses).toHaveLength(0);
    expect(afterPass.players.south.melds[0]).toMatchObject({ type: "openKong", fromSeat: "east" });
    expect(afterPass.players.south.melds[0].tiles).toHaveLength(4);
    expect(afterPass.players.south.hand.filter((tile) => tile.rank === 5 && tile.suit === "wan")).toHaveLength(0);
    expect(afterPass.players.east.score).toBe(118);
    expect(afterPass.players.south.score).toBe(100);
    expect(afterPass.players.west.score).toBe(103);
    expect(afterPass.players.north.score).toBe(87);
  });

  it("claims Hu from a discard and ends the round", () => {
    const { state, discard } = responseScenario({
      eastHand: ["red"],
      southHand: ["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "red"],
    });
    const response = reduceGame(state, { type: "discard", seat: "east", tileId: discard.id });

    expect(getLegalActions(response).map((action) => action.label)).toContain("胡");

    const afterHu = reduceGame(response, { type: "hu", seat: "south" });
    expect(afterHu.phase).toBe("roundEnded");
    expect(afterHu.winner).toBe("south");
    expect(afterHu.winType).toBe("discard");
    expect(afterHu.settlement).toMatchObject({
      type: "win",
      winner: "south",
      winType: "discard",
      discarder: "east",
      nextDealer: "south",
      dealerContinues: false,
    });
    expect(afterHu.players.east.score).toBe(117);
    expect(afterHu.players.south.score).toBe(101);
    expect(afterHu.players.west.score).toBe(103);
    expect(afterHu.players.north.score).toBe(87);

    const nextRound = reduceGame(afterHu, { type: "startRound" });
    expect(nextRound.round).toBe(2);
    expect(nextRound.dealer).toBe("south");
    expect(nextRound.currentSeat).toBe("south");
    expect(nextRound.players.east.score).toBe(117);
    expect(nextRound.players.south.score).toBe(101);
  });

  it("passes a response and commits the discard to the river", () => {
    const { state, discard } = responseScenario({
      eastHand: ["5m"],
      southHand: ["5m", "5m"],
    });
    const response = reduceGame(state, { type: "discard", seat: "east", tileId: discard.id });
    const afterPass = reduceGame(response, { type: "pass", seat: "south" });

    expect(afterPass.phase).toBe("draw");
    expect(afterPass.currentSeat).toBe("south");
    expect(afterPass.players.east.discards.map(tileLabel)).toContain("五万");
    expect(afterPass.pendingResponses).toHaveLength(0);
  });

  it("allows self Hu from the current concealed hand", () => {
    const { state } = responseScenario({
      eastHand: ["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "red", "red"],
      southHand: [],
    });

    expect(getLegalActions(state).map((action) => action.label)).toContain("胡");

    const afterHu = reduceGame(state, { type: "hu", seat: "east" });
    expect(afterHu.phase).toBe("roundEnded");
    expect(afterHu.winner).toBe("east");
    expect(afterHu.winType).toBe("selfDraw");
    expect(afterHu.settlement).toMatchObject({
      type: "win",
      winner: "east",
      winType: "selfDraw",
      nextDealer: "east",
      dealerContinues: true,
    });
    expect(afterHu.players.east.score).toBe(132);
    expect(afterHu.players.south.score).toBe(92);
    expect(afterHu.players.west.score).toBe(100);
    expect(afterHu.players.north.score).toBe(84);
  });

  it("records seven-pairs as the winning pattern in settlement", () => {
    const { state } = responseScenario({
      eastHand: ["1m", "1m", "2m", "2m", "3p", "3p", "4p", "4p", "5s", "5s", "east", "east", "white", "white"],
      southHand: [],
    });

    const afterHu = reduceGame(state, { type: "hu", seat: "east" });

    expect(afterHu.phase).toBe("roundEnded");
    expect(afterHu.settlement).toMatchObject({
      type: "win",
      winner: "east",
      winType: "selfDraw",
      winPattern: "sevenPairs",
    });
    expect(afterHu.settlement?.summary).toContain("七对自摸");
  });

  it("allows three-gold instant Hu from a non-standard active hand", () => {
    const state = robotDiscardScenario({
      eastHand: ["red", "red", "red", "1m", "4m", "7m", "2p", "5p", "8p", "1s", "4s", "7s", "east", "south"],
      goldCode: "red",
    });

    expect(getLegalActions(state).map((action) => action.label)).toContain("胡");

    const afterHu = reduceGame(state, { type: "hu", seat: "east" });
    expect(afterHu.phase).toBe("roundEnded");
    expect(afterHu.winner).toBe("east");
    expect(afterHu.winType).toBe("threeGold");
    expect(afterHu.settlement).toMatchObject({
      type: "win",
      winner: "east",
      winType: "threeGold",
      nextDealer: "east",
      dealerContinues: true,
    });
    expect(afterHu.settlement?.summary).toContain("三金倒");
    expect(afterHu.players.east.score).toBe(144);
    expect(afterHu.players.south.score).toBe(88);
    expect(afterHu.players.west.score).toBe(96);
    expect(afterHu.players.north.score).toBe(80);
  });

  it("declares You Jin by discarding the non-gold half of a gold pair", () => {
    const state = robotDiscardScenario({
      eastHand: ["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "red", "green"],
      goldCode: "red",
    });
    const youJinAction = getLegalActions(state).find((action) => action.type === "youJin");

    expect(youJinAction).toMatchObject({ label: "游金", seat: "east", level: 1 });
    if (youJinAction?.type !== "youJin") throw new Error("Missing You Jin action");
    expect(youJinAction.tileIds.map((tileId) => tileLabel(state.players.east.hand.find((tile) => tile.id === tileId)!))).toEqual(["发财"]);
    expect(chooseRobotAction(state, "east")).toEqual({ type: "youJin", seat: "east", tileId: youJinAction.tileIds[0], level: 1 });

    const declared = reduceGame(state, { type: "youJin", seat: "east", tileId: youJinAction.tileIds[0], level: 1 });

    expect(declared.youJin).toEqual({ seat: "east", level: 1 });
    expect(declared.phase).toBe("draw");
    expect(declared.currentSeat).toBe("south");
    expect(declared.players.east.discards.map(tileLabel)).toContain("发财");
  });

  it("settles the next self draw as You Jin after a declaration", () => {
    const state = robotDiscardScenario({
      eastHand: ["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "red", "green"],
      goldCode: "red",
    });
    const youJinAction = getLegalActions(state).find((action) => action.type === "youJin");
    if (youJinAction?.type !== "youJin") throw new Error("Missing You Jin action");
    const declared = reduceGame(state, { type: "youJin", seat: "east", tileId: youJinAction.tileIds[0], level: 1 });
    const drawnTile = uniqueTile("9m", "you-jin-draw");
    const readyToHu = setDrawnTile(declared, "east", drawnTile);

    expect(getLegalActions(readyToHu).map((action) => action.label)).toContain("胡");

    const afterHu = reduceGame(readyToHu, { type: "hu", seat: "east" });

    expect(afterHu.phase).toBe("roundEnded");
    expect(afterHu.winType).toBe("youJin");
    expect(afterHu.settlement).toMatchObject({ type: "win", winner: "east", winType: "youJin", basePoints: 4 });
    expect(afterHu.settlement?.summary).toContain("单游");
    expect(afterHu.players.east.score).toBe(144);
    expect(afterHu.players.south.score).toBe(88);
    expect(afterHu.players.west.score).toBe(96);
    expect(afterHu.players.north.score).toBe(80);
  });

  it("upgrades You Jin to Double You after drawing and discarding another gold", () => {
    const state = robotDiscardScenario({
      eastHand: ["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "red", "green"],
      goldCode: "red",
    });
    const youJinAction = getLegalActions(state).find((action) => action.type === "youJin");
    if (youJinAction?.type !== "youJin") throw new Error("Missing You Jin action");
    const declared = reduceGame(state, { type: "youJin", seat: "east", tileId: youJinAction.tileIds[0], level: 1 });
    const goldDraw = uniqueTile("red", "double-you-gold");
    const readyToUpgrade = setDrawnTile(declared, "east", goldDraw);
    const doubleYouAction = getLegalActions(readyToUpgrade).find((action) => action.type === "youJin");

    expect(doubleYouAction).toMatchObject({ label: "双游", seat: "east", level: 2 });
    if (doubleYouAction?.type !== "youJin") throw new Error("Missing Double You action");

    const upgraded = reduceGame(readyToUpgrade, { type: "youJin", seat: "east", tileId: doubleYouAction.tileIds[0], level: 2 });
    expect(upgraded.youJin).toEqual({ seat: "east", level: 2 });
    expect(upgraded.players.east.discards.map(tileLabel)).toContain("红中");

    const readyToHu = setDrawnTile(upgraded, "east", uniqueTile("9m", "double-you-draw"));
    const afterHu = reduceGame(readyToHu, { type: "hu", seat: "east" });

    expect(afterHu.winType).toBe("doubleYou");
    expect(afterHu.settlement).toMatchObject({ type: "win", winner: "east", winType: "doubleYou", basePoints: 8 });
    expect(afterHu.settlement?.summary).toContain("双游");
    expect(afterHu.players.east.score).toBe(168);
    expect(afterHu.players.south.score).toBe(80);
  });

  it("blocks other players from Peng while Double You is active but still allows open Kong", () => {
    const { state, discard } = responseScenario({
      eastHand: ["5m"],
      southHand: ["5m", "5m", "5m"],
    });
    const doubleYouActive = { ...state, youJin: { seat: "west" as const, level: 2 as const } };
    const response = reduceGame(doubleYouActive, { type: "discard", seat: "east", tileId: discard.id });

    expect(response.phase).toBe("discardResponse");
    expect(response.currentSeat).toBe("south");
    expect(getLegalActions(response).map((action) => action.label)).toEqual(["公杠", "过"]);

    const illegalPeng = reduceGame(response, { type: "peng", seat: "south" });
    expect(illegalPeng.players.south.melds).toHaveLength(0);
    expect(illegalPeng.logs[0].text).toContain("当前不在碰牌响应窗口");
  });

  it("blocks other players from Peng and open Kong while Triple You is active", () => {
    const { state, discard } = responseScenario({
      eastHand: ["5m"],
      southHand: ["5m", "5m", "5m"],
    });
    const tripleYouActive = { ...state, youJin: { seat: "west" as const, level: 3 as const } };
    const response = reduceGame(tripleYouActive, { type: "discard", seat: "east", tileId: discard.id });

    expect(response.phase).toBe("draw");
    expect(response.currentSeat).toBe("south");
    expect(response.players.east.discards.map(tileLabel)).toContain("五万");
    expect(response.pendingResponses).toHaveLength(0);
  });

  it("blocks rob-kong Hu from other players while Double You is active", () => {
    const { state, discard } = responseScenario({
      eastHand: ["5m"],
      southHand: ["5m", "5m"],
    });
    const response = reduceGame(state, { type: "discard", seat: "east", tileId: discard.id });
    const afterPeng = reduceGame(response, { type: "peng", seat: "south" });
    const readyToKong = {
      ...addConcealedTile(
        setConcealedHand(afterPeng, "west", ["3m", "4m", "1p", "2p", "3p", "5s", "6s", "7s", "east", "east", "east", "red", "red"]),
        "south",
        "5m",
      ),
      youJin: { seat: "east" as const, level: 2 as const },
    };
    const legalKong = getLegalActions(readyToKong).find((action) => action.type === "addedKong");
    if (legalKong?.type !== "addedKong") throw new Error("Missing added Kong action");

    const afterKong = reduceGame(readyToKong, {
      type: "addedKong",
      seat: "south",
      tileId: legalKong.tileId,
      meldId: legalKong.meldId,
    });

    expect(afterKong.phase).toBe("draw");
    expect(afterKong.currentSeat).toBe("south");
    expect(afterKong.pendingAddedKong).toBeUndefined();
    expect(afterKong.players.south.melds[0]).toMatchObject({ type: "openKong" });
  });

  it("blocks discard Hu from other players while Double You is active", () => {
    const { state, discard } = responseScenario({
      eastHand: ["5m"],
      southHand: ["5m", "5m", "5m", "1p", "1p", "2p", "2p", "3s", "3s", "east", "east", "red", "red"],
    });
    const doubleYouActive = { ...state, youJin: { seat: "west" as const, level: 2 as const } };
    const response = reduceGame(doubleYouActive, { type: "discard", seat: "east", tileId: discard.id });

    expect(getLegalActions(response).map((action) => action.label)).toEqual(["公杠", "过"]);

    const illegalHu = reduceGame(response, { type: "hu", seat: "south" });
    expect(illegalHu.phase).toBe(response.phase);
    expect(illegalHu.winner).toBeUndefined();
    expect(illegalHu.logs[0].text).toContain("当前不在胡牌响应窗口");
  });

  it("blocks ordinary self-Hu for other players while Double You is active", () => {
    const { state } = responseScenario({
      eastHand: ["9m"],
      southHand: ["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "red", "red"],
    });
    const restricted = {
      ...state,
      phase: "discard" as const,
      currentSeat: "south" as const,
      youJin: { seat: "east" as const, level: 2 as const },
    };

    expect(getLegalActions(restricted).map((action) => action.label)).not.toContain("胡");

    const afterHuAttempt = reduceGame(restricted, { type: "hu", seat: "south" });
    expect(afterHuAttempt.phase).toBe("discard");
    expect(afterHuAttempt.winner).toBeUndefined();
    expect(afterHuAttempt.logs[0].text).toContain("不能普通自摸");
  });

  it("allows self-Hu for other players after a Kong replacement draw while Double You is active", () => {
    const { state } = responseScenario({
      eastHand: ["9m"],
      southHand: ["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "red", "red"],
    });
    const restricted = {
      ...state,
      phase: "discard" as const,
      currentSeat: "south" as const,
      youJin: { seat: "east" as const, level: 2 as const },
      lastDraw: { seat: "south" as const, source: "kongReplacement" as const, kongType: "openKong" as const },
    };

    expect(getLegalActions(restricted).map((action) => action.label)).toContain("胡");

    const afterHu = reduceGame(restricted, { type: "hu", seat: "south" });
    expect(afterHu.phase).toBe("roundEnded");
    expect(afterHu.winType).toBe("selfDraw");
    expect(afterHu.winner).toBe("south");
  });

  it("blocks open-Kong replacement self-Hu for other players while Triple You is active", () => {
    const { state } = responseScenario({
      eastHand: ["9m"],
      southHand: ["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "red", "red"],
    });
    const restricted = {
      ...state,
      phase: "discard" as const,
      currentSeat: "south" as const,
      youJin: { seat: "east" as const, level: 3 as const },
      lastDraw: { seat: "south" as const, source: "kongReplacement" as const, kongType: "openKong" as const },
    };

    expect(getLegalActions(restricted).map((action) => action.label)).not.toContain("胡");
  });

  it("allows concealed-Kong replacement self-Hu for other players while Triple You is active", () => {
    const { state } = responseScenario({
      eastHand: ["9m"],
      southHand: ["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "red", "red"],
    });
    const restricted = {
      ...state,
      phase: "discard" as const,
      currentSeat: "south" as const,
      youJin: { seat: "east" as const, level: 3 as const },
      lastDraw: { seat: "south" as const, source: "kongReplacement" as const, kongType: "concealedKong" as const },
    };

    expect(getLegalActions(restricted).map((action) => action.label)).toContain("胡");

    const afterHu = reduceGame(restricted, { type: "hu", seat: "south" });
    expect(afterHu.phase).toBe("roundEnded");
    expect(afterHu.winType).toBe("selfDraw");
    expect(afterHu.winner).toBe("south");
  });

  it("still allows concealed Kong for other players while Triple You is active", () => {
    const { state } = responseScenario({
      eastHand: ["9m"],
      southHand: ["5m", "5m", "5m", "5m", "1p", "2p", "3p", "5s", "6s", "7s", "east", "east", "red", "red"],
    });
    const restricted = {
      ...state,
      phase: "discard" as const,
      currentSeat: "south" as const,
      youJin: { seat: "east" as const, level: 3 as const },
    };
    const labels = getLegalActions(restricted).map((action) => action.label);

    expect(labels).toContain("暗杠");
    expect(labels).not.toContain("胡");
    expect(labels).not.toContain("补杠");
  });

  it("opens an opening Qiang Jin window after gold reveal when taking gold completes a hand", () => {
    const state = openingSpecialState({
      goldCode: "red",
      eastHand: ["1m", "4m", "7m", "2p", "5p", "8p", "1s", "4s", "7s", "east", "south", "west", "north", "white"],
      southHand: ["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "green"],
    });

    const afterReveal = reduceGame(state, { type: "revealGold" });

    expect(afterReveal.phase).toBe("discardResponse");
    expect(afterReveal.currentSeat).toBe("south");
    expect(afterReveal.pendingSpecialWins).toEqual([{ seat: "south", winType: "qiangJin" }]);
    expect(getLegalActions(afterReveal).map((action) => action.label)).toEqual(["胡", "过"]);
    expect(chooseRobotAction(afterReveal, "south")).toEqual({ type: "hu", seat: "south" });

    const afterHu = reduceGame(afterReveal, { type: "hu", seat: "south" });
    expect(afterHu.phase).toBe("roundEnded");
    expect(afterHu.winner).toBe("south");
    expect(afterHu.winType).toBe("qiangJin");
    expect(afterHu.settlement).toMatchObject({
      type: "win",
      winner: "south",
      winType: "qiangJin",
      basePoints: 4,
      nextDealer: "south",
      dealerContinues: false,
    });
    expect(afterHu.settlement?.summary).toContain("抢金");
    expect(afterHu.players.east.score).toBe(112);
    expect(afterHu.players.south.score).toBe(112);
    expect(afterHu.players.west.score).toBe(100);
    expect(afterHu.players.north.score).toBe(84);
  });

  it("continues to dealer discard when an opening Qiang Jin opportunity is passed", () => {
    const state = openingSpecialState({
      goldCode: "red",
      eastHand: ["1m", "4m", "7m", "2p", "5p", "8p", "1s", "4s", "7s", "east", "south", "west", "north", "white"],
      southHand: ["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "green"],
    });
    const afterReveal = reduceGame(state, { type: "revealGold" });
    const afterPass = reduceGame(afterReveal, { type: "pass", seat: "south" });

    expect(afterPass.phase).toBe("dealerDiscard");
    expect(afterPass.currentSeat).toBe("east");
    expect(afterPass.pendingSpecialWins).toHaveLength(0);
    expect(getLegalActions(afterPass).map((action) => action.label)).toEqual(["出牌"]);
  });

  it("prioritizes three-gold over opening Qiang Jin", () => {
    const state = openingSpecialState({
      goldCode: "red",
      eastHand: ["red", "red", "red", "1m", "4m", "7m", "2p", "5p", "8p", "1s", "4s", "7s", "east", "south"],
      southHand: ["1m", "2m", "3m", "2p", "3p", "4p", "5s", "6s", "7s", "east", "east", "east", "green"],
    });

    const afterReveal = reduceGame(state, { type: "revealGold" });

    expect(afterReveal.phase).toBe("discardResponse");
    expect(afterReveal.currentSeat).toBe("east");
    expect(afterReveal.pendingSpecialWins).toEqual([{ seat: "east", winType: "threeGold" }]);
    expect(getLegalActions(afterReveal).map((action) => action.label)).toEqual(["胡", "过"]);
  });

  it("settles wall draw as dealer continuation with no score delta", () => {
    const state = {
      ...advanceSystemUntilDecision(createGame(hosted, 20260715)),
      phase: "draw" as const,
      currentSeat: "south" as const,
      wall: [],
    };

    const afterDraw = reduceGame(state, { type: "draw", seat: "south" });

    expect(afterDraw.phase).toBe("roundEnded");
    expect(afterDraw.settlement).toMatchObject({
      type: "draw",
      nextDealer: "east",
      dealerContinues: true,
    });
    expect(afterDraw.players.east.score).toBe(120);
    expect(afterDraw.players.south.score).toBe(96);
  });
});

function scriptedWallWithEastOpeningFlower(): Tile[] {
  const deck = createLongyanDeck();
  const spring = takeTile(deck, (tile) => tile.flower === "spring");
  const replacement = takeTile(deck, (tile) => tile.suit === "wan" && tile.rank === 1);
  const gold = takeTile(deck, (tile) => tile.suit === "tong" && tile.rank === 8);

  const dealCount = 53;
  const dealTiles: Tile[] = [spring];
  while (dealTiles.length < dealCount) {
    const tile = deck.shift();
    if (!tile) throw new Error("Not enough scripted tiles");
    dealTiles.push(tile);
  }

  return [...dealTiles, replacement, gold, ...deck];
}

function takeTile(deck: Tile[], predicate: (tile: Tile) => boolean): Tile {
  const index = deck.findIndex(predicate);
  if (index < 0) throw new Error("Missing scripted tile");
  const [tile] = deck.splice(index, 1);
  return tile;
}

function responseScenario({
  eastHand,
  southHand,
  westHand = [],
  northHand = [],
}: {
  eastHand: string[];
  southHand: string[];
  westHand?: string[];
  northHand?: string[];
}) {
  const deck = createLongyanDeck();
  const eastTiles = eastHand.map((code) => takeTileByCode(deck, code));
  const southTiles = southHand.map((code) => takeTileByCode(deck, code));
  const westTiles = westHand.map((code) => takeTileByCode(deck, code));
  const northTiles = northHand.map((code) => takeTileByCode(deck, code));
  const state = advanceSystemUntilDecision(createGame(hosted, 20260715));
  const discard = eastTiles[0];

  return {
    discard,
    state: {
      ...state,
      goldTile: undefined,
      goldIndicator: undefined,
      phase: "dealerDiscard" as const,
      currentSeat: "east" as const,
      pendingResponses: [],
      lastDiscard: undefined,
      players: {
        ...state.players,
        east: { ...state.players.east, hand: eastTiles, drawnTile: undefined, discards: [] },
        south: { ...state.players.south, hand: southTiles, drawnTile: undefined, melds: [], discards: [] },
        west: { ...state.players.west, hand: westTiles, drawnTile: undefined, melds: [], discards: [] },
        north: { ...state.players.north, hand: northTiles, drawnTile: undefined, melds: [], discards: [] },
      },
    },
  };
}

function robotDiscardScenario({
  eastHand,
  goldCode,
  visibleDiscards = {},
}: {
  eastHand: string[];
  goldCode?: string;
  visibleDiscards?: Partial<Record<Seat, string[]>>;
}) {
  const deck = createLongyanDeck();
  const eastTiles = eastHand.map((code) => takeTileByCode(deck, code));
  const discards = Object.fromEntries(
    SEAT_ORDER.map((seat) => [seat, (visibleDiscards[seat] ?? []).map((code) => takeTileByCode(deck, code))]),
  ) as Record<Seat, Tile[]>;
  const state = advanceSystemUntilDecision(createGame(hosted, 20260715));
  const goldTile = goldCode ? takeTileByCode(deck, goldCode) : undefined;

  return {
    ...state,
    goldTile,
    goldIndicator: goldTile,
    phase: "dealerDiscard" as const,
    currentSeat: "east" as const,
    pendingResponses: [],
    lastDiscard: undefined,
    players: {
      ...state.players,
      east: { ...state.players.east, hand: eastTiles, drawnTile: undefined, melds: [], discards: discards.east, hosted: true },
      south: { ...state.players.south, hand: [], drawnTile: undefined, melds: [], discards: discards.south, hosted: true },
      west: { ...state.players.west, hand: [], drawnTile: undefined, melds: [], discards: discards.west, hosted: true },
      north: { ...state.players.north, hand: [], drawnTile: undefined, melds: [], discards: discards.north, hosted: true },
    },
  };
}

function addConcealedTile(state: ReturnType<typeof createGame>, seat: Seat, code: string): ReturnType<typeof createGame> {
  const deck = createLongyanDeck();
  const tile = takeTileByCode(deck, code);
  return {
    ...state,
    players: {
      ...state.players,
      [seat]: {
        ...state.players[seat],
        hand: [...state.players[seat].hand, tile],
      },
    },
  };
}

function setConcealedHand(state: ReturnType<typeof createGame>, seat: Seat, codes: string[]): ReturnType<typeof createGame> {
  const deck = createLongyanDeck();
  return {
    ...state,
    players: {
      ...state.players,
      [seat]: {
        ...state.players[seat],
        hand: codes.map((code) => takeTileByCode(deck, code)),
        drawnTile: undefined,
      },
    },
  };
}

function setDrawnTile(state: ReturnType<typeof createGame>, seat: Seat, tile: Tile): ReturnType<typeof createGame> {
  return {
    ...state,
    currentSeat: seat,
    phase: "discard" as const,
    players: {
      ...state.players,
      [seat]: {
        ...state.players[seat],
        drawnTile: tile,
      },
    },
  };
}

function uniqueTile(code: string, id: string): Tile {
  const deck = createLongyanDeck();
  return { ...takeTileByCode(deck, code), id };
}

function openingSpecialState({
  goldCode,
  eastHand,
  southHand,
  westHand = [],
  northHand = [],
}: {
  goldCode: string;
  eastHand: string[];
  southHand: string[];
  westHand?: string[];
  northHand?: string[];
}) {
  const deck = createLongyanDeck();
  const gold = takeTileByCode(deck, goldCode);
  const eastTiles = eastHand.map((code) => takeTileByCode(deck, code));
  const southTiles = southHand.map((code) => takeTileByCode(deck, code));
  const westTiles = westHand.map((code) => takeTileByCode(deck, code));
  const northTiles = northHand.map((code) => takeTileByCode(deck, code));
  const state = advanceSystemUntilDecision(createGame(hosted, 20260715));

  return {
    ...state,
    phase: "goldReveal" as const,
    currentSeat: "east" as const,
    goldTile: undefined,
    goldIndicator: undefined,
    pendingResponses: [],
    pendingSpecialWins: [],
    lastDiscard: undefined,
    wall: [gold],
    players: {
      ...state.players,
      east: { ...state.players.east, hand: eastTiles, drawnTile: undefined, melds: [], discards: [] },
      south: { ...state.players.south, hand: southTiles, drawnTile: undefined, melds: [], discards: [] },
      west: { ...state.players.west, hand: westTiles, drawnTile: undefined, melds: [], discards: [] },
      north: { ...state.players.north, hand: northTiles, drawnTile: undefined, melds: [], discards: [] },
    },
  };
}

function passOpeningSpecialWins(state: ReturnType<typeof createGame>): ReturnType<typeof createGame> {
  let next = state;
  for (let guard = 0; guard < 4 && next.pendingSpecialWins?.length; guard += 1) {
    next = reduceGame(next, { type: "pass", seat: next.currentSeat });
  }
  return next;
}

function takeTileByCode(deck: Tile[], code: string): Tile {
  return takeTile(deck, (tile) => matchesCode(tile, code));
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
