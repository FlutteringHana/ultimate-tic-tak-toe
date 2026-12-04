import type {
  GameMode,
  GameState,
  Move,
  Player,
  TimelineStep,
  Variant
} from "../engine/types";
import type { AIDifficulty } from "../ai/utttAI";
import {
  VARIANT_META,
  computeMetrics,
  formatSequenceString,
  parseSequenceString,
  replayMoves
} from "../engine/utttEngine";

export interface ResearchPreset {
  id: string;
  title: string;
  variant: Variant;
  sequence: string;
  description: string;
}

export const RESEARCH_PRESETS: ResearchPreset[] = [
  {
    id: "center-opening",
    title: "标准中心对称开局",
    variant: "B",
    sequence: "44-40-04-48-84",
    description: "从中心子盘中心格 (4,4) 出发的经典高对称性研究序列。"
  },
  {
    id: "variant-ab-divergence",
    title: "变体 A/B 规则分歧演示局",
    variant: "A",
    sequence: "40-04-41-14-42-24",
    description:
      "X 已胜出子盘 #4，第6步 O(2,4) 回指 #4：当前在变体 A 下 X 仍须继续在 #4 内落子（显示“未满续战”）；若在变体 B 下导入此串则直接触发全盘 Free Move！"
  },
  {
    id: "free-move-cascade",
    title: "锁定连锁与自由落子残局",
    variant: "B",
    sequence: "44-41-14-47-74-40-00-04-42-20-01-10-02-23-30",
    description:
      "X 赢得并锁定子盘 #0，随后 X(3,0) 将 O 路由回已锁定的 #0，立即触发全盘 8 个活跃子盘同时脉冲高亮的 FREE MOVE！"
  }
];

export interface ExportPayloadParams {
  variant: Variant;
  mode: GameMode;
  aiConfig: { aiSide: Player; difficulty: AIDifficulty };
  state: GameState;
  timeline: TimelineStep[];
}

export function buildExportPayload({
  variant,
  mode,
  aiConfig,
  state,
  timeline
}: ExportPayloadParams) {
  const metrics = computeMetrics(state, timeline);
  return {
    format: "uttt-research-v1",
    exportedAt: new Date().toISOString(),
    variant,
    variantLabel: VARIANT_META[variant].shortName,
    mode,
    aiConfig: mode === "human_vs_ai" ? aiConfig : null,
    result: {
      winner: state.gameWinner,
      status:
        state.gameWinner === "X" || state.gameWinner === "O"
          ? "win"
          : state.gameWinner === "D"
          ? "draw"
          : "in_progress",
      winningMacroLine: state.winningMacroLine,
      totalMoves: timeline.length
    },
    metrics,
    moveSequence: formatSequenceString(timeline),
    moves: timeline.map((step) => ({
      ply: step.event.ply,
      player: step.event.player,
      macro: step.event.macro,
      micro: step.event.micro,
      code: step.event.code,
      notation: step.event.notation,
      wasFreeMove: step.event.wasFreeMove,
      triggeredFreeMove: step.event.triggeredFreeMove,
      subBoardWon: step.event.subBoardWon,
      subBoardDrawn: step.event.subBoardDrawn,
      nextActiveMacro: step.event.nextActiveMacro
    })),
    finalState: {
      currentPlayer: state.currentPlayer,
      activeMacro: state.activeMacro,
      subBoardWinners: state.subBoardWinners,
      board: state.board
    }
  };
}

