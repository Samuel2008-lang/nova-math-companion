import { useState, useEffect } from "react";
import { Display } from "./Display";
import { BasicKeypad } from "./BasicKeypad";
import { ScientificKeypad } from "./ScientificKeypad";
import { HistoryPanel } from "./HistoryPanel";
import { ModeToggle, CalculatorMode } from "./ModeToggle";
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
import { SmartNotifications } from "./SmartNotifications";
import { useCalculator } from "@/hooks/useCalculator";
import { cn } from "@/lib/utils";
import { History, X, Volume2 } from "lucide-react";

export function Calculator() {
  const [mode, setMode] = useState<CalculatorMode>("basic");
  const [showHistory, setShowHistory] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [eli5Mode, setEli5Mode] = useState(false);
  const speak = useSpeakResult();

  const {
    display,
    expression,
    memory,
    history,
    steps,
    inputNumber,
    inputOperator,
    inputFunction,
    performEquals,
    clear,
    backspace,
    handleMemory,
    selectHistoryItem,
    deleteHistoryItem,
    toggleHistoryFavorite,
    clearHistory,
  } = useCalculator();

  const handleVoiceInput = (text: string) => {
    // Parse the expression properly
    // The text now comes with proper spacing around operators like "5 × 7"
    clear();
    
    // Split by spaces and process each token
    const tokens = text.split(/\s+/);
    
    tokens.forEach((token) => {
      if (/^[0-9.]+$/.test(token)) {
        // It's a number, input each digit
        token.split("").forEach(char => inputNumber(char));
      } else if (["+", "-", "×", "÷", "*", "/", "x", "X"].includes(token)) {
        // It's an operator
        if (token === "*" || token === "x" || token === "X") inputOperator("×");
        else if (token === "/") inputOperator("÷");
        else inputOperator(token);
      } else if (token === "=") {
        performEquals();
      }
    });
  };

  const handleCameraEquation = (equation: string) => {
    clear();
    const chars = equation.replace(/\s/g, "").split("");
    chars.forEach((char) => {
      if (/[0-9.]/.test(char)) inputNumber(char);
      else if (char === "+") inputOperator("+");
      else if (char === "-") inputOperator("-");
      else if (char === "×" || char === "*" || char === "x") inputOperator("×");
      else if (char === "÷" || char === "/") inputOperator("÷");
    });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (mode !== "basic" && mode !== "scientific") return;
      if (e.key >= "0" && e.key <= "9") inputNumber(e.key);
      else if (e.key === ".") inputNumber(".");
      else if (e.key === "+") inputOperator("+");
      else if (e.key === "-") inputOperator("-");
      else if (e.key === "*") inputOperator("×");
      else if (e.key === "/") { e.preventDefault(); inputOperator("÷"); }
      else if (e.key === "Enter" || e.key === "=") performEquals();
      else if (e.key === "Backspace") backspace();
      else if (e.key === "Escape" || e.key === "c" || e.key === "C") clear();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mode, inputNumber, inputOperator, performEquals, backspace, clear]);

  const showCalculator = mode === "basic" || mode === "scientific";

  if (showSplash) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />;
  }

  return (
    <div className="app-container safe-top safe-bottom">
      <div className="calculator-wrapper flex flex-col lg:flex-row gap-3 sm:gap-4 w-full max-w-5xl mx-auto p-3 sm:p-4">
        <div className="flex-1 space-y-3 sm:space-y-4 min-w-0">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gradient">NovaCalc</h1>
              <p className="text-xs text-muted-foreground">Smart Calculator</p>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <button
                onClick={() => setEli5Mode(!eli5Mode)}
                className={cn(
                  "px-2 py-1 rounded-lg text-xs font-medium transition-colors",
                  eli5Mode ? "bg-primary text-primary-foreground" : "bg-secondary/50 text-muted-foreground hover:text-foreground"
                )}
                title="ELI5 Mode - Simple explanations"
              >
                ELI5
              </button>
              <SmartNotifications />
              <ExportShare history={history} currentExpression={expression} currentResult={display} />
              <ThemePicker />
              <button
                onClick={() => setShowHistory(!showHistory)}
                className={cn(
                  "lg:hidden p-2 rounded-lg transition-colors",
                  showHistory ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground"
                )}
              >
                {showHistory ? <X className="w-4 h-4 sm:w-5 sm:h-5" /> : <History className="w-4 h-4 sm:w-5 sm:h-5" />}
              </button>
            </div>
          </div>

          <ModeToggle mode={mode} onModeChange={setMode} />

          {/* Calculator Body */}
          <div className="glass-panel p-3 sm:p-4 space-y-3 sm:space-y-4">
            {showCalculator && (
              <>
                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                  <VoiceInput onResult={handleVoiceInput} />
                  <CameraScanner onEquationDetected={handleCameraEquation} />
                  <button
                    onClick={() => speak(`The result is ${display}`)}
                    className="p-2 rounded-lg bg-secondary/50 hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                    title="Read result aloud"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
                <Display expression={expression} result={display} memory={memory} />
                <MistakeDetector expression={expression} result={display} />
                {mode === "basic" ? (
                  <BasicKeypad onNumber={inputNumber} onOperator={inputOperator} onFunction={inputFunction} onEquals={performEquals} onClear={clear} onBackspace={backspace} onMemory={handleMemory} />
                ) : (
                  <ScientificKeypad onNumber={inputNumber} onOperator={inputOperator} onFunction={inputFunction} onEquals={performEquals} onClear={clear} onBackspace={backspace} onMemory={handleMemory} />
                )}
              </>
            )}
            {mode === "converter" && <UnitConverter />}
            {mode === "graphing" && <GraphingCalculator />}
            {mode === "algebra" && <AlgebraSolver />}
            {mode === "currency" && <CurrencyConverter />}
            {mode === "challenge" && <DailyChallenge />}
            {mode === "assistant" && <NovaAssistant eli5Mode={eli5Mode} />}
            {mode === "packs" && <CalculatorPacks />}
          </div>

          {showCalculator && steps.length > 0 && <StepByStep steps={steps} />}

          {showHistory && (
            <div className="lg:hidden animate-fade-in">
              <HistoryPanel history={history} onSelect={(item) => { selectHistoryItem(item); setShowHistory(false); }} onDelete={deleteHistoryItem} onToggleFavorite={toggleHistoryFavorite} onClearAll={clearHistory} />
            </div>
          )}
        </div>

        <div className="hidden lg:block w-80 flex-shrink-0">
          <HistoryPanel history={history} onSelect={selectHistoryItem} onDelete={deleteHistoryItem} onToggleFavorite={toggleHistoryFavorite} onClearAll={clearHistory} className="h-[calc(100vh-8rem)] sticky top-4" />
        </div>
      </div>
    </div>
  );
}
