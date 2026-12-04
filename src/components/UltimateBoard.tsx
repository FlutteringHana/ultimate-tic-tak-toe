import { useMemo } from "react";
import type { GameState, Move } from "../engine/types";
import { getPlayableMacros, isSubBoardPlayable } from "../engine/utttEngine";
import { MacroEmblem, MacroVictoryLine, PieceO, PieceX } from "./PieceIcons";

interface UltimateBoardProps {
  state: GameState;
  showCoords: boolean;
  hoverCandidate: Move | null;
  isInputLocked: boolean;
  onCellClick: (macro: number, micro: number) => void;
}

export function UltimateBoard({
  state,
  showCoords,
  hoverCandidate,
  isInputLocked,
  onCellClick
}: UltimateBoardProps) {
  const playableMacros = useMemo(() => new Set(getPlayableMacros(state)), [state]);
  const isGameOver = state.gameWinner !== null;
  const isXTurn = state.currentPlayer === "X";

  return (
    <div className="relative w-full max-w-[540px] mx-auto select-none">
      <div className="relative aspect-square w-full bg-[#1E293B] p-[3px] rounded-xl shadow-2xl">
        <div className="grid grid-cols-3 grid-rows-3 gap-[3px] w-full h-full bg-[#1E293B] rounded-[9px] overflow-hidden">
          {Array.from({ length: 9 }, (_, m) => {
            const subWinner = state.subBoardWinners[m];
            const isPlayableMacro = playableMacros.has(m);
            const isVariantAOpenAfterWin =
              state.variant === "A" &&
              (subWinner === "X" || subWinner === "O") &&
              isSubBoardPlayable(state, m);
            const dimMacro = !isGameOver && !isPlayableMacro;

            return (
              <div key={m} data-macro={m} className="relative bg-white w-full h-full">
                {showCoords && (
                  <span className="pointer-events-none absolute top-[6px] right-[6px] z-20 text-[9px] font-mono font-bold text-slate-400">
                    M{m}
                  </span>
                )}

                {isVariantAOpenAfterWin && isPlayableMacro && (
                  <span className="pointer-events-none absolute bottom-[6px] right-[6px] z-20 px-1 rounded bg-slate-900/80 text-white text-[9px] font-semibold">
                    未满续战
                  </span>
                )}

                {dimMacro && (
                  <div className="pointer-events-none absolute inset-0 z-10 bg-slate-100/65 transition-opacity duration-200" />
                )}

                {!isGameOver && isPlayableMacro && (
                  <div
                    className={`pointer-events-none absolute inset-0 z-20 ${
                      isXTurn ? "routing-pulse-x" : "routing-pulse-o"
                    }`}
                  />
                )}

                <MacroEmblem winner={subWinner} isVariantAPlayable={isVariantAOpenAfterWin} />

                <div className="grid grid-cols-3 grid-rows-3 w-full h-full">
                  {Array.from({ length: 9 }, (_, c) => {
                    const cellVal = state.board[m][c];
                    const row = Math.floor(c / 3);
                    const col = c % 3;
                    const legalCell = !isInputLocked && isPlayableMacro && cellVal === null;
                    const isLastMove =
                      state.lastMove && state.lastMove.macro === m && state.lastMove.micro === c;
                    const isHoveredCandidate =
                      hoverCandidate && hoverCandidate.macro === m && hoverCandidate.micro === c;

                    return (
                      <button
                        key={c}
                        type="button"
                        disabled={!legalCell}
                        onClick={() => legalCell && onCellClick(m, c)}
                        aria-label={`Sub-board ${m} cell ${c}`}
                        style={{
                          borderRight: col < 2 ? "1.5px solid #475569" : "none",
                          borderBottom: row < 2 ? "1.5px solid #475569" : "none"
                        }}
                        className={`group relative flex items-center justify-center p-[14%] transition-colors duration-150 focus:outline-none ${
                          legalCell
                            ? "cursor-pointer hover:bg-slate-100/80 active:bg-slate-200/70"
                            : "cursor-not-allowed"
                        } ${isLastMove ? "bg-amber-100/85" : ""} ${
                          isHoveredCandidate && cellVal === null
                            ? "bg-emerald-200/75 ring-2 ring-inset ring-emerald-500"
                            : ""
                        }`}
                      >
                        {showCoords && (
                          <span className="pointer-events-none absolute top-[6px] left-[6px] z-20 font-mono text-[8px] sm:text-[9px] leading-none font-semibold text-slate-500">
                            {m},{c}
                          </span>
                        )}

                        {cellVal === "X" && <PieceX animate={Boolean(isLastMove)} />}
                        {cellVal === "O" && <PieceO animate={Boolean(isLastMove)} />}

                        {cellVal === null && legalCell && (
                          <div className="pointer-events-none w-full h-full opacity-0 group-hover:opacity-100 transition-opacity duration-100">
                            {isXTurn ? <PieceX ghost /> : <PieceO ghost />}
                          </div>
                        )}

                        {isLastMove && (
                          <span className="pointer-events-none absolute bottom-1 right-1 w-1.5 h-1.5 rounded-full bg-amber-500 shadow" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {(state.gameWinner === "X" || state.gameWinner === "O") && (
          <MacroVictoryLine line={state.winningMacroLine} winner={state.gameWinner} />
        )}
      </div>
    </div>
  );
}