export function importResearchInput(
  rawText: string,
  fallbackVariant: Variant
):
  | { ok: true; variant: Variant; timeline: TimelineStep[]; finalState: GameState }
  | { ok: false; error: string } {
  const trimmed = (rawText || "").trim();
  if (!trimmed) {
    return { ok: false, error: "请输入棋谱串或 JSON 内容" };
  }

  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed) as
        | Array<string | { macro: number; micro: number }>
        | {
            variant?: Variant;
            moveSequence?: string;
            moves?: Array<{ macro: number; micro: number }>;
          };

      let variant: Variant = fallbackVariant;
      let moves: Move[] = [];

      if (Array.isArray(parsed)) {
        moves = parsed.map((m) =>
          typeof m === "string"
            ? { macro: Number(m[0]), micro: Number(m[1]) }
            : { macro: Number(m.macro), micro: Number(m.micro) }
        );
      } else if (parsed && typeof parsed === "object") {
        if (parsed.variant === "A" || parsed.variant === "B") {
          variant = parsed.variant;
        }
        if (typeof parsed.moveSequence === "string" && parsed.moveSequence.trim()) {
          const seq = parseSequenceString(parsed.moveSequence);
          if (!seq.ok) return { ok: false, error: seq.error || "棋谱格式无效" };
          moves = seq.moves;
        } else if (Array.isArray(parsed.moves)) {
          moves = parsed.moves.map((m) => ({
            macro: Number(m.macro),
            micro: Number(m.micro)
          }));
        } else {
          return { ok: false, error: "JSON 中未找到 moveSequence 或 moves 字段" };
        }
      }

      const replay = replayMoves(moves, variant);
      if (!replay.ok || !replay.finalState) {
        return { ok: false, error: replay.error || "棋谱回放校验失败" };
      }
      return { ok: true, variant, timeline: replay.timeline, finalState: replay.finalState };
    } catch (err) {
      return {
        ok: false,
        error: `JSON 解析失败：${err instanceof Error ? err.message : String(err)}`
      };
    }
  }

  const seqRes = parseSequenceString(trimmed);
  if (!seqRes.ok) return { ok: false, error: seqRes.error || "棋谱格式无效" };
  const replay = replayMoves(seqRes.moves, fallbackVariant);
  if (!replay.ok || !replay.finalState) {
    return { ok: false, error: replay.error || "棋谱回放校验失败" };
  }
  return {
    ok: true,
    variant: fallbackVariant,
    timeline: replay.timeline,
    finalState: replay.finalState
  };
}

/**
 * Builds a shareable public URL containing variant, full move sequence, and optional ply cursor.
 */
export function buildShareUrl(
  variant: Variant,
  timeline: ReadonlyArray<TimelineStep>,
  cursor: number
): string {
  const url = new URL(window.location.href);
  url.search = "";
  url.searchParams.set("v", variant);
  const seq = formatSequenceString(timeline);
  if (seq) {
    url.searchParams.set("seq", seq);
  }
  if (cursor < timeline.length) {
    url.searchParams.set("ply", String(cursor));
  }
  return url.toString();
}

export function parseShareUrlParams(search: string): {
  variant: Variant;
  timeline: TimelineStep[];
  cursor: number;
  error: string | null;
} | null {
  const params = new URLSearchParams(search);
  const vParam = params.get("v");
  const seqParam = params.get("seq");
  const plyParam = params.get("ply");

  if (!vParam && !seqParam) return null;

  const variant: Variant = vParam === "A" ? "A" : "B";
  if (!seqParam) {
    return { variant, timeline: [], cursor: 0, error: null };
  }

  const seqRes = parseSequenceString(seqParam);
  if (!seqRes.ok) {
    return { variant, timeline: [], cursor: 0, error: seqRes.error };
  }

  const replay = replayMoves(seqRes.moves, variant);
  if (!replay.ok) {
    return { variant, timeline: [], cursor: 0, error: replay.error };
  }

  const maxLen = replay.timeline.length;
  let cursor = maxLen;
  if (plyParam !== null) {
    const parsedPly = Number(plyParam);
    if (Number.isInteger(parsedPly) && parsedPly >= 0 && parsedPly <= maxLen) {
      cursor = parsedPly;
    }
  }

  return { variant, timeline: replay.timeline, cursor, error: null };
}
