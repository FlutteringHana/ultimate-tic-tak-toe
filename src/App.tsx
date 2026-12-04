import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import type {
  GameMode,
  Move,
  Player,
  SavedBranch,
  TimelineStep,
  Variant
} from "./engine/types";
import {
  VARIANT_META,
  applyMove,
  computeMetrics,
  createInitialState,
  formatSequenceString,
  isFreeMoveTurn
} from "./engine/utttEngine";
import {
  DIFFICULTY_META,
  evaluateState,
  scoreToWinRate,
  type AIDecision,
  type AIDifficulty
} from "./ai/utttAI";
import { runAIAsync } from "./ai/aiClient";
import {
  buildExportPayload,
  buildShareUrl,
  importResearchInput,
  parseShareUrlParams,
  type ResearchPreset
} from "./io/researchIO";
import { PlayerStatusBar } from "./components/PlayerStatusBar";
import { UltimateBoard } from "./components/UltimateBoard";
import { ResearchSidebar, type ResearchTab } from "./components/ResearchSidebar";
import { ToastBanner, VariantConfirmModal } from "./components/Modals";

export default function App() {
  const initialShare = useMemo(() => {
    if (typeof window === "undefined") return null;
    return parseShareUrlParams(window.location.search);
  }, []);

  const [variant, setVariant] = useState<Variant>(initialShare?.variant ?? "B");
  const [timeline, setTimeline] = useState<TimelineStep[]>(initialShare?.timeline ?? []);
  const [cursor, setCursor] = useState<number>(initialShare?.cursor ?? 0);
  const [savedBranches, setSavedBranches] = useState<SavedBranch[]>([]);

  const [mode, setMode] = useState<GameMode>("human_vs_human");
  const [faceToFace, setFaceToFace] = useState(false);
  const [humanSide, setHumanSide] = useState<Player>("X");
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>("heuristic");
  const [showCoords, setShowCoords] = useState(false);

  const [activeTab, setActiveTab] = useState<ResearchTab>("history");
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [aiThinking, setAiThinking] = useState(false);
  const [aiReport, setAiReport] = useState<AIDecision | null>(null);
  const [hoverCandidate, setHoverCandidate] = useState<Move | null>(null);
  const [importText, setImportText] = useState("");
  const [importFeedback, setImportFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [pendingVariantSwitch, setPendingVariantSwitch] = useState<Variant | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const aiRunIdRef = useRef(0);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);

  useEffect(() => {
    if (initialShare?.error) {
      showToast(`链接棋谱解析提示：${initialShare.error}`);
    } else if (initialShare && initialShare.timeline.length > 0) {
      showToast(`已从分享链接载入第 ${initialShare.cursor}/${initialShare.timeline.length} 步`);
    }
  }, [initialShare, showToast]);

  const currentState = useMemo(() => {
    if (cursor === 0) return createInitialState(variant);
    const entry = timeline[cursor - 1];
    return entry ? entry.state : createInitialState(variant);
  }, [variant, timeline, cursor]);

  const metrics = useMemo(
    () => computeMetrics(currentState, timeline.slice(0, cursor)),
    [currentState, timeline, cursor]
  );

  const staticEvalScore = useMemo(() => evaluateState(currentState, "X"), [currentState]);
  const xWinPct = useMemo(() => scoreToWinRate(staticEvalScore), [staticEvalScore]);

  const aiSide: Player = humanSide === "X" ? "O" : "X";
  const isTimeTraveling = cursor < timeline.length;
  const isAITurn =
    mode === "human_vs_ai" &&
    currentState.gameWinner === null &&
    currentState.currentPlayer === aiSide;

  const cancelPendingAI = useCallback(() => {
    aiRunIdRef.current += 1;
    setAiThinking(false);
  }, []);

  const resetGame = useCallback(
    (targetVariant: Variant = variant) => {
      cancelPendingAI();
      setVariant(targetVariant);
      setTimeline([]);
      setCursor(0);
      setAiReport(null);
      setHoverCandidate(null);
      setPendingVariantSwitch(null);
    },
    [variant, cancelPendingAI]
  );

  const requestVariantChange = (nextVar: Variant) => {
    if (nextVar === variant) return;
    if (timeline.length === 0) {
      resetGame(nextVar);
      showToast(`已切换至${VARIANT_META[nextVar].shortName}`);
    } else {
      setPendingVariantSwitch(nextVar);
    }
  };

  const commitMove = useCallback(
    (macro: number, micro: number, candidateTelemetry: AIDecision | null = null): boolean => {
      const res = applyMove(currentState, macro, micro);
      if (!res.ok || !res.nextState || !res.event) {
        showToast(res.error || "非法落子");
        return false;
      }

      const movedEvent = res.event;
      const movedState = res.nextState;

      setTimeline((prev) => {
        if (cursor < prev.length) {
          const displaced = prev[cursor];
          const isDifferent =
            !displaced || displaced.event.macro !== macro || displaced.event.micro !== micro;

          if (isDifferent && prev.length > 0) {
            const branchSeq = formatSequenceString(prev);
            setSavedBranches((branches) => {
              if (branches.some((b) => b.sequence === branchSeq && b.variant === variant)) {
                return branches;
              }
              const newBranch: SavedBranch = {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                name: `分支 #${branches.length + 1} (第 ${cursor} 步分叉)`,
                variant,
                sequence: branchSeq,
                timeline: prev,
                forkedAt: cursor
              };
              return [newBranch, ...branches].slice(0, 8);
            });
            showToast(`已从第 ${cursor} 步创建新分支，原棋路已保存至分支快照`);
          }
        }
        const nextLine = prev.slice(0, cursor);
        nextLine.push({ state: movedState, event: movedEvent });
        return nextLine;
      });

      setCursor((c) => c + 1);
      setHoverCandidate(null);
      if (candidateTelemetry) {
        setAiReport(candidateTelemetry);
      }
      return true;
    },
    [currentState, cursor, variant, showToast]
  );

  const handleCellClick = (macro: number, micro: number) => {
    if (aiThinking) return;
    if (isAITurn && !isTimeTraveling) return;
    commitMove(macro, micro);
  };

  const executeAIMove = useCallback(() => {
    if (currentState.gameWinner !== null) return;
    const runId = ++aiRunIdRef.current;
    const snapshotState = currentState;
    setAiThinking(true);

    window.setTimeout(async () => {
      if (aiRunIdRef.current !== runId) return;
      const decision = await runAIAsync({
        type: "choose",
        state: snapshotState,
        difficulty: aiDifficulty
      });
      if (aiRunIdRef.current !== runId) return;
      setAiThinking(false);
      if (decision.bestMove) {
        commitMove(decision.bestMove.macro, decision.bestMove.micro, {
          ...decision,
          analyzedPlayer: snapshotState.currentPlayer,
          analyzedPly: snapshotState.ply
        });
      }
    }, 120);
  }, [currentState, aiDifficulty, commitMove]);

  useEffect(() => {
    if (
      mode === "human_vs_ai" &&
      !isTimeTraveling &&
      currentState.gameWinner === null &&
      currentState.currentPlayer === aiSide
    ) {
      executeAIMove();
    } else {
      cancelPendingAI();
    }
    return cancelPendingAI;
  }, [mode, isTimeTraveling, currentState, aiSide, executeAIMove, cancelPendingAI]);

  const handleManualAnalyze = async () => {
    if (currentState.gameWinner !== null) {
      showToast("对局已结束，可点击历史步回溯后分析");
      return;
    }
    const runId = ++aiRunIdRef.current;
    const snapshotState = currentState;
    setAiThinking(true);
    const report = await runAIAsync({
      type: "analyze",
      state: snapshotState,
      budgetMs: 320
    });
    if (aiRunIdRef.current !== runId) return;
    setAiReport({
      ...report,
      analyzedPlayer: snapshotState.currentPlayer,
      analyzedPly: snapshotState.ply
    });
    setAiThinking(false);
    setActiveTab("analysis");
  };

  const handleUndo = useCallback(() => {
    cancelPendingAI();
    setCursor((c) => Math.max(0, c - 1));
  }, [cancelPendingAI]);

  const handleRedo = useCallback(() => {
    cancelPendingAI();
    setCursor((c) => Math.min(timeline.length, c + 1));
  }, [cancelPendingAI, timeline.length]);

  const handleJumpTo = (stepIdx: number) => {
    cancelPendingAI();
    setCursor(stepIdx);
  };

  // Keyboard shortcuts: Left/Right Arrow for Undo/Redo when not typing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "TEXTAREA" || target.tagName === "INPUT")) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        handleUndo();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo, handleRedo]);

  const currentSequence = useMemo(
    () => formatSequenceString(timeline.slice(0, cursor)),
    [timeline, cursor]
  );

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`已复制${label}`);
    } catch {
      showToast("复制失败，请检查浏览器剪贴板权限");
    }
  };

  const handleCopyShareUrl = () => {
    const shareUrl = buildShareUrl(variant, timeline, cursor);
    copyToClipboard(shareUrl, "公网直达分享链接");
  };

  const handleDownloadJSON = () => {
    const payload = buildExportPayload({
      variant,
      mode,
      aiConfig: { aiSide, difficulty: aiDifficulty },
      state: currentState,
      timeline: timeline.slice(0, cursor)
    });
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `uttt-variant${variant}-ply${cursor}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("已导出科研对局 JSON 文件");
  };

  const handleCopyWeChatSummary = () => {
    const resultLabel =
      currentState.gameWinner === "X"
        ? "玩家 X 胜"
        : currentState.gameWinner === "O"
        ? "玩家 O 胜"
        : currentState.gameWinner === "D"
        ? "宏观平局"
        : `进行中 (轮到 ${currentState.currentPlayer})`;
    const shareUrl = buildShareUrl(variant, timeline, cursor);
    const text = [
      "【UTTT 博弈研究对局】",
      `规则：${VARIANT_META[variant].shortName}`,
      `状态：${resultLabel} | 步数：${cursor}`,
      `自由落子触发：${metrics.freeMovesTriggeredTotal} 次 (X:${metrics.freeMovesTriggeredByX} / O:${metrics.freeMovesTriggeredByO})`,
      `棋谱串：${currentSequence || "(空盘)"}`,
      `复盘链接：${shareUrl}`
    ].join("\n");
    copyToClipboard(text, "群聊科研分享摘要");
  };

  const handleImportSubmit = () => {
    const res = importResearchInput(importText, variant);
    if (!res.ok) {
      setImportFeedback({ ok: false, msg: res.error });
      return;
    }
    cancelPendingAI();
    setVariant(res.variant);
    setTimeline(res.timeline);
    setCursor(res.timeline.length);
    setAiReport(null);
    setImportFeedback({
      ok: true,
      msg: `成功加载 ${res.timeline.length} 步棋谱（${VARIANT_META[res.variant].shortName}）`
    });
    showToast(`已加载 ${res.timeline.length} 步研究对局`);
  };

  const handleLoadPreset = (preset: ResearchPreset) => {
    const res = importResearchInput(preset.sequence, preset.variant);
    if (!res.ok) {
      showToast(res.error);
      return;
    }
    cancelPendingAI();
    setVariant(res.variant);
    setTimeline(res.timeline);
    setCursor(res.timeline.length);
    setAiReport(null);
    showToast(`已加载预设：${preset.title}`);
  };

  const handleRestoreBranch = (branch: SavedBranch) => {
    cancelPendingAI();
    setVariant(branch.variant);
    setTimeline(branch.timeline);
    setCursor(branch.timeline.length);
    setAiReport(null);
    showToast(`已切换至${branch.name}`);
  };

  const ambientBgColor =
    currentState.gameWinner === "D"
      ? "#E2E8F0"
      : currentState.gameWinner === "X"
      ? "#DBEAFE"
      : currentState.gameWinner === "O"
      ? "#FEE2E2"
      : currentState.currentPlayer === "X"
      ? "#DBEAFE"
      : "#FEE2E2";

  const isFreeMoveNow = isFreeMoveTurn(currentState);
  const isOpeningNow = currentState.ply === 0 && currentState.gameWinner === null;

  const sidebarElement = (
    <ResearchSidebar
      variant={variant}
      mode={mode}
      faceToFace={faceToFace}
      humanSide={humanSide}
      aiDifficulty={aiDifficulty}
      showCoords={showCoords}
      activeTab={activeTab}
      cursor={cursor}
      timeline={timeline}
      savedBranches={savedBranches}
      currentState={currentState}
      metrics={metrics}
      staticEvalScore={staticEvalScore}
      xWinPct={xWinPct}
      aiThinking={aiThinking}
      aiReport={aiReport}
      currentSequence={currentSequence}
      importText={importText}
      importFeedback={importFeedback}
      onToggleCoords={() => setShowCoords((v) => !v)}
      onResetGame={() => resetGame(variant)}
      onRequestVariantChange={requestVariantChange}
      onModeChange={setMode}
      onToggleFaceToFace={() => setFaceToFace((v) => !v)}
      onHumanSideChange={setHumanSide}
      onAiDifficultyChange={setAiDifficulty}
      onUndo={handleUndo}
      onRedo={handleRedo}
      onManualAnalyze={handleManualAnalyze}
      onTabChange={setActiveTab}
      onJumpTo={handleJumpTo}
      onRestoreBranch={handleRestoreBranch}
      onHoverCandidate={setHoverCandidate}
      onCopySequence={() => copyToClipboard(currentSequence, "棋谱序列")}
      onCopyShareUrl={handleCopyShareUrl}
      onDownloadJSON={handleDownloadJSON}
      onCopyWeChatSummary={handleCopyWeChatSummary}
      onImportTextChange={(txt) => {
        setImportText(txt);
        setImportFeedback(null);
      }}
      onImportSubmit={handleImportSubmit}
      onLoadPreset={handleLoadPreset}
    />
  );

  return (
    <div
      className="min-h-screen w-full ambient-transition flex flex-col"
      style={{ backgroundColor: ambientBgColor }}
    >
      <ToastBanner message={toastMsg} />

      <VariantConfirmModal
        pendingVariant={pendingVariantSwitch}
        moveCount={timeline.length}
        onCancel={() => setPendingVariantSwitch(null)}
        onConfirm={(v) => {
          resetGame(v);
          showToast(`已切换至${VARIANT_META[v].shortName}并重置`);
        }}
      />

      {/* Top Compact Header */}
      <header className="w-full max-w-7xl mx-auto px-3 sm:px-6 pt-3 pb-1 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-black text-xs tracking-wider shadow-sm">
            UTTT
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
              终极井字棋 · 博弈论研究与对战平台
            </h1>
            <p className="text-[11px] text-slate-600 truncate">
              {VARIANT_META[variant].shortName} · 第 {cursor} 步
              {currentState.activeMacro !== null && currentState.gameWinner === null && (
                <span className="ml-1.5 font-bold text-slate-900">
                  | 目标子盘 #{currentState.activeMacro}
                </span>
              )}
              {isFreeMoveNow && (
                <span className="ml-1.5 font-extrabold text-amber-700">
                  | FREE MOVE 全盘自由落子
                </span>
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          className="lg:hidden px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer flex-shrink-0"
        >
          <SlidersHorizontal className="w-4 h-4" />
          科研面板
        </button>
      </header>

      {/* Main Stage */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex flex-col lg:flex-row items-center lg:items-stretch justify-center gap-5">
        <section className="w-full max-w-[560px] flex flex-col justify-center gap-2.5">
          <PlayerStatusBar
            player="O"
            isActiveTurn={currentState.gameWinner === null && currentState.currentPlayer === "O"}
            isWinner={currentState.gameWinner === "O"}
            isDraw={currentState.gameWinner === "D"}
            isFreeMove={isFreeMoveNow}
            isOpening={false}
            subBoardsWon={metrics.subBoardsWonByO}
            isRotated={mode === "human_vs_human" && faceToFace}
            isAI={mode === "human_vs_ai" && aiSide === "O"}
            aiThinking={aiThinking && currentState.currentPlayer === "O"}
            aiDifficultyLabel={DIFFICULTY_META[aiDifficulty].label}
            onForceAIMove={
              isTimeTraveling && currentState.currentPlayer === "O" ? executeAIMove : null
            }
          />

          <UltimateBoard
            state={currentState}
            showCoords={showCoords}
            hoverCandidate={hoverCandidate}
            isInputLocked={aiThinking || (isAITurn && !isTimeTraveling)}
            onCellClick={handleCellClick}
          />

          <PlayerStatusBar
            player="X"
            isActiveTurn={currentState.gameWinner === null && currentState.currentPlayer === "X"}
            isWinner={currentState.gameWinner === "X"}
            isDraw={currentState.gameWinner === "D"}
            isFreeMove={isFreeMoveNow}
            isOpening={isOpeningNow}
            subBoardsWon={metrics.subBoardsWonByX}
            isRotated={false}
            isAI={mode === "human_vs_ai" && aiSide === "X"}
            aiThinking={aiThinking && currentState.currentPlayer === "X"}
            aiDifficultyLabel={DIFFICULTY_META[aiDifficulty].label}
            onForceAIMove={
              isTimeTraveling && currentState.currentPlayer === "X" ? executeAIMove : null
            }
          />

          {currentState.gameWinner !== null && (
            <div className="w-full rounded-xl bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between gap-3 shadow-lg">
              <div className="text-xs sm:text-sm font-bold">
                {currentState.gameWinner === "D"
                  ? `对局结束：双方宏观平局（共 ${cursor} 步）`
                  : `对局结束：玩家 ${currentState.gameWinner} 宏观三连胜出（共 ${cursor} 步）！`}
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => handleJumpTo(Math.max(0, cursor - 1))}
                  className="px-2.5 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold cursor-pointer"
                >
                  回看上一步
                </button>
                <button
                  type="button"
                  onClick={() => resetGame(variant)}
                  className="px-2.5 py-1 rounded-lg bg-blue-500 hover:bg-blue-400 text-xs font-bold cursor-pointer"
                >
                  再来一局
                </button>
              </div>
            </div>
          )}
        </section>

        <aside className="hidden lg:flex w-[390px] xl:w-[420px] flex-shrink-0 flex-col max-h-[calc(100vh-84px)]">
          {sidebarElement}
        </aside>
      </main>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end bg-slate-950/45 backdrop-blur-sm">
          <div className="flex-1" onClick={() => setMobileDrawerOpen(false)} />
          <div className="w-[90%] max-w-[400px] h-full bg-white shadow-2xl flex flex-col p-2">
            <div className="flex items-center justify-between px-2 py-1.5">
              <span className="text-xs font-bold text-slate-500">研究与对战控制台</span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
                aria-label="关闭面板"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">{sidebarElement}</div>
          </div>
        </div>
      )}
    </div>
  );
}
