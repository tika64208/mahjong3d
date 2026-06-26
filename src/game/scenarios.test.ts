import { describe, expect, it } from "vitest";
import { getLegalActions } from "./engine";
import {
  createEastQiangJinDemoGame,
  createEastResponseDemoGame,
  createEastRobKongDemoGame,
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
