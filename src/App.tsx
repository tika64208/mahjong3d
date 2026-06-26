import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { GameHud } from "./components/hud/GameHud";
import {
  advanceSystemUntilDecision,
  createGame,
  getLegalActions,
  reduceGame,
  setHosted,
  stepHosted,
} from "./game/engine";
import { toGameView } from "./game/presentation";
import {
  createEastAddedKongDemoGame,
  createEastQiangJinDemoGame,
  createEastConcealedKongDemoGame,
  createEastDoubleYouDemoGame,
  createEastDoubleYouHuDemoGame,
  createEastFlowerKongDemoGame,
  createEastGoldSevenPairsDemoGame,
  createEastOpenKongDemoGame,
  createEastPengDemoGame,
  createEastResponseDemoGame,
  createEastRobKongDemoGame,
  createEastSevenPairsDemoGame,
  createEastSelfHuDemoGame,
  createEastThreeGoldDemoGame,
  createEastTripleYouDemoGame,
  createEastTripleYouHuDemoGame,
  createEastYouJinDemoGame,
  createGoldFlowerRerollDemoGame,
  createWallDrawDemoGame,
} from "./game/scenarios";
import type { GameAction, GameState, LegalAction, Seat } from "./game/types";
import { SEAT_ORDER, seatLabel, tileLabel } from "./game/tiles";
import { DEFAULT_MAHJONG_SKIN_ID, isMahjongSkinId, mahjongSkins, type MahjongSkinId } from "./mahjongSkins";

const MahjongScene = lazy(() => import("./components/scene/MahjongScene").then((module) => ({ default: module.MahjongScene })));

const RESPONSE_SECONDS = 8;

const hostedSpeedOptions = [
  { label: "慢", intervalMs: 1300 },
  { label: "中", intervalMs: 850 },
  { label: "快", intervalMs: 420 },
] as const;

type HostedSpeedLabel = (typeof hostedSpeedOptions)[number]["label"];

const demoScenarios = [
  { id: "default", label: "普通" },
  { id: "east-response", label: "响应" },
  { id: "east-peng", label: "碰" },
  { id: "east-open-kong", label: "公杠" },
  { id: "east-self-hu", label: "自摸" },
  { id: "east-seven-pairs", label: "七对" },
  { id: "east-gold-seven-pairs", label: "金七" },
  { id: "east-concealed-kong", label: "暗杠" },
  { id: "east-added-kong", label: "补杠" },
  { id: "east-you-jin", label: "游金" },
  { id: "east-double-you", label: "双游" },
  { id: "east-triple-you", label: "三游" },
  { id: "east-double-you-hu", label: "双胡" },
  { id: "east-triple-you-hu", label: "三胡" },
  { id: "east-flower-kong", label: "花杠" },
  { id: "gold-flower-reroll", label: "翻花" },
  { id: "east-three-gold", label: "三金" },
  { id: "east-qiang-jin", label: "抢金" },
  { id: "east-rob-kong", label: "抢杠" },
  { id: "wall-draw", label: "流局" },
] as const;

type DemoScenarioId = (typeof demoScenarios)[number]["id"];

const initialHosted: Record<Seat, boolean> = {
  east: false,
  south: true,
  west: true,
  north: true,
};

function scenarioFromUrl(): DemoScenarioId {
  const scenario = new URLSearchParams(window.location.search).get("scenario");
  return demoScenarios.some((option) => option.id === scenario) ? (scenario as DemoScenarioId) : "default";
}

function skinFromUrl(): MahjongSkinId {
  const skin = new URLSearchParams(window.location.search).get("skin");
  return isMahjongSkinId(skin) ? skin : DEFAULT_MAHJONG_SKIN_ID;
}

