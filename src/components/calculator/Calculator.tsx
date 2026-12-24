import { useState, useEffect, useCallback, useRef } from "react";
import { Display } from "./Display";
import { BasicKeypad } from "./BasicKeypad";
import { ScientificKeypad } from "./ScientificKeypad";
import { HistoryPanel } from "./HistoryPanel";
import type { CalculatorMode } from "./ModeToggle";
import { StepByStep } from "./StepByStep";
import { UnitConverter } from "./UnitConverter";
import { GraphingCalculator } from "./GraphingCalculator";
import { AlgebraSolver } from "./AlgebraSolver";
import { CurrencyConverter } from "./CurrencyConverter";
import { DailyChallenge } from "./DailyChallenge";
import { ThemePicker } from "./ThemePicker";
import { VoiceInput, useSpeakResult } from "./VoiceInput";
import { CameraScanner } from "./CameraScanner";
import { NovaAssistant } from "./NovaAssistant";
import { CalculatorPacks } from "./CalculatorPacks";
import { ExportShare } from "./ExportShare";
import { MistakeDetector } from "./MistakeDetector";
import { SplashScreen } from "./SplashScreen";
import { FeedbackDialog } from "./FeedbackDialog";
import { NavigationMenuButton, WorkspaceNavigation, type Workspace } from "./WorkspaceNavigation";
import { PhysicsWorkspace } from "./PhysicsWorkspace";
import { recordDiagnosticEvent, recordManualCalculation } from "@/diagnostics/ndd";
import { NDD_SELF_TEST_STEPS, NDD_SELF_TEST_RUNNABLE, readNativeSelfTest, writeNativeSelfTest, type NativeSelfTestResult } from "@/diagnostics/nddSelfTest";
import { useCalculator } from "@/hooks/useCalculator";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Volume2 } from "lucide-react";

