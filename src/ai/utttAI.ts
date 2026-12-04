import type { CellValue, GameState, Move, Player, SubBoardWinner } from "../engine/types";
import {
  WIN_LINES,
  applyMove,
  getLegalMoves,
  getPlayableMacros
} from "../engine/utttEngine";

export type AIDifficulty = "random" | "heuristic" | "deep";

export interface DifficultyMetadata {
  id: AIDifficulty;
  label: string;
  sublabel: string;
  description: string;
}

export interface RoutingAssessment {
  tag: string;
  severity: "win" | "good" | "warn" | "bad" | "neutral";
}

export interface CandidateMove {
  move: Move;
  score: number;
  winRate: number;
  routing: RoutingAssessment;
  isSelectedRandom?: boolean;
}

export interface SearchStats {
  difficulty: AIDifficulty;
  depth: number;
  nodes: number;
  prunes: number;
  elapsedMs: number;
  winRateEstimate: number;
  score: number;
}

export interface AIDecision {
  bestMove: Move | null;
  candidates: CandidateMove[];
  stats: SearchStats;
  analyzedPlayer?: Player;
  analyzedPly?: number;
}

export const DIFFICULTIES: Record<UpperCaseDifficulty, AIDifficulty> = {
  RANDOM: "random",
  HEURISTIC: "heuristic",
  DEEP: "deep"
};
type UpperCaseDifficulty = "RANDOM" | "HEURISTIC" | "DEEP";

export const DIFFICULTY_META: Record<AIDifficulty, DifficultyMetadata> = {
  random: {
    id: "random",
    label: "随机策略",
    sublabel: "Random Policy (基线对照)",
    description: "等概率随机选择合法着法，同时输出各候选步的静态路由风险参考。"
  },
  heuristic: {
    id: "heuristic",
    label: "启发式策略",
    sublabel: "2-Ply Heuristic + Routing Penalty",
    description:
      "综合宏观位置权重、三连威胁与路由风险惩罚（避免赠与对手自由落子或送入敌方将胜小盘）。"
  },
  deep: {
    id: "deep",
    label: "深度搜索",
    sublabel: "Iterative Alpha-Beta Pruning",
    description: "迭代加深 Alpha-Beta 剪枝搜索（动态启发排序 + 路由风险惩罚），约 280ms 搜索预算。"
  }
};

const POS_WEIGHTS = [1.22, 0.95, 1.22, 0.95, 1.5, 0.95, 1.22, 0.95, 1.22];
const CELL_WEIGHTS = [3, 1.5, 3, 1.5, 5, 1.5, 3, 1.5, 3];

export function scoreToWinRate(score: number): number {
  if (score >= 90000) return 99.9;
  if (score <= -90000) return 0.1;
  const prob = 1 / (1 + Math.exp(-score / 210));
  return Math.round(Math.max(1, Math.min(99, prob * 100)) * 10) / 10;
}

function evaluateNineCells(
  cells: ReadonlyArray<CellValue | SubBoardWinner>,
  player: Player,
  opp: Player
) {
  let pTwo = 0;
  let oTwo = 0;
  let pOne = 0;
  let oOne = 0;
  let posScore = 0;

  for (let i = 0; i < 9; i++) {
    if (cells[i] === player) posScore += CELL_WEIGHTS[i];
    else if (cells[i] === opp) posScore -= CELL_WEIGHTS[i];
  }

  for (let i = 0; i < WIN_LINES.length; i++) {
    const [a, b, c] = WIN_LINES[i];
    let pCnt = 0;
    let oCnt = 0;
    let deadCnt = 0;

    const lineVals = [cells[a], cells[b], cells[c]];
    for (let k = 0; k < 3; k++) {
      if (lineVals[k] === player) pCnt++;
      else if (lineVals[k] === opp) oCnt++;
      else if (lineVals[k] === "D") deadCnt++;
    }

    if (deadCnt > 0 || (pCnt > 0 && oCnt > 0)) continue;
    if (pCnt === 2) pTwo++;
    else if (pCnt === 1) pOne++;
    else if (oCnt === 2) oTwo++;
    else if (oCnt === 1) oOne++;
  }

  return { pTwo, oTwo, pOne, oOne, posScore };
}

