import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "./components/hud/GameHud";
import {
  advanceOpeningToGoldReveal,
  advanceSystemUntilDecision,
  completeRoundByHostedRobots,
  createGame,
  createNextReadyRound,
  createReadyGame,
  getLegalActions,
  reduceGame,
  setHosted,
  stepHosted,
} from "./game/engine";
import { toGameView } from "./game/presentation";
import {
  createEastAddedKongDemoGame,
  createEastConcealedKongDemoGame,
  createEastDoubleYouDemoGame,
  createEastDoubleYouHuDemoGame,
  createEastFlowerKongDemoGame,
  createEastGoldSevenPairsDemoGame,
  createEastOpenKongDemoGame,
  createEastPengDemoGame,
  createEastQiangJinDemoGame,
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
import { SEAT_ORDER, tileLabel } from "./game/tiles";
import { createTranslator, DEFAULT_LANGUAGE, isLanguage, type Language } from "./i18n";
import { actionDisplayLabel, localizeGameView, seatDisplayLabel, tileDisplayLabel, translateChineseGameText } from "./i18n/gameText";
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
  { id: "east-rob-kong", label: "抢杠" },
  { id: "east-self-hu", label: "自摸" },
  { id: "east-seven-pairs", label: "七对" },
  { id: "east-gold-seven-pairs", label: "金七" },
  { id: "east-three-gold", label: "三金" },
  { id: "east-concealed-kong", label: "暗杠" },
  { id: "east-added-kong", label: "补杠" },
  { id: "east-qiang-jin", label: "抢金" },
  { id: "east-you-jin", label: "游金" },
  { id: "east-double-you", label: "双游" },
  { id: "east-triple-you", label: "三游" },
  { id: "east-double-you-hu", label: "双胡" },
  { id: "east-triple-you-hu", label: "三胡" },
  { id: "east-flower-kong", label: "花杠" },
  { id: "gold-flower-reroll", label: "翻花" },
  { id: "wall-draw", label: "流局" },
] as const;

type DemoScenarioId = (typeof demoScenarios)[number]["id"];
type PlayMode = "demo" | "practice";
type OpeningStep = "ready" | "dealer" | "gold" | "playing";
type DicePair = [number, number];

type PracticeOpening = {
  step: OpeningStep;
  seed: number;
  source?: "initial" | "nextRound";
  dealer?: Seat;
  dealerDice?: DicePair;
  goldDice?: DicePair;
};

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

function modeFromUrl(): PlayMode {
  return new URLSearchParams(window.location.search).get("mode") === "play" ? "practice" : "demo";
}

function skinFromUrl(): MahjongSkinId {
  const skin = new URLSearchParams(window.location.search).get("skin");
  return isMahjongSkinId(skin) ? skin : DEFAULT_MAHJONG_SKIN_ID;
}

