import { useEffect, useMemo, useState } from "react";
import { GameHud } from "./components/hud/GameHud";
import { MahjongScene } from "./components/scene/MahjongScene";
import {
  advanceSystemUntilDecision,
  createGame,
  getLegalActions,
  reduceGame,
  setHosted,
  stepHosted,
} from "./game/engine";
import { toGameView } from "./game/presentation";
import type { GameAction, GameState, LegalAction, Seat } from "./game/types";
import { SEAT_ORDER } from "./game/tiles";

const initialHosted: Record<Seat, boolean> = {
  east: false,
  south: true,
  west: true,
  north: true,
};

function createInitialDemoGame() {
  return advanceSystemUntilDecision(createGame(initialHosted));
}

function legalActionLabels(actions: LegalAction[]) {
  return actions.map((action) => action.label);
}

function findActionByLabel(actions: LegalAction[], label: string) {
  return actions.find((action) => action.label === label);
}

function findDiscardAction(actions: LegalAction[], seat: Seat) {
  return actions.find((action): action is Extract<LegalAction, { type: "discard" }> => action.type === "discard" && action.seat === seat);
}

function toGameAction(state: GameState, action: LegalAction): GameAction | undefined {
  if (action.type === "draw") return { type: "draw", seat: action.seat };
  if (action.type === "replaceFlower") return { type: "replaceFlower", seat: action.seat };
  if (action.type === "revealGold") return { type: "revealGold" };
  if (action.type === "hu") return { type: "hu", seat: action.seat };
  if (action.type === "peng") return { type: "peng", seat: action.seat };
  if (action.type === "openKong") return { type: "openKong", seat: action.seat };
  if (action.type === "concealedKong") return { type: "concealedKong", seat: action.seat, tileIds: action.tileIds };
  if (action.type === "addedKong") return { type: "addedKong", seat: action.seat, tileId: action.tileId, meldId: action.meldId };
  if (action.type === "pass") return { type: "pass", seat: action.seat };
  if (action.type === "discard") {
    const player = state.players[action.seat];
    const preferredTile = player.drawnTile && action.tileIds.includes(player.drawnTile.id) ? player.drawnTile.id : action.tileIds[0];
    if (!preferredTile) return undefined;
    return { type: "discard", seat: action.seat, tileId: preferredTile };
  }
  return undefined;
}

export default function App() {
  const [gameState, setGameState] = useState(createInitialDemoGame);
  const [running, setRunning] = useState(false);
  const [revealRobots, setRevealRobots] = useState(false);
  const [selectedAction, setSelectedAction] = useState("出牌");
  const [selectedTileId, setSelectedTileId] = useState<string | undefined>();

  const view = useMemo(() => toGameView(gameState), [gameState]);
  const legalActions = useMemo(() => getLegalActions(gameState), [gameState]);
  const legalLabels = useMemo(() => legalActionLabels(legalActions), [legalActions]);
  const humanDiscardAction = useMemo(() => findDiscardAction(legalActions, "east"), [legalActions]);
  const playableTileIds = useMemo(() => humanDiscardAction?.tileIds ?? [], [humanDiscardAction]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setGameState((state) => stepHosted(state));
    }, 850);
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (selectedTileId && !playableTileIds.includes(selectedTileId)) setSelectedTileId(undefined);
  }, [playableTileIds, selectedTileId]);

  function toggleSeat(seat: Seat) {
    setGameState((state) => setHosted(state, seat, !state.players[seat].hosted));
  }

  function toggleAllHosted() {
    const allHosted = SEAT_ORDER.every((seat) => gameState.players[seat].hosted);
    const nextHosted = !allHosted;
    setGameState((state) => {
      return SEAT_ORDER.reduce((next, seat) => setHosted(next, seat, nextHosted), state);
    });
    setSelectedTileId(undefined);
    setRunning(nextHosted);
  }

  function runStep() {
    setSelectedTileId(undefined);
    setGameState((state) => stepHosted(state));
  }

  function resetDemo() {
    setGameState(createInitialDemoGame());
    setRunning(false);
    setRevealRobots(false);
    setSelectedAction("出牌");
    setSelectedTileId(undefined);
  }

  function chooseAction(label: string) {
    setSelectedAction(label);
    const legalAction = findActionByLabel(legalActions, label);
    if (!legalAction) return;

    const gameAction = toGameAction(gameState, legalAction);
    if (!gameAction) return;

    setSelectedTileId(undefined);
    setGameState((state) => advanceSystemUntilDecision(reduceGame(state, gameAction)));
  }

  function chooseTile(tileId: string) {
    if (!humanDiscardAction?.tileIds.includes(tileId)) return;
    setSelectedAction("出牌");

    if (selectedTileId !== tileId) {
      setSelectedTileId(tileId);
      return;
    }

    setSelectedTileId(undefined);
    setGameState((state) => advanceSystemUntilDecision(reduceGame(state, { type: "discard", seat: "east", tileId })));
  }

  return (
    <div className="app-shell">
      <div className="scene-layer">
        <MahjongScene
          players={view.players}
          activeSeat={view.activeSeat}
          revealRobots={revealRobots}
          wallCount={view.wallCount}
          playableTileIds={playableTileIds}
          selectedTileId={selectedTileId}
          onTileClick={chooseTile}
          onClearTileSelection={() => setSelectedTileId(undefined)}
        />
      </div>

      <GameHud
        view={view}
        running={running}
        revealRobots={revealRobots}
        selectedAction={selectedAction}
        legalActionLabels={legalLabels}
        onToggleSeat={toggleSeat}
        onToggleAllHosted={toggleAllHosted}
        onToggleRunning={() => setRunning((value) => !value)}
        onStep={runStep}
        onToggleRevealRobots={() => setRevealRobots((value) => !value)}
        onReset={resetDemo}
        onAction={chooseAction}
      />
    </div>
  );
}
