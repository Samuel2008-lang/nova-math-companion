import { useState, useEffect } from "react";
import { Display } from "./Display";
import { BasicKeypad } from "./BasicKeypad";
import { ScientificKeypad } from "./ScientificKeypad";
import { HistoryPanel } from "./HistoryPanel";
import { ModeToggle, CalculatorMode } from "./ModeToggle";
import { StepByStep } from "./StepByStep";
import { UnitConverter } from "./UnitConverter";
import { useCalculator } from "@/hooks/useCalculator";
import { cn } from "@/lib/utils";
import { History, X } from "lucide-react";

export function Calculator() {
  const [mode, setMode] = useState<CalculatorMode>("basic");
  const [showHistory, setShowHistory] = useState(false);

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

  // Keyboard support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= "0" && e.key <= "9") {
        inputNumber(e.key);
      } else if (e.key === ".") {
        inputNumber(".");
      } else if (e.key === "+") {
        inputOperator("+");
      } else if (e.key === "-") {
        inputOperator("-");
      } else if (e.key === "*") {
        inputOperator("×");
      } else if (e.key === "/") {
        e.preventDefault();
        inputOperator("÷");
      } else if (e.key === "Enter" || e.key === "=") {
        performEquals();
      } else if (e.key === "Backspace") {
        backspace();
      } else if (e.key === "Escape" || e.key === "c" || e.key === "C") {
        clear();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [inputNumber, inputOperator, performEquals, backspace, clear]);

  return (
    <div className="flex flex-col lg:flex-row gap-4 w-full max-w-5xl mx-auto p-4">
      {/* Main Calculator */}
      <div className="flex-1 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gradient">NovaCalc</h1>
            <p className="text-xs text-muted-foreground">Smart Calculator</p>
          </div>
          <div className="flex items-center gap-2">
            <ModeToggle mode={mode} onModeChange={setMode} />
            <button
              onClick={() => setShowHistory(!showHistory)}
              className={cn(
                "lg:hidden p-2 rounded-lg transition-colors",
                showHistory ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground"
              )}
            >
              {showHistory ? <X className="w-5 h-5" /> : <History className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Calculator Body */}
        <div className="glass-panel p-4 space-y-4">
          {mode !== "converter" ? (
            <>
              <Display
                expression={expression}
                result={display}
                memory={memory}
              />

              {/* Keypad */}
              <div className="relative">
                {mode === "basic" ? (
                  <BasicKeypad
                    onNumber={inputNumber}
                    onOperator={inputOperator}
                    onFunction={inputFunction}
                    onEquals={performEquals}
                    onClear={clear}
                    onBackspace={backspace}
                    onMemory={handleMemory}
                  />
                ) : (
                  <ScientificKeypad
                    onNumber={inputNumber}
                    onOperator={inputOperator}
                    onFunction={inputFunction}
                    onEquals={performEquals}
                    onClear={clear}
                    onBackspace={backspace}
                    onMemory={handleMemory}
                  />
                )}
              </div>
            </>
          ) : (
            <UnitConverter />
          )}
        </div>

        {/* Step by Step */}
        {mode !== "converter" && steps.length > 0 && <StepByStep steps={steps} />}

        {/* Mobile History */}
        {showHistory && (
          <div className="lg:hidden animate-fade-in">
            <HistoryPanel
              history={history}
              onSelect={(item) => {
                selectHistoryItem(item);
                setShowHistory(false);
              }}
              onDelete={deleteHistoryItem}
              onToggleFavorite={toggleHistoryFavorite}
              onClearAll={clearHistory}
            />
          </div>
        )}
      </div>

      {/* Desktop History Panel */}
      <div className="hidden lg:block w-80">
        <HistoryPanel
          history={history}
          onSelect={selectHistoryItem}
          onDelete={deleteHistoryItem}
          onToggleFavorite={toggleHistoryFavorite}
          onClearAll={clearHistory}
          className="h-[calc(100vh-8rem)] sticky top-4"
        />
      </div>
    </div>
  );
}
