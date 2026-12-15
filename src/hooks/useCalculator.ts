import { useState, useCallback, useEffect } from "react";
import { HistoryItem } from "@/components/calculator/HistoryPanel";
import { solve } from "@/engine";
import { recordDiagnosticEvent, recordEngineCalculation } from "@/diagnostics/ndd";

interface Step {
  description: string;
  result: string;
}

interface CalculatorState {
  display: string;
  expression: string;
  memory: number;
  history: HistoryItem[];
  steps: Step[];
  waitingForOperand: boolean;
  pendingOperator: string | null;
  pendingValue: number | null;
}

const MAX_HISTORY = 100;

export function useCalculator() {
  const [angleUnit, setAngleUnitState] = useState<"deg" | "rad">(() => {
    try { return localStorage.getItem("novacalc-angle-unit") === "rad" ? "rad" : "deg"; }
    catch { return "deg"; }
  });
  const setAngleUnit = useCallback((unit: "deg" | "rad") => {
    setAngleUnitState(unit);
    try { localStorage.setItem("novacalc-angle-unit", unit); } catch { /* preference remains active for this session */ }
  }, []);
  const [state, setState] = useState<CalculatorState>(() => {
    // Load history from localStorage
    let history: HistoryItem[] = [];
    try {
      const savedHistory = localStorage.getItem("novacalc-history");
      if (savedHistory) {
        const parsed = JSON.parse(savedHistory);
        if (Array.isArray(parsed)) {
          history = parsed.slice(0, MAX_HISTORY);
        }
      }
    } catch {
      history = [];
    }
    
    // Load memory
    let memory = 0;
    try {
      const savedMemory = localStorage.getItem("novacalc-memory");
      if (savedMemory) {
        memory = parseFloat(savedMemory) || 0;
      }
    } catch {
      memory = 0;
    }
    
    return {
      display: "0",
      expression: "",
      memory,
      history,
      steps: [],
      waitingForOperand: false,
      pendingOperator: null,
      pendingValue: null,
    };
  });

  useEffect(() => {
    recordDiagnosticEvent("calculator-session-started", { workspace: "mathematics" });
  }, []);

  // Save history to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem("novacalc-history", JSON.stringify(state.history.slice(0, MAX_HISTORY)));
    } catch (err) {
      console.error("Failed to save history:", err);
    }
  }, [state.history]);

  const saveMemory = (memory: number) => {
    localStorage.setItem("novacalc-memory", String(memory));
  };

  // All keypad maths goes through the offline engine (verified result + steps).
  const calculate = useCallback((left: number, operator: string, right: number): { result: number; steps: Step[] } => {
    const expr = `(${left})${operator}(${right})`;
    const startedAt = Date.now();
    const r = solve(expr, { angleUnit });
    recordEngineCalculation("basic-keypad", expr, r, { angleUnit, processingMs: Date.now() - startedAt });
    if (!r.ok || !r.values.length || !Number.isFinite(r.values[0])) {
      return { result: NaN, steps: [{ description: r.error || "Cannot calculate", result: "Error" }] };
    }
    const steps: Step[] = r.steps.map((s) => ({ description: s.description, result: s.expression }));
    if (r.verification.checked) steps.push({ description: "Check", result: r.verification.detail });
    return { result: r.values[0], steps };
  }, [angleUnit]);

  const inputNumber = useCallback((num: string) => {
    setState((prev) => {
      if (prev.waitingForOperand) {
        return {
          ...prev,
          display: num,
          waitingForOperand: false,
        };
      }

      if (num === "." && prev.display.includes(".")) {
        return prev;
      }

      const newDisplay = prev.display === "0" && num !== "." ? num : prev.display + num;

      return {
        ...prev,
        display: newDisplay,
      };
    });
  }, []);

  const inputOperator = useCallback((operator: string) => {
    setState((prev) => {
      const inputValue = parseFloat(prev.display);

      if (prev.pendingValue === null) {
        return {
          ...prev,
          pendingOperator: operator,
          pendingValue: inputValue,
          expression: `${inputValue} ${operator}`,
          waitingForOperand: true,
        };
      }

      if (prev.pendingOperator && !prev.waitingForOperand) {
        const { result, steps } = calculate(prev.pendingValue, prev.pendingOperator, inputValue);
        if (!Number.isFinite(result)) {
          return {
            ...prev,
            display: "Error",
            pendingOperator: null,
            pendingValue: null,
            expression: `${prev.pendingValue} ${prev.pendingOperator} ${inputValue} =`,
            steps,
            waitingForOperand: true,
          };
        }

        return {
          ...prev,
          display: String(result),
          pendingOperator: operator,
          pendingValue: result,
          expression: `${result} ${operator}`,
          steps,
          waitingForOperand: true,
        };
      }

      return {
        ...prev,
        pendingOperator: operator,
        expression: `${prev.pendingValue} ${operator}`,
        waitingForOperand: true,
      };
    });
  }, [calculate]);

  const inputFunction = useCallback((fn: string) => {
    setState((prev) => {
      const currentValue = Number(prev.display);
      const expressions: Record<string, string> = {
        "±": `-(${currentValue})`, "%": `${currentValue}%`,
        sin: `sin(${currentValue})`, cos: `cos(${currentValue})`, tan: `tan(${currentValue})`,
        log: `log(${currentValue})`, ln: `ln(${currentValue})`,
        "x²": `(${currentValue})^2`, "√": `sqrt(${currentValue})`,
        "!": `${currentValue}!`, "1/x": `1/(${currentValue})`, EXP: `e^(${currentValue})`,
      };
      if (fn === "π" || fn === "e") {
        const constantExpression = fn === "π" ? "pi" : "e";
        const startedAt = Date.now();
        const result = solve(constantExpression, { angleUnit });
        recordEngineCalculation("scientific-keypad", constantExpression, result, { angleUnit, processingMs: Date.now() - startedAt });
        if (!result.ok || !result.values.length) return { ...prev, steps: [{ description: "Calculation error", result: result.error || "Unable to calculate" }] };
        return { ...prev, display: String(result.values[0]), steps: [{ description: "Insert constant", result: result.result }], waitingForOperand: true };
      }
      if (fn === "^") return { ...prev, pendingOperator: "^", pendingValue: currentValue, expression: `${currentValue}^`, waitingForOperand: true };
      if (fn === "(" || fn === ")") return prev;
      const expression = expressions[fn];
      if (!expression) return prev;
      const startedAt = Date.now();
      const result = solve(expression, { angleUnit });
      recordEngineCalculation("scientific-keypad", expression, result, { angleUnit, processingMs: Date.now() - startedAt });
      if (!result.ok || !result.values.length || !Number.isFinite(result.values[0])) {
        return { ...prev, steps: [{ description: "Calculation error", result: result.error || "Unable to calculate" }] };
      }
      return { ...prev, display: String(result.values[0]), steps: result.steps.map(step => ({ description: step.description, result: step.expression })), waitingForOperand: true };
    });
  }, [angleUnit]);

  const performEquals = useCallback(() => {
    setState((prev) => {
      if (prev.pendingOperator === null || prev.pendingValue === null) {
        return prev;
      }

      const inputValue = parseFloat(prev.display);
      const { result, steps } = calculate(prev.pendingValue, prev.pendingOperator, inputValue);

      const fullExpression = `${prev.pendingValue} ${prev.pendingOperator} ${inputValue}`;
      const resultStr = Number.isFinite(result) ? String(result) : "Error";

      const historyItem: HistoryItem = {
        id: Date.now().toString(),
        expression: fullExpression,
        result: resultStr,
        timestamp: new Date(),
        isFavorite: false,
      };

      // Add to history (prepend) and keep max limit
      const newHistory = [historyItem, ...prev.history].slice(0, MAX_HISTORY);

      return {
        ...prev,
        display: resultStr,
        expression: `${fullExpression} =`,
        pendingOperator: null,
        pendingValue: null,
        history: newHistory,
        steps,
        waitingForOperand: true,
      };
    });
  }, [calculate]);

  const solveExpression = useCallback((rawExpression: string) => {
    const expressionText = rawExpression.trim();
    if (!expressionText) return;
    const startedAt = Date.now();
    const result = solve(expressionText, { angleUnit });
    recordEngineCalculation("expression-entry", expressionText, result, { angleUnit, processingMs: Date.now() - startedAt });
    const resultText = result.ok ? result.result : "Error";
    const nextSteps: Step[] = result.ok
      ? result.steps.map((step) => ({ description: step.description, result: step.expression }))
      : [{ description: "Calculation error", result: result.error || "Invalid expression" }];
    if (result.ok && result.verification.checked) nextSteps.push({ description: "Check", result: result.verification.detail });
    const historyItem: HistoryItem = {
      id: Date.now().toString(),
      expression: expressionText,
      result: resultText,
      timestamp: new Date(),
      isFavorite: false,
    };
    setState((prev) => ({
      ...prev,
      display: resultText,
      expression: expressionText + " =",
      pendingOperator: null,
      pendingValue: null,
      history: [historyItem, ...prev.history].slice(0, MAX_HISTORY),
      steps: nextSteps,
      waitingForOperand: true,
    }));
    recordDiagnosticEvent("expression-entry-submitted", { length: expressionText.length, success: result.ok, problemType: result.problemType });
  }, [angleUnit]);

  const clear = useCallback(() => {
    setState((prev) => ({
      ...prev,
      display: "0",
      expression: "",
      pendingOperator: null,
      pendingValue: null,
      steps: [],
      waitingForOperand: false,
    }));
  }, []);

  const backspace = useCallback(() => {
    setState((prev) => {
      if (prev.waitingForOperand) return prev;

      const newDisplay = prev.display.length > 1 ? prev.display.slice(0, -1) : "0";
      return {
        ...prev,
        display: newDisplay,
      };
    });
  }, []);

  const handleMemory = useCallback((action: string) => {
    setState((prev) => {
      const currentValue = parseFloat(prev.display);
      let newMemory = prev.memory;

      switch (action) {
        case "MC":
          newMemory = 0;
          break;
        case "MR":
        case "RCL":
          return { ...prev, display: String(prev.memory), waitingForOperand: true };
        case "STO":
          newMemory = currentValue;
          break;
        case "M+":
          newMemory = prev.memory + currentValue;
          break;
        case "M-":
          newMemory = prev.memory - currentValue;
          break;
        default:
          return prev;
      }

      saveMemory(newMemory);
      return { ...prev, memory: newMemory };
    });
  }, []);

  const selectHistoryItem = useCallback((item: HistoryItem) => {
    setState((prev) => ({
      ...prev,
      display: item.result,
      expression: item.expression,
      waitingForOperand: true,
    }));
  }, []);

  const deleteHistoryItem = useCallback((id: string) => {
    setState((prev) => {
      const newHistory = prev.history.filter((h) => h.id !== id);
      return {
        ...prev,
        history: newHistory,
      };
    });
  }, []);

  const toggleHistoryFavorite = useCallback((id: string) => {
    setState((prev) => {
      const newHistory = prev.history.map((h) =>
        h.id === id ? { ...h, isFavorite: !h.isFavorite } : h
      );
      return {
        ...prev,
        history: newHistory,
      };
    });
  }, []);

  const clearHistory = useCallback(() => {
    setState((prev) => ({
      ...prev,
      history: [],
    }));
    localStorage.removeItem("novacalc-history");
  }, []);

  // Set display value directly (for voice input)
  const setDisplayValue = useCallback((value: string, expr: string = "") => {
    setState((prev) => ({
      ...prev,
      display: value,
      expression: expr,
      waitingForOperand: true,
    }));
  }, []);

  return {
    display: state.display,
    expression: state.expression,
    memory: state.memory,
    history: state.history,
    steps: state.steps,
    angleUnit,
    setAngleUnit,
    inputNumber,
    inputOperator,
    inputFunction,
    solveExpression,
    performEquals,
    clear,
    backspace,
    handleMemory,
    selectHistoryItem,
    deleteHistoryItem,
    toggleHistoryFavorite,
    clearHistory,
    setDisplayValue,
  };
}