export function evaluateState(state: GameState, perspectivePlayer: Player): number {
  const opp: Player = perspectivePlayer === "X" ? "O" : "X";

  if (state.gameWinner !== null) {
    if (state.gameWinner === "D") return 0;
    return state.gameWinner === perspectivePlayer ? 100000 : -100000;
  }

  let score = 0;

  for (let m = 0; m < 9; m++) {
    const w = state.subBoardWinners[m];
    if (w === perspectivePlayer) score += 115 * POS_WEIGHTS[m];
    else if (w === opp) score -= 115 * POS_WEIGHTS[m];
  }

  const macroEval = evaluateNineCells(state.subBoardWinners, perspectivePlayer, opp);
  score += macroEval.pTwo * 165 - macroEval.oTwo * 185;
  score += macroEval.pOne * 24 - macroEval.oOne * 24;

  const pMicroThreats = Array<number>(9).fill(0);
  const oMicroThreats = Array<number>(9).fill(0);

  for (let m = 0; m < 9; m++) {
    if (state.subBoardWinners[m] !== null) continue;
    const microEval = evaluateNineCells(state.board[m], perspectivePlayer, opp);
    pMicroThreats[m] = microEval.pTwo;
    oMicroThreats[m] = microEval.oTwo;

    const mw = POS_WEIGHTS[m];
    score += microEval.posScore * 1.15 * mw;
    score += (microEval.pTwo * 24 - microEval.oTwo * 26) * mw;
    score += (microEval.pOne * 3.5 - microEval.oOne * 3.5) * mw;
  }

  const mover = state.currentPlayer;
  const moverSign = mover === perspectivePlayer ? 1 : -1;

  if (state.activeMacro === null && state.ply > 0) {
    const playable = getPlayableMacros(state);
    let freeBonus = 44 + Math.min(24, playable.length * 2.5);
    for (let i = 0; i < playable.length; i++) {
      const m = playable[i];
      if (state.subBoardWinners[m] === null) {
        const moverThreats = mover === perspectivePlayer ? pMicroThreats[m] : oMicroThreats[m];
        if (moverThreats > 0) {
          freeBonus += 28 * POS_WEIGHTS[m];
          break;
        }
      }
    }
    score += moverSign * freeBonus;
  } else if (state.activeMacro !== null) {
    const target = state.activeMacro;
    const moverThreats =
      mover === perspectivePlayer ? pMicroThreats[target] : oMicroThreats[target];
    if (state.subBoardWinners[target] === null && moverThreats > 0) {
      score += moverSign * (32 * POS_WEIGHTS[target] + (moverThreats > 1 ? 16 : 0));
    } else if (state.variant === "A" && state.subBoardWinners[target] !== null) {
      score -= moverSign * 14;
    }
  }

  return Math.round(score);
}

function inspectMoveRouting(state: GameState, move: Move): RoutingAssessment {
  const res = applyMove(state, move.macro, move.micro);
  if (!res.ok || !res.event || !res.nextState) {
    return { tag: "非法着法", severity: "bad" };
  }
  const ev = res.event;
  const next = res.nextState;
  const tags: string[] = [];
  let severity: RoutingAssessment["severity"] = "neutral";

  if (ev.macroWin) {
    return { tag: "直接获胜!", severity: "win" };
  }
  if (ev.subBoardWon) {
    tags.push(`赢下子盘#${move.macro}`);
    severity = "good";
  }
  if (ev.triggeredFreeMove) {
    tags.push("赠与自由落子风险");
    severity = ev.subBoardWon ? "warn" : "bad";
  } else if (next.activeMacro !== null) {
    const target = next.activeMacro;
    if (next.subBoardWinners[target] === null) {
      const opp: Player = ev.player === "X" ? "O" : "X";
      const microEval = evaluateNineCells(next.board[target], opp, ev.player);
      if (microEval.pTwo > 0) {
        tags.push(`送敌子盘#${target}三连威胁`);
        severity = severity === "good" ? "warn" : "bad";
      } else {
        tags.push(`安全路由→#${target}`);
        if (severity === "neutral") severity = "good";
      }
    } else if (state.variant === "A") {
      tags.push(`锁入已定子盘#${target}`);
      if (severity === "neutral") severity = "good";
    }
  }

  return {
    tag: tags.join(" · ") || "常规布局",
    severity
  };
}

