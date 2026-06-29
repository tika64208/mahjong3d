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

  it("settles You Jin with self-paid payments", () => {
    expect(buildWinDeltas({ winner: "south", dealer: "east", winType: "youJin" })).toEqual([
      { seat: "east", delta: -8, reason: "单游支付" },
      { seat: "south", delta: 16, reason: "单游收入" },
      { seat: "west", delta: -4, reason: "单游支付" },
      { seat: "north", delta: -4, reason: "单游支付" },
    ]);
  });

  it("settles Triple You with the highest self-paid base points", () => {
    expect(buildWinDeltas({ winner: "west", dealer: "east", winType: "tripleYou" })).toEqual([
      { seat: "east", delta: -32, reason: "三游支付" },
      { seat: "south", delta: -16, reason: "三游支付" },
      { seat: "west", delta: 64, reason: "三游收入" },
      { seat: "north", delta: -16, reason: "三游支付" },
    ]);
  });
});