function createDemoGame(scenario: DemoScenarioId) {
  if (scenario === "east-response") {
    return createEastResponseDemoGame();
  }
  if (scenario === "east-peng") {
    return createEastPengDemoGame();
  }
  if (scenario === "east-open-kong") {
    return createEastOpenKongDemoGame();
  }
  if (scenario === "east-self-hu") {
    return createEastSelfHuDemoGame();
  }
  if (scenario === "east-seven-pairs") {
    return createEastSevenPairsDemoGame();
  }
  if (scenario === "east-gold-seven-pairs") {
    return createEastGoldSevenPairsDemoGame();
  }
  if (scenario === "east-concealed-kong") {
    return createEastConcealedKongDemoGame();
  }
  if (scenario === "east-added-kong") {
    return createEastAddedKongDemoGame();
  }
  if (scenario === "east-three-gold") {
    return createEastThreeGoldDemoGame();
  }
  if (scenario === "east-you-jin") {
    return createEastYouJinDemoGame();
  }
  if (scenario === "east-double-you") {
    return createEastDoubleYouDemoGame();
  }
  if (scenario === "east-triple-you") {
    return createEastTripleYouDemoGame();
  }
  if (scenario === "east-double-you-hu") {
    return createEastDoubleYouHuDemoGame();
  }
  if (scenario === "east-triple-you-hu") {
    return createEastTripleYouHuDemoGame();
  }
  if (scenario === "east-flower-kong") {
    return createEastFlowerKongDemoGame();
  }
  if (scenario === "gold-flower-reroll") {
    return createGoldFlowerRerollDemoGame();
  }
  if (scenario === "east-qiang-jin") {
    return createEastQiangJinDemoGame();
  }
  if (scenario === "east-rob-kong") {
    return createEastRobKongDemoGame();
  }
  if (scenario === "wall-draw") {
    return createWallDrawDemoGame();
  }
  return advanceSystemUntilDecision(createGame(initialHosted));
}

function updateScenarioUrl(scenario: DemoScenarioId) {
  const url = new URL(window.location.href);
  if (scenario === "default") url.searchParams.delete("scenario");
  else url.searchParams.set("scenario", scenario);
  window.history.replaceState(null, "", url);
}