function orderMoves(state: GameState, moves: ReadonlyArray<Move>): Move[] {
  const player = state.currentPlayer;
  const opp: Player = player === "X" ? "O" : "X";

  const scored = moves.map((mv) => {
    let orderScore = CELL_WEIGHTS[mv.micro] * 2 + POS_WEIGHTS[mv.macro] * 3;
    const res = applyMove(state, mv.macro, mv.micro);
    if (!res.ok || !res.event || !res.nextState) return { mv, orderScore: -999999 };
    const ev = res.event;
    const next = res.nextState;

    if (ev.macroWin) orderScore += 50000;
    if (ev.subBoardWon) orderScore += 450 * POS_WEIGHTS[mv.macro];

    if (state.subBoardWinners[mv.macro] === null) {
      for (let i = 0; i < WIN_LINES.length; i++) {
        const [a, b, c] = WIN_LINES[i];
        if (a !== mv.micro && b !== mv.micro && c !== mv.micro) continue;
        const sb = state.board[mv.macro];
        const others = [a, b, c].filter((x) => x !== mv.micro);
        if (sb[others[0]] === opp && sb[others[1]] === opp) {
          orderScore += 220 * POS_WEIGHTS[mv.macro];
        }
      }
    }

    if (ev.triggeredFreeMove) {
      orderScore -= 180;
    } else if (next.activeMacro !== null && next.subBoardWinners[next.activeMacro] === null) {
      const oppEval = evaluateNineCells(next.board[next.activeMacro], opp, player);
      if (oppEval.pTwo > 0) orderScore -= 140;
    }

    return { mv, orderScore };
  });

  scored.sort((a, b) => b.orderScore - a.orderScore);
  return scored.map((item) => item.mv);
}

interface SearchContext {
  nodes: number;
  prunes: number;
  deadline: number;
  aborted: boolean;
}

function negamax(
  state: GameState,
  depth: number,
  alpha: number,
  beta: number,
  ctx: SearchContext
): number {
  ctx.nodes++;
  if ((ctx.nodes & 255) === 0 && performance.now() > ctx.deadline) {
    ctx.aborted = true;
    return 0;
  }

  if (state.gameWinner !== null) {
    if (state.gameWinner === "D") return 0;
    return state.gameWinner === state.currentPlayer ? 100000 + depth : -(100000 + depth);
  }

  if (depth <= 0) {
    return evaluateState(state, state.currentPlayer);
  }

  const rawMoves = getLegalMoves(state);
  if (rawMoves.length === 0) return 0;

  const moves = depth >= 2 ? orderMoves(state, rawMoves) : rawMoves;
  let best = -Infinity;

  for (let i = 0; i < moves.length; i++) {
    const mv = moves[i];
    const res = applyMove(state, mv.macro, mv.micro);
    if (!res.ok || !res.nextState) continue;

    let val: number;
    if (res.nextState.gameWinner !== null) {
      val = res.nextState.gameWinner === "D" ? 0 : 100000 + depth;
    } else {
      val = -negamax(res.nextState, depth - 1, -beta, -alpha, ctx);
    }

    if (ctx.aborted) return 0;

    if (val > best) best = val;
    if (val > alpha) alpha = val;
    if (alpha >= beta) {
      ctx.prunes++;
      break;
    }
  }

  return best;
}

function searchRootAtDepth(
  state: GameState,
  orderedMoves: ReadonlyArray<Move>,
  depth: number,
  deadline: number
): {
  completed: boolean;
  results: CandidateMove[] | null;
  nodes: number;
  prunes: number;
} {
  const ctx: SearchContext = {
    nodes: 0,
    prunes: 0,
    deadline,
    aborted: false
  };

  const results: CandidateMove[] = [];
  let alpha = -Infinity;
  let bestSoFar = -Infinity;
  const beta = Infinity;

  for (let i = 0; i < orderedMoves.length; i++) {
    const mv = orderedMoves[i];
    const res = applyMove(state, mv.macro, mv.micro);
    if (!res.ok || !res.nextState) continue;

    let score: number;
    if (res.nextState.gameWinner !== null) {
      score = res.nextState.gameWinner === "D" ? 0 : 100000 + depth;
    } else {
      score = -negamax(res.nextState, depth - 1, -beta, -alpha, ctx);
    }

    if (ctx.aborted) {
      return { completed: false, results: null, nodes: ctx.nodes, prunes: ctx.prunes };
    }

    results.push({
      move: mv,
      score,
      winRate: scoreToWinRate(score),
      routing: inspectMoveRouting(state, mv)
    });

    if (score > bestSoFar) {
      bestSoFar = score;
    }
    if (i >= 4 && bestSoFar > alpha) {
      alpha = bestSoFar;
    }
  }

  results.sort((a, b) => b.score - a.score);
  return {
    completed: true,
    results,
    nodes: ctx.nodes,
    prunes: ctx.prunes
  };
}

