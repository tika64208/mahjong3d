import { advanceSystemUntilDecision, createGame, reduceGame } from "./engine";
import type { GameAction, GamePhase, GameState, Seat } from "./types";

export type ReplaySpec = {
  version: 1;
  seed: number;
  hosted: Record<Seat, boolean>;
  autoAdvance: boolean;
  actions: GameAction[];
};

export type ReplayStep = {
  index: number;
  action: GameAction;
  before: ReplaySnapshot;
  after: ReplaySnapshot;
};

export type ReplaySnapshot = {
  phase: GamePhase;
  currentSeat: Seat;
  round: number;
  logHead?: string;
};

export type ReplayResult = {
  spec: ReplaySpec;
  initialState: GameState;
  finalState: GameState;
  steps: ReplayStep[];
};

export function createReplaySpec({
  seed = 20260715,
  hosted,
  actions,
  autoAdvance = true,
}: {
  seed?: number;
  hosted: Record<Seat, boolean>;
  actions: GameAction[];
  autoAdvance?: boolean;
}): ReplaySpec {
  return {
    version: 1,
    seed,
    hosted,
    autoAdvance,
    actions,
  };
}

export function replayGame(spec: ReplaySpec): ReplayResult {
  let state = spec.autoAdvance ? advanceSystemUntilDecision(createGame(spec.hosted, spec.seed)) : createGame(spec.hosted, spec.seed);
  const initialState = state;
  const steps: ReplayStep[] = [];

  for (const [index, action] of spec.actions.entries()) {
    const before = snapshot(state);
    state = reduceGame(state, action);
    if (spec.autoAdvance) state = advanceSystemUntilDecision(state);
    steps.push({ index, action, before, after: snapshot(state) });
  }

  return { spec, initialState, finalState: state, steps };
}

export function exportReplay(spec: ReplaySpec): string {
  return `${JSON.stringify(spec, null, 2)}\n`;
}

export function importReplay(json: string): ReplaySpec {
  const parsed: unknown = JSON.parse(json);
  if (!isReplaySpec(parsed)) throw new Error("Invalid replay spec");
  return parsed;
}

function snapshot(state: GameState): ReplaySnapshot {
  return {
    phase: state.phase,
    currentSeat: state.currentSeat,
    round: state.round,
    logHead: state.logs[0]?.text,
  };
}

function isReplaySpec(value: unknown): value is ReplaySpec {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<ReplaySpec>;
  return (
    candidate.version === 1 &&
    typeof candidate.seed === "number" &&
    typeof candidate.autoAdvance === "boolean" &&
    isHostedMap(candidate.hosted) &&
    Array.isArray(candidate.actions)
  );
}

function isHostedMap(value: unknown): value is Record<Seat, boolean> {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<Record<Seat, unknown>>;
  return (
    typeof candidate.east === "boolean" &&
    typeof candidate.south === "boolean" &&
    typeof candidate.west === "boolean" &&
    typeof candidate.north === "boolean"
  );
}
