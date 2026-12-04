export type Player = "X" | "O";
export type Variant = "A" | "B";
export type CellValue = Player | null;
export type SubBoardWinner = Player | "D" | null;
export type GameWinner = Player | "D" | null;
export type GameMode = "human_vs_human" | "human_vs_ai";

export interface Move {
  macro: number;
  micro: number;
}

export interface LastMove extends Move {
  player: Player;
}

export interface GameState {
  variant: Variant;
  board: CellValue[][];
  subBoardWinners: SubBoardWinner[];
  currentPlayer: Player;
  activeMacro: number | null;
  gameWinner: GameWinner;
  winningMacroLine: number[] | null;
  lastMove: LastMove | null;
  ply: number;
}

export interface MoveEvent {
  ply: number;
  player: Player;
  macro: number;
  micro: number;
  code: string;
  notation: string;
  wasFreeMove: boolean;
  wasOpeningMove: boolean;
  triggeredFreeMove: boolean;
  subBoardWon: Player | null;
  subBoardWinLine: number[] | null;
  subBoardDrawn: boolean;
  macroWin: boolean;
  macroDraw: boolean;
  winningMacroLine: number[] | null;
  nextActiveMacro: number | null;
}

export interface ApplyMoveResult {
  ok: boolean;
  error: string | null;
  nextState: GameState | null;
  event: MoveEvent | null;
}

export interface TimelineStep {
  state: GameState;
  event: MoveEvent;
}

export interface ReplayResult {
  ok: boolean;
  error: string | null;
  timeline: TimelineStep[];
  finalState: GameState | null;
}

export interface GameMetrics {
  totalMoves: number;
  freeMovesTriggeredTotal: number;
  freeMovesTriggeredByX: number;
  freeMovesTriggeredByO: number;
  freeMovesPlayedByX: number;
  freeMovesPlayedByO: number;
  subBoardsWonByX: number;
  subBoardsWonByO: number;
  subBoardsDrawn: number;
  openSubBoards: number;
  macroDeadlock: boolean;
}

export interface VariantMetadata {
  id: Variant;
  shortName: string;
  englishName: string;
  description: string;
}

export interface SavedBranch {
  id: string;
  name: string;
  variant: Variant;
  sequence: string;
  timeline: TimelineStep[];
  forkedAt: number;
}