export function chooseMove(
  state: GameState,
  difficulty: AIDifficulty = "heuristic",
  options: { budgetMs?: number } = {}
): AIDecision {
  const t0 = performance.now();
  const legalMoves = getLegalMoves(state);
  if (legalMoves.length === 0) {
    return {
      bestMove: null,
      candidates: [],
      stats: {
        difficulty,
        depth: 0,
        nodes: 0,
        prunes: 0,
        elapsedMs: 0,
        winRateEstimate: 50,
        score: 0
      }
    };
  }

  if (difficulty === "random") {
    const chosenIdx = Math.floor(Math.random() * legalMoves.length);
    const chosen = legalMoves[chosenIdx];
    const sample = orderMoves(state, legalMoves).slice(0, 6);
    const candidates: CandidateMove[] = sample.map((mv) => {
      const res = applyMove(state, mv.macro, mv.micro);
      let sc = 0;
      if (res.nextState?.gameWinner === state.currentPlayer) sc = 100000;
      else if (res.nextState && res.nextState.gameWinner !== "D") {
        sc = evaluateState(res.nextState, state.currentPlayer);
      }
      return {
        move: mv,
        score: sc,
        winRate: scoreToWinRate(sc),
        routing: inspectMoveRouting(state, mv)
      };
    });

    const chosenRes = applyMove(state, chosen.macro, chosen.micro);
    const chosenScore =
      chosenRes.nextState?.gameWinner === state.currentPlayer
        ? 100000
        : chosenRes.nextState?.gameWinner === "D"
        ? 0
        : chosenRes.nextState
        ? evaluateState(chosenRes.nextState, state.currentPlayer)
        : 0;

    return {
      bestMove: chosen,
      candidates: [
        {
          move: chosen,
          score: chosenScore,
          winRate: scoreToWinRate(chosenScore),
          routing: inspectMoveRouting(state, chosen),
          isSelectedRandom: true
        },
        ...candidates
          .filter((c) => c.move.macro !== chosen.macro || c.move.micro !== chosen.micro)
          .slice(0, 4)
      ],
      stats: {
        difficulty,
        depth: 0,
        nodes: legalMoves.length,
        prunes: 0,
        elapsedMs: Math.max(1, Math.round(performance.now() - t0)),
        winRateEstimate: scoreToWinRate(chosenScore),
        score: chosenScore
      }
    };
  }

  const ordered = orderMoves(state, legalMoves);

  if (difficulty === "heuristic") {
    const searchRes = searchRootAtDepth(state, ordered, 2, performance.now() + 2000);
    const top = searchRes.results || [];
    const best = top[0];
    return {
      bestMove: best ? best.move : ordered[0],
      candidates: top.slice(0, 5),
      stats: {
        difficulty,
        depth: 2,
        nodes: searchRes.nodes,
        prunes: searchRes.prunes,
        elapsedMs: Math.max(1, Math.round(performance.now() - t0)),
        winRateEstimate: best ? best.winRate : 50,
        score: best ? best.score : 0
      }
    };
  }

  const budgetMs = options.budgetMs ?? 280;
  const deadline = t0 + budgetMs;
  const maxDepth = ordered.length <= 8 ? 7 : ordered.length <= 18 ? 5 : 4;

  let bestIteration = searchRootAtDepth(state, ordered, 2, t0 + 1500);
  let reachedDepth = 2;
  let totalNodes = bestIteration.nodes;
  let totalPrunes = bestIteration.prunes;

  let currentOrder = bestIteration.results
    ? bestIteration.results.map((r) => r.move)
    : ordered;

  for (let d = 3; d <= maxDepth; d++) {
    if (performance.now() >= deadline) break;
    const iter = searchRootAtDepth(state, currentOrder, d, deadline);
    totalNodes += iter.nodes;
    totalPrunes += iter.prunes;
    if (!iter.completed || !iter.results) break;
    bestIteration = iter;
    reachedDepth = d;
    currentOrder = iter.results.map((r) => r.move);
    if (iter.results[0] && iter.results[0].score >= 95000) break;
  }

  const finalResults = bestIteration.results || [];
  const best = finalResults[0];

  return {
    bestMove: best ? best.move : ordered[0],
    candidates: finalResults.slice(0, 5),
    stats: {
      difficulty,
      depth: reachedDepth,
      nodes: totalNodes,
      prunes: totalPrunes,
      elapsedMs: Math.max(1, Math.round(performance.now() - t0)),
      winRateEstimate: best ? best.winRate : 50,
      score: best ? best.score : 0
    }
  };
}

export function analyzePosition(state: GameState, budgetMs = 320): AIDecision {
  return chooseMove(state, "deep", { budgetMs });
}