function languageFromUrl(): Language {
  const language = new URLSearchParams(window.location.search).get("lang");
  return isLanguage(language) ? language : DEFAULT_LANGUAGE;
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
  if (scenario === "east-rob-kong") {
    return createEastRobKongDemoGame();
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
  if (scenario === "east-three-gold") {
    return createEastThreeGoldDemoGame();
  }
  if (scenario === "east-concealed-kong") {
    return createEastConcealedKongDemoGame();
  }
  if (scenario === "east-added-kong") {
    return createEastAddedKongDemoGame();
  }
  if (scenario === "east-qiang-jin") {
    return createEastQiangJinDemoGame();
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
  if (scenario === "wall-draw") {
    return createWallDrawDemoGame();
  }
  return advanceSystemUntilDecision(createGame(initialHosted));
}

function newPracticeSeed() {
  return Math.max(1, Date.now() % 2147483647);
}

function createPracticeOpening(seed = newPracticeSeed()): PracticeOpening {
  return { step: "ready", seed, source: "initial" };
}

function rollDicePair(previous?: DicePair): DicePair {
  let dice: DicePair = [1, 1];
  for (let attempt = 0; attempt < 8; attempt += 1) {
    dice = [(Math.floor(Math.random() * 6) + 1) as DicePair[0], (Math.floor(Math.random() * 6) + 1) as DicePair[1]];
    if (!previous || dice[0] !== previous[0] || dice[1] !== previous[1]) break;
  }
  return dice;
}

function diceTotal(dice?: DicePair) {
  return dice ? dice[0] + dice[1] : 0;
}

function dealerFromDice(dice: DicePair): Seat {
  return SEAT_ORDER[(diceTotal(dice) - 1) % SEAT_ORDER.length];
}

function wallOffsetFromDice(dice: DicePair, dealer: Seat) {
  const tilesPerWallSide = 36;
  return SEAT_ORDER.indexOf(dealer) * tilesPerWallSide + diceTotal(dice) * 2;
}

function hostedMapFromGameState(state: GameState): Record<Seat, boolean> {
  return {
    east: state.players.east.hosted,
    south: state.players.south.hosted,
    west: state.players.west.hosted,
    north: state.players.north.hosted,
  };
}

function scoreMapFromGameState(state: GameState): Record<Seat, number> {
  return {
    east: state.players.east.score,
    south: state.players.south.score,
    west: state.players.west.score,
    north: state.players.north.score,
  };
}

function updateScenarioUrl(scenario: DemoScenarioId) {
  const url = new URL(window.location.href);
  url.searchParams.delete("mode");
  if (scenario === "default") url.searchParams.delete("scenario");
  else url.searchParams.set("scenario", scenario);
  window.history.replaceState(null, "", url);
}

function updatePracticeUrl() {
  const url = new URL(window.location.href);
  url.searchParams.set("mode", "play");
  url.searchParams.delete("scenario");
  window.history.replaceState(null, "", url);
}

function updateSkinUrl(skinId: MahjongSkinId) {
  const url = new URL(window.location.href);
  if (skinId === DEFAULT_MAHJONG_SKIN_ID) url.searchParams.delete("skin");
  else url.searchParams.set("skin", skinId);
  window.history.replaceState(null, "", url);
}

function updateLanguageUrl(language: Language) {
  const url = new URL(window.location.href);
  if (language === DEFAULT_LANGUAGE) url.searchParams.delete("lang");
  else url.searchParams.set("lang", language);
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
  const initialPracticeOpening: PracticeOpening = modeFromUrl() === "practice" ? createPracticeOpening() : { step: "playing", seed: newPracticeSeed() };
  const [playMode, setPlayMode] = useState<PlayMode>(() => modeFromUrl());
  const [practiceOpening, setPracticeOpening] = useState<PracticeOpening>(() => initialPracticeOpening);
  const [demoScenario, setDemoScenario] = useState<DemoScenarioId>(() => scenarioFromUrl());
  const [gameState, setGameState] = useState<GameState>(() =>
    modeFromUrl() === "practice" ? createReadyGame(initialHosted, { seed: initialPracticeOpening.seed }) : createDemoGame(scenarioFromUrl()),
  );
  const [running, setRunning] = useState(false);
  const [revealRobots, setRevealRobots] = useState(false);
  const [selectedAction, setSelectedAction] = useState("出牌");
  const [selectedTileId, setSelectedTileId] = useState<string | undefined>();
  const [responseSeconds, setResponseSeconds] = useState(RESPONSE_SECONDS);
  const [hostedSpeed, setHostedSpeed] = useState<HostedSpeedLabel>("中");
  const [selectedSkinId, setSelectedSkinId] = useState<MahjongSkinId>(() => skinFromUrl());
  const [language, setLanguage] = useState<Language>(() => languageFromUrl());
  const [tableDice, setTableDice] = useState<DicePair>(() => rollDicePair());
  const [diceRollKey, setDiceRollKey] = useState(0);
  const [diceRolling, setDiceRolling] = useState(false);
  const diceRollTimerRef = useRef<number | undefined>();

  const view = useMemo(() => toGameView(gameState), [gameState]);
  const localizedView = useMemo(() => localizeGameView(view, language), [language, view]);
  const t = useMemo(() => createTranslator(language), [language]);
  const legalActions = useMemo(() => getLegalActions(gameState), [gameState]);
  const legalLabels = useMemo(() => legalActionLabels(legalActions), [legalActions]);
  const playLegalLabels = useMemo(() => {
    if (playMode === "practice" && practiceOpening.step !== "playing") return [];
    return legalActionLabels(
      legalActions.filter((action) => action.type === "startRound" || ("seat" in action && action.seat === "east" && !gameState.players.east.hosted)),
    );
  }, [gameState.players.east.hosted, legalActions, playMode, practiceOpening.step]);
  const humanDiscardAction = useMemo(() => findDiscardAction(legalActions, "east"), [legalActions]);
  const playableTileIds = useMemo(() => humanDiscardAction?.tileIds ?? [], [humanDiscardAction]);
  const revealPrivateTiles = revealRobots || view.revealHands;
  const selectedTileLabel = useMemo(() => {
    if (!selectedTileId) return undefined;
    const eastView = view.players.east;
    return [...eastView.hand, ...(eastView.drawnTile ? [eastView.drawnTile] : [])].find((tile) => tile.id === selectedTileId)?.label;
  }, [selectedTileId, view.players.east]);
  const actionHint = selectedTileLabel
    ? t("hint.selectTile", { tile: tileDisplayLabel(selectedTileLabel, language) })
    : playableTileIds.length > 0 && !gameState.players.east.hosted
      ? t("hint.waitDiscard")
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
    ? t("response.disabledSpecial", { type: translateChineseGameText(pendingSpecialWin.winType === "threeGold" ? "三金倒" : "抢金", language) })
    : gameState.pendingAddedKong
      ? t("response.pendingAddedKong", {
          seat: seatDisplayLabel(gameState.pendingAddedKong.seat, language),
          tile: tileDisplayLabel(tileLabel(gameState.pendingAddedKong.tile), language),
        })
      : gameState.lastDiscard
        ? t("response.pendingDiscard", {
            seat: seatDisplayLabel(gameState.lastDiscard.fromSeat, language),
            tile: tileDisplayLabel(tileLabel(gameState.lastDiscard.tile), language),
          })
        : t("response.waiting");

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t("app.title");
  }, [language, t]);

  useEffect(() => {
    if (!running) return;
    const intervalMs = hostedSpeedOptions.find((option) => option.label === hostedSpeed)?.intervalMs ?? 850;
    const timer = window.setInterval(() => {
      setGameState((state) => stepHosted(state));
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [hostedSpeed, running]);

  useEffect(() => {
    if (!running) return;
    if (playMode !== "practice" || practiceOpening.step !== "playing") return;
    if (gameState.phase !== "draw" || gameState.currentSeat !== "east" || gameState.players.east.hosted) return;
    if (!legalActions.some((action) => action.type === "draw" && action.seat === "east")) return;

    const timer = window.setTimeout(() => {
      setSelectedAction("出牌");
      setSelectedTileId(undefined);
      setGameState((state) => {
        if (state.phase !== "draw" || state.currentSeat !== "east" || state.players.east.hosted) return state;
        return advanceSystemUntilDecision(reduceGame(state, { type: "draw", seat: "east" }));
      });
    }, 180);

    return () => window.clearTimeout(timer);
  }, [gameState.currentSeat, gameState.phase, gameState.players.east.hosted, legalActions, playMode, practiceOpening.step, running]);

  useEffect(() => {
    if (selectedTileId && !playableTileIds.includes(selectedTileId)) setSelectedTileId(undefined);
  }, [playableTileIds, selectedTileId]);

  useEffect(() => {
    return () => {
      if (diceRollTimerRef.current) window.clearTimeout(diceRollTimerRef.current);
    };
  }, []);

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

  function finishRound() {
    setRunning(false);
    setSelectedTileId(undefined);
    setGameState((state) => completeRoundByHostedRobots(state));
  }

  function resetDemo() {
    if (playMode === "practice") {
      resetPracticeOpening();
      return;
    }
    setGameState(createDemoGame(demoScenario));
    setRunning(false);
    setRevealRobots(false);
    setSelectedAction("出牌");
    setSelectedTileId(undefined);
  }

  function startPractice() {
    const opening = createPracticeOpening();
    updatePracticeUrl();
    setPlayMode("practice");
    setPracticeOpening(opening);
    setDemoScenario("default");
    setGameState(createReadyGame(initialHosted, { seed: opening.seed }));
    setRunning(false);
    setRevealRobots(false);
    setSelectedAction("出牌");
    setSelectedTileId(undefined);
  }

  function resetPracticeOpening() {
    const opening = createPracticeOpening();
    setPracticeOpening(opening);
    setGameState(createReadyGame(initialHosted, { seed: opening.seed }));
    setRunning(false);
    setRevealRobots(false);
    setSelectedAction("出牌");
    setSelectedTileId(undefined);
  }

  function randomizeTableDice() {
    const dice = rollDicePair(tableDice);
    setTableDice(dice);
    setDiceRollKey((key) => key + 1);
    setDiceRolling(true);
    if (diceRollTimerRef.current) window.clearTimeout(diceRollTimerRef.current);
    diceRollTimerRef.current = window.setTimeout(() => setDiceRolling(false), 760);
    return dice;
  }

  function openPracticeTiles() {
    setPracticeOpening((opening) => ({ ...opening, step: "dealer", dealer: undefined, dealerDice: undefined, goldDice: undefined }));
    setRunning(false);
  }

  function rollPracticeDealer() {
    const dealerDice = randomizeTableDice();
    const dealer = dealerFromDice(dealerDice);
    setPracticeOpening((opening) => ({ ...opening, step: "gold", source: "initial", dealer, dealerDice, goldDice: undefined }));
    setGameState(createReadyGame(initialHosted, { seed: practiceOpening.seed, dealer }));
    setRunning(false);
    setSelectedTileId(undefined);
  }

  function rollPracticeGold() {
    const goldDice = randomizeTableDice();
    const dealer = practiceOpening.dealer ?? gameState.dealer;
    const dealtState = advanceOpeningToGoldReveal(
      createGame(hostedMapFromGameState(gameState), {
        dealer,
        round: gameState.round,
        scores: scoreMapFromGameState(gameState),
        seed: practiceOpening.seed,
        wallOffset: wallOffsetFromDice(goldDice, dealer),
      }),
    );
    setPracticeOpening((opening) => ({ ...opening, step: "playing", goldDice }));
    setGameState(advanceSystemUntilDecision(reduceGame(dealtState, { type: "revealGold" })));
    setRunning(true);
    setSelectedTileId(undefined);
  }

  function rollOpeningDice() {
    if (practiceOpening.step === "dealer") {
      rollPracticeDealer();
      return;
    }
    if (practiceOpening.step === "gold") {
      rollPracticeGold();
      return;
    }
    randomizeTableDice();
  }

  function startPracticeNextRound() {
    const nextRound = createNextReadyRound(gameState);
    setPracticeOpening({
      step: "gold",
      seed: gameState.step + 20260715,
      source: "nextRound",
      dealer: nextRound.dealer,
      dealerDice: undefined,
      goldDice: undefined,
    });
    setGameState(nextRound);
    setRunning(false);
    setSelectedAction("出牌");
    setSelectedTileId(undefined);
  }

  function chooseDemoScenario(scenario: string) {
    const nextScenario = demoScenarios.some((option) => option.id === scenario) ? (scenario as DemoScenarioId) : "default";
    updateScenarioUrl(nextScenario);
    setPlayMode("demo");
    setPracticeOpening({ step: "playing", seed: newPracticeSeed() });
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

  function chooseLanguage(nextLanguage: Language) {
    updateLanguageUrl(nextLanguage);
    setLanguage(nextLanguage);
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

    if (playMode === "practice" && gameAction.type === "startRound") {
      startPracticeNextRound();
      return;
    }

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
    <div className="app-shell" data-table-dice={tableDice.join("-")} data-dice-roll-key={diceRollKey}>
      <div className="scene-layer">
        <Suspense fallback={<div className="scene-loading">{t("app.loadingScene")}</div>}>
          <MahjongScene
            skinId={selectedSkinId}
            players={localizedView.players}
            activeSeat={localizedView.activeSeat}
            dealer={localizedView.dealer}
            revealRobots={revealPrivateTiles}
            goldTile={localizedView.goldTile}
            goldReveal={localizedView.goldReveal}
            settlement={localizedView.settlement}
            responseCue={localizedView.responseCue}
            actionCue={localizedView.actionCue}
            wallCount={localizedView.wallCount}
            wallHeadIndex={localizedView.wallHeadIndex}
            wallTailIndex={localizedView.wallTailIndex}
            latestLog={localizedView.logs[0]}
            latestLogId={gameState.logs[0]?.id}
            playableTileIds={playableTileIds}
            selectedTileId={selectedTileId}
            dice={tableDice}
            diceRollKey={diceRollKey}
            diceRolling={diceRolling}
            showTableGuides={playMode !== "practice"}
            onTileClick={chooseTile}
            onDiceRoll={randomizeTableDice}
            onClearTileSelection={() => setSelectedTileId(undefined)}
          />
        </Suspense>
      </div>

      {humanResponseActions.length > 0 && (
        <div className="response-panel" role="dialog" aria-label={t("response.dialog")}>
          <div className="response-copy">
            <span>{t("response.dialog")}</span>
            <strong>{responsePrompt}</strong>
          </div>
          <div className="response-actions">
            {humanResponseActions.map((action) => (
              <button className={`response-button ${action.type === "hu" ? "win" : ""}`} key={action.label} onClick={() => chooseResponse(action)}>
                {actionDisplayLabel(action.label, language)}
              </button>
            ))}
          </div>
          <div className="response-timer" aria-label={t("response.countdown", { seconds: responseSeconds })}>
            <div style={{ width: `${Math.max(0, responseSeconds / RESPONSE_SECONDS) * 100}%` }} />
          </div>
        </div>
      )}

      {playMode === "practice" && practiceOpening.step !== "playing" && (
        <div className="opening-panel" role="dialog" aria-label={t("opening.dialog")}>
          <div className="opening-copy">
            <span>{t("opening.dialog")}</span>
            <strong>
              {practiceOpening.step === "ready"
                ? t("opening.openTiles")
                : practiceOpening.step === "dealer"
                  ? t("opening.rollDealer")
                  : t("opening.rollGold", { dealer: seatDisplayLabel(practiceOpening.dealer ?? "east", language) })}
            </strong>
            <p>
              {practiceOpening.step === "ready"
                ? t("opening.openTilesDetail")
                : practiceOpening.step === "dealer"
                  ? t("opening.rollDealerDetail")
                  : practiceOpening.source === "nextRound"
                    ? t("opening.nextRoundGoldDetail", { dealer: seatDisplayLabel(practiceOpening.dealer ?? "east", language) })
                    : t("opening.rollGoldDetail", {
                        dealer: seatDisplayLabel(practiceOpening.dealer ?? "east", language),
                        dice: practiceOpening.dealerDice?.join(" + "),
                        total: diceTotal(practiceOpening.dealerDice),
                      })}
            </p>
          </div>
          <button
            className={`opening-dice ${diceRolling ? "rolling" : ""}`}
            type="button"
            onClick={rollOpeningDice}
            disabled={practiceOpening.step === "ready"}
            aria-label={t("opening.dice")}
          >
            {(practiceOpening.step === "gold" ? practiceOpening.dealerDice : practiceOpening.goldDice ?? practiceOpening.dealerDice)?.map((value, index) => (
              <span key={`${value}-${index}`}>{value}</span>
            )) ?? (
              <>
                <span>?</span>
                <span>?</span>
              </>
            )}
          </button>
          <div className="opening-actions">
            {practiceOpening.step === "ready" && (
              <button className="opening-button primary" onClick={openPracticeTiles}>
                {t("opening.openTiles")}
              </button>
            )}
            {practiceOpening.step === "dealer" && (
              <button className="opening-button primary" onClick={rollPracticeDealer}>
                {t("opening.rollDealer")}
              </button>
            )}
            {practiceOpening.step === "gold" && (
              <button className="opening-button primary" onClick={rollPracticeGold}>
                {t("opening.rollGoldButton")}
              </button>
            )}
            <button className="opening-button" onClick={resetPracticeOpening}>
              {t("opening.restart")}
            </button>
          </div>
        </div>
      )}

      <GameHud
        view={localizedView}
        playMode={playMode}
        language={language}
        running={running}
        revealRobots={revealRobots}
        hostedSpeed={hostedSpeed}
        skinOptions={mahjongSkins}
        selectedSkinId={selectedSkinId}
        demoScenarios={demoScenarios}
        selectedDemoScenario={demoScenario}
        selectedAction={selectedAction}
        playActionLabels={playLegalLabels}
        legalActionLabels={legalLabels}
        actionHint={actionHint}
        onLanguage={chooseLanguage}
        onToggleSeat={toggleSeat}
        onToggleAllHosted={toggleAllHosted}
        onStartPractice={startPractice}
        onToggleRunning={() => setRunning((value) => !value)}
        onHostedSpeed={setHostedSpeed}
        onFinishRound={finishRound}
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
