import { useState, type CSSProperties } from "react";
import type { GameView, PlayerView } from "../../game/presentation";
import { TILE_FACE_ATLAS_COLUMNS, TILE_FACE_ATLAS_ROWS, tileFaceAtlasCell } from "../../game/tileFaceAtlasIndex";
import type { Seat } from "../../game/types";
import { SEAT_ORDER } from "../../game/tiles";
import { createTranslator, type Language } from "../../i18n";
import {
  actionDisplayLabel,
  demoScenarioDisplayLabel,
  displayTileSrLabel,
  hostedSpeedDisplayLabel,
  skinDisplayText,
  tileDisplayLabel,
} from "../../i18n/gameText";
import type { MahjongSkin, MahjongSkinId } from "../../mahjongSkins";
import { tileFaceAtlasUrls, tileFaceBumpAtlasUrls } from "../../tileFaceAtlasAssets";

const actionLabels = ["摸牌", "翻金", "出牌", "碰", "公杠", "暗杠", "补杠", "游金", "双游", "三游", "胡", "过", "下一局"];
const hostedSpeedLabels = ["慢", "中", "快"] as const;
const texturePreviewLabels = ["一万", "五筒", "九筒", "一条", "发财", "白"] as const;
type HostedSpeedLabel = (typeof hostedSpeedLabels)[number];
type AtlasPreviewLayer = "face" | "bump";

function tileFaceBackgroundStyle(label: string | undefined, atlasUrl: string): CSSProperties {
  if (!label) return {};
  const { col, row } = tileFaceAtlasCell(label);
  const x = (col / (TILE_FACE_ATLAS_COLUMNS - 1)) * 100;
  const y = (row / (TILE_FACE_ATLAS_ROWS - 1)) * 100;
  return {
    backgroundImage: `url(${atlasUrl})`,
    backgroundPosition: `${x}% ${y}%`,
    backgroundSize: `${TILE_FACE_ATLAS_COLUMNS * 100}% ${TILE_FACE_ATLAS_ROWS * 100}%`,
  };
}

function tileFacePreviewStyle(label: string | undefined, skinId: MahjongSkinId): CSSProperties {
  return tileFaceBackgroundStyle(label, tileFaceAtlasUrls[skinId]);
}

function logChip(log: string, language: Language): { label: string; kind: string } {
  const chipLabels =
    language === "zh"
      ? { score: "分", win: "胡", kong: "杠", peng: "碰", discard: "出", flow: "流", pass: "过", system: "系" }
      : { score: "Sc", win: "Win", kong: "Kong", peng: "Peng", discard: "Out", flow: "Flow", pass: "Pass", system: "Sys" };

  if (log.startsWith("系统：计分") || log.startsWith("System: scoring")) return { label: chipLabels.score, kind: "score" };
  if (/胡|三金倒|抢金|游|wins|self-draw|Three Gold|Qiang Jin|You Jin|Double You|Triple You/.test(log)) {
    return { label: chipLabels.win, kind: "win" };
  }
  if (/公杠|暗杠|补杠|抢杠|花杠|Kong|kong/.test(log)) return { label: chipLabels.kong, kind: "kong" };
  if (/碰|Peng/.test(log)) return { label: chipLabels.peng, kind: "peng" };
  if (/打出|discards/.test(log)) return { label: chipLabels.discard, kind: "discard" };
  if (/摸牌|补花|翻金|draws|replaces flower|reveals gold/.test(log)) return { label: chipLabels.flow, kind: "flow" };
  if (/过|passes/.test(log)) return { label: chipLabels.pass, kind: "pass" };
  return { label: chipLabels.system, kind: "system" };
}

