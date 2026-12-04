import type {
  ApplyMoveResult,
  CellValue,
  GameMetrics,
  GameState,
  Move,
  MoveEvent,
  Player,
  ReplayResult,
  SubBoardWinner,
  TimelineStep,
  Variant,
  VariantMetadata
} from "./types";

export const WIN_LINES: ReadonlyArray<[number, number, number]> = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6]
];

export const VARIANTS: Record<Variant, Variant> = {
  B: "B",
  A: "A"
};

export const VARIANT_META: Record<Variant, VariantMetadata> = {
  B: {
    id: "B",
    shortName: "变体 B · 现代锁定规则",
    englishName: "Modern Lock Rule",
    description:
      "子棋盘一旦连成三线立即锁定关闭（Dead），剩余空格作废；后续指向该小盘的落子立即触发全盘自由落子权。"
  },
  A: {
    id: "A",
    shortName: "变体 A · 经典开放规则",
    englishName: "Classic Open Rule",
    description:
      "子棋盘连成三线后即计入宏观归属（先胜者锁定宏观归属），但只要小盘内仍有空格，被路由至此仍须继续落子；仅当9格全满才触发自由落子权。"
  }
};

function createEmptyBoard(): CellValue[][] {
  return Array.from({ length: 9 }, () => Array<CellValue>(9).fill(null));
}

export function createInitialState(variant: Variant = "B"): GameState {
  return {
    variant: variant === "A" ? "A" : "B",
    board: createEmptyBoard(),
    subBoardWinners: Array<SubBoardWinner>(9).fill(null),
    currentPlayer: "X",
    activeMacro: null,
    gameWinner: null,
    winningMacroLine: null,
    lastMove: null,
    ply: 0
  };
}

export function cloneState(state: GameState): GameState {
  return {
    variant: state.variant,
    board: state.board.map((sb) => sb.slice()),
    subBoardWinners: state.subBoardWinners.slice(),
    currentPlayer: state.currentPlayer,
    activeMacro: state.activeMacro,
    gameWinner: state.gameWinner,
    winningMacroLine: state.winningMacroLine ? state.winningMacroLine.slice() : null,
    lastMove: state.lastMove ? { ...state.lastMove } : null,
    ply: state.ply
  };
}

export function checkLineWinner(
  cells: ReadonlyArray<CellValue | SubBoardWinner>
): { winner: Player | null; line: [number, number, number] | null } {
  for (let i = 0; i < WIN_LINES.length; i++) {
    const [a, b, c] = WIN_LINES[i];
    const v = cells[a];
    if ((v === "X" || v === "O") && v === cells[b] && v === cells[c]) {
      return { winner: v, line: [a, b, c] };
    }
  }
  return { winner: null, line: null };
}

export function isSubBoardFull(subBoard: ReadonlyArray<CellValue>): boolean {
  for (let i = 0; i < 9; i++) {
    if (subBoard[i] === null) return false;
  }
  return true;
}

export function isSubBoardPlayable(state: GameState, macroIdx: number): boolean {
  if (macroIdx < 0 || macroIdx > 8) return false;
  if (state.gameWinner !== null) return false;
  if (state.variant === "B") {
    return state.subBoardWinners[macroIdx] === null;
  }
  return !isSubBoardFull(state.board[macroIdx]);
}

export function getPlayableMacros(state: GameState): number[] {
  if (state.gameWinner !== null) return [];
  if (state.activeMacro !== null) {
    return isSubBoardPlayable(state, state.activeMacro) ? [state.activeMacro] : [];
  }
  const playable: number[] = [];
  for (let m = 0; m < 9; m++) {
    if (isSubBoardPlayable(state, m)) playable.push(m);
  }
  return playable;
}

