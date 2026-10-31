/// <reference lib="webworker" />
import { solve } from "../engine";

self.onmessage = (e: MessageEvent<{ id: number; input: string }>) => {
  const { id, input } = e.data;
  const result = solve(input);
  (self as unknown as Worker).postMessage({ id, result });
};
