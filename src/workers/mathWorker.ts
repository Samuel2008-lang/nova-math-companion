/// <reference lib="webworker" />
import { solve, type SolveOptions } from "../engine";

self.onmessage = (e: MessageEvent<{ id: number; input: string; options?: SolveOptions }>) => {
  const { id, input, options } = e.data;
  const result = solve(input, options);
  (self as unknown as Worker).postMessage({ id, result });
};
