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
import { createLongyanDeck } from "./tiles";
import type { Tile } from "./types";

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

  it("marks White replacement as gold and sorts it beside the gold tile type", () => {
    const deck = createLongyanDeck();
    const gold = takeTileByCode(deck, "8p");
    const state = createEastSevenPairsDemoGame();
    const view = toGameView({
      ...state,
      goldTile: gold,
      goldIndicator: gold,
      players: {
        ...state.players,
        east: {
          ...state.players.east,
          hand: ["9p", "white", "7p", "8p", "1m"].map((code) => takeTileByCode(deck, code)),
          drawnTile: undefined,
        },
      },
    });

    expect(view.players.east.hand.map((tile) => tile.label)).toEqual(["一万", "七筒", "八筒", "白", "九筒"]);
    expect(view.players.east.hand.filter((tile) => tile.kind === "gold").map((tile) => tile.label)).toEqual(["八筒", "白"]);
  });

  it("exposes disabled opening special-win details for the 3D response cue", () => {
    const view = toGameView(createEastQiangJinDemoGame());

    expect(view.responseCue).toMatchObject({
      responder: "east",
      responderLabel: "东家",
      title: "抢金已禁用",
      detail: "东家 半自磨规则只能过",
      accent: "pass",
    });
    expect(view.responseCue?.tile).toBeUndefined();
  });

  it("exposes disabled rob-kong response details for the 3D response cue", () => {
    const view = toGameView(createEastRobKongDemoGame());

    expect(view.responseCue).toMatchObject({
      responder: "east",
      title: "东家响应",
      accent: "pass",
      tile: { label: "五万" },
    });
    expect(view.responseCue?.detail).toContain("南家补杠 五万");
    expect(view.responseCue?.detail).toContain("过");
    expect(view.responseCue?.detail).not.toContain("胡");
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

function takeTileByCode(deck: Tile[], code: string): Tile {
  const index = deck.findIndex((tile) => {
    if (code.endsWith("m")) return tile.suit === "wan" && tile.rank === Number(code[0]);
    if (code.endsWith("p")) return tile.suit === "tong" && tile.rank === Number(code[0]);
    if (code.endsWith("s")) return tile.suit === "tiao" && tile.rank === Number(code[0]);
    if (code === "white") return tile.suit === "dragon" && tile.honor === "white";
    return false;
  });
  if (index < 0) throw new Error(`Missing tile ${code}`);
  const [tile] = deck.splice(index, 1);
  return tile;
}
