import { describe, expect, it } from "vitest";
import { reduceGame } from "./engine";
import { toGameView } from "./presentation";
import { createEastSevenPairsDemoGame } from "./scenarios";

describe("presentation view model", () => {
  it("keeps score-delta reasons for settlement display", () => {
    const settled = reduceGame(createEastSevenPairsDemoGame(), { type: "hu", seat: "east" });
    const view = toGameView(settled);

    expect(view.settlement?.summary).toContain("七对自摸");
    expect(view.settlement?.rows.map((row) => [row.seat, row.reason])).toEqual([
      ["east", "自摸收入"],
      ["south", "自摸支付"],
      ["west", "自摸支付"],
      ["north", "自摸支付"],
    ]);
  });
});
