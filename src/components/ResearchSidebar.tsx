import {
  Copy,
  Cpu,
  Download,
  GitBranch,
  Hash,
  Link2,
  Redo2,
  RefreshCw,
  RotateCw,
  Sparkles,
  Undo2,
  Upload,
  Users
} from "lucide-react";
import type {
  GameMetrics,
  GameMode,
  GameState,
  Move,
  Player,
  SavedBranch,
  TimelineStep,
  Variant
} from "../engine/types";
import { VARIANT_META } from "../engine/utttEngine";
import { DIFFICULTY_META, type AIDecision, type AIDifficulty } from "../ai/utttAI";
import { RESEARCH_PRESETS, type ResearchPreset } from "../io/researchIO";

export type ResearchTab = "history" | "analysis" | "io";

interface ResearchSidebarProps {
  variant: Variant;
  mode: GameMode;
  faceToFace: boolean;
  humanSide: Player;
  aiDifficulty: AIDifficulty;
  showCoords: boolean;
  activeTab: ResearchTab;
  cursor: number;
  timeline: TimelineStep[];
  savedBranches: SavedBranch[];
  currentState: GameState;
  metrics: GameMetrics;
  staticEvalScore: number;
  xWinPct: number;
  aiThinking: boolean;
  aiReport: AIDecision | null;
  currentSequence: string;
  importText: string;
  importFeedback: { ok: boolean; msg: string } | null;
  onToggleCoords: () => void;
  onResetGame: () => void;
  onRequestVariantChange: (v: Variant) => void;
  onModeChange: (m: GameMode) => void;
  onToggleFaceToFace: () => void;
  onHumanSideChange: (p: Player) => void;
  onAiDifficultyChange: (d: AIDifficulty) => void;
  onUndo: () => void;
  onRedo: () => void;
  onManualAnalyze: () => void;
  onTabChange: (t: ResearchTab) => void;
  onJumpTo: (ply: number) => void;
  onRestoreBranch: (b: SavedBranch) => void;
  onHoverCandidate: (m: Move | null) => void;
  onCopySequence: () => void;
  onCopyShareUrl: () => void;
  onDownloadJSON: () => void;
  onCopyWeChatSummary: () => void;
  onImportTextChange: (txt: string) => void;
  onImportSubmit: () => void;
  onLoadPreset: (p: ResearchPreset) => void;
}

