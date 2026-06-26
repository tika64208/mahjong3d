import { describe, expect, it } from "vitest";
import { reduceGame } from "./engine";
import { toGameView } from "./presentation";
import { createEastSevenPairsDemoGame, createWallDrawDemoGame } from "./scenarios";

describe("presentation view model", () => {
  it("keeps private robot hands hidden before settlement", () => {
    const view = toGameView(createEastSevenPairsDemoGame());

    expect(view.revealHands).toBe(false);
  });

  it("keeps score-delta reasons for settlement display", () => {
    const settled = reduceGame(createEastSevenPairsDemoGame(), { type: "hu", seat: "east" });
    const view = toGameView(settled);

    expect(view.settlement?.summary).toContain("七对自摸");
    expect(view.settlement).toMatchObject({ type: "win", winner: "east", winnerLabel: "东家" });
    expect(view.revealHands).toBe(true);
    expect(view.settlement?.rows.map((row) => [row.seat, row.reason])).toEqual([
      ["east", "自摸收入"],
      ["south", "自摸支付"],
      ["west", "自摸支付"],
      ["north", "自摸支付"],
    ]);
  });

  it("exposes draw settlement details for the 3D settlement cue", () => {
    const view = toGameView(createWallDrawDemoGame());

    expect(view.revealHands).toBe(true);
    expect(view.settlement).toMatchObject({ type: "draw", winner: undefined, winnerLabel: undefined });
    expect(view.settlement?.summary).toContain("流局");
  });
});
