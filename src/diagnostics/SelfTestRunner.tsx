import { useCallback, useRef, useState } from "react";

type TestCase = { name: string; keys: string[]; expected: string };
type TestResult = TestCase & { actual: string; passed: boolean; durationMs: number; error?: string };

const TESTS: TestCase[] = [
  { name: "Basic addition", keys: ["2", "+", "3", "="], expected: "5" },
  { name: "Multiplication", keys: ["8", "*", "7", "="], expected: "56" },
  { name: "Subtraction", keys: ["9", "-", "4", "="], expected: "5" },
  { name: "Division", keys: ["8", "/", "2", "="], expected: "4" },
  { name: "Decimal addition", keys: ["1", ".", "5", "+", "2", ".", "5", "="], expected: "4" },
];

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

function readDisplay(frame: HTMLIFrameElement): string {
  const result = frame.contentDocument?.querySelector(".calc-display .text-5xl");
  return result?.textContent?.replace(/,/g, "").trim() || "";
}

export default function SelfTestRunner() {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const stopped = useRef(false);
  const [results, setResults] = useState<TestResult[]>([]);
  const [index, setIndex] = useState(-1);
  const [status, setStatus] = useState<"idle" | "running" | "awaiting" | "finished" | "stopped">("idle");
  const [currentKey, setCurrentKey] = useState("");
  const [actual, setActual] = useState("");
  const [error, setError] = useState("");

  const runTest = useCallback(async (testIndex: number) => {
    const frame = frameRef.current;
    const test = TESTS[testIndex];
    if (!frame) return;
    setStatus("running");
    setError("Waiting for the calculator to finish loading…");
    for (let attempt = 0; attempt < 60; attempt++) {
      if (frame.contentWindow && frame.contentDocument?.querySelector(".calc-display")) break;
      await wait(500);
    }
    if (!frame.contentWindow || !frame.contentDocument?.querySelector(".calc-display")) {
      setError("Calculator preview did not become ready. Check the embedded preview, then retry.");
      setStatus("awaiting");
      return;
    }
    stopped.current = false;
    setIndex(testIndex);
    setStatus("running");
    setError("");
    setActual("");
    const started = performance.now();
    try {
      const win = frame.contentWindow;
      win.dispatchEvent(new win.KeyboardEvent("keydown", { key: "c", bubbles: true }));
      await wait(180);
      for (const key of test.keys) {
        if (stopped.current) return;
        setCurrentKey(key === "*" ? "×" : key === "/" ? "÷" : key);
        win.dispatchEvent(new win.KeyboardEvent("keydown", { key: key === "*" ? "*" : key, bubbles: true, cancelable: true }));
        await wait(280);
      }
      await wait(250);
      const value = readDisplay(frame);
      setActual(value || "No display value");
      const passed = Number(value) === Number(test.expected);
      setResults((prev) => {
        const next = [...prev];
        next[testIndex] = { ...test, actual: value || "No display value", passed, durationMs: Math.round(performance.now() - started) };
        return next;
      });
      setStatus("awaiting");
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      setError(message);
      setResults((prev) => {
        const next = [...prev];
        next[testIndex] = { ...test, actual: "Execution error", passed: false, durationMs: Math.round(performance.now() - started), error: message };
        return next;
      });
      setStatus("awaiting");
    }
  }, []);

  const stop = () => { stopped.current = true; setStatus("stopped"); setCurrentKey(""); };
  const next = () => {
    const nextIndex = index + 1;
    if (nextIndex >= TESTS.length) setStatus("finished");
    else void runTest(nextIndex);
  };
  const retry = () => { if (index >= 0) void runTest(index); };
  const skip = () => {
    if (index < 0) return;
    setResults((prev) => {
      const next = [...prev];
      next[index] = { ...TESTS[index], actual: "Skipped by user", passed: false, durationMs: 0, error: "Skipped" };
      return next;
    });
    if (index + 1 >= TESTS.length) setStatus("finished");
    else void runTest(index + 1);
  };
  const passed = results.filter((r) => r.passed).length;
  const completed = results.filter(Boolean).length;
  const report = [
    "NovaCalc Live Calculator Self-Test",
    new Date().toLocaleString(),
    ...TESTS.map((test, i) => {
      const result = results[i];
      return result ? `${i + 1}. ${test.name}: ${result.passed ? "PASS" : "FAIL"} | expected ${test.expected} | actual ${result.actual} | ${result.durationMs} ms${result.error ? " | " + result.error : ""}` : `${i + 1}. ${test.name}: NOT RUN`;
    }),
    `Summary: ${passed} passed, ${completed - passed} failed/skipped, ${TESTS.length - completed} not run.`,
  ].join("\n");

  return <section className="space-y-4 rounded-xl border border-border bg-card p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h2 className="font-semibold">Live Calculator Self-Test</h2><p className="text-xs text-muted-foreground">Drives the real calculator through keyboard input in the preview below. Each test pauses for your approval.</p></div>
      {status === "idle" && <button className="rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground" onClick={() => void runTest(0)}>Start Self-Test</button>}
      {(status === "running" || status === "awaiting") && <button className="rounded-lg border border-border px-3 py-2 text-sm" onClick={stop}>Stop</button>}
      {(status === "stopped" || status === "finished") && <button className="rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground" onClick={() => { setResults([]); setIndex(-1); setStatus("idle"); setError(""); }}>Restart</button>}
    </div>
    <div className="grid gap-2 sm:grid-cols-3 text-sm"><span>{completed}/{TESTS.length} completed</span><span className="text-emerald-500">{passed} passed</span><span className="text-destructive">{completed - passed} failed/skipped</span></div>
    <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary" style={{ width: `${completed / TESTS.length * 100}%` }} /></div>
    <div className="rounded-lg border border-border p-3 text-sm">
      <p className="text-xs text-muted-foreground">CURRENT TEST {index >= 0 ? `${index + 1}/${TESTS.length}` : ""}</p>
      <p className="font-semibold">{index >= 0 ? TESTS[index].name : "Ready"}</p>
      <p className="font-mono">Keys: {index >= 0 ? TESTS[index].keys.join(" ") : "—"}</p>
      <p>Current key: <strong>{currentKey || "—"}</strong> · Expected: <strong>{index >= 0 ? TESTS[index].expected : "—"}</strong> · Actual: <strong>{actual || "—"}</strong></p>
      {error && <p className="mt-1 text-destructive">{error}</p>}
      {status === "awaiting" && <div className="mt-3 flex flex-wrap gap-2"><button className="rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground" onClick={next}>Next Test</button><button className="rounded-lg border border-border px-3 py-2 text-sm" onClick={retry}>Retry</button><button className="rounded-lg border border-border px-3 py-2 text-sm" onClick={skip}>Skip</button></div>}
      {status === "finished" && <p className="mt-2 font-medium">Test session complete: {passed} passed, {TESTS.length - passed} failed or skipped.</p>}
    </div>
    <div className="space-y-2">{TESTS.map((test, i) => <div key={test.name} className="flex flex-wrap justify-between gap-2 rounded-lg border border-border p-2 text-xs"><span>{i + 1}. {test.name} · expected {test.expected} · actual {results[i]?.actual ?? "—"}</span><strong className={results[i] ? results[i].passed ? "text-emerald-500" : "text-destructive" : "text-muted-foreground"}>{results[i] ? results[i].passed ? "PASS" : "FAIL / SKIP" : "WAITING"}</strong></div>)}</div>
    <div className="flex flex-wrap gap-2"><button className="rounded-lg border border-border px-3 py-2 text-sm" onClick={() => navigator.clipboard.writeText(report)}>Copy detailed report</button></div>
    <div className="overflow-hidden rounded-lg border border-border"><div className="border-b border-border px-3 py-2 text-xs font-medium">Actual Mathematics calculator · interactive test surface</div><iframe ref={frameRef} title="NovaCalc live calculator test surface" src="/" onLoad={() => setError("")} className="h-[620px] w-full bg-background" /></div>
  </section>;
}