function SeatCard({
  player,
  active,
  language,
  onToggle,
}: {
  player: PlayerView;
  active: boolean;
  language: Language;
  onToggle: () => void;
}) {
  const t = createTranslator(language);
  return (
    <div className={`seat-card ${active ? "is-active" : ""}`}>
      <div>
        <div className="seat-title">
          <span>{player.seatLabel}</span>
          <strong>{player.name}</strong>
        </div>
        <div className="seat-meta">
          <span>{player.role}</span>
          <span>
            {player.score} {t("common.points")}
          </span>
          <span>
            {player.tileCount} {t("common.tiles")}
          </span>
          <span className={`hosting-status ${player.hosted ? "hosted" : "manual"}`}>{player.hosted ? t("common.hosted") : t("common.manual")}</span>
        </div>
      </div>
      <button className={`icon-toggle ${player.hosted ? "on" : ""}`} onClick={onToggle} aria-label={t("hud.toggleHosting", { seat: player.seatLabel })}>
        <span aria-hidden="true">{language === "zh" ? "托" : "H"}</span>
      </button>
    </div>
  );
}

function SeatStatusChip({ player, active, language }: { player: PlayerView; active: boolean; language: Language }) {
  return (
    <div className={`seat-status-chip ${active ? "is-active" : ""}`}>
      <span>{player.seatLabel}</span>
      <strong>{player.score}</strong>
      <em>
        {player.tileCount}
        {language === "zh" ? "张" : ""}
      </em>
      <i>{player.hosted ? (language === "zh" ? "托" : "H") : language === "zh" ? "手" : "M"}</i>
    </div>
  );
}

function ActionButton({
  label,
  language,
  selected,
  enabled,
  onClick,
}: {
  label: string;
  language: Language;
  selected: boolean;
  enabled: boolean;
  onClick: () => void;
}) {
  const icon = label === "胡" || label === "翻金" ? "＊" : label === "下一局" ? "↻" : "▣";
  return (
    <button className={`action-button ${selected ? "selected" : ""}`} onClick={onClick} disabled={!enabled}>
      <span className="button-symbol" aria-hidden="true">
        {icon}
      </span>
      <span>{actionDisplayLabel(label, language)}</span>
    </button>
  );
}

function LanguageSwitcher({ language, onLanguage }: { language: Language; onLanguage: (language: Language) => void }) {
  const t = createTranslator(language);
  return (
    <div className="language-switcher" role="group" aria-label={t("language.switcher")}>
      <button className={language === "en" ? "selected" : ""} onClick={() => onLanguage("en")}>
        EN
      </button>
      <button className={language === "zh" ? "selected" : ""} onClick={() => onLanguage("zh")}>
        中
      </button>
    </div>
  );
}

