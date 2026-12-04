import type { GameState } from "../engine/types";
import { analyzePosition, chooseMove, type AIDecision, type AIDifficulty } from "./utttAI";

export interface WorkerRequest {
  requestId: number;
  type: "choose" | "analyze";
  state: GameState;
  difficulty?: AIDifficulty;
  budgetMs?: number;
}

export interface WorkerResponse {
  requestId: number;
  decision: AIDecision;
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const { requestId, type, state, difficulty, budgetMs } = event.data;
  const decision =
    type === "analyze"
      ? analyzePosition(state, budgetMs ?? 320)
      : chooseMove(state, difficulty ?? "heuristic", { budgetMs });

  const response: WorkerResponse = { requestId, decision };
  self.postMessage(response);
};
