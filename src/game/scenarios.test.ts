import { describe, expect, it } from "vitest";
import { advanceSystemUntilDecision, getLegalActions, reduceGame } from "./engine";
import {
  createEastAddedKongDemoGame,
  createEastConcealedKongDemoGame,
  createEastDoubleYouDemoGame,
  createEastDoubleYouHuDemoGame,
  createEastFlowerKongDemoGame,
  createEastGoldSevenPairsDemoGame,
  createEastOpenKongDemoGame,
  createEastPengDemoGame,
  createEastQiangJinDemoGame,
  createEastResponseDemoGame,
  createEastRobKongDemoGame,
  createEastSevenPairsDemoGame,
  createEastSelfHuDemoGame,
  createEastThreeGoldDemoGame,
  createEastTripleYouDemoGame,
  createEastTripleYouHuDemoGame,
  createEastYouJinDemoGame,
  createGoldFlowerRerollDemoGame,
  createWallDrawDemoGame,
} from "./scenarios";

describe("deterministic demo scenarios", () => {
  it("creates an East response window with legal Peng and open Kong choices", () => {
    const state = createEastResponseDemoGame();
    const labels = getLegalActions(state).map((action) => action.label);

    expect(state.phase).toBe("discardResponse");
    expect(state.currentSeat).toBe("east");
    expect(state.lastDiscard?.fromSeat).toBe("south");
    expect(labels).toEqual(["公杠", "碰", "过"]);
  });

  it("creates an East Peng scenario that returns to discard after claiming", () => {
    const state = createEastPengDemoGame();
    const labels = getLegalActions(state).map((action) => action.label);

    expect(state.phase).toBe("discardResponse");
    expect(state.currentSeat).toBe("east");
    expect(state.lastDiscard?.fromSeat).toBe("south");
    expect(labels).toEqual(["碰", "过"]);

    const afterPeng = reduceGame(state, { type: "peng", seat: "east" });

    expect(afterPeng.phase).toBe("discard");
    expect(afterPeng.currentSeat).toBe("east");
    expect(afterPeng.pendingResponses).toEqual([]);
    expect(afterPeng.lastDiscard).toBeUndefined();
    expect(afterPeng.players.east.melds[0]).toMatchObject({ type: "peng", fromSeat: "south", addedKongForbidden: false });
    expect(afterPeng.players.east.melds[0].tiles).toHaveLength(3);
    expect(afterPeng.players.east.score).toBe(120);
    expect(afterPeng.players.south.score).toBe(96);
    expect(getLegalActions(afterPeng).map((action) => action.label)).toContain("出牌");
    expect(afterPeng.logs[0].text).toContain("碰 五万");
  });

  it("creates an East open-Kong scoring scenario with replacement draw", () => {
    const state = createEastOpenKongDemoGame();
    const labels = getLegalActions(state).map((action) => action.label);

    expect(state.phase).toBe("discardResponse");
    expect(state.currentSeat).toBe("east");
    expect(state.lastDiscard?.fromSeat).toBe("south");
    expect(labels).toEqual(["公杠", "碰", "过"]);

    const afterKong = reduceGame(state, { type: "openKong", seat: "east" });

    expect(afterKong.phase).toBe("draw");
    expect(afterKong.pendingDraw).toEqual({ seat: "east", source: "kongReplacement", kongType: "openKong" });
    expect(afterKong.players.east.melds[0]).toMatchObject({ type: "openKong", fromSeat: "south" });
    expect(afterKong.players.east.melds[0].tiles).toHaveLength(4);
    expect(afterKong.players.east.score).toBe(126);
    expect(afterKong.players.south.score).toBe(94);
    expect(afterKong.players.west.score).toBe(102);
    expect(afterKong.players.north.score).toBe(86);
    expect(afterKong.logs[0].text).toContain("公杠 五万");
  });

  it("creates an East self-Hu scenario with a legal Hu choice", () => {
    const state = createEastSelfHuDemoGame();
    const labels = getLegalActions(state).map((action) => action.label);

    expect(state.phase).toBe("dealerDiscard");
    expect(state.currentSeat).toBe("east");
    expect(labels).toContain("胡");
  });

  it("creates an East seven-pairs scenario with a pattern-tagged Hu settlement", () => {
    const state = createEastSevenPairsDemoGame();
    const labels = getLegalActions(state).map((action) => action.label);

    expect(state.phase).toBe("dealerDiscard");
    expect(state.currentSeat).toBe("east");
    expect(labels).toContain("胡");

    const afterHu = reduceGame(state, { type: "hu", seat: "east" });

    expect(afterHu.settlement).toMatchObject({
      type: "win",
      winner: "east",
      winType: "selfDraw",
      winPattern: "sevenPairs",
    });
    expect(afterHu.settlement?.summary).toContain("七对自摸");
  });

  it("creates an East gold seven-pairs scenario where gold completes the seventh pair", () => {
    const state = createEastGoldSevenPairsDemoGame();
    const labels = getLegalActions(state).map((action) => action.label);

    expect(state.phase).toBe("dealerDiscard");
    expect(state.currentSeat).toBe("east");
    expect(state.goldTile?.honor).toBe("red");
    expect(labels).toContain("胡");
    expect(labels).toContain("游金");

    const afterHu = reduceGame(state, { type: "hu", seat: "east" });

    expect(afterHu.settlement).toMatchObject({
      type: "win",
      winner: "east",
      winType: "selfDraw",
      winPattern: "sevenPairs",
    });
    expect(afterHu.settlement?.summary).toContain("七对自摸");
  });

  it("creates an East concealed-Kong scoring scenario with replacement draw", () => {
    const state = createEastConcealedKongDemoGame();
    const legalKong = getLegalActions(state).find((action) => action.type === "concealedKong");

    expect(state.phase).toBe("dealerDiscard");
    expect(state.currentSeat).toBe("east");
    expect(legalKong).toMatchObject({ label: "暗杠", seat: "east" });
    if (legalKong?.type !== "concealedKong") throw new Error("Missing concealed Kong action");

    const afterKong = reduceGame(state, { type: "concealedKong", seat: "east", tileIds: legalKong.tileIds });

    expect(afterKong.phase).toBe("draw");
    expect(afterKong.pendingDraw).toEqual({ seat: "east", source: "kongReplacement", kongType: "concealedKong" });
    expect(afterKong.players.east.melds[0]).toMatchObject({ type: "concealedKong" });
    expect(afterKong.players.east.score).toBe(132);
    expect(afterKong.players.south.score).toBe(92);
    expect(afterKong.players.west.score).toBe(100);
    expect(afterKong.players.north.score).toBe(84);
    expect(afterKong.logs[0].text).toContain("暗杠 五万");
  });

  it("creates an East added-Kong scoring scenario with replacement draw", () => {
    const state = createEastAddedKongDemoGame();
    const legalKong = getLegalActions(state).find((action) => action.type === "addedKong");

    expect(state.phase).toBe("dealerDiscard");
    expect(state.currentSeat).toBe("east");
    expect(state.players.east.melds[0]).toMatchObject({ type: "peng", fromSeat: "south" });
    expect(legalKong).toMatchObject({ label: "补杠", seat: "east" });
    if (legalKong?.type !== "addedKong") throw new Error("Missing added Kong action");

    const afterKong = reduceGame(state, {
      type: "addedKong",
      seat: "east",
      tileId: legalKong.tileId,
      meldId: legalKong.meldId,
    });

    expect(afterKong.phase).toBe("draw");
    expect(afterKong.pendingDraw).toEqual({ seat: "east", source: "kongReplacement", kongType: "addedKong" });
    expect(afterKong.players.east.melds[0]).toMatchObject({ type: "openKong", fromSeat: "south" });
    expect(afterKong.players.east.melds[0].tiles).toHaveLength(4);
    expect(afterKong.players.east.score).toBe(126);
    expect(afterKong.players.south.score).toBe(94);
    expect(afterKong.players.west.score).toBe(102);
    expect(afterKong.players.north.score).toBe(86);
    expect(afterKong.logs[0].text).toContain("补杠 五万");
  });

  it("creates an East three-gold scenario without a standalone Hu choice", () => {
    const state = createEastThreeGoldDemoGame();
    const labels = getLegalActions(state).map((action) => action.label);

    expect(state.phase).toBe("dealerDiscard");
    expect(state.currentSeat).toBe("east");
    expect(state.goldTile?.honor).toBe("red");
    expect(labels).not.toContain("胡");
    expect(labels).toContain("出牌");
  });

  it("creates an East You Jin scenario with a legal You Jin choice", () => {
    const state = createEastYouJinDemoGame();
    const labels = getLegalActions(state).map((action) => action.label);

    expect(state.phase).toBe("dealerDiscard");
    expect(state.currentSeat).toBe("east");
    expect(state.goldTile?.honor).toBe("red");
    expect(labels).toContain("游金");
  });

  it("creates an East Double You scenario with a legal upgrade choice", () => {
    const state = createEastDoubleYouDemoGame();
    const labels = getLegalActions(state).map((action) => action.label);
    const doubleYou = getLegalActions(state).find((action) => action.type === "youJin");

    expect(state.phase).toBe("dealerDiscard");
    expect(state.currentSeat).toBe("east");
    expect(state.youJin).toEqual({ seat: "east", level: 1 });
    expect(state.goldTile?.honor).toBe("red");
    expect(labels).toContain("胡");
    expect(labels).toContain("双游");
    expect(doubleYou).toMatchObject({ label: "双游", seat: "east", level: 2 });
    if (doubleYou?.type !== "youJin") throw new Error("Missing Double You action");

    const upgraded = reduceGame(state, { type: "youJin", seat: "east", tileId: doubleYou.tileIds[0], level: 2 });

    expect(upgraded.youJin).toEqual({ seat: "east", level: 2 });
    expect(upgraded.phase).toBe("draw");
  });

  it("creates an East Triple You scenario with a legal upgrade choice", () => {
    const state = createEastTripleYouDemoGame();
    const labels = getLegalActions(state).map((action) => action.label);
    const tripleYou = getLegalActions(state).find((action) => action.type === "youJin");

    expect(state.phase).toBe("dealerDiscard");
    expect(state.currentSeat).toBe("east");
    expect(state.youJin).toEqual({ seat: "east", level: 2 });
    expect(state.goldTile?.honor).toBe("red");
    expect(labels).toContain("胡");
    expect(labels).toContain("三游");
    expect(tripleYou).toMatchObject({ label: "三游", seat: "east", level: 3 });
    if (tripleYou?.type !== "youJin") throw new Error("Missing Triple You action");

    const upgraded = reduceGame(state, { type: "youJin", seat: "east", tileId: tripleYou.tileIds[0], level: 3 });

    expect(upgraded.youJin).toEqual({ seat: "east", level: 3 });
    expect(upgraded.phase).toBe("draw");
  });

  it("creates an East Double You Hu settlement scenario", () => {
    const state = createEastDoubleYouHuDemoGame();
    const labels = getLegalActions(state).map((action) => action.label);

    expect(state.phase).toBe("dealerDiscard");
    expect(state.currentSeat).toBe("east");
    expect(state.youJin).toEqual({ seat: "east", level: 2 });
    expect(labels).toContain("胡");

    const afterHu = reduceGame(state, { type: "hu", seat: "east" });

    expect(afterHu.settlement).toMatchObject({ type: "win", winner: "east", winType: "doubleYou", basePoints: 8 });
    expect(afterHu.settlement?.summary).toContain("双游");
  });

  it("creates an East Triple You Hu settlement scenario", () => {
    const state = createEastTripleYouHuDemoGame();
    const labels = getLegalActions(state).map((action) => action.label);

    expect(state.phase).toBe("dealerDiscard");
    expect(state.currentSeat).toBe("east");
    expect(state.youJin).toEqual({ seat: "east", level: 3 });
    expect(labels).toContain("胡");

    const afterHu = reduceGame(state, { type: "hu", seat: "east" });

    expect(afterHu.settlement).toMatchObject({ type: "win", winner: "east", winType: "tripleYou", basePoints: 16 });
    expect(afterHu.settlement?.summary).toContain("三游");
  });

  it("creates an East flower-Kong scenario that scores after flower replacement", () => {
    const state = createEastFlowerKongDemoGame();
    const labels = getLegalActions(state).map((action) => action.label);

    expect(state.phase).toBe("flowerReplacement");
    expect(state.currentSeat).toBe("east");
    expect(labels).toEqual(["补花"]);

    const afterFlower = advanceSystemUntilDecision(reduceGame(state, { type: "replaceFlower", seat: "east" }));

    expect(afterFlower.phase).toBe("discard");
    expect(afterFlower.players.east.flowerKongSets).toEqual(["season"]);
    expect(afterFlower.players.east.score).toBe(126);
    expect(afterFlower.players.south.score).toBe(94);
    expect(afterFlower.players.west.score).toBe(102);
    expect(afterFlower.players.north.score).toBe(86);
    expect(afterFlower.logs.some((entry) => entry.text.includes("花杠 春夏秋冬"))).toBe(true);
  });

  it("creates a gold flower reroll scenario that assigns the flower to dealer and reveals a non-flower gold", () => {
    const state = createGoldFlowerRerollDemoGame();

    expect(state.phase).toBe("goldReveal");
    expect(state.currentSeat).toBe("east");
    expect(getLegalActions(state).map((action) => action.label)).toEqual(["翻金"]);

    const afterReveal = reduceGame(state, { type: "revealGold" });

    expect(afterReveal.phase).toBe("dealerDiscard");
    expect(afterReveal.goldTile?.honor).toBe("red");
    expect(afterReveal.players.east.flowers.map((tile) => tile.flower)).toEqual(["summer", "autumn", "winter", "spring"]);
    expect(afterReveal.players.east.flowerKongSets).toEqual(["season"]);
    expect(afterReveal.players.east.score).toBe(126);
    expect(afterReveal.players.south.score).toBe(94);
    expect(afterReveal.players.west.score).toBe(102);
    expect(afterReveal.players.north.score).toBe(86);
    expect(afterReveal.logs.some((entry) => entry.text.includes("翻到花牌 春"))).toBe(true);
    expect(afterReveal.logs.some((entry) => entry.text.includes("翻金为 红中"))).toBe(true);
  });

  it("creates an East rob-kong scenario without a legal Hu choice", () => {
    const state = createEastRobKongDemoGame();
    const labels = getLegalActions(state).map((action) => action.label);

    expect(state.phase).toBe("discardResponse");
    expect(state.currentSeat).toBe("east");
    expect(state.pendingAddedKong?.seat).toBe("south");
    expect(labels).toEqual(["过"]);
  });

  it("creates an East Qiang Jin scenario without a legal Hu choice", () => {
    const state = createEastQiangJinDemoGame();
    const labels = getLegalActions(state).map((action) => action.label);

    expect(state.phase).toBe("discardResponse");
    expect(state.currentSeat).toBe("east");
    expect(state.pendingSpecialWins).toEqual([{ seat: "east", winType: "qiangJin" }]);
    expect(state.goldTile?.honor).toBe("red");
    expect(labels).toEqual(["过"]);
  });

  it("creates a wall-draw settlement scenario with a next-round choice", () => {
    const state = createWallDrawDemoGame();
    const labels = getLegalActions(state).map((action) => action.label);

    expect(state.phase).toBe("roundEnded");
    expect(state.settlement).toMatchObject({ type: "draw", dealerContinues: true, nextDealer: "east" });
    expect(state.settlement?.summary).toContain("流局");
    expect(labels).toEqual(["下一局"]);
  });
});
