import type { GameState } from "../engine/types";
import { analyzePosition, chooseMove, type AIDecision, type AIDifficulty } from "./utttAI";
import type { WorkerRequest, WorkerResponse } from "./aiWorker";

let sharedWorker: Worker | null = null;
let nextRequestId = 1;
const pending = new Map<number, (decision: AIDecision) => void>();

function getWorker(): Worker | null {
  if (typeof Worker === "undefined") return null;
  if (!sharedWorker) {
    try {
      sharedWorker = new Worker(new URL("./aiWorker.ts", import.meta.url), {
        type: "module"
      });
      sharedWorker.onmessage = (event: MessageEvent<WorkerResponse>) => {
        const { requestId, decision } = event.data;
        const resolve = pending.get(requestId);
        if (resolve) {
          pending.delete(requestId);
          resolve(decision);
        }
      };
      sharedWorker.onerror = () => {
        // Fallback to synchronous execution if worker fails to load under strict CSP/file://
        sharedWorker?.terminate();
        sharedWorker = null;
      };
    } catch {
      return null;
    }
  }
  return sharedWorker;
}

export function runAIAsync(
  params:
    | { type: "choose"; state: GameState; difficulty: AIDifficulty; budgetMs?: number }
    | { type: "analyze"; state: GameState; budgetMs?: number }
): Promise<AIDecision> {
  const worker = getWorker();
  if (!worker) {
    return new Promise((resolve) => {
      setTimeout(() => {
        const decision =
          params.type === "analyze"
            ? analyzePosition(params.state, params.budgetMs ?? 320)
            : chooseMove(params.state, params.difficulty, { budgetMs: params.budgetMs });
        resolve(decision);
      }, 20);
    });
  }

  const requestId = nextRequestId++;
  return new Promise((resolve) => {
    pending.set(requestId, resolve);
    const payload: WorkerRequest = {
      requestId,
      type: params.type,
      state: params.state,
      difficulty: params.type === "choose" ? params.difficulty : undefined,
      budgetMs: params.budgetMs
    };
    worker.postMessage(payload);
  });
}
