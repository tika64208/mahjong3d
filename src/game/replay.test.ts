import { describe, expect, it } from "vitest";
import { advanceSystemUntilDecision, createGame, getLegalActions, reduceGame } from "./engine";
import { createReplaySpec, exportReplay, importReplay, replayGame } from "./replay";
import type { Seat } from "./types";

const hosted: Record<Seat, boolean> = {
  east: false,
  south: true,
  west: true,
  north: true,
};

describe("game replay", () => {
  it("replays a deterministic seeded action trace", () => {
    const initial = advanceSystemUntilDecision(createGame(hosted, 20260715));
    const discard = getLegalActions(initial).find((action) => action.type === "discard");
    if (discard?.type !== "discard") throw new Error("Expected discard action");

    const action = { type: "discard" as const, seat: "east" as const, tileId: discard.tileIds[0] };
    const direct = advanceSystemUntilDecision(reduceGame(initial, action));
    const replay = replayGame(createReplaySpec({ seed: 20260715, hosted, actions: [action] }));

    expect(replay.initialState.phase).toBe(initial.phase);
    expect(replay.steps).toHaveLength(1);
    expect(replay.steps[0].before).toMatchObject({ phase: "dealerDiscard", currentSeat: "east" });
    expect(replay.finalState.phase).toBe(direct.phase);
    expect(replay.finalState.currentSeat).toBe(direct.currentSeat);
    expect(replay.finalState.players.east.discards.map((tile) => tile.id)).toEqual(direct.players.east.discards.map((tile) => tile.id));
  });

  it("exports and imports replay specs as stable JSON", () => {
    const spec = createReplaySpec({
      seed: 42,
      hosted,
      actions: [{ type: "pass", seat: "east" }],
      autoAdvance: false,
    });

    const json = exportReplay(spec);

    expect(json).toContain('"version": 1');
    expect(importReplay(json)).toEqual(spec);
  });

  it("rejects malformed replay JSON", () => {
    expect(() => importReplay('{"version":1,"seed":1,"actions":[]}')).toThrow("Invalid replay spec");
  });
});
