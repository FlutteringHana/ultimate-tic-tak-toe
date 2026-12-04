import { Cpu, Play } from "lucide-react";
import type { Player } from "../engine/types";
import { PieceO, PieceX } from "./PieceIcons";

interface PlayerStatusBarProps {
  player: Player;
  isActiveTurn: boolean;
  isWinner: boolean;
  isDraw: boolean;
  isFreeMove: boolean;
  isOpening: boolean;
  subBoardsWon: number;
  isRotated: boolean;
  isAI: boolean;
  aiThinking: boolean;
  aiDifficultyLabel: string;
  onForceAIMove: (() => void) | null;
}

export function PlayerStatusBar({
  player,
  isActiveTurn,
  isWinner,
  isDraw,
  isFreeMove,
  isOpening,
  subBoardsWon,
  isRotated,
  isAI,
  aiThinking,
  aiDifficultyLabel,
  onForceAIMove
}: PlayerStatusBarProps) {
  const isX = player === "X";
  const accentRing = isActiveTurn
    ? isX
      ? "ring-2 ring-blue-500 bg-white/95 shadow-lg shadow-blue-500/15"
      : "ring-2 ring-red-500 bg-white/95 shadow-lg shadow-red-500/15"
    : isWinner
    ? isX
      ? "ring-2 ring-blue-600 bg-blue-50/95 shadow-md"
      : "ring-2 ring-red-600 bg-red-50/95 shadow-md"
    : "bg-white/70 border border-slate-300/70 opacity-80";

  const badgeColor = isX ? "bg-blue-600 text-white" : "bg-red-500 text-white";

  return (
    <div
      className={`w-full rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 ambient-transition ${accentRing} ${
        isRotated ? "rotate-180" : ""
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 p-1 flex-shrink-0 shadow-sm">
          {isX ? <PieceX /> : <PieceO />}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-bold text-sm sm:text-base text-slate-900 truncate">
              {isX ? "玩家 X（蓝方先手）" : "玩家 O（红方后手）"}
            </span>
            {isAI && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 text-white text-[10px] font-semibold">
                <Cpu className="w-3 h-3" />
                AI · {aiDifficultyLabel}
              </span>
            )}
            {isActiveTurn && (
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold tracking-wide ${badgeColor}`}>
                {aiThinking ? "AI 思考中..." : "当前回合"}
              </span>
            )}
            {isWinner && (
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${badgeColor}`}>
                宏观胜出
              </span>
            )}
            {isDraw && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-600 text-white">
                平局 DRAW
              </span>
            )}
          </div>
          <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
            <span>
              已占子盘：<strong className="text-slate-800">{subBoardsWon}</strong>
            </span>
            {isActiveTurn && isFreeMove && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-400/90 text-slate-950 font-extrabold text-[11px] tracking-wide shadow-sm animate-pulse">
                ⚡ FREE MOVE / 自由落子
              </span>
            )}
            {isActiveTurn && isOpening && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-200 text-slate-800 font-semibold text-[11px]">
                开局自由落子
              </span>
            )}
          </div>
        </div>
      </div>

      {isActiveTurn && isAI && !aiThinking && onForceAIMove && (
        <button
          type="button"
          onClick={onForceAIMove}
          className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1 flex-shrink-0 shadow-sm cursor-pointer"
          title="立即让 AI 走当前局面"
        >
          <Play className="w-3.5 h-3.5" />
          AI 落子
        </button>
      )}
    </div>
  );
}
