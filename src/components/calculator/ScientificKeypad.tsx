import { CalcButton } from "./CalcButton";
import { Delete, Divide, X, Minus, Plus, Equal, Percent } from "lucide-react";

interface ScientificKeypadProps {
  onNumber: (num: string) => void;
  onOperator: (op: string) => void;
  onFunction: (fn: string) => void;
  onEquals: () => void;
  onClear: () => void;
  onBackspace: () => void;
  onMemory: (action: string) => void;
}

export function ScientificKeypad({
  onNumber,
  onOperator,
  onFunction,
  onEquals,
  onClear,
  onBackspace,
  onMemory,
}: ScientificKeypadProps) {
  return (
    <div className="grid grid-cols-5 gap-2">
      {/* Scientific functions row 1 */}
      <CalcButton variant="function" onClick={() => onFunction("sin")} className="text-sm">
        sin
      </CalcButton>
      <CalcButton variant="function" onClick={() => onFunction("cos")} className="text-sm">
        cos
      </CalcButton>
      <CalcButton variant="function" onClick={() => onFunction("tan")} className="text-sm">
        tan
      </CalcButton>
      <CalcButton variant="function" onClick={() => onFunction("log")} className="text-sm">
        log
      </CalcButton>
      <CalcButton variant="function" onClick={() => onFunction("ln")} className="text-sm">
        ln
      </CalcButton>

      {/* Scientific functions row 2 */}
      <CalcButton variant="function" onClick={() => onFunction("x²")} className="text-sm">
        x²
      </CalcButton>
      <CalcButton variant="function" onClick={() => onFunction("√")} className="text-sm">
        √
      </CalcButton>
      <CalcButton variant="function" onClick={() => onFunction("^")} className="text-sm">
        x^y
      </CalcButton>
      <CalcButton variant="function" onClick={() => onFunction("π")} className="text-sm">
        π
      </CalcButton>
      <CalcButton variant="function" onClick={() => onFunction("e")} className="text-sm">
        e
      </CalcButton>

      {/* Parentheses and Memory */}
      <CalcButton variant="function" onClick={() => onFunction("(")}>
        (
      </CalcButton>
      <CalcButton variant="function" onClick={() => onFunction(")")}>
        )
      </CalcButton>
      <CalcButton variant="memory" onClick={() => onMemory("MC")} className="text-sm">
        MC
      </CalcButton>
      <CalcButton variant="memory" onClick={() => onMemory("MR")} className="text-sm">
        MR
      </CalcButton>
      <CalcButton variant="memory" onClick={() => onMemory("M+")} className="text-sm">
        M+
      </CalcButton>

      {/* Clear row */}
      <CalcButton variant="clear" onClick={onClear}>
        AC
      </CalcButton>
      <CalcButton variant="function" onClick={() => onFunction("±")}>
        ±
      </CalcButton>
      <CalcButton variant="function" onClick={() => onFunction("%")}>
        <Percent className="w-4 h-4" />
      </CalcButton>
      <CalcButton variant="operator" onClick={() => onOperator("÷")}>
        <Divide className="w-4 h-4" />
      </CalcButton>
      <CalcButton onClick={onBackspace}>
        <Delete className="w-4 h-4" />
      </CalcButton>

      {/* Numbers and operators */}
      <CalcButton onClick={() => onNumber("7")}>7</CalcButton>
      <CalcButton onClick={() => onNumber("8")}>8</CalcButton>
      <CalcButton onClick={() => onNumber("9")}>9</CalcButton>
      <CalcButton variant="operator" onClick={() => onOperator("×")}>
        <X className="w-4 h-4" />
      </CalcButton>
      <CalcButton variant="memory" onClick={() => onMemory("M-")} className="text-sm">
        M-
      </CalcButton>

      <CalcButton onClick={() => onNumber("4")}>4</CalcButton>
      <CalcButton onClick={() => onNumber("5")}>5</CalcButton>
      <CalcButton onClick={() => onNumber("6")}>6</CalcButton>
      <CalcButton variant="operator" onClick={() => onOperator("-")}>
        <Minus className="w-4 h-4" />
      </CalcButton>
      <CalcButton variant="function" onClick={() => onFunction("!")} className="text-sm">
        n!
      </CalcButton>

      <CalcButton onClick={() => onNumber("1")}>1</CalcButton>
      <CalcButton onClick={() => onNumber("2")}>2</CalcButton>
      <CalcButton onClick={() => onNumber("3")}>3</CalcButton>
      <CalcButton variant="operator" onClick={() => onOperator("+")}>
        <Plus className="w-4 h-4" />
      </CalcButton>
      <CalcButton variant="function" onClick={() => onFunction("1/x")} className="text-sm">
        1/x
      </CalcButton>

      <CalcButton onClick={() => onNumber("0")} wide>
        0
      </CalcButton>
      <CalcButton onClick={() => onNumber(".")}>.</CalcButton>
      <CalcButton variant="equals" onClick={onEquals}>
        <Equal className="w-5 h-5" />
      </CalcButton>
      <CalcButton variant="function" onClick={() => onFunction("EXP")} className="text-sm">
        EXP
      </CalcButton>
    </div>
  );
}