export function Calculator() {
  const [mode, setMode] = useState<CalculatorMode>("basic");
  const [activeWorkspace, setActiveWorkspace] = useState<Workspace>("mathematics");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);
  const [showSplash, setShowSplash] = useState(() => {
    // A self-test launch returns from the diagnostics route; do not replay the splash
    // screen while an active test session is waiting to drive the calculator.
    return !readNativeSelfTest()?.active;
  });
  const [eli5Mode, setEli5Mode] = useState(() => {
    const saved = localStorage.getItem("novacalc-eli5");
    return saved === "true";
  });
  const [modeCalc, setModeCalc] = useState<{ expression: string; result: string; steps?: string[] }>({ expression: "", result: "" });
  const [assistantQuery, setAssistantQuery] = useState<string | undefined>(undefined);
  const [expressionInput, setExpressionInput] = useState("");
  const [nativeTest, setNativeTest] = useState(() => readNativeSelfTest());
  const [nativeTestStatus, setNativeTestStatus] = useState<"ready" | "running" | "paused" | "done" | "stopped">("ready");
  const nativeTestPauseRef = useRef(false);
  const [nativeTestRunToken, setNativeTestRunToken] = useState(0);
  const speak = useSpeakResult();

  useEffect(() => {
    localStorage.setItem("novacalc-eli5", String(eli5Mode));
  }, [eli5Mode]);

  const {
    display, expression, memory, history, steps, angleUnit, setAngleUnit,
    inputNumber, inputOperator, inputFunction, solveExpression, performEquals,
    clear, backspace, handleMemory, selectHistoryItem,
    deleteHistoryItem, toggleHistoryFavorite, clearHistory, setDisplayValue,
  } = useCalculator();


  useEffect(() => {
    const refreshSession = () => {
      const session = readNativeSelfTest();
      setNativeTest(session);
      if (session?.active) {
        const step = NDD_SELF_TEST_RUNNABLE[session.index];
        if (step) {
          setShowSplash(false);
          setMobileMenuOpen(false);
          setActiveWorkspace("mathematics");
          setMode(step.mode);
          setNativeTestStatus("ready");
        }
      }
    };
    window.addEventListener("novacalc:ndd-self-test", refreshSession);
    if (new URLSearchParams(window.location.search).has("nddSelfTest")) refreshSession();
    return () => window.removeEventListener("novacalc:ndd-self-test", refreshSession);
  }, []);

  useEffect(() => {
    if (!nativeTest?.active || nativeTestStatus !== "ready" || showSplash) return;
    const step = NDD_SELF_TEST_RUNNABLE[nativeTest.index];
    if (!step || mode !== step.mode) return;

    let cancelled = false;
    const continuousRun = nativeTest.runMode === "continuous";
    // Continuous mode keeps the real UI interactions but removes most of the
    // human-paced delays used by the inspect-each-step mode.
    const actionDelayMs = continuousRun ? 55 : 330;
    const startupDelayMs = continuousRun ? 120 : 450;
    const resultDelayMs = continuousRun ? 90 : 350;
    const graphDelayMs = continuousRun ? 280 : 900;
    const algebraPollMs = continuousRun ? 90 : 250;
    const pause = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));
    const waitIfPaused = async () => {
      while (nativeTestPauseRef.current && !cancelled) await pause(120);
    };
    const run = async () => {
      const startedAt = Date.now();
      setNativeTestStatus("running");
      try {
        await waitIfPaused();
        await pause(startupDelayMs);
        for (const action of step.actions) {
          if (cancelled) return;
          await waitIfPaused();
          if (action.type === "key") {
            const keypad = document.querySelector<HTMLElement>(`[data-ndd-keypad="${step.mode}"]`);
            const button = keypad
              ? [...keypad.querySelectorAll<HTMLButtonElement>("[data-ndd-key]")]
                  .find((candidate) => candidate.dataset.nddKey === action.key && !candidate.disabled)
              : undefined;
            if (!button) throw new Error(`Calculator key not found: ${action.key}`);
            button.click();
          } else if (action.type === "angle") {
            const button = [...document.querySelectorAll<HTMLButtonElement>(`[data-ndd-angle="${action.unit}"]`)]
              .find((candidate) => candidate.getClientRects().length > 0 && !candidate.disabled);
            if (!button) throw new Error(`Angle mode control not found: ${action.unit}`);
            button.click();
          } else if (action.type === "field") {
            const input = [...document.querySelectorAll<HTMLInputElement>(`[data-ndd-field="${action.field}"]`)]
              .find((candidate) => candidate.getClientRects().length > 0 && !candidate.disabled);
            if (!input) throw new Error(`Workspace input not found: ${action.field}`);
            const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
            setter?.call(input, action.value);
            input.dispatchEvent(new Event("input", { bubbles: true }));
            input.dispatchEvent(new Event("change", { bubbles: true }));
          } else if (action.type === "expression") {
            const input = document.querySelector<HTMLInputElement>('[data-ndd-expression-input="true"]');
            if (!input) throw new Error("Complete expression input not found");
            const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
            setter?.call(input, action.value);
            input.dispatchEvent(new Event("input", { bubbles: true }));
            input.dispatchEvent(new Event("change", { bubbles: true }));
          } else if (action.type === "click") {
            const button = [...document.querySelectorAll<HTMLButtonElement>(`[data-ndd-action="${action.action}"]`)]
              .find((candidate) => candidate.getClientRects().length > 0 && !candidate.disabled);
            if (!button) throw new Error(`Workspace action not found: ${action.action}`);
            button.click();
          }
          await pause(actionDelayMs);
          await waitIfPaused();
        }

        if (step.mode === "algebra") {
          for (let attempt = 0; attempt < 22; attempt += 1) {
            if (cancelled) return;
            const solveButton = document.querySelector<HTMLButtonElement>('[data-ndd-action="solve-equation"]');
            const solution = document.querySelector<HTMLElement>('[data-ndd-result="algebra-solution"]')?.textContent?.trim();
            if (solveButton && !solveButton.disabled && solution) break;
            await pause(algebraPollMs);
          }
        } else {
          await pause(step.mode === "graphing" ? graphDelayMs : resultDelayMs);
        }
        if (cancelled) return;

        let actual = "";
        let passed = false;
        if (step.expectedKind === "number" || step.expectedKind === "error") {
          actual = document.querySelector(".calc-display .text-5xl")?.textContent?.replace(/,/g, "").trim() || "";
          const parseNumericDisplay = (raw: string): number => {
            const normalized = raw.replace(/,/g, "").trim();
            const fraction = normalized.match(/^(-?\\d+)\\/(\\d+)$/);
            if (fraction) {
              const denominator = Number(fraction[2]);
              return denominator === 0 ? Number.NaN : Number(fraction[1]) / denominator;
            }
            return Number(normalized);
          };
          const numeric = parseNumericDisplay(actual);
          if (step.expectedKind === "number") {
            const expectedNumeric = parseNumericDisplay(step.expected);
            const tolerance = (step.tolerance ?? 1e-9) * Math.max(1, Math.abs(expectedNumeric));
            passed = Number.isFinite(numeric) && Number.isFinite(expectedNumeric) && Math.abs(numeric - expectedNumeric) <= tolerance;
          } else {
            const visibleError = document.querySelector("[data-ndd-calculation-error]");
            passed = Boolean(visibleError) || actual === "Error";
            actual = visibleError?.textContent?.trim() || actual || "No visible error state";
          }
        } else if (step.expectedKind === "graph") {
          const input = document.querySelector<HTMLInputElement>('[data-ndd-field="graph-equation"]');
          const curve = document.querySelector("[data-ndd-graph-output] .recharts-line-curve");
          actual = input?.value ? `Equation ${input.value}; graph curve ${curve ? "rendered" : "not found"}` : "Graph equation missing";
          passed = input?.value === step.expected && Boolean(curve);
        } else {
          actual = document.querySelector<HTMLElement>('[data-ndd-result="algebra-solution"]')?.textContent?.trim() || "No solution displayed";
          const expectedParts = step.expected.split("|").map((part) => part.trim()).filter(Boolean);
          passed = expectedParts.every((part) => actual.includes(part));
        }

        const result: NativeSelfTestResult = {
          id: step.id,
          category: step.category,
          phase: step.phase,
          mode: step.mode,
          expected: step.expected,
          actual,
          status: passed ? "passed" : "failed",
          passed,
          timestamp: new Date().toISOString(),
          durationMs: Date.now() - startedAt,
        };
        const updated = { ...nativeTest, results: [...nativeTest.results.filter((item) => item.id !== step.id), result] };
        const continuous = nativeTest.runMode === "continuous";
        const nextIndex = nativeTest.index + 1;
        const sessionAfterResult = continuous
          ? { ...updated, index: nextIndex, active: nextIndex < NDD_SELF_TEST_RUNNABLE.length, ...(nextIndex >= NDD_SELF_TEST_RUNNABLE.length ? { completedAt: new Date().toISOString() } : {}) }
          : updated;
        writeNativeSelfTest(sessionAfterResult);
        setNativeTest(sessionAfterResult);
        if (continuous && nextIndex >= NDD_SELF_TEST_RUNNABLE.length) {
          setNativeTestStatus("done");
          const passedCount = sessionAfterResult.results.filter((item) => item.status === "passed").length;
          const failedCount = sessionAfterResult.results.filter((item) => item.status === "failed").length;
          const blockedCount = sessionAfterResult.results.filter((item) => item.status === "blocked").length;
          recordDiagnosticEvent("ndd-self-test-completed", { totalCatalogue: NDD_SELF_TEST_STEPS.length, executed: NDD_SELF_TEST_RUNNABLE.length, passed: passedCount, failed: failedCount, blocked: blockedCount });
        } else if (continuous) {
          setMode(NDD_SELF_TEST_RUNNABLE[nextIndex].mode);
          setNativeTestStatus(nativeTestPauseRef.current ? "paused" : "ready");
        } else {
          setNativeTestStatus("paused");
        }
        recordDiagnosticEvent("ndd-self-test-result", {
          testId: step.id,
          category: step.category,
          phase: step.phase,
          mode: step.mode,
          expected: step.expected,
          actual,
          status: result.status,
          passed,
          durationMs: result.durationMs || 0,
        });
      } catch (error) {
        if (cancelled) return;
        const message = error instanceof Error ? error.message : "Unknown self-test error";
        const result: NativeSelfTestResult = {
          id: step.id,
          category: step.category,
          phase: step.phase,
          mode: step.mode,
          expected: step.expected,
          actual: "Test could not complete",
          status: "failed",
          passed: false,
          timestamp: new Date().toISOString(),
          durationMs: Date.now() - startedAt,
          error: message,
        };
        const updated = { ...nativeTest, results: [...nativeTest.results.filter((item) => item.id !== step.id), result] };
        const continuous = nativeTest.runMode === "continuous";
        const nextIndex = nativeTest.index + 1;
        const sessionAfterFailure = continuous
          ? { ...updated, index: nextIndex, active: nextIndex < NDD_SELF_TEST_RUNNABLE.length, ...(nextIndex >= NDD_SELF_TEST_RUNNABLE.length ? { completedAt: new Date().toISOString() } : {}) }
          : updated;
        writeNativeSelfTest(sessionAfterFailure);
        setNativeTest(sessionAfterFailure);
        if (continuous && nextIndex >= NDD_SELF_TEST_RUNNABLE.length) {
          setNativeTestStatus("done");
          recordDiagnosticEvent("ndd-self-test-completed", {
            totalCatalogue: NDD_SELF_TEST_STEPS.length,
            executed: NDD_SELF_TEST_RUNNABLE.length,
            passed: sessionAfterFailure.results.filter((item) => item.status === "passed").length,
            failed: sessionAfterFailure.results.filter((item) => item.status === "failed").length,
            blocked: sessionAfterFailure.results.filter((item) => item.status === "blocked").length,
          });
        } else if (continuous) {
          setMode(NDD_SELF_TEST_RUNNABLE[nextIndex].mode);
          setNativeTestStatus(nativeTestPauseRef.current ? "paused" : "ready");
        } else {
          setNativeTestStatus("paused");
        }
        recordDiagnosticEvent("ndd-self-test-result", {
          testId: step.id,
          category: step.category,
          phase: step.phase,
          mode: step.mode,
          expected: step.expected,
          actual: result.actual,
          status: "failed",
          passed: false,
          error: message,
          durationMs: result.durationMs || 0,
        });
      }
    };

    void run();
    return () => { cancelled = true; };
  // Do not depend on nativeTestStatus here: changing ready -> running would
  // run this effect's cleanup and cancel the automation it just started.
  // Session/index changes and workspace changes still restart the runner.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  // Depend on the session identity, not the whole session object. Refreshing
  // the same session from sessionStorage must not cancel an in-flight key sequence.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nativeTest?.active, nativeTest?.index, mode, showSplash, nativeTestRunToken]);

  const handleVoiceInput = useCallback((result: string, expressionText?: string) => {
    recordManualCalculation("voice-input", expressionText || "Voice input", result);
    recordDiagnosticEvent("voice-input-accepted", { hasExpression: Boolean(expressionText) });
    clear();
    setDisplayValue(result, expressionText || "");
  }, [clear, setDisplayValue]);

  const handleCameraEquation = useCallback((equation: string) => {
    clear();
    const chars = equation.replace(/\s/g, "").split("");
    chars.forEach((char) => {
      if (/[0-9.]/.test(char)) inputNumber(char);
      else if (char === "+") inputOperator("+");
      else if (char === "-") inputOperator("-");
      else if (char === "×" || char === "*" || char === "x") inputOperator("×");
      else if (char === "÷" || char === "/") inputOperator("÷");
    });
  }, [clear, inputNumber, inputOperator]);

  const handleComplexEquation = useCallback((equation: string) => {
    recordDiagnosticEvent("complex-equation-routed-to-assistant");
    setAssistantQuery(equation);
    setMode("assistant");
  }, []);

  const handleModeChange = useCallback((nextMode: CalculatorMode) => {
    recordDiagnosticEvent("calculator-mode-changed", { from: mode, to: nextMode });
    setActiveWorkspace("mathematics");
    setMode(nextMode);
    setAssistantQuery(undefined);
  }, [mode]);

  const handleWorkspaceChange = useCallback((workspace: Workspace) => {
    recordDiagnosticEvent("workspace-changed", { workspace });
    setActiveWorkspace(workspace);
    if (workspace === "mathematics") {
      setMode("basic");
      setAssistantQuery(undefined);
    }
  }, []);

  const returnToMathematics = useCallback(() => {
    recordDiagnosticEvent("returned-to-mathematics-workspace");
    setActiveWorkspace("mathematics");
    setMode("basic");
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (mobileMenuOpen) {
          e.preventDefault();
          setMobileMenuOpen(false);
        }
        return;
      }
      if (mode !== "basic" && mode !== "scientific") return;
      if (e.key >= "0" && e.key <= "9") inputNumber(e.key);
      else if (e.key === ".") inputNumber(".");
      else if (e.key === "+") inputOperator("+");
      else if (e.key === "-") inputOperator("-");
      else if (e.key === "*") inputOperator("×");
      else if (e.key === "/") { e.preventDefault(); inputOperator("÷"); }
      else if (e.key === "Enter" || e.key === "=") performEquals();
      else if (e.key === "Backspace") backspace();
      else if (e.key === "c" || e.key === "C") clear();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mode, mobileMenuOpen, inputNumber, inputOperator, performEquals, backspace, clear]);

  const showCalculator = mode === "basic" || mode === "scientific";
  const isHistory = mode === "history";

  const getCurrentCalculation = useCallback(() => {
    if (showCalculator) return { expression, result: display, steps: steps.map(s => s.description + ': ' + s.result) };
    return modeCalc;
  }, [showCalculator, expression, display, steps, modeCalc]);

  const handleModeCalc = useCallback((expr: string, result: string, stepsArr?: string[]) => {
    recordManualCalculation(mode, expr, result, stepsArr);
    setModeCalc({ expression: expr, result, steps: stepsArr });
  }, [mode]);

  // For converters - no steps
  const handleConverterCalc = useCallback((expr: string, result: string) => {
    recordManualCalculation(mode, expr, result);
    setModeCalc({ expression: expr, result });
  }, [mode]);

  if (showSplash) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />;
  }

  const currentCalc = getCurrentCalculation();

  return (
    <div className="app-container safe-top safe-bottom flex-row">
      <WorkspaceNavigation
        activeMode={mode}
        activeWorkspace={activeWorkspace}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onModeChange={handleModeChange}
        onWorkspaceChange={handleWorkspaceChange}
        onCollapsedChange={setSidebarCollapsed}
        onMobileOpenChange={setMobileMenuOpen}
        mobileTriggerRef={mobileMenuButtonRef}
      />


      {nativeTest?.active && NDD_SELF_TEST_RUNNABLE[nativeTest.index] && (
        <div className="fixed bottom-3 left-3 right-3 z-[100] mx-auto max-h-[34dvh] max-w-xl overflow-y-auto rounded-xl border border-primary/40 bg-card p-3 shadow-2xl">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">NDD CALCULATION SELF-TEST · {nativeTest.index + 1}/{NDD_SELF_TEST_RUNNABLE.length}</p>
              <p className="truncate text-sm font-semibold">{NDD_SELF_TEST_RUNNABLE[nativeTest.index].label}</p>
              <p className="text-xs text-muted-foreground">{NDD_SELF_TEST_RUNNABLE[nativeTest.index].phase} · {NDD_SELF_TEST_RUNNABLE[nativeTest.index].category} · {NDD_SELF_TEST_RUNNABLE[nativeTest.index].mode} workspace</p>
            </div>
            <span className="text-xs text-muted-foreground">{nativeTestStatus === "running" ? "Entering on calculator…" : nativeTestStatus === "paused" ? "Awaiting your approval" : nativeTestStatus}</span>
          </div>
          {nativeTest.runMode === "continuous" && (
            <div className="mt-2 flex flex-wrap gap-2">
              {nativeTestStatus === "running" ? (
                <Button size="sm" variant="outline" onClick={() => { nativeTestPauseRef.current = true; setNativeTestStatus("paused"); }}>Pause</Button>
              ) : nativeTestStatus === "paused" ? (
                <Button size="sm" onClick={() => { nativeTestPauseRef.current = false; setNativeTestStatus("ready"); setNativeTestRunToken((value) => value + 1); }}>Resume continuous test</Button>
              ) : null}
              <Button size="sm" variant="destructive" onClick={() => {
                nativeTestPauseRef.current = false;
                const stopped = { ...nativeTest, active: false };
                writeNativeSelfTest(stopped); setNativeTest(stopped); setNativeTestStatus("stopped");
                recordDiagnosticEvent("ndd-self-test-stopped", { completed: nativeTest.index, total: NDD_SELF_TEST_RUNNABLE.length });
              }}>Stop</Button>
            </div>
          )}
          {nativeTest.runMode !== "continuous" && nativeTestStatus === "paused" && (() => {
            const step = NDD_SELF_TEST_RUNNABLE[nativeTest.index];
            const result = nativeTest.results.find((item) => item.id === step.id);
            return <div className="mt-2 space-y-2">
              <div className="rounded-lg bg-secondary/50 p-2 text-xs">
                <p><strong>Expected:</strong> {step.expected}</p>
                <p><strong>Actual:</strong> {result?.actual || "Not captured"}</p>
                <p className={result?.passed ? "text-emerald-500" : "text-destructive"}><strong>Status:</strong> {result?.status?.toUpperCase() || "NOT RECORDED"}</p>
                {result?.error && <p className="text-destructive">{result.error}</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => {
                  const next = nativeTest.index + 1;
                  if (next >= NDD_SELF_TEST_RUNNABLE.length) {
                    const done = { ...nativeTest, active: false, completedAt: new Date().toISOString() };
                    writeNativeSelfTest(done); setNativeTest(done); setNativeTestStatus("done");
                    const passed = done.results.filter((item) => item.status === "passed").length;
                    const failed = done.results.filter((item) => item.status === "failed").length;
                    const blocked = done.results.filter((item) => item.status === "blocked").length;
                    recordDiagnosticEvent("ndd-self-test-completed", { totalCatalogue: NDD_SELF_TEST_STEPS.length, executed: NDD_SELF_TEST_RUNNABLE.length, passed, failed, blocked });
                  } else {
                    const updated = { ...nativeTest, index: next };
                    writeNativeSelfTest(updated); setNativeTest(updated);
                    setMode(NDD_SELF_TEST_RUNNABLE[next].mode); setNativeTestStatus("ready");
                  }
                }}>Next Test</Button>
                <Button size="sm" variant="outline" onClick={() => {
                  const updated = { ...nativeTest, results: nativeTest.results.filter((item) => item.id !== step.id) };
                  writeNativeSelfTest(updated); setNativeTest(updated); setNativeTestStatus("ready");
                }}>Retry</Button>
                <Button size="sm" variant="outline" onClick={() => {
                  const skipped: NativeSelfTestResult = { id: step.id, category: step.category, phase: step.phase, mode: step.mode, expected: step.expected, actual: "Skipped by user", status: "skipped", passed: false, timestamp: new Date().toISOString() };
                  const next = nativeTest.index + 1;
                  const updated = { ...nativeTest, index: Math.min(next, NDD_SELF_TEST_RUNNABLE.length - 1), results: [...nativeTest.results.filter((item) => item.id !== step.id), skipped] };
                  writeNativeSelfTest(updated); setNativeTest(updated);
                  recordDiagnosticEvent("ndd-self-test-result", { testId: step.id, category: step.category, mode: step.mode, expected: step.expected, actual: skipped.actual, status: "skipped", passed: false });
                  if (next >= NDD_SELF_TEST_RUNNABLE.length) { const done = { ...updated, active: false, completedAt: new Date().toISOString() }; writeNativeSelfTest(done); setNativeTest(done); setNativeTestStatus("done"); }
                  else { setMode(NDD_SELF_TEST_RUNNABLE[next].mode); setNativeTestStatus("ready"); }
                }}>Skip</Button>
                <Button size="sm" variant="destructive" onClick={() => {
                  const stopped = { ...nativeTest, active: false };
                  writeNativeSelfTest(stopped); setNativeTest(stopped); setNativeTestStatus("stopped");
                  recordDiagnosticEvent("ndd-self-test-stopped", { completed: nativeTest.index, total: NDD_SELF_TEST_RUNNABLE.length });
                }}>Stop</Button>
              </div>
            </div>;
          })()}
        </div>
      )}
      {nativeTest && !nativeTest.active && (nativeTestStatus === "done" || nativeTestStatus === "stopped") && (
        <div className="fixed bottom-3 left-3 right-3 z-[100] mx-auto max-w-xl rounded-xl border border-primary/40 bg-card p-3 shadow-2xl">
          <p className="text-sm font-semibold">NDD self-test {nativeTestStatus === "done" ? "completed" : "stopped"}</p>
          <p className="text-xs text-muted-foreground">{nativeTest.results.filter((item) => item.status === "passed").length} passed · {nativeTest.results.filter((item) => item.status === "failed").length} failed · {nativeTest.results.filter((item) => item.status === "blocked").length} blocked · {nativeTest.results.filter((item) => item.status === "skipped").length} skipped</p>
          <Button size="sm" className="mt-2" onClick={() => window.location.assign("/__ndd")}>Return to NDD report</Button>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex flex-shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border/50 px-3 py-3 sm:px-5 sm:py-4">
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-gradient sm:text-2xl">
              {activeWorkspace === "physics" ? "Physics workspace" : "NovaCalc"}
            </h1>
            <p className="text-xs text-muted-foreground">
              {activeWorkspace === "physics" ? "NovaCalc STEM" : "STEM Calculator & Problem Solver"}
            </p>
          </div>
          <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-1.5 sm:gap-2">
            {activeWorkspace === "mathematics" && !isHistory && (
              <>
                <Button
                  type="button"
                  variant={eli5Mode ? "default" : "secondary"}
                  size="sm"
                  onClick={() => setEli5Mode(!eli5Mode)}
                  title="ELI5 Mode"
                  className="h-9 px-2 text-xs"
                >ELI5</Button>
                <ExportShare
                  history={history}
                  currentExpression={currentCalc.expression}
                  currentResult={currentCalc.result}
                  currentSteps={currentCalc.steps}
                  mode={mode}
                />
                <FeedbackDialog />
                <ThemePicker />
              </>
            )}
            <NavigationMenuButton
              ref={mobileMenuButtonRef}
              expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen(true)}
            />
          </div>
        </header>

        {activeWorkspace === "mathematics" && mode !== "basic" && (
          <div className="flex flex-shrink-0 items-center border-b border-border/50 px-3 py-2 sm:px-5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label="Return to basic calculator"
              onClick={returnToMathematics}
              className="gap-2 text-muted-foreground"
            >
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              Return to calculator
            </Button>
          </div>
        )}

        {activeWorkspace === "physics" ? (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <PhysicsWorkspace onReturnToMath={returnToMathematics} />
          </div>
        ) : isHistory ? (
          <div className="flex min-h-0 flex-1 p-3 sm:p-5">
            <HistoryPanel
              history={history}
              onSelect={(item) => { selectHistoryItem(item); setMode("basic"); }}
              onDelete={deleteHistoryItem}
              onToggleFavorite={toggleHistoryFavorite}
              onClearAll={clearHistory}
              className="mx-auto w-full max-w-4xl"
            />
          </div>
        ) : (
          <div className={cn("calculator-wrapper flex flex-col gap-3 p-3 sm:gap-4 sm:p-4 xl:flex-row", nativeTest?.active && "pb-44 sm:pb-48")}>
            <div className="flex min-w-0 flex-1 flex-col space-y-3 overflow-hidden sm:space-y-4">
              <div className="glass-panel min-h-0 flex-1 space-y-3 overflow-auto p-3 sm:space-y-4 sm:p-4">
                {showCalculator && (
                  <>
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <VoiceInput onResult={handleVoiceInput} />
                      <CameraScanner onEquationDetected={handleCameraEquation} onComplexEquation={handleComplexEquation} />
                      <Button type="button" variant="ghost" size="icon" onClick={() => speak(`The result is ${display}`)} title="Read result aloud" aria-label="Read result aloud">
                        <Volume2 aria-hidden="true" className="h-4 w-4" />
                      </Button>
                    </div>
                    <Display expression={expression} result={display} memory={memory} />
                    <form
                      className="flex flex-col gap-2 sm:flex-row"
                      onSubmit={(event) => {
                        event.preventDefault();
                        solveExpression(expressionInput);
                      }}
                    >
                      <label htmlFor="novacalc-expression-input" className="sr-only">Enter a complete mathematical expression</label>
                      <input
                        id="novacalc-expression-input"
                        data-ndd-expression-input="true"
                        value={expressionInput}
                        onChange={(event) => setExpressionInput(event.target.value)}
                        placeholder="Enter expression, e.g. (2 + 3) × 4²"
                        autoComplete="off"
                        spellCheck={false}
                        className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary"
                      />
                      <Button type="submit" data-ndd-action="solve-expression" disabled={!expressionInput.trim()} className="sm:min-w-28">Calculate</Button>
                    </form>
                    <MistakeDetector expression={expression} result={display} />
                    {mode === "basic" ? (
                      <BasicKeypad onNumber={inputNumber} onOperator={inputOperator} onFunction={inputFunction} onEquals={performEquals} onClear={clear} onBackspace={backspace} onMemory={handleMemory} />
                    ) : (
                      <ScientificKeypad onNumber={inputNumber} onOperator={inputOperator} onFunction={inputFunction} onEquals={performEquals} onClear={clear} onBackspace={backspace} onMemory={handleMemory} angleUnit={angleUnit} onAngleUnitChange={setAngleUnit} />
                    )}
                  </>
                )}
                {mode === "converter" && <UnitConverter onCalculation={handleConverterCalc} />}
                {mode === "graphing" && <GraphingCalculator onCalculation={handleModeCalc} />}
                {mode === "algebra" && <AlgebraSolver onCalculation={handleModeCalc} />}
                {mode === "currency" && <CurrencyConverter onCalculation={handleConverterCalc} />}
                {mode === "challenge" && <DailyChallenge onCalculation={handleModeCalc} />}
                {mode === "assistant" && <NovaAssistant eli5Mode={eli5Mode} onCalculation={handleModeCalc} initialQuery={assistantQuery} />}
                {mode === "packs" && <CalculatorPacks />}
              </div>

              {showCalculator && steps.length > 0 && (
                <div className="flex-shrink-0"><StepByStep steps={steps} /></div>
              )}
            </div>

            <aside className="hidden w-80 flex-shrink-0 xl:block">
              <HistoryPanel history={history} onSelect={selectHistoryItem} onDelete={deleteHistoryItem} onToggleFavorite={toggleHistoryFavorite} onClearAll={clearHistory} className="sticky top-4 h-[calc(100dvh-6rem)]" />
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
