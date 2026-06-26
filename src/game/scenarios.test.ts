import { describe, expect, it } from "vitest";
import { advanceSystemUntilDecision, getLegalActions, reduceGame } from "./engine";
import {
  createEastFlowerKongDemoGame,
  createEastQiangJinDemoGame,
  createEastResponseDemoGame,
  createEastRobKongDemoGame,
  createEastSevenPairsDemoGame,
  createEastSelfHuDemoGame,
  createEastThreeGoldDemoGame,
  createEastYouJinDemoGame,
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

  it("creates an East three-gold scenario with a legal Hu choice", () => {
    const state = createEastThreeGoldDemoGame();
    const labels = getLegalActions(state).map((action) => action.label);

    expect(state.phase).toBe("dealerDiscard");
    expect(state.currentSeat).toBe("east");
    expect(state.goldTile?.honor).toBe("red");
    expect(labels).toContain("胡");
  });

  it("creates an East You Jin scenario with a legal You Jin choice", () => {
    const state = createEastYouJinDemoGame();
    const labels = getLegalActions(state).map((action) => action.label);

    expect(state.phase).toBe("dealerDiscard");
    expect(state.currentSeat).toBe("east");
    expect(state.goldTile?.honor).toBe("red");
    expect(labels).toContain("游金");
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

  it("creates an East rob-kong scenario with a legal Hu choice", () => {
    const state = createEastRobKongDemoGame();
    const labels = getLegalActions(state).map((action) => action.label);

    expect(state.phase).toBe("discardResponse");
    expect(state.currentSeat).toBe("east");
    expect(state.pendingAddedKong?.seat).toBe("south");
    expect(labels).toEqual(["胡", "过"]);
  });

  it("creates an East Qiang Jin scenario with a legal Hu choice", () => {
    const state = createEastQiangJinDemoGame();
    const labels = getLegalActions(state).map((action) => action.label);

    expect(state.phase).toBe("discardResponse");
    expect(state.currentSeat).toBe("east");
    expect(state.pendingSpecialWins).toEqual([{ seat: "east", winType: "qiangJin" }]);
    expect(state.goldTile?.honor).toBe("red");
    expect(labels).toEqual(["胡", "过"]);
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