export function GameHud({
  view,
  playMode,
  language,
  running,
  revealRobots,
  hostedSpeed,
  skinOptions,
  selectedSkinId,
  demoScenarios,
  selectedDemoScenario,
  selectedAction,
  playActionLabels,
  legalActionLabels,
  actionHint,
  onLanguage,
  onToggleSeat,
  onToggleAllHosted,
  onStartPractice,
  onToggleRunning,
  onHostedSpeed,
  onFinishRound,
  onSkin,
  onDemoScenario,
  onStep,
  onToggleRevealRobots,
  onReset,
  onAction,
}: {
  view: GameView;
  playMode: "demo" | "practice";
  language: Language;
  running: boolean;
  revealRobots: boolean;
  hostedSpeed: HostedSpeedLabel;
  skinOptions: readonly MahjongSkin[];
  selectedSkinId: MahjongSkinId;
  demoScenarios: readonly { id: string; label: string }[];
  selectedDemoScenario: string;
  selectedAction: string;
  playActionLabels: string[];
  legalActionLabels: string[];
  actionHint?: string;
  onLanguage: (language: Language) => void;
  onToggleSeat: (seat: Seat) => void;
  onToggleAllHosted: () => void;
  onStartPractice: () => void;
  onToggleRunning: () => void;
  onHostedSpeed: (speed: HostedSpeedLabel) => void;
  onFinishRound: () => void;
  onSkin: (skinId: MahjongSkinId) => void;
  onDemoScenario: (scenario: string) => void;
  onStep: () => void;
  onToggleRevealRobots: () => void;
  onReset: () => void;
  onAction: (label: string) => void;
}) {
  const t = createTranslator(language);
  const allHosted = SEAT_ORDER.every((seat) => view.players[seat].hosted);
  const revealButtonLabel = view.revealHands ? t("common.settlementHands") : revealRobots ? t("common.hidden") : t("common.privateHands");
  const [previewSkinId, setPreviewSkinId] = useState<MahjongSkinId>(selectedSkinId);
  const [previewLayer, setPreviewLayer] = useState<AtlasPreviewLayer>("face");
  const [devConsoleOpen, setDevConsoleOpen] = useState(false);
  const previewAtlasUrl = previewLayer === "face" ? tileFaceAtlasUrls[previewSkinId] : tileFaceBumpAtlasUrls[previewSkinId];
  const previewSkinLabel = skinDisplayText(previewSkinId, language).label;
  const activePlayer = view.players[view.activeSeat];
  const visibleActionLabels = actionLabels.filter((label) => playActionLabels.includes(label));
  const showDebugStatus = playMode !== "practice";

  return (
    <>
      <header className={`top-bar ${showDebugStatus ? "" : "practice-clean"}`}>
        <div>
          {showDebugStatus && <p className="eyebrow">{t("app.uiDemo")}</p>}
          <h1>{t("app.title")}</h1>
        </div>
        <div className="top-controls">
          {showDebugStatus && (
            <div className="status-cluster">
              <span>
                {t("common.round")} {view.round}
              </span>
              <span>
                {t("common.gold")}: {view.goldLabel}
              </span>
              <span>
                {t("common.wall")}: {view.wallCount} {t("common.tiles")}
              </span>
              <span>{view.phaseLabel}</span>
              <span>{running ? t("common.auto") : t("common.paused")}</span>
            </div>
          )}
          <LanguageSwitcher language={language} onLanguage={onLanguage} />
        </div>
      </header>

      {showDebugStatus && (
        <aside className="game-status-bar panel" aria-label={t("hud.statusBar")}>
          <div className="game-status-main">
            <span>{t("hud.activeStatus", { seat: activePlayer.seatLabel })}</span>
            <strong>{activePlayer.name}</strong>
            <em>{view.phaseLabel}</em>
          </div>
          <div className="game-status-metrics">
            <span>
              {t("common.gold")} {view.goldLabel}
            </span>
            <span>
              {t("common.wall")} {view.wallCount}
            </span>
            <span>{running ? t("common.auto") : t("common.paused")}</span>
          </div>
          <div className="game-status-actions">
            <span>{t("common.demoMode")}</span>
            <button className="text-button" onClick={onStartPractice}>
              {t("hud.enterPractice")}
            </button>
          </div>
          <div className="seat-status-row" aria-label={t("hud.fourSeats")}>
            {SEAT_ORDER.map((seat) => (
              <SeatStatusChip key={seat} player={view.players[seat]} active={seat === view.activeSeat} language={language} />
            ))}
          </div>
        </aside>
      )}

      <aside className={`play-control-dock panel ${devConsoleOpen ? "with-console" : ""}`} aria-label={t("hud.currentActions")}>
        {view.settlement && (
          <div className="settlement-strip">
            <div>
              <span>{t("hud.roundSettlement")}</span>
              <strong>{view.settlement.summary}</strong>
            </div>
            <div className="settlement-strip-scores">
              {view.settlement.rows.map((row) => (
                <span key={row.seat} className={row.delta > 0 ? "positive" : row.delta < 0 ? "negative" : ""}>
                  {row.seatLabel} {row.delta > 0 ? `+${row.delta}` : row.delta}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="play-control-content">
          <div className="gold-mini" aria-label={t("hud.goldA11y", { tile: view.goldLabel })}>
            <div
              className={`gold-tile-face ${view.goldTile?.kind ?? "normal"}`}
              style={tileFacePreviewStyle(view.goldTile?.label, selectedSkinId)}
              role="img"
            >
              <span className="sr-only">{displayTileSrLabel(view.goldTile, language)}</span>
            </div>
            <span>{view.goldLabel}</span>
          </div>
          <div className="play-actions">
            {visibleActionLabels.length > 0 ? (
              visibleActionLabels.map((label) => (
                <ActionButton key={label} label={label} language={language} selected={selectedAction === label} enabled onClick={() => onAction(label)} />
              ))
            ) : (
              <span className="no-action-text">{view.phaseLabel || t("hud.noAction")}</span>
            )}
          </div>
          {actionHint && (
            <div className="action-hint" role="status">
              {actionHint}
            </div>
          )}
        </div>
      </aside>

      <button className={`dev-console-toggle ${devConsoleOpen ? "is-open" : ""}`} onClick={() => setDevConsoleOpen((open) => !open)}>
        <span className="button-symbol" aria-hidden="true">
          ▣
        </span>
        <span>{devConsoleOpen ? t("common.closeConsole") : t("common.developmentConsole")}</span>
      </button>

      {devConsoleOpen && (
        <aside className="right-panel panel table-console-panel">
          <div className="console-lightbar" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div className="panel-title">
            <span>{t("common.developmentConsole")}</span>
            <button className="icon-button" onClick={onReset} aria-label={t("hud.resetDemo")}>
              <span aria-hidden="true">↻</span>
            </button>
          </div>
          <div className="transport-row">
            <button className="transport-button primary" onClick={onToggleRunning}>
              <span className="button-symbol" aria-hidden="true">
                {running ? "Ⅱ" : "▶"}
              </span>
              <span>{running ? t("common.pause") : t("common.continue")}</span>
            </button>
            <button className="transport-button" onClick={onStep}>
              <span className="button-symbol" aria-hidden="true">
                ▶
              </span>
              <span>{t("common.step")}</span>
            </button>
            <button className="transport-button" onClick={onFinishRound} disabled={view.revealHands}>
              <span className="button-symbol" aria-hidden="true">
                ▶
              </span>
              <span>{t("common.finishRound")}</span>
            </button>
            <button className="transport-button" onClick={onToggleRevealRobots} disabled={view.revealHands}>
              <span>{revealButtonLabel}</span>
            </button>
          </div>

          <div className="panel-section compact-section">
            <div className="panel-title inline-title">
              <span>{t("common.hostedSeats")}</span>
              <button className="text-button" onClick={onToggleAllHosted}>
                {allHosted ? t("common.cancelAllHosted") : t("common.hostAll")}
              </button>
            </div>
            <div className="seat-list compact-seat-list">
              {SEAT_ORDER.map((seat) => (
                <SeatCard key={seat} player={view.players[seat]} active={seat === view.activeSeat} language={language} onToggle={() => onToggleSeat(seat)} />
              ))}
            </div>
          </div>

          <div className="panel-section compact-section">
            <div className="section-title speed-title">
              <span>{t("common.hostedSpeed")}</span>
            </div>
            <div className="speed-control" role="group" aria-label={t("common.hostedSpeed")}>
              {hostedSpeedLabels.map((speed) => (
                <button key={speed} className={hostedSpeed === speed ? "selected" : ""} onClick={() => onHostedSpeed(speed)}>
                  {hostedSpeedDisplayLabel(speed, language)}
                </button>
              ))}
            </div>
          </div>

          <div className="panel-section compact-section settings-section">
            <div className="section-title skin-title">
              <span>{t("hud.settings")}</span>
            </div>
            <div className="settings-subtitle">{t("hud.skin")}</div>
            <div className="skin-grid" role="group" aria-label={t("hud.skin")}>
              {skinOptions.map((skin) => {
                const skinText = skinDisplayText(skin.id, language);
                return (
                  <button
                    key={skin.id}
                    className={selectedSkinId === skin.id ? "selected" : ""}
                    onClick={() => onSkin(skin.id)}
                    title={skinText.description}
                  >
                    <span className="skin-swatches" aria-hidden="true">
                      {skin.swatches.map((color) => (
                        <span key={color} style={{ background: color }} />
                      ))}
                    </span>
                    <span>{skinText.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="panel-section compact-section texture-preview-section">
            <div className="settings-subtitle">{t("hud.tileTexture")}</div>
            <div className="atlas-preview-tabs" role="group" aria-label={t("hud.tileAtlas")}>
              {skinOptions.map((skin) => {
                const skinText = skinDisplayText(skin.id, language);
                return (
                  <button key={skin.id} className={previewSkinId === skin.id ? "selected" : ""} onClick={() => setPreviewSkinId(skin.id)}>
                    {skinText.label}
                  </button>
                );
              })}
            </div>
            <div className="texture-layer-tabs" role="group" aria-label={t("hud.tileAtlas")}>
              <button className={previewLayer === "face" ? "selected" : ""} onClick={() => setPreviewLayer("face")}>
                {t("hud.colorMap")}
              </button>
              <button className={previewLayer === "bump" ? "selected" : ""} onClick={() => setPreviewLayer("bump")}>
                {t("hud.bumpMap")}
              </button>
            </div>
            <a
              className={`atlas-sheet-preview ${previewLayer}`}
              href={previewAtlasUrl}
              target="_blank"
              rel="noreferrer"
              style={{ backgroundImage: `url(${previewAtlasUrl})` }}
              aria-label={t("hud.atlasA11y", { skin: previewSkinLabel, layer: previewLayer === "face" ? t("hud.colorMap") : t("hud.bumpMap") })}
            />
            <div className="tile-texture-samples" aria-label={t("hud.textureSamples")}>
              {texturePreviewLabels.map((label) => (
                <span key={label} className="tile-texture-sample" title={tileDisplayLabel(label, language)} style={tileFaceBackgroundStyle(label, previewAtlasUrl)}>
                  <span className="sr-only">{tileDisplayLabel(label, language)}</span>
                </span>
              ))}
            </div>
            {previewSkinId !== selectedSkinId && (
              <button className="atlas-apply-button" onClick={() => onSkin(previewSkinId)}>
                {t("hud.applyAtlas")}
              </button>
            )}
          </div>

          <div className="panel-section compact-section">
            <div className="settings-subtitle">{t("hud.demoScenarios")}</div>
            <div className="scenario-grid" role="group" aria-label={t("hud.demoScenarios")}>
              {demoScenarios.map((scenario) => (
                <button key={scenario.id} className={selectedDemoScenario === scenario.id ? "selected" : ""} onClick={() => onDemoScenario(scenario.id)}>
                  {demoScenarioDisplayLabel(scenario.id, scenario.label, language)}
                </button>
              ))}
            </div>
          </div>

          <div className="panel-section">
            <div className="section-title">{t("hud.allActions")}</div>
            <div className="action-grid">
              {actionLabels.map((label) => (
                <ActionButton
                  key={label}
                  label={label}
                  language={language}
                  selected={selectedAction === label}
                  enabled={legalActionLabels.includes(label)}
                  onClick={() => onAction(label)}
                />
              ))}
            </div>
            {actionHint && (
              <div className="action-hint" role="status">
                {actionHint}
              </div>
            )}
          </div>

          {view.settlement && (
            <div className="panel-section settlement-section">
              <div className="section-title">{t("hud.roundSettlement")}</div>
              <div className="settlement-card">
                <strong>{view.settlement.summary}</strong>
                <span>
                  {view.settlement.dealerContinues
                    ? language === "zh"
                      ? "庄家连庄"
                      : "Dealer continues"
                    : language === "zh"
                      ? `下局${view.settlement.nextDealerLabel}坐庄`
                      : `${view.settlement.nextDealerLabel} is dealer next hand`}
                </span>
                <div className="settlement-rows">
                  {view.settlement.rows.map((row) => (
                    <div className="settlement-row" key={row.seat}>
                      <span className="settlement-seat">{row.seatLabel}</span>
                      <span className="settlement-reason" title={row.reason}>
                        {row.reason}
                      </span>
                      <span className={`settlement-delta ${row.delta > 0 ? "positive" : row.delta < 0 ? "negative" : ""}`}>
                        {row.delta > 0 ? `+${row.delta}` : row.delta}
                      </span>
                      <span className="settlement-score">
                        {row.score} {t("common.points")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="panel-section log-section">
            <div className="section-title">{t("hud.log")}</div>
            <div className="log-list">
              {view.logs.map((log, index) => {
                const chip = logChip(log, language);
                return (
                  <div className="log-item" key={`${log}-${index}`}>
                    <span className={`log-chip ${chip.kind}`}>{chip.label}</span>
                    <span>{log}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      )}
    </>
  );
}