export function getLegalMoves(state: GameState): Move[] {
  if (state.gameWinner !== null) return [];
  const macros = getPlayableMacros(state);
  const moves: Move[] = [];
  for (let i = 0; i < macros.length; i++) {
    const m = macros[i];
    const sb = state.board[m];
    for (let c = 0; c < 9; c++) {
      if (sb[c] === null) {
        moves.push({ macro: m, micro: c });
      }
    }
  }
  return moves;
}

export function isMoveLegal(state: GameState, macroIdx: number, microIdx: number): boolean {
  if (state.gameWinner !== null) return false;
  if (macroIdx < 0 || macroIdx > 8 || microIdx < 0 || microIdx > 8) return false;
  if (state.activeMacro !== null && state.activeMacro !== macroIdx) return false;
  if (!isSubBoardPlayable(state, macroIdx)) return false;
  return state.board[macroIdx][microIdx] === null;
}

export function isFreeMoveTurn(state: GameState): boolean {
  return state.gameWinner === null && state.activeMacro === null && state.ply > 0;
}

export function applyMove(state: GameState, macroIdx: number, microIdx: number): ApplyMoveResult {
  if (!isMoveLegal(state, macroIdx, microIdx)) {
    return {
      ok: false,
      error: `非法落子 (${macroIdx}, ${microIdx})：当前合法路由为 ${
        state.activeMacro === null ? "任意未终结子盘" : `子盘 #${state.activeMacro}`
      }`,
      nextState: null,
      event: null
    };
  }

  const next = cloneState(state);
  const player = state.currentPlayer;
  const wasFreeMove = state.activeMacro === null && state.ply > 0;
  const wasOpeningMove = state.ply === 0;

  next.board[macroIdx][microIdx] = player;
  next.ply = state.ply + 1;
  next.lastMove = { macro: macroIdx, micro: microIdx, player };

  let subBoardWon: Player | null = null;
  let subBoardDrawn = false;
  let subBoardWinLine: number[] | null = null;

  if (next.subBoardWinners[macroIdx] === null) {
    const subRes = checkLineWinner(next.board[macroIdx]);
    if (subRes.winner) {
      next.subBoardWinners[macroIdx] = subRes.winner;
      subBoardWon = subRes.winner;
      subBoardWinLine = subRes.line;
    } else if (isSubBoardFull(next.board[macroIdx])) {
      next.subBoardWinners[macroIdx] = "D";
      subBoardDrawn = true;
    }
  }

  const macroRes = checkLineWinner(next.subBoardWinners);
  let triggeredFreeMove = false;

  if (macroRes.winner) {
    next.gameWinner = macroRes.winner;
    next.winningMacroLine = macroRes.line;
    next.activeMacro = null;
  } else {
    const targetPlayable = isSubBoardPlayable(next, microIdx);
    next.activeMacro = targetPlayable ? microIdx : null;
    next.currentPlayer = player === "X" ? "O" : "X";

    const remainingMoves = getLegalMoves(next);
    if (remainingMoves.length === 0) {
      next.gameWinner = "D";
      next.activeMacro = null;
    } else if (!targetPlayable) {
      triggeredFreeMove = true;
    }
  }

  const event: MoveEvent = {
    ply: next.ply,
    player,
    macro: macroIdx,
    micro: microIdx,
    code: `${macroIdx}${microIdx}`,
    notation: `(${macroIdx}, ${microIdx})`,
    wasFreeMove,
    wasOpeningMove,
    triggeredFreeMove,
    subBoardWon,
    subBoardWinLine,
    subBoardDrawn,
    macroWin: next.gameWinner === "X" || next.gameWinner === "O",
    macroDraw: next.gameWinner === "D",
    winningMacroLine: next.winningMacroLine,
    nextActiveMacro: next.activeMacro
  };

  return { ok: true, error: null, nextState: next, event };
}

export function canStillWinMacro(
  subBoardWinners: ReadonlyArray<SubBoardWinner>,
  player: Player
): boolean {
  const opp: Player = player === "X" ? "O" : "X";
  for (let i = 0; i < WIN_LINES.length; i++) {
    const [a, b, c] = WIN_LINES[i];
    if (
      subBoardWinners[a] !== opp &&
      subBoardWinners[a] !== "D" &&
      subBoardWinners[b] !== opp &&
      subBoardWinners[b] !== "D" &&
      subBoardWinners[c] !== opp &&
      subBoardWinners[c] !== "D"
    ) {
      return true;
    }
  }
  return false;
}

export function parseSequenceString(seqStr: string): {
  ok: boolean;
  error: string | null;
  moves: Move[];
} {
  if (typeof seqStr !== "string") {
    return { ok: false, error: "输入必须为字符串", moves: [] };
  }
  const cleaned = seqStr.trim();
  if (!cleaned) {
    return { ok: true, error: null, moves: [] };
  }
  const tokens = cleaned.split(/[\s,\-;|>]+/).filter(Boolean);
  const moves: Move[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (!/^[0-8]{2}$/.test(t)) {
      return {
        ok: false,
        error: `第 ${i + 1} 步格式无效 "${t}"，应为两位 0~8 坐标（如 44）`,
        moves: []
      };
    }
    moves.push({ macro: Number(t[0]), micro: Number(t[1]) });
  }
  return { ok: true, error: null, moves };
}

export function formatSequenceString(timeline: ReadonlyArray<TimelineStep>): string {
  return timeline.map((step) => step.event.code).join("-");
}

export function replayMoves(moves: ReadonlyArray<Move>, variant: Variant = "B"): ReplayResult {
  let current = createInitialState(variant);
  const timeline: TimelineStep[] = [];
  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    const res = applyMove(current, m.macro, m.micro);
    if (!res.ok || !res.nextState || !res.event) {
      return {
        ok: false,
        error: `回放第 ${i + 1} 步 (${m.macro}, ${m.micro}) 失败：${res.error}`,
        timeline: [],
        finalState: null
      };
    }
    timeline.push({ state: res.nextState, event: res.event });
    current = res.nextState;
  }
  return { ok: true, error: null, timeline, finalState: current };
}

export function computeMetrics(
  state: GameState,
  timeline: ReadonlyArray<TimelineStep>
): GameMetrics {
  let freeMovesTriggeredByX = 0;
  let freeMovesTriggeredByO = 0;
  let freeMovesPlayedByX = 0;
  let freeMovesPlayedByO = 0;

  for (let i = 0; i < timeline.length; i++) {
    const ev = timeline[i].event;
    if (ev.triggeredFreeMove) {
      if (ev.player === "X") freeMovesTriggeredByX++;
      else freeMovesTriggeredByO++;
    }
    if (ev.wasFreeMove) {
      if (ev.player === "X") freeMovesPlayedByX++;
      else freeMovesPlayedByO++;
    }
  }

  let subBoardsWonByX = 0;
  let subBoardsWonByO = 0;
  let subBoardsDrawn = 0;
  for (let m = 0; m < 9; m++) {
    if (state.subBoardWinners[m] === "X") subBoardsWonByX++;
    else if (state.subBoardWinners[m] === "O") subBoardsWonByO++;
    else if (state.subBoardWinners[m] === "D") subBoardsDrawn++;
  }

  return {
    totalMoves: timeline.length,
    freeMovesTriggeredTotal: freeMovesTriggeredByX + freeMovesTriggeredByO,
    freeMovesTriggeredByX,
    freeMovesTriggeredByO,
    freeMovesPlayedByX,
    freeMovesPlayedByO,
    subBoardsWonByX,
    subBoardsWonByO,
    subBoardsDrawn,
    openSubBoards: 9 - subBoardsWonByX - subBoardsWonByO - subBoardsDrawn,
    macroDeadlock:
      state.gameWinner === null &&
      !canStillWinMacro(state.subBoardWinners, "X") &&
      !canStillWinMacro(state.subBoardWinners, "O")
  };
}
