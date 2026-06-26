import { describe, expect, it } from "vitest";
import { buildWinDeltas, LONGYAN_WIN_BASE_POINTS } from "./scoring";

describe("Longyan scoring table", () => {
  it("exposes the current Longyan win base point table", () => {
    expect(LONGYAN_WIN_BASE_POINTS).toEqual({
      discard: 1,
      selfDraw: 2,
      robKong: 2,
      qiangJin: 4,
      youJin: 4,
      threeGold: 4,
      doubleYou: 8,
      tripleYou: 16,
    });
  });

  it("doubles payments when the dealer self-draws", () => {
    expect(buildWinDeltas({ winner: "east", dealer: "east", winType: "selfDraw" })).toEqual([
      { seat: "east", delta: 12, reason: "自摸收入" },
      { seat: "south", delta: -4, reason: "自摸支付" },
      { seat: "west", delta: -4, reason: "自摸支付" },
      { seat: "north", delta: -4, reason: "自摸支付" },
    ]);
  });

  it("settles discard Hu with every non-winner paying and the discarder paying extra", () => {
    expect(buildWinDeltas({ winner: "south", dealer: "east", winType: "discard", discarder: "east" })).toEqual([
      { seat: "east", delta: -3, reason: "点炮支付" },
      { seat: "south", delta: 5, reason: "点炮胡收入" },
      { seat: "west", delta: -1, reason: "点炮连带支付" },
      { seat: "north", delta: -1, reason: "点炮连带支付" },
    ]);
  });

  it("settles rob-kong Hu as full payment by the robbed player", () => {
    expect(buildWinDeltas({ winner: "west", dealer: "east", winType: "robKong", discarder: "south" })).toEqual([
      { seat: "east", delta: 0, reason: "未结算" },
      { seat: "south", delta: -8, reason: "抢杠全包支付" },
      { seat: "west", delta: 8, reason: "抢杠收入" },
      { seat: "north", delta: 0, reason: "未结算" },
    ]);
  });
});
