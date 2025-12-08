import { CalcButton } from "./CalcButton";
import { Delete, Divide, X, Minus, Plus, Equal, Percent } from "lucide-react";

interface BasicKeypadProps {
  onNumber: (num: string) => void;
  onOperator: (op: string) => void;
  onFunction: (fn: string) => void;
  onEquals: () => void;
  onClear: () => void;
  onBackspace: () => void;
  onMemory: (action: string) => void;
}

export function BasicKeypad({
  onNumber,
  onOperator,
  onFunction,
  onEquals,
  onClear,
  onBackspace,
  onMemory,
}: BasicKeypadProps) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {/* Memory row */}
      <CalcButton variant="memory" onClick={() => onMemory("MC")}>
        MC
      </CalcButton>
      <CalcButton variant="memory" onClick={() => onMemory("MR")}>
        MR
      </CalcButton>
      <CalcButton variant="memory" onClick={() => onMemory("M+")}>
        M+
      </CalcButton>
      <CalcButton variant="memory" onClick={() => onMemory("M-")}>
        M-
      </CalcButton>

      {/* Clear row */}
      <CalcButton variant="clear" onClick={onClear}>
        AC
      </CalcButton>
      <CalcButton variant="function" onClick={() => onFunction("±")}>
        ±
      </CalcButton>
      <CalcButton variant="function" onClick={() => onFunction("%")}>
        <Percent className="w-5 h-5" />
      </CalcButton>
      <CalcButton variant="operator" onClick={() => onOperator("÷")}>
        <Divide className="w-5 h-5" />
      </CalcButton>

      {/* Numbers and operators */}
      <CalcButton onClick={() => onNumber("7")}>7</CalcButton>
      <CalcButton onClick={() => onNumber("8")}>8</CalcButton>
      <CalcButton onClick={() => onNumber("9")}>9</CalcButton>
      <CalcButton variant="operator" onClick={() => onOperator("×")}>
        <X className="w-5 h-5" />
      </CalcButton>

      <CalcButton onClick={() => onNumber("4")}>4</CalcButton>
      <CalcButton onClick={() => onNumber("5")}>5</CalcButton>
      <CalcButton onClick={() => onNumber("6")}>6</CalcButton>
      <CalcButton variant="operator" onClick={() => onOperator("-")}>
        <Minus className="w-5 h-5" />
      </CalcButton>

      <CalcButton onClick={() => onNumber("1")}>1</CalcButton>
      <CalcButton onClick={() => onNumber("2")}>2</CalcButton>
      <CalcButton onClick={() => onNumber("3")}>3</CalcButton>
      <CalcButton variant="operator" onClick={() => onOperator("+")}>
        <Plus className="w-5 h-5" />
      </CalcButton>

      <CalcButton wide onClick={() => onNumber("0")}>
        0
      </CalcButton>
      <CalcButton onClick={() => onNumber(".")}>.</CalcButton>
      <CalcButton variant="equals" onClick={onEquals}>
        <Equal className="w-5 h-5" />
      </CalcButton>

      {/* Backspace - floating */}
      <button
        onClick={onBackspace}
        className="absolute -right-12 top-1/2 -translate-y-1/2 p-3 rounded-xl bg-secondary/50 hover:bg-secondary text-muted-foreground hover:text-foreground transition-all hidden lg:flex"
      >
        <Delete className="w-5 h-5" />
      </button>
    </div>
  );
}
