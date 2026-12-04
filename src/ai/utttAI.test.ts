import { describe, expect, it } from "vitest";
import { applyMove, createInitialState, isMoveLegal } from "../engine/utttEngine";
import { chooseMove } from "./utttAI";

describe("UTTTAI", () => {
  it("selects legal moves across random, heuristic, and deep difficulties", () => {
    const s = createInitialState("B");
    for (const diff of ["random", "heuristic", "deep"] as const) {
      const dec = chooseMove(s, diff, { budgetMs: 180 });
      expect(dec.bestMove).not.toBeNull();
      expect(isMoveLegal(s, dec.bestMove!.macro, dec.bestMove!.micro)).toBe(true);
    }
  });

  it("finds immediate macro win in 1 ply", () => {
    const s = createInitialState("B");
    s.subBoardWinners[0] = "X";
    s.subBoardWinners[1] = "X";
    s.board[2][0] = "X";
    s.board[2][1] = "X";
    s.activeMacro = 2;
    s.currentPlayer = "X";
    s.ply = 14;

    const dec = chooseMove(s, "deep", { budgetMs: 200 });
    expect(dec.bestMove).toEqual({ macro: 2, micro: 2 });
    expect(dec.stats.score).toBeGreaterThanOrEqual(90000);
  });

  it("completes full self-play games cleanly under Variant A and Variant B", () => {
    for (const variant of ["B", "A"] as const) {
      let g = createInitialState(variant);
      let count = 0;
      while (g.gameWinner === null && count < 81) {
        const diff = g.currentPlayer === "X" ? "heuristic" : "random";
        const dec = chooseMove(g, diff);
        expect(dec.bestMove).not.toBeNull();
        const res = applyMove(g, dec.bestMove!.macro, dec.bestMove!.micro);
        expect(res.ok).toBe(true);
        g = res.nextState!;
        count++;
      }
      expect(g.gameWinner).not.toBeNull();
    }
  });
});
