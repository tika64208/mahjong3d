import { describe, expect, it } from "vitest";
import { toGameView } from "../game/presentation";
import { createEastResponseDemoGame, createEastSelfHuDemoGame } from "../game/scenarios";
import { actionDisplayLabel, localizeGameView, tileDisplayLabel, translateChineseGameText } from "./gameText";

describe("i18n game text adapter", () => {
  it("translates canonical action labels without changing engine-facing labels", () => {
    expect(actionDisplayLabel("出牌", "en")).toBe("Discard");
    expect(actionDisplayLabel("出牌", "zh")).toBe("出牌");
    expect(actionDisplayLabel("双游", "en")).toBe("Double You");
  });

  it("keeps tile labels canonical for texture lookup while localizing display fields", () => {
    const rawView = toGameView(createEastSelfHuDemoGame());
    const localizedView = localizeGameView(rawView, "en");

    expect(localizedView.players.east.seatLabel).toBe("East");
    expect(localizedView.players.east.name).toBe("You");
    expect(localizedView.players.east.hand[0]?.label).toBe(rawView.players.east.hand[0]?.label);
    expect(localizedView.goldLabel).toBe(tileDisplayLabel(rawView.goldTile?.label, "en"));
  });

  it("localizes 3D scene cue text while preserving canonical tile labels", () => {
    const rawView = toGameView(createEastResponseDemoGame());
    const localizedView = localizeGameView(
      {
        ...rawView,
        actionCue: {
          kind: "discard",
          label: "出",
          accent: "#f39a7d",
          text: "南家打出 五万。",
          seat: "south",
          seatLabel: "南家",
        },
      },
      "en",
    );

    expect(localizedView.actionCue?.label).toBe("Out");
    expect(localizedView.responseCue?.title).toBe("East response");
    expect(localizedView.responseCue?.detail).toContain("South discards 5 Wan");
  });

  it("translates common log and settlement fragments", () => {
    expect(translateChineseGameText("系统：计分 东家 +12（自摸收入）。", "en")).toBe("System: scoring East +12 (self-draw income).");
    expect(translateChineseGameText("南家：公杠 五万。", "en")).toBe("South: open Kong 5 Wan.");
  });
});