function updateSkinUrl(skinId: MahjongSkinId) {
  const url = new URL(window.location.href);
  if (skinId === DEFAULT_MAHJONG_SKIN_ID) url.searchParams.delete("skin");
  else url.searchParams.set("skin", skinId);
  window.history.replaceState(null, "", url);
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

function isResponseAction(action: LegalAction): action is Extract<LegalAction, { type: "hu" | "peng" | "openKong" | "pass" }> {
  return action.type === "hu" || action.type === "peng" || action.type === "openKong" || action.type === "pass";
}

function toGameAction(state: GameState, action: LegalAction): GameAction | undefined {
  if (action.type === "startRound") return { type: "startRound" };
  if (action.type === "draw") return { type: "draw", seat: action.seat };
  if (action.type === "replaceFlower") return { type: "replaceFlower", seat: action.seat };
  if (action.type === "revealGold") return { type: "revealGold" };
  if (action.type === "hu") return { type: "hu", seat: action.seat };
  if (action.type === "peng") return { type: "peng", seat: action.seat };
  if (action.type === "openKong") return { type: "openKong", seat: action.seat };
  if (action.type === "concealedKong") return { type: "concealedKong", seat: action.seat, tileIds: action.tileIds };
  if (action.type === "addedKong") return { type: "addedKong", seat: action.seat, tileId: action.tileId, meldId: action.meldId };
  if (action.type === "youJin") return { type: "youJin", seat: action.seat, tileId: action.tileIds[0], level: action.level };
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
  const [demoScenario, setDemoScenario] = useState<DemoScenarioId>(() => scenarioFromUrl());
  const [gameState, setGameState] = useState<GameState>(() => createDemoGame(scenarioFromUrl()));
  const [running, setRunning] = useState(false);
  const [revealRobots, setRevealRobots] = useState(false);
  const [selectedAction, setSelectedAction] = useState("出牌");
  const [selectedTileId, setSelectedTileId] = useState<string | undefined>();
  const [responseSeconds, setResponseSeconds] = useState(RESPONSE_SECONDS);
  const [hostedSpeed, setHostedSpeed] = useState<HostedSpeedLabel>("中");
  const [selectedSkinId, setSelectedSkinId] = useState<MahjongSkinId>(() => skinFromUrl());

  const view = useMemo(() => toGameView(gameState), [gameState]);
  const legalActions = useMemo(() => getLegalActions(gameState), [gameState]);
  const legalLabels = useMemo(() => legalActionLabels(legalActions), [legalActions]);
  const humanDiscardAction = useMemo(() => findDiscardAction(legalActions, "east"), [legalActions]);
  const playableTileIds = useMemo(() => humanDiscardAction?.tileIds ?? [], [humanDiscardAction]);
  const revealPrivateTiles = revealRobots || view.revealHands;
  const selectedTileLabel = useMemo(() => {
    if (!selectedTileId) return undefined;
    const eastView = view.players.east;
    return [...eastView.hand, ...(eastView.drawnTile ? [eastView.drawnTile] : [])].find((tile) => tile.id === selectedTileId)?.label;
  }, [selectedTileId, view.players.east]);
  const actionHint = selectedTileLabel
    ? `已选中 ${selectedTileLabel} · 再点确认`
    : playableTileIds.length > 0 && !gameState.players.east.hosted
      ? "等待选择出牌"
      : undefined;
  const humanResponseActions = useMemo(() => {
    if (gameState.phase !== "discardResponse" || gameState.currentSeat !== "east" || gameState.players.east.hosted) return [];
    return legalActions.filter((action) => "seat" in action && action.seat === "east" && isResponseAction(action));
  }, [gameState.currentSeat, gameState.phase, gameState.players.east.hosted, legalActions]);
  const pendingSpecialWin = gameState.pendingSpecialWins?.[0];
  const responseWindowKey =
    humanResponseActions.length > 0
      ? `${gameState.currentSeat}-${pendingSpecialWin?.winType ?? gameState.pendingAddedKong?.tile.id ?? gameState.lastDiscard?.tile.id ?? "unknown"}-${gameState.pendingResponses
          .map((response) => response.seat)
          .join("-")}`
      : "";
  const responsePrompt = pendingSpecialWin
    ? `开局${pendingSpecialWin.winType === "threeGold" ? "三金倒" : "抢金"}`
    : gameState.pendingAddedKong
      ? `${seatLabel(gameState.pendingAddedKong.seat)}补杠 ${tileLabel(gameState.pendingAddedKong.tile)}`
      : gameState.lastDiscard
        ? `${seatLabel(gameState.lastDiscard.fromSeat)}打出 ${tileLabel(gameState.lastDiscard.tile)}`
        : "等待响应";

  useEffect(() => {
    if (!running) return;
    const intervalMs = hostedSpeedOptions.find((option) => option.label === hostedSpeed)?.intervalMs ?? 850;
    const timer = window.setInterval(() => {
      setGameState((state) => stepHosted(state));
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [hostedSpeed, running]);

  useEffect(() => {
    if (selectedTileId && !playableTileIds.includes(selectedTileId)) setSelectedTileId(undefined);
  }, [playableTileIds, selectedTileId]);

  useEffect(() => {
    setResponseSeconds(RESPONSE_SECONDS);
  }, [responseWindowKey]);

  useEffect(() => {
    if (!responseWindowKey) return;
    if (responseSeconds <= 0) {
      const passAction = humanResponseActions.find((action) => action.type === "pass");
      if (passAction) applyLegalAction(passAction);
      return;
    }

    const timer = window.setTimeout(() => setResponseSeconds((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [humanResponseActions, responseSeconds, responseWindowKey]);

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
    setGameState(createDemoGame(demoScenario));
    setRunning(false);
    setRevealRobots(false);
    setSelectedAction("出牌");
    setSelectedTileId(undefined);
  }

  function chooseDemoScenario(scenario: string) {
    const nextScenario = demoScenarios.some((option) => option.id === scenario) ? (scenario as DemoScenarioId) : "default";
    updateScenarioUrl(nextScenario);
    setDemoScenario(nextScenario);
    setGameState(createDemoGame(nextScenario));
    setRunning(false);
    setRevealRobots(false);
    setSelectedAction("出牌");
    setSelectedTileId(undefined);
  }

  function chooseSkin(skinId: MahjongSkinId) {
    updateSkinUrl(skinId);
    setSelectedSkinId(skinId);
  }

  function chooseAction(label: string) {
    setSelectedAction(label);
    const legalAction = findActionByLabel(legalActions, label);
    if (!legalAction) return;

    if (legalAction.type === "discard" && legalAction.seat === "east") {
      if (!selectedTileId || !legalAction.tileIds.includes(selectedTileId)) return;
      setSelectedTileId(undefined);
      setGameState((state) => advanceSystemUntilDecision(reduceGame(state, { type: "discard", seat: "east", tileId: selectedTileId })));
      return;
    }

    applyLegalAction(legalAction);
  }

  function applyLegalAction(legalAction: LegalAction) {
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

  function chooseResponse(legalAction: LegalAction) {
    setSelectedAction(legalAction.label);
    applyLegalAction(legalAction);
  }

  return (
    <div className="app-shell">
      <div className="scene-layer">
        <Suspense fallback={<div className="scene-loading">3D 桌面加载中</div>}>
          <MahjongScene
            skinId={selectedSkinId}
            players={view.players}
            activeSeat={view.activeSeat}
            dealer={view.dealer}
            revealRobots={revealPrivateTiles}
            goldTile={view.goldTile}
            settlement={view.settlement}
            responseCue={view.responseCue}
            actionCue={view.actionCue}
            wallCount={view.wallCount}
            latestLog={view.logs[0]}
            latestLogId={gameState.logs[0]?.id}
            playableTileIds={playableTileIds}
            selectedTileId={selectedTileId}
            onTileClick={chooseTile}
            onClearTileSelection={() => setSelectedTileId(undefined)}
          />
        </Suspense>
      </div>

      {humanResponseActions.length > 0 && (
        <div className="response-panel" role="dialog" aria-label="响应窗口">
          <div className="response-copy">
            <span>响应窗口</span>
            <strong>{responsePrompt}</strong>
          </div>
          <div className="response-actions">
            {humanResponseActions.map((action) => (
              <button className={`response-button ${action.type === "hu" ? "win" : ""}`} key={action.label} onClick={() => chooseResponse(action)}>
                {action.label}
              </button>
            ))}
          </div>
          <div className="response-timer" aria-label={`倒计时 ${responseSeconds} 秒`}>
            <div style={{ width: `${Math.max(0, responseSeconds / RESPONSE_SECONDS) * 100}%` }} />
          </div>
        </div>
      )}

      <GameHud
        view={view}
        running={running}
        revealRobots={revealRobots}
        hostedSpeed={hostedSpeed}
        skinOptions={mahjongSkins}
        selectedSkinId={selectedSkinId}
        demoScenarios={demoScenarios}
        selectedDemoScenario={demoScenario}
        selectedAction={selectedAction}
        legalActionLabels={legalLabels}
        actionHint={actionHint}
        onToggleSeat={toggleSeat}
        onToggleAllHosted={toggleAllHosted}
        onToggleRunning={() => setRunning((value) => !value)}
        onHostedSpeed={setHostedSpeed}
        onSkin={chooseSkin}
        onDemoScenario={chooseDemoScenario}
        onStep={runStep}
        onToggleRevealRobots={() => setRevealRobots((value) => !value)}
        onReset={resetDemo}
        onAction={chooseAction}
      />
    </div>
  );
}
