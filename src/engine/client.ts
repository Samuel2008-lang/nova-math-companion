// Runs the engine in a Web Worker with a 5-second watchdog so the UI never freezes.
import type { EngineResult } from "./types";
import type { SolveOptions } from "./index";
import { getStoredAngleUnit } from "./angleSetting";

export const ENGINE_TIMEOUT_MS = 5000;

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, (r: EngineResult) => void>();

function getWorker(): Worker | null {
  if (worker) return worker;
  if (typeof Worker === "undefined") return null;
  try {
    worker = new Worker(new URL("../workers/mathWorker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<{ id: number; result: EngineResult }>) => {
      const cb = pending.get(e.data.id);
      if (cb) { pending.delete(e.data.id); cb(e.data.result); }
    };
    worker.onerror = () => reset();
    return worker;
  } catch {
    return null;
  }
}

function reset() {
  worker?.terminate();
  worker = null;
}

const timeoutResult = (input: string): EngineResult => ({
  ok: false, input, normalized: "", problemType: "unsupported", result: "", values: [], steps: [],
  verification: { checked: false, passed: false, detail: "" },
  error: "This took too long (over 5 seconds) and was stopped. Try a simpler version.",
});

export async function solveAsync(input: string, options: SolveOptions = {}): Promise<EngineResult> {
  // Same DEG/RAD choice as the calculator unless the caller says otherwise.
  const opts: SolveOptions = { angleUnit: options.angleUnit ?? getStoredAngleUnit() };
  const w = getWorker();
  if (!w) {
    const { solve } = await import("./index");
    return solve(input, opts);
  }
  const id = nextId++;
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reset(); // kill the stuck worker; a fresh one is created next call
      resolve(timeoutResult(input));
    }, ENGINE_TIMEOUT_MS);
    pending.set(id, (r) => { clearTimeout(timer); resolve(r); });
    w.postMessage({ id, input, options: opts });
  });
}
