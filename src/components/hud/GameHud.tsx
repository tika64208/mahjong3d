import {
  Bot,
  CircleDot,
  Gauge,
  Eye,
  EyeOff,
  Hand,
  Palette,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  StepForward,
} from "lucide-react";
import { useState, type CSSProperties } from "react";
import type { GameView, PlayerView } from "../../game/presentation";
import { TILE_FACE_ATLAS_COLUMNS, TILE_FACE_ATLAS_ROWS, tileFaceAtlasCell } from "../../game/tileFaceAtlasIndex";
import type { Seat } from "../../game/types";
import { SEAT_ORDER } from "../../game/tiles";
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

function logChip(log: string): { label: string; kind: string } {
  if (log.startsWith("系统：计分")) return { label: "分", kind: "score" };
  if (log.includes("胡") || log.includes("三金倒") || log.includes("抢金") || log.includes("游")) return { label: "胡", kind: "win" };
  if (log.includes("公杠") || log.includes("暗杠") || log.includes("补杠") || log.includes("抢杠")) return { label: "杠", kind: "kong" };
  if (log.includes("碰")) return { label: "碰", kind: "peng" };
  if (log.includes("打出")) return { label: "出", kind: "discard" };
  if (log.includes("摸牌") || log.includes("补花") || log.includes("翻金")) return { label: "流", kind: "flow" };
  if (log.includes("过")) return { label: "过", kind: "pass" };
  return { label: "系", kind: "system" };
}

function SeatCard({
  player,
  active,
  onToggle,
}: {
  player: PlayerView;
  active: boolean;
  onToggle: () => void;
}) {
  return (
    <div className={`seat-card ${active ? "is-active" : ""}`}>
      <div>
        <div className="seat-title">
          <span>{player.seatLabel}</span>
          <strong>{player.name}</strong>
        </div>
        <div className="seat-meta">
          <span>{player.role}</span>
          <span>{player.score} 分</span>
          <span>{player.tileCount} 张</span>
          <span className={`hosting-status ${player.hosted ? "hosted" : "manual"}`}>{player.hosted ? "托管" : "手动"}</span>
        </div>
      </div>
      <button className={`icon-toggle ${player.hosted ? "on" : ""}`} onClick={onToggle} aria-label={`切换${player.seatLabel}托管状态`}>
        <Bot size={16} />
      </button>
    </div>
  );
}

function ActionButton({
  label,
  selected,
  enabled,
  onClick,
}: {
  label: string;
  selected: boolean;
  enabled: boolean;
  onClick: () => void;
}) {
  const icon =
    label === "胡" || label === "翻金" ? (
      <Sparkles size={17} />
    ) : label === "下一局" ? (
      <RotateCcw size={17} />
    ) : label.includes("杠") ? (
      <ShieldCheck size={17} />
    ) : label === "碰" ? (
      <CircleDot size={17} />
    ) : (
      <Hand size={17} />
    );
  return (
    <button className={`action-button ${selected ? "selected" : ""}`} onClick={onClick} disabled={!enabled}>
      {icon}
      <span>{label}</span>
    </button>
  );
}

