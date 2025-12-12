import { useState, useCallback, useEffect } from "react";
import { HistoryItem } from "@/components/calculator/HistoryPanel";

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

const factorial = (n: number): number => {
  if (n < 0) return NaN;
  if (n === 0 || n === 1) return 1;
  let result = 1;
  for (let i = 2; i <= n; i++) {
    result *= i;
  }
  return result;
};

export function useCalculator() {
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

  const calculate = useCallback((left: number, operator: string, right: number): { result: number; steps: Step[] } => {
    const steps: Step[] = [];
    let result: number;

    switch (operator) {
      case "+":
        result = left + right;
        steps.push({ description: `Add ${right} to ${left}`, result: `${left} + ${right} = ${result}` });
        break;
      case "-":
        result = left - right;
        steps.push({ description: `Subtract ${right} from ${left}`, result: `${left} - ${right} = ${result}` });
        break;
      case "×":
        result = left * right;
        steps.push({ description: `Multiply ${left} by ${right}`, result: `${left} × ${right} = ${result}` });
        break;
      case "÷":
        if (right === 0) {
          result = NaN;
          steps.push({ description: "Cannot divide by zero", result: "Error" });
        } else {
          result = left / right;
          steps.push({ description: `Divide ${left} by ${right}`, result: `${left} ÷ ${right} = ${result}` });
        }
        break;
      case "^":
        result = Math.pow(left, right);
        steps.push({ description: `Raise ${left} to the power of ${right}`, result: `${left}^${right} = ${result}` });
        break;
      default:
        result = right;
    }

    return { result, steps };
  }, []);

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
      const currentValue = parseFloat(prev.display);
      let result: number;
      let description: string;
      let resultStr: string;

      switch (fn) {
        case "±":
          result = -currentValue;
          description = "Negate the value";
          resultStr = `-(${currentValue}) = ${result}`;
          break;
        case "%":
          result = currentValue / 100;
          description = "Convert to percentage";
          resultStr = `${currentValue}% = ${result}`;
          break;
        case "sin":
          result = Math.sin(currentValue * Math.PI / 180);
          description = `Calculate sine of ${currentValue}°`;
          resultStr = `sin(${currentValue}°) = ${result}`;
          break;
        case "cos":
          result = Math.cos(currentValue * Math.PI / 180);
          description = `Calculate cosine of ${currentValue}°`;
          resultStr = `cos(${currentValue}°) = ${result}`;
          break;
        case "tan":
          result = Math.tan(currentValue * Math.PI / 180);
          description = `Calculate tangent of ${currentValue}°`;
          resultStr = `tan(${currentValue}°) = ${result}`;
          break;
        case "log":
          result = Math.log10(currentValue);
          description = `Calculate base-10 logarithm of ${currentValue}`;
          resultStr = `log(${currentValue}) = ${result}`;
          break;
        case "ln":
          result = Math.log(currentValue);
          description = `Calculate natural logarithm of ${currentValue}`;
          resultStr = `ln(${currentValue}) = ${result}`;
          break;
        case "x²":
          result = currentValue * currentValue;
          description = `Square ${currentValue}`;
          resultStr = `${currentValue}² = ${result}`;
          break;
        case "√":
          result = Math.sqrt(currentValue);
          description = `Calculate square root of ${currentValue}`;
          resultStr = `√${currentValue} = ${result}`;
          break;
        case "π":
          result = Math.PI;
          description = "Insert π (pi)";
          resultStr = `π = ${result}`;
          break;
        case "e":
          result = Math.E;
          description = "Insert e (Euler's number)";
          resultStr = `e = ${result}`;
          break;
        case "!":
          result = factorial(Math.floor(currentValue));
          description = `Calculate ${Math.floor(currentValue)} factorial`;
          resultStr = `${Math.floor(currentValue)}! = ${result}`;
          break;
        case "1/x":
          result = 1 / currentValue;
          description = `Calculate reciprocal of ${currentValue}`;
          resultStr = `1/${currentValue} = ${result}`;
          break;
        case "EXP":
          result = Math.exp(currentValue);
          description = `Calculate e raised to power ${currentValue}`;
          resultStr = `e^${currentValue} = ${result}`;
          break;
        case "^":
          return {
            ...prev,
            pendingOperator: "^",
            pendingValue: currentValue,
            expression: `${currentValue}^`,
            waitingForOperand: true,
          };
        case "(":
        case ")":
          return prev;
        default:
          return prev;
      }

      const steps: Step[] = [{ description, result: resultStr }];

      return {
        ...prev,
        display: String(result),
        steps,
        waitingForOperand: true,
      };
    });
  }, []);

  const performEquals = useCallback(() => {
    setState((prev) => {
      if (prev.pendingOperator === null || prev.pendingValue === null) {
        return prev;
      }

      const inputValue = parseFloat(prev.display);
      const { result, steps } = calculate(prev.pendingValue, prev.pendingOperator, inputValue);

      const fullExpression = `${prev.pendingValue} ${prev.pendingOperator} ${inputValue}`;
      const resultStr = String(result);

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
          return { ...prev, display: String(prev.memory), waitingForOperand: true };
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
    setDisplayValue,
  };
}
