import { describe, expect, it } from "vitest";
import { reduceGame } from "./engine";
import { toGameView } from "./presentation";
import {
  createEastPengDemoGame,
  createEastQiangJinDemoGame,
  createEastResponseDemoGame,
  createEastRobKongDemoGame,
  createEastSevenPairsDemoGame,
  createWallDrawDemoGame,
} from "./scenarios";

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

  it("exposes discard response details for the 3D response cue", () => {
    const view = toGameView(createEastResponseDemoGame());

    expect(view.responseCue).toMatchObject({
      responder: "east",
      responderLabel: "东家",
      title: "东家响应",
      accent: "kong",
      tile: { label: "五万" },
    });
    expect(view.responseCue?.detail).toContain("南家打出 五万");
    expect(view.responseCue?.detail).toContain("公杠 / 碰 / 过");
  });

  it("keeps the responding discard visible as a temporary tile before it is committed", () => {
    const responseState = createEastResponseDemoGame();
    const responseView = toGameView(responseState);

    expect(responseView.players.south.discards).toHaveLength(0);
    expect(responseView.players.south.pendingDiscard).toMatchObject({ label: "五万" });

    const afterPassView = toGameView(reduceGame(responseState, { type: "pass", seat: "east" }));

    expect(afterPassView.players.south.pendingDiscard).toBeUndefined();
    expect(afterPassView.players.south.discards.map((tile) => tile.label)).toContain("五万");
  });

  it("exposes opening special-win details for the 3D response cue", () => {
    const view = toGameView(createEastQiangJinDemoGame());

    expect(view.responseCue).toMatchObject({
      responder: "east",
      responderLabel: "东家",
      title: "抢金响应",
      detail: "东家 可胡 / 过",
      accent: "special",
    });
    expect(view.responseCue?.tile).toBeUndefined();
  });

  it("exposes rob-kong response details for the 3D response cue", () => {
    const view = toGameView(createEastRobKongDemoGame());

    expect(view.responseCue).toMatchObject({
      responder: "east",
      title: "东家响应",
      accent: "win",
      tile: { label: "五万" },
    });
    expect(view.responseCue?.detail).toContain("南家补杠 五万");
    expect(view.responseCue?.detail).toContain("胡 / 过");
  });

  it("exposes structured latest-action details for the 3D action cue", () => {
    const discardState = createEastSevenPairsDemoGame();
    const afterDiscard = toGameView(reduceGame(discardState, { type: "discard", seat: "east", tileId: discardState.players.east.hand[0].id }));
    const afterPeng = toGameView(reduceGame(createEastPengDemoGame(), { type: "peng", seat: "east" }));
    const afterPass = toGameView(reduceGame(createEastResponseDemoGame(), { type: "pass", seat: "east" }));

    expect(afterDiscard.actionCue).toMatchObject({ kind: "discard", seat: "east", seatLabel: "东家", label: "出" });
    expect(afterPeng.actionCue).toMatchObject({ kind: "peng", seat: "east", seatLabel: "东家", label: "碰" });
    expect(afterPass.actionCue).toMatchObject({ kind: "pass", seat: "east", seatLabel: "东家", label: "过" });
  });
});
