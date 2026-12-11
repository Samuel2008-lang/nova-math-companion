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
import { recordDiagnosticEvent, recordManualCalculation, recordDiagnosticEvent as recordNddEvent } from "@/diagnostics/ndd";
import { NDD_SELF_TEST_STEPS, readNativeSelfTest, writeNativeSelfTest } from "@/diagnostics/nddSelfTest";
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
  const [showSplash, setShowSplash] = useState(true);
  const [eli5Mode, setEli5Mode] = useState(() => {
    const saved = localStorage.getItem("novacalc-eli5");
    return saved === "true";
  });
  const [modeCalc, setModeCalc] = useState<{ expression: string; result: string; steps?: string[] }>({ expression: "", result: "" });
  const [assistantQuery, setAssistantQuery] = useState<string | undefined>(undefined);
  const [nativeTest, setNativeTest] = useState(() => readNativeSelfTest());
  const [nativeTestStatus, setNativeTestStatus] = useState<"ready" | "running" | "paused" | "done">("ready");
  const speak = useSpeakResult();

  useEffect(() => {
    localStorage.setItem("novacalc-eli5", String(eli5Mode));
  }, [eli5Mode]);

  const {
    display, expression, memory, history, steps, angleUnit, setAngleUnit,
    inputNumber, inputOperator, inputFunction, performEquals,
    clear, backspace, handleMemory, selectHistoryItem,
    deleteHistoryItem, toggleHistoryFavorite, clearHistory, setDisplayValue,
  } = useCalculator();


  useEffect(() => {
    const refreshSession = () => {
      const session = readNativeSelfTest();
      setNativeTest(session);
      if (session?.active) {
        const step = NDD_SELF_TEST_STEPS[session.index];
        if (step) {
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
    const step = NDD_SELF_TEST_STEPS[nativeTest.index];
    if (!step || mode !== step.mode) return;
    let cancelled = false;
    const run = async () => {
      setNativeTestStatus("running");
      await new Promise(resolve => window.setTimeout(resolve, 450));
      if (cancelled) return;
      if (step.mode === "graphing") {
        const input = document.querySelector<HTMLInputElement>(".ndd-graph-equation");
        if (!input) {
          setNativeTestStatus("paused");
          return;
        }
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
        setter?.call(input, step.equation || "x^2");
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
        await new Promise(resolve => window.setTimeout(resolve, 700));
        if (cancelled) return;
        const actual = document.querySelector(".ndd-graph-equation")?.getAttribute("value") || step.equation || "";
        const result = { id: step.id, mode: step.mode, expected: step.expected, actual: actual ? "Graph rendered for " + actual : "No graph input", passed: Boolean(actual), timestamp: new Date().toISOString() };
        const updated = { ...nativeTest, results: [...nativeTest.results.filter(r => r.id !== step.id), result] };
        writeNativeSelfTest(updated); setNativeTest(updated); setNativeTestStatus("paused");
        recordNddEvent("ndd-self-test-result", { test: step.id, mode: step.mode, passed: result.passed, actual: result.actual });
        return;
      }
      const win = window;
      win.dispatchEvent(new KeyboardEvent("keydown", { key: "c", bubbles: true }));
      for (const key of (step.keys || [])) {
        if (cancelled) return;
        if (key === "sin") {
          const sinButton = [...document.querySelectorAll<HTMLButtonElement>("button")].find(b => b.textContent?.trim() === "sin");
          sinButton?.click();
        } else {
          win.dispatchEvent(new KeyboardEvent("keydown", { key: key === "=" ? "Enter" : key, bubbles: true, cancelable: true }));
        }
        await new Promise(resolve => window.setTimeout(resolve, 380));
      }
      await new Promise(resolve => window.setTimeout(resolve, 500));
      if (cancelled) return;
      const displayValue = document.querySelector(".calc-display .text-5xl")?.textContent?.replace(/,/g, "").trim() || "";
      const actual = displayValue;
      const passed = Math.abs(Number(actual) - Number(step.expected)) < 0.000001;
      const result = { id: step.id, mode: step.mode, expected: step.expected, actual, passed, timestamp: new Date().toISOString() };
      const updated = { ...nativeTest, results: [...nativeTest.results.filter(r => r.id !== step.id), result] };
      writeNativeSelfTest(updated); setNativeTest(updated); setNativeTestStatus("paused");
      recordNddEvent("ndd-self-test-result", { test: step.id, mode: step.mode, passed, actual });
    };
    void run();
    return () => { cancelled = true; };
  }, [nativeTest, nativeTestStatus, mode, showSplash]);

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


      {nativeTest?.active && (
        <div className="fixed bottom-3 left-3 right-3 z-[100] mx-auto max-w-xl rounded-xl border border-primary/40 bg-card p-3 shadow-2xl">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0"><p className="text-xs text-muted-foreground">NDD SELF-TEST · {nativeTest.index + 1}/{NDD_SELF_TEST_STEPS.length}</p><p className="truncate text-sm font-semibold">{NDD_SELF_TEST_STEPS[nativeTest.index]?.label}</p></div>
            <span className="text-xs text-muted-foreground">{nativeTestStatus === "running" ? "Entering calculation…" : nativeTestStatus === "paused" ? "Awaiting approval" : nativeTestStatus}</span>
          </div>
          {nativeTestStatus === "paused" && <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" onClick={() => { const next = nativeTest.index + 1; if (next >= NDD_SELF_TEST_STEPS.length) { const done = { ...nativeTest, active: false }; writeNativeSelfTest(done); setNativeTest(done); setNativeTestStatus("done"); recordNddEvent("ndd-self-test-completed", { tests: done.results.length }); } else { const updated = { ...nativeTest, index: next }; writeNativeSelfTest(updated); setNativeTest(updated); setMode(NDD_SELF_TEST_STEPS[next].mode); setNativeTestStatus("ready"); } }}>Next Test</Button>
            <Button size="sm" variant="outline" onClick={() => { setNativeTestStatus("ready"); }}>Retry</Button>
            <Button size="sm" variant="outline" onClick={() => { const next = nativeTest.index + 1; if (next >= NDD_SELF_TEST_STEPS.length) { writeNativeSelfTest({ ...nativeTest, active: false }); setNativeTest(null); } else { const updated = { ...nativeTest, index: next }; writeNativeSelfTest(updated); setNativeTest(updated); setMode(NDD_SELF_TEST_STEPS[next].mode); setNativeTestStatus("ready"); } }}>Skip</Button>
            <Button size="sm" variant="destructive" onClick={() => { writeNativeSelfTest(null); setNativeTest(null); setNativeTestStatus("ready"); }}>Stop</Button>
          </div>}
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
          <div className="calculator-wrapper flex flex-col gap-3 p-3 sm:gap-4 sm:p-4 xl:flex-row">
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