export function ResearchSidebar({
  variant,
  mode,
  faceToFace,
  humanSide,
  aiDifficulty,
  showCoords,
  activeTab,
  cursor,
  timeline,
  savedBranches,
  currentState,
  metrics,
  staticEvalScore,
  xWinPct,
  aiThinking,
  aiReport,
  currentSequence,
  importText,
  importFeedback,
  onToggleCoords,
  onResetGame,
  onRequestVariantChange,
  onModeChange,
  onToggleFaceToFace,
  onHumanSideChange,
  onAiDifficultyChange,
  onUndo,
  onRedo,
  onManualAnalyze,
  onTabChange,
  onJumpTo,
  onRestoreBranch,
  onHoverCandidate,
  onCopySequence,
  onCopyShareUrl,
  onDownloadJSON,
  onCopyWeChatSummary,
  onImportTextChange,
  onImportSubmit,
  onLoadPreset
}: ResearchSidebarProps) {
  const isTimeTraveling = cursor < timeline.length;

  return (
    <div className="flex flex-col h-full bg-white/95 backdrop-blur border border-slate-200/90 rounded-2xl shadow-xl overflow-hidden">
      {/* Control Header */}
      <div className="p-3.5 border-b border-slate-200 space-y-3 bg-slate-50/75">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 tracking-tight">
              博弈论研究控制台
            </h2>
            <p className="text-[11px] text-slate-500">Web Worker 异步搜索 · 链接共享与复盘</p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleCoords}
              className={`px-2 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 border transition cursor-pointer ${
                showCoords
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
              }`}
              title="显示 (0~8, 0~8) 数学坐标索引"
            >
              <Hash className="w-3.5 h-3.5" />
              坐标
            </button>
            <button
              type="button"
              onClick={onResetGame}
              className="px-2 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-700 border border-slate-300 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300 flex items-center gap-1 transition cursor-pointer"
              title="清空并重置当前棋盘"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              重置
            </button>
          </div>
        </div>

        {/* Variant Switcher */}
        <div>
          <div className="text-[11px] font-bold text-slate-600 mb-1 flex items-center justify-between">
            <span>规则变体切换</span>
            <span className="text-[10px] font-normal text-slate-500">
              {variant === "B" ? "胜出即锁定" : "胜出后未满仍可落子"}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {(["B", "A"] as const).map((v) => {
              const active = variant === v;
              return (
                <button
                  key={v}
                  type="button"
                  onClick={() => onRequestVariantChange(v)}
                  title={VARIANT_META[v].description}
                  className={`px-2.5 py-2 rounded-xl text-left border transition cursor-pointer ${
                    active
                      ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                      : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
                  }`}
                >
                  <div className="text-xs font-bold">
                    {v === "B" ? "变体 B (默认)" : "变体 A (对照)"}
                  </div>
                  <div className={`text-[10px] mt-0.5 ${active ? "text-slate-300" : "text-slate-500"}`}>
                    {v === "B" ? "现代锁定规则" : "经典开放规则"}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-200/70 rounded-xl">
            <button
              type="button"
              onClick={() => onModeChange("human_vs_human")}
              className={`py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                mode === "human_vs_human"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              双人研究模式
            </button>
            <button
              type="button"
              onClick={() => onModeChange("human_vs_ai")}
              className={`py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                mode === "human_vs_ai"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              人机测试模式
            </button>
          </div>

          {mode === "human_vs_human" ? (
            <button
              type="button"
              onClick={onToggleFaceToFace}
              className={`w-full py-1.5 px-3 rounded-xl text-xs font-semibold border flex items-center justify-between transition cursor-pointer ${
                faceToFace
                  ? "bg-indigo-50 border-indigo-300 text-indigo-800"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              <span className="flex items-center gap-1.5">
                <RotateCw className="w-3.5 h-3.5" />
                面对面旋转视角 (平板桌面对战)
              </span>
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                  faceToFace ? "bg-indigo-600 text-white" : "bg-slate-200 text-slate-600"
                }`}
              >
                {faceToFace ? "已倒置 O 栏" : "同向视角"}
              </span>
            </button>
          ) : (
            <div className="space-y-1.5 bg-white p-2 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-600">人类执子</span>
                <div className="flex gap-1">
                  {(["X", "O"] as const).map((side) => (
                    <button
                      key={side}
                      type="button"
                      onClick={() => onHumanSideChange(side)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                        humanSide === side
                          ? side === "X"
                            ? "bg-blue-600 text-white border-blue-600"
                            : "bg-red-500 text-white border-red-500"
                          : "bg-slate-50 text-slate-600 border-slate-200"
                      }`}
                    >
                      执 {side} ({side === "X" ? "先手" : "后手"})
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {Object.values(DIFFICULTY_META).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onAiDifficultyChange(d.id)}
                    title={d.description}
                    className={`py-1.5 px-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                      aiDifficulty === d.id
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Undo / Redo / Position Analyze */}
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            disabled={cursor === 0}
            onClick={onUndo}
            className="py-1.5 px-2 rounded-lg text-xs font-bold bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
            悔棋 ({cursor})
          </button>
          <button
            type="button"
            disabled={cursor >= timeline.length}
            onClick={onRedo}
            className="py-1.5 px-2 rounded-lg text-xs font-bold bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
            重做 ({timeline.length - cursor})
          </button>
          <button
            type="button"
            disabled={aiThinking || currentState.gameWinner !== null}
            onClick={onManualAnalyze}
            className="py-1.5 px-2 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            局面评估
          </button>
        </div>
      </div>

      {/* Live Advantage Bar */}
      <div className="px-3.5 py-2 border-b border-slate-200 bg-white">
        <div className="flex items-center justify-between text-[11px] font-bold mb-1">
          <span className="text-blue-600">X 优势 {xWinPct}%</span>
          <span className="text-slate-500 font-mono">
            静态分: {staticEvalScore >= 0 ? `+${staticEvalScore}` : staticEvalScore}
          </span>
          <span className="text-red-500">O 优势 {(100 - xWinPct).toFixed(1)}%</span>
        </div>
        <div className="h-2 w-full rounded-full bg-red-500 overflow-hidden flex">
          <div className="h-full bg-blue-500 transition-all duration-300" style={{ width: `${xWinPct}%` }} />
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 text-xs font-bold">
        {[
          { id: "history" as const, label: `着法栈 (${timeline.length})` },
          { id: "analysis" as const, label: "AI 评分与指标" },
          { id: "io" as const, label: "导出 / 导入" }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`py-2.5 border-b-2 transition cursor-pointer ${
              activeTab === tab.id
                ? "border-slate-900 text-slate-900 bg-white"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto thin-scroll p-3.5 space-y-3 min-h-[260px] max-h-[480px] lg:max-h-none">
        {activeTab === "history" && (
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 bg-slate-100 p-2 rounded-xl border border-slate-200">
              <code className="flex-1 text-[11px] font-mono text-slate-700 truncate">
                {currentSequence || "尚无落子记录"}
              </code>
              <button
                type="button"
                disabled={!currentSequence}
                onClick={onCopySequence}
                className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 flex items-center gap-1 flex-shrink-0 cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                复制串
              </button>
            </div>

            {isTimeTraveling && (
              <div className="p-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-[11px] flex items-center justify-between gap-2">
                <span>
                  正在回溯第 <strong>{cursor}</strong> 步；直接落子将从此节点分叉。
                </span>
                <button
                  type="button"
                  onClick={() => onJumpTo(timeline.length)}
                  className="px-2 py-0.5 rounded bg-amber-500 text-white font-bold flex-shrink-0 cursor-pointer"
                >
                  回到最新
                </button>
              </div>
            )}

            {savedBranches.length > 0 && (
              <div className="space-y-1">
                <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                  <GitBranch className="w-3.5 h-3.5" />
                  已保存分叉快照
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {savedBranches.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => onRestoreBranch(b)}
                      className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold border border-slate-200 cursor-pointer"
                    >
                      {b.name} · {b.timeline.length}步
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1">
              <button
                type="button"
                onClick={() => onJumpTo(0)}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between transition cursor-pointer ${
                  cursor === 0
                    ? "bg-slate-900 text-white"
                    : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                <span>#0 初始空盘 ({VARIANT_META[variant].shortName})</span>
                <span className="font-mono text-[10px] opacity-75">Start</span>
              </button>

              {timeline.map((step, idx) => {
                const ply = idx + 1;
                const ev = step.event;
                const isCurrent = cursor === ply;
                const isFuture = ply > cursor;

                return (
                  <button
                    key={ply}
                    type="button"
                    onClick={() => onJumpTo(ply)}
                    className={`w-full text-left px-2.5 py-2 rounded-xl border text-xs transition flex flex-col gap-1 cursor-pointer ${
                      isCurrent
                        ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                        : isFuture
                        ? "bg-slate-50/60 text-slate-400 border-dashed border-slate-200 hover:bg-slate-100"
                        : "bg-white text-slate-800 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] opacity-70 w-6">#{ply}</span>
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center text-[10px] font-black text-white ${
                            ev.player === "X" ? "bg-blue-500" : "bg-red-500"
                          }`}
                        >
                          {ev.player}
                        </span>
                        <span className="font-mono font-bold">{ev.notation}</span>
                        <span className="text-[11px] opacity-75">
                          → {ev.macroWin ? "胜局" : ev.nextActiveMacro === null ? "全盘" : `子盘#${ev.nextActiveMacro}`}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] opacity-60">{ev.code}</span>
                    </div>

                    {(ev.triggeredFreeMove ||
                      ev.subBoardWon ||
                      ev.subBoardDrawn ||
                      ev.wasFreeMove ||
                      ev.macroWin) && (
                      <div className="flex flex-wrap gap-1 pl-8">
                        {ev.macroWin && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-white text-[10px] font-bold">
                            宏观连三胜出
                          </span>
                        )}
                        {ev.subBoardWon && (
                          <span className="px-1.5 py-0.5 rounded bg-indigo-500/90 text-white text-[10px] font-bold">
                            Sub-board Won #{ev.macro}
                          </span>
                        )}
                        {ev.subBoardDrawn && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-500 text-white text-[10px] font-bold">
                            子盘和棋 #{ev.macro}
                          </span>
                        )}
                        {ev.triggeredFreeMove && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-extrabold">
                            触发 Free Move
                          </span>
                        )}
                        {ev.wasFreeMove && (
                          <span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 text-[10px] font-semibold">
                            自由落子落点
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === "analysis" && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] font-semibold text-slate-500">已占子盘 (X / O / 和)</div>
                <div className="text-sm font-extrabold text-slate-900 mt-0.5">
                  <span className="text-blue-600">{metrics.subBoardsWonByX}</span>
                  {" / "}
                  <span className="text-red-500">{metrics.subBoardsWonByO}</span>
                  {" / "}
                  <span className="text-slate-500">{metrics.subBoardsDrawn}</span>
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] font-semibold text-slate-500">
                  触发自由落子 (X赠 / O赠)
                </div>
                <div className="text-sm font-extrabold text-slate-900 mt-0.5">
                  {metrics.freeMovesTriggeredTotal} 次
                  <span className="text-[11px] font-normal text-slate-500 ml-1">
                    ({metrics.freeMovesTriggeredByX}/{metrics.freeMovesTriggeredByO})
                  </span>
                </div>
              </div>
            </div>

            {metrics.macroDeadlock && (
              <div className="p-2 rounded-xl bg-slate-100 border border-slate-300 text-xs text-slate-700 font-semibold">
                注：当前宏观棋盘双方均已无三连可能（理论和棋死局，按规则可继续落子至终局）。
              </div>
            )}

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-3 py-2 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">AI 候选步评估与路由风险</span>
                <button
                  type="button"
                  disabled={aiThinking || currentState.gameWinner !== null}
                  onClick={onManualAnalyze}
                  className="px-2 py-1 rounded bg-slate-900 text-white text-[10px] font-bold hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                >
                  {aiThinking ? "搜索中..." : "刷新深度分析"}
                </button>
              </div>

              {aiReport ? (
                <div className="p-2.5 space-y-2 bg-white">
                  <div className="flex flex-wrap gap-2 text-[10px] font-mono text-slate-500 bg-slate-50 px-2 py-1.5 rounded-lg">
                    <span>
                      视角: {aiReport.analyzedPlayer} (Ply {aiReport.analyzedPly})
                    </span>
                    <span>深度: {aiReport.stats.depth}</span>
                    <span>节点: {aiReport.stats.nodes}</span>
                    <span>剪枝: {aiReport.stats.prunes}</span>
                    <span>耗时: {aiReport.stats.elapsedMs}ms</span>
                  </div>

                  <div className="space-y-1.5">
                    {aiReport.candidates.map((cand, i) => {
                      const sevColor =
                        cand.routing.severity === "win"
                          ? "bg-emerald-100 text-emerald-800"
                          : cand.routing.severity === "good"
                          ? "bg-blue-50 text-blue-700"
                          : cand.routing.severity === "warn"
                          ? "bg-amber-100 text-amber-800"
                          : cand.routing.severity === "bad"
                          ? "bg-rose-100 text-rose-800"
                          : "bg-slate-100 text-slate-700";

                      return (
                        <div
                          key={`${cand.move.macro}-${cand.move.micro}`}
                          onMouseEnter={() => onHoverCandidate(cand.move)}
                          onMouseLeave={() => onHoverCandidate(null)}
                          className="p-2 rounded-lg border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/40 transition flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-slate-400">#{i + 1}</span>
                              <span className="font-mono font-extrabold text-slate-900">
                                ({cand.move.macro}, {cand.move.micro})
                              </span>
                              {cand.isSelectedRandom && (
                                <span className="px-1 py-0.5 rounded bg-slate-700 text-white text-[9px]">
                                  随机选中
                                </span>
                              )}
                            </div>
                            <span
                              className={`inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-semibold ${sevColor}`}
                            >
                              {cand.routing.tag}
                            </span>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <div className="font-mono font-bold text-slate-900">
                              {cand.score >= 90000
                                ? "必胜"
                                : cand.score <= -90000
                                ? "必败"
                                : cand.score >= 0
                                ? `+${cand.score}`
                                : cand.score}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              胜率预估 {cand.winRate}%
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-slate-400">
                    提示：鼠标悬停候选行可在主棋盘预览对应格点。
                  </p>
                </div>
              ) : (
                <div className="p-4 text-center text-xs text-slate-500">
                  点击「局面评估」或在人机模式下对弈，即可查看候选步评分、胜率与路由风险项。
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "io" && (
          <div className="space-y-3.5">
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-600">科研数据导出与公网分享</div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={!currentSequence}
                  onClick={onCopySequence}
                  className="py-2 px-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 text-xs font-bold text-slate-800 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  复制棋谱串
                </button>
                <button
                  type="button"
                  onClick={onDownloadJSON}
                  className="py-2 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  导出 JSON
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={onCopyShareUrl}
                  className="py-2 px-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-900 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  复制直达链接
                </button>
                <button
                  type="button"
                  onClick={onCopyWeChatSummary}
                  className="py-2 px-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  复制群聊摘要
                </button>
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-200">
              <div className="text-[11px] font-bold text-slate-600">导入棋谱串或 JSON 复盘</div>
              <textarea
                value={importText}
                onChange={(e) => onImportTextChange(e.target.value)}
                placeholder="粘贴棋谱串（如 44-40-08）或导出的 JSON 内容..."
                rows={3}
                className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-slate-900 bg-white"
              />
              {importFeedback && (
                <div
                  className={`text-[11px] px-2.5 py-1.5 rounded-lg font-medium ${
                    importFeedback.ok
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "bg-rose-50 text-rose-800 border border-rose-200"
                  }`}
                >
                  {importFeedback.msg}
                </div>
              )}
              <button
                type="button"
                onClick={onImportSubmit}
                className="w-full py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                验证并加载复盘 (当前默认规则: 变体 {variant})
              </button>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-200">
              <div className="text-[11px] font-bold text-slate-600">内置科研基准残局</div>
              <div className="space-y-1.5">
                {RESEARCH_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onLoadPreset(p)}
                    className="w-full text-left p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">{p.title}</span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-white text-[10px] font-bold">
                        变体 {p.variant}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                      {p.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