export function GameHud({
  view,
  running,
  revealRobots,
  hostedSpeed,
  skinOptions,
  selectedSkinId,
  demoScenarios,
  selectedDemoScenario,
  selectedAction,
  legalActionLabels,
  actionHint,
  onToggleSeat,
  onToggleAllHosted,
  onToggleRunning,
  onHostedSpeed,
  onSkin,
  onDemoScenario,
  onStep,
  onToggleRevealRobots,
  onReset,
  onAction,
}: {
  view: GameView;
  running: boolean;
  revealRobots: boolean;
  hostedSpeed: HostedSpeedLabel;
  skinOptions: readonly MahjongSkin[];
  selectedSkinId: MahjongSkinId;
  demoScenarios: readonly { id: string; label: string }[];
  selectedDemoScenario: string;
  selectedAction: string;
  legalActionLabels: string[];
  actionHint?: string;
  onToggleSeat: (seat: Seat) => void;
  onToggleAllHosted: () => void;
  onToggleRunning: () => void;
  onHostedSpeed: (speed: HostedSpeedLabel) => void;
  onSkin: (skinId: MahjongSkinId) => void;
  onDemoScenario: (scenario: string) => void;
  onStep: () => void;
  onToggleRevealRobots: () => void;
  onReset: () => void;
  onAction: (label: string) => void;
}) {
  const allHosted = SEAT_ORDER.every((seat) => view.players[seat].hosted);
  const privateHandsVisible = revealRobots || view.revealHands;
  const revealButtonLabel = view.revealHands ? "结算明牌" : revealRobots ? "隐藏" : "明牌";
  const [previewSkinId, setPreviewSkinId] = useState<MahjongSkinId>(selectedSkinId);
  const [previewLayer, setPreviewLayer] = useState<AtlasPreviewLayer>("face");
  const previewAtlasUrl = previewLayer === "face" ? tileFaceAtlasUrls[previewSkinId] : tileFaceBumpAtlasUrls[previewSkinId];
  const previewSkinLabel = skinOptions.find((skin) => skin.id === previewSkinId)?.label ?? previewSkinId;

  return (
    <>
      <header className="top-bar">
        <div>
          <p className="eyebrow">UI DEMO</p>
          <h1>龙岩麻将 3D</h1>
        </div>
        <div className="status-cluster">
          <span>第 {view.round} 局</span>
          <span>金牌：{view.goldLabel}</span>
          <span>牌墙：{view.wallCount} 张</span>
          <span>{view.phaseLabel}</span>
          <span>{running ? "自动运行" : "已暂停"}</span>
        </div>
      </header>

      <aside className="left-panel panel">
        <div className="panel-title">
          <span>座位</span>
          <button className="text-button" onClick={onToggleAllHosted}>
            {allHosted ? "取消全托管" : "全托管"}
          </button>
        </div>
        <div className="seat-list">
          {SEAT_ORDER.map((seat) => (
            <SeatCard key={seat} player={view.players[seat]} active={seat === view.activeSeat} onToggle={() => onToggleSeat(seat)} />
          ))}
        </div>

        <div className="panel-section">
          <div className="gold-indicator">
            <div className="gold-indicator-copy">
              <span>金牌</span>
              <strong>{view.goldLabel}</strong>
            </div>
            <div
              className={`gold-tile-face ${view.goldTile?.kind ?? "normal"}`}
              style={tileFacePreviewStyle(view.goldTile?.label, selectedSkinId)}
              aria-label={`金牌 ${view.goldLabel}`}
              role="img"
            >
              <span className="sr-only">{view.goldTile?.label ?? "未翻金"}</span>
            </div>
          </div>
        </div>

        <div className="panel-section">
          <div className="section-title">牌区</div>
          <div className="legend-list">
            <span className="legend private">手牌 / 新摸牌</span>
            <span className="legend public">碰牌 / 公杠</span>
            <span className="legend masked">暗杠</span>
            <span className="legend flower">花牌</span>
            <span className="legend discard">弃牌</span>
          </div>
        </div>
      </aside>

      <aside className="right-panel panel table-console-panel">
        <div className="console-lightbar" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="panel-title">
          <span>控制</span>
          <button className="icon-button" onClick={onReset} aria-label="重置 demo">
            <RotateCcw size={16} />
          </button>
        </div>
        <div className="transport-row">
          <button className="transport-button primary" onClick={onToggleRunning}>
            {running ? <Pause size={18} /> : <Play size={18} />}
            <span>{running ? "暂停" : "继续"}</span>
          </button>
          <button className="transport-button" onClick={onStep}>
            <StepForward size={18} />
            <span>单步</span>
          </button>
          <button className="transport-button" onClick={onToggleRevealRobots} disabled={view.revealHands}>
            {privateHandsVisible ? <EyeOff size={18} /> : <Eye size={18} />}
            <span>{revealButtonLabel}</span>
          </button>
        </div>

        <div className="panel-section compact-section">
          <div className="section-title speed-title">
            <span>托管速度</span>
            <Gauge size={15} />
          </div>
          <div className="speed-control" role="group" aria-label="托管速度">
            {hostedSpeedLabels.map((speed) => (
              <button key={speed} className={hostedSpeed === speed ? "selected" : ""} onClick={() => onHostedSpeed(speed)}>
                {speed}
              </button>
            ))}
          </div>
        </div>

        <div className="panel-section compact-section">
          <div className="section-title skin-title">
            <span>麻将皮肤</span>
            <Palette size={15} />
          </div>
          <div className="skin-grid" role="group" aria-label="麻将皮肤">
            {skinOptions.map((skin) => (
              <button
                key={skin.id}
                className={selectedSkinId === skin.id ? "selected" : ""}
                onClick={() => onSkin(skin.id)}
                title={skin.description}
              >
                <span className="skin-swatches" aria-hidden="true">
                  {skin.swatches.map((color) => (
                    <span key={color} style={{ background: color }} />
                  ))}
                </span>
                <span>{skin.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="panel-section compact-section texture-preview-section">
          <div className="section-title skin-title">
            <span>牌面纹理</span>
            <Palette size={15} />
          </div>
          <div className="atlas-preview-tabs" role="group" aria-label="牌面纹理图集">
            {skinOptions.map((skin) => (
              <button key={skin.id} className={previewSkinId === skin.id ? "selected" : ""} onClick={() => setPreviewSkinId(skin.id)}>
                {skin.label}
              </button>
            ))}
          </div>
          <div className="texture-layer-tabs" role="group" aria-label="图集类型">
            <button className={previewLayer === "face" ? "selected" : ""} onClick={() => setPreviewLayer("face")}>
              颜色图
            </button>
            <button className={previewLayer === "bump" ? "selected" : ""} onClick={() => setPreviewLayer("bump")}>
              凹凸图
            </button>
          </div>
          <a
            className={`atlas-sheet-preview ${previewLayer}`}
            href={previewAtlasUrl}
            target="_blank"
            rel="noreferrer"
            style={{ backgroundImage: `url(${previewAtlasUrl})` }}
            aria-label={`${previewSkinLabel}${previewLayer === "face" ? "颜色" : "凹凸"}牌面图集`}
          />
          <div className="tile-texture-samples" aria-label="牌面样张">
            {texturePreviewLabels.map((label) => (
              <span key={label} className="tile-texture-sample" title={label} style={tileFaceBackgroundStyle(label, previewAtlasUrl)}>
                <span className="sr-only">{label}</span>
              </span>
            ))}
          </div>
          {previewSkinId !== selectedSkinId && (
            <button className="atlas-apply-button" onClick={() => onSkin(previewSkinId)}>
              应用到桌面
            </button>
          )}
        </div>

        <div className="panel-section compact-section">
          <div className="section-title">演示场景</div>
          <div className="scenario-grid" role="group" aria-label="演示场景">
            {demoScenarios.map((scenario) => (
              <button key={scenario.id} className={selectedDemoScenario === scenario.id ? "selected" : ""} onClick={() => onDemoScenario(scenario.id)}>
                {scenario.label}
              </button>
            ))}
          </div>
        </div>

        <div className="panel-section">
          <div className="section-title">操作</div>
          <div className="action-grid">
            {actionLabels.map((label) => (
              <ActionButton
                key={label}
                label={label}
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
            <div className="section-title">本局结算</div>
            <div className="settlement-card">
              <strong>{view.settlement.summary}</strong>
              <span>{view.settlement.dealerContinues ? "庄家连庄" : `下局${view.settlement.nextDealerLabel}坐庄`}</span>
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
                    <span className="settlement-score">{row.score} 分</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="panel-section log-section">
          <div className="section-title">日志</div>
          <div className="log-list">
            {view.logs.map((log, index) => {
              const chip = logChip(log);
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
    </>
  );
}
