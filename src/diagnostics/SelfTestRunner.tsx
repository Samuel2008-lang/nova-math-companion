import { useRef, useState } from "react";
import { solveAsync } from "@/engine/client";

type TestCase = { category: string; expression: string; expected: number[] };
type TestResult = TestCase & { actual: string; values: number[]; passed: boolean; durationMs: number; error?: string };

const TESTS: TestCase[] = [
  { category: "Arithmetic", expression: "2 + 3 × 4", expected: [14] },
  { category: "Brackets", expression: "(2 + 3) × 4", expected: [20] },
  { category: "Negative numbers", expression: "-5 + 3", expected: [-2] },
  { category: "Powers", expression: "2^3^2", expected: [512] },
  { category: "Square roots", expression: "√(16) + 1", expected: [5] },
  { category: "Decimals", expression: "0.1 + 0.2", expected: [0.3] },
  { category: "Linear equations", expression: "2x + 4 = 10", expected: [3] },
  { category: "Linear equations", expression: "5x + 3 = 2x + 15", expected: [4] },
  { category: "Quadratics", expression: "x^2 - 5x + 6 = 0", expected: [2, 3] },
  { category: "Quadratics", expression: "x^2 + 4x + 4 = 0", expected: [-2] },
];

function matches(actual: number[], expected: number[]) {
  return actual.length === expected.length && actual.every((value, index) =>
    Number.isFinite(value) && Math.abs(value - expected[index]) <= 1e-9 * Math.max(1, Math.abs(expected[index])));
}

export default function SelfTestRunner() {
  const [results, setResults] = useState<TestResult[]>([]);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [cursor, setCursor] = useState(0);
  const pauseRequested = useRef(false);

  async function run(startAt = 0, existing: TestResult[] = []) {
    if (running) return;
    setRunning(true); setPaused(false);
    pauseRequested.current = false;
    const collected = [...existing];
    for (let i = startAt; i < TESTS.length; i++) {

      setCursor(i);
      const test = TESTS[i];
      const started = performance.now();
      try {
        const answer = await solveAsync(test.expression);
        const passed = answer.ok && matches(answer.values, test.expected);
        collected[i] = { ...test, actual: answer.ok ? (answer.result || answer.values.join(", ")) : "No result", values: answer.values, passed, durationMs: Math.round(performance.now() - started), error: answer.error };
      } catch (error) {
        collected[i] = { ...test, actual: "Execution error", values: [], passed: false, durationMs: Math.round(performance.now() - started), error: error instanceof Error ? error.message : String(error) };
      }
      setResults([...collected]);
      if (pauseRequested.current) break;
    }
    setRunning(false);
  }

  const passed = results.filter((item) => item.passed).length;
  const completed = results.length;
  return <section className="rounded-xl border border-border bg-card p-4 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-semibold">Automated Self-Test</h2><p className="text-xs text-muted-foreground">Runs a fixed set of engine checks, one at a time.</p></div>
      <div className="flex flex-wrap gap-2">
        {!running && <button className="rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground" onClick={() => { setResults([]); setCursor(0); void run(0, []); }}>Start / Restart</button>}
        {running && <button className="rounded-lg border border-border px-3 py-2 text-sm" onClick={() => { pauseRequested.current = true; setPaused(true); }}>Pause after current</button>}
        {!running && completed > 0 && completed < TESTS.length && <button className="rounded-lg border border-border px-3 py-2 text-sm" onClick={() => void run(completed, results)}>Resume</button>}
      </div>
    </div>
    <div className="flex flex-wrap gap-4 text-sm"><span>{completed}/{TESTS.length} completed</span><span className="text-emerald-500">{passed} passed</span><span className="text-destructive">{completed - passed} failed</span></div>
    <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary transition-all" style={{ width: `${completed / TESTS.length * 100}%` }} /></div>
    <div className="space-y-2">{TESTS.map((test, index) => { const result = results[index]; const active = running && cursor === index; return <div key={test.expression} className={`rounded-lg border p-3 ${active ? "border-primary" : "border-border"}`}>
      <div className="flex flex-wrap justify-between gap-2"><span className="text-xs text-muted-foreground">{index + 1}. {test.category}</span><span className={`text-xs ${result ? result.passed ? "text-emerald-500" : "text-destructive" : "text-muted-foreground"}`}>{result ? result.passed ? "PASS" : "FAIL" : active ? "RUNNING" : "WAITING"}</span></div>
      <p className="mt-1 font-mono text-sm">{test.expression}</p>
      <div className="mt-2 grid gap-1 text-xs sm:grid-cols-3"><span>Expected: {test.expected.join(", ")}</span><span>Actual: {result?.actual ?? "—"}</span><span>Time: {result ? `${result.durationMs} ms` : "—"}</span></div>
      {result?.error && <p className="mt-1 text-xs text-destructive">{result.error}</p>}
    </div>; })}</div>
    {completed === TESTS.length && !running && <p className="text-sm font-medium">Finished: {passed} passed, {TESTS.length - passed} failed.</p>}
    <p className="text-xs text-muted-foreground">A pass means the engine returned the expected numeric values for this test set. It does not prove every supported calculation is correct.</p>
  </section>;
}