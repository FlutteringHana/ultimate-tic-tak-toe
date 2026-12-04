import { describe, expect, it } from "vitest";
import {
  applyMove,
  createInitialState,
  getLegalMoves,
  isFreeMoveTurn,
  isMoveLegal,
  isSubBoardPlayable,
  parseSequenceString,
  replayMoves
} from "./utttEngine";
import {
  RESEARCH_PRESETS,
  buildExportPayload,
  importResearchInput,
  parseShareUrlParams
} from "../io/researchIO";

describe("UTTTEngine", () => {
  it("initializes 81 legal moves and non-free opening turn", () => {
    const s = createInitialState("B");
    expect(getLegalMoves(s)).toHaveLength(81);
    expect(isFreeMoveTurn(s)).toBe(false);
  });

  it("enforces Variant B immediate sub-board lock and Free Move routing", () => {
    let s = createInitialState("B");
    for (const [m, c] of [
      [4, 0],
      [0, 4],
      [4, 1],
      [1, 4],
      [4, 2]
    ]) {
      const r = applyMove(s, m, c);
      expect(r.ok).toBe(true);
      s = r.nextState!;
    }
    expect(s.subBoardWinners[4]).toBe("X");
    expect(isSubBoardPlayable(s, 4)).toBe(false);

    const rFree = applyMove(s, 2, 4);
    expect(rFree.ok).toBe(true);
    expect(rFree.event!.triggeredFreeMove).toBe(true);
    expect(rFree.nextState!.activeMacro).toBeNull();
    expect(isFreeMoveTurn(rFree.nextState!)).toBe(true);
    expect(isMoveLegal(rFree.nextState!, 4, 3)).toBe(false);
  });

  it("enforces Variant B self-routing lock triggering Free Move", () => {
    let s = createInitialState("B");
    for (const [m, c] of [
      [4, 0],
      [0, 4],
      [4, 8],
      [8, 4]
    ]) {
      s = applyMove(s, m, c).nextState!;
    }
    const rSelf = applyMove(s, 4, 4);
    expect(rSelf.ok).toBe(true);
    expect(rSelf.event!.subBoardWon).toBe("X");
    expect(rSelf.event!.triggeredFreeMove).toBe(true);
    expect(rSelf.nextState!.activeMacro).toBeNull();
  });

  it("enforces Variant A open-after-win and first-winner ownership lock until 9/9 full", () => {
    let s = createInitialState("A");
    for (const [m, c] of [
      [4, 0],
      [0, 4],
      [4, 1],
      [1, 4],
      [4, 2]
    ]) {
      s = applyMove(s, m, c).nextState!;
    }
    expect(s.subBoardWinners[4]).toBe("X");
    expect(isSubBoardPlayable(s, 4)).toBe(true);

    const rRoute = applyMove(s, 2, 4);
    expect(rRoute.event!.triggeredFreeMove).toBe(false);
    expect(rRoute.nextState!.activeMacro).toBe(4);
    expect(isMoveLegal(rRoute.nextState!, 4, 6)).toBe(true);
    expect(isMoveLegal(rRoute.nextState!, 0, 0)).toBe(false);

    s = rRoute.nextState!;
    for (const [m, c] of [
      [4, 3],
      [3, 4],
      [4, 4],
      [4, 6],
      [6, 4],
      [4, 7],
      [7, 4]
    ]) {
      s = applyMove(s, m, c).nextState!;
    }
    const rEight = applyMove(s, 4, 8);
    expect(rEight.nextState!.subBoardWinners[4]).toBe("X");
    expect(rEight.event!.subBoardWon).toBeNull();
    expect(isSubBoardPlayable(rEight.nextState!, 4)).toBe(true);

    s = applyMove(rEight.nextState!, 8, 4).nextState!;
    const rLast = applyMove(s, 4, 5);
    expect(isSubBoardPlayable(rLast.nextState!, 4)).toBe(false);
  });

  it("validates presets, JSON round-trip, and URL query share parsing", () => {
    for (const preset of RESEARCH_PRESETS) {
      const imp = importResearchInput(preset.sequence, preset.variant);
      expect(imp.ok).toBe(true);
      if (!imp.ok) continue;

      const payload = buildExportPayload({
        variant: preset.variant,
        mode: "human_vs_human",
        aiConfig: { aiSide: "O", difficulty: "heuristic" },
        state: imp.finalState,
        timeline: imp.timeline
      });
      const rt = importResearchInput(JSON.stringify(payload), "B");
      expect(rt.ok).toBe(true);
      if (rt.ok) {
        expect(rt.variant).toBe(preset.variant);
        expect(rt.timeline).toHaveLength(imp.timeline.length);
      }

      const urlParsed = parseShareUrlParams(`?v=${preset.variant}&seq=${preset.sequence}&ply=2`);
      expect(urlParsed?.error).toBeNull();
      expect(urlParsed?.cursor).toBe(2);
    }

    const parsedSeq = parseSequenceString("44-40-08");
    expect(parsedSeq.ok).toBe(true);
    expect(replayMoves(parsedSeq.moves, "B").ok).toBe(true);
  });
});
