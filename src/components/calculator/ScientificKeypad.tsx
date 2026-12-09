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
  angleUnit: "deg" | "rad";
  onAngleUnitChange: (unit: "deg" | "rad") => void;
}

export function ScientificKeypad({
  onNumber,
  onOperator,
  onFunction,
  onEquals,
  onClear,
  onBackspace,
  onMemory,
  angleUnit,
  onAngleUnitChange,
}: ScientificKeypadProps) {
  return (
    <div className="space-y-3">
      {/* Trigonometric & Logarithmic Section */}
      <div className="glass-panel p-2">
        <div className="mb-2 flex items-center justify-between px-1">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Trigonometry & Logs</p>
          <div className="flex items-center gap-1" role="group" aria-label="Angle unit">
            <button type="button" onClick={() => onAngleUnitChange("deg")} aria-pressed={angleUnit === "deg"} className={`rounded px-2 py-1 text-[10px] font-semibold ${angleUnit === "deg" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>DEG</button>
            <button type="button" onClick={() => onAngleUnitChange("rad")} aria-pressed={angleUnit === "rad"} className={`rounded px-2 py-1 text-[10px] font-semibold ${angleUnit === "rad" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>RAD</button>
          </div>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          <CalcButton variant="function" onClick={() => onFunction("sin")} className="text-xs py-2">
            sin
          </CalcButton>
          <CalcButton variant="function" onClick={() => onFunction("cos")} className="text-xs py-2">
            cos
          </CalcButton>
          <CalcButton variant="function" onClick={() => onFunction("tan")} className="text-xs py-2">
            tan
          </CalcButton>
          <CalcButton variant="function" onClick={() => onFunction("log")} className="text-xs py-2">
            log
          </CalcButton>
          <CalcButton variant="function" onClick={() => onFunction("ln")} className="text-xs py-2">
            ln
          </CalcButton>
        </div>
      </div>

      {/* Powers & Roots Section */}
      <div className="glass-panel p-2">
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2 px-1">Powers & Roots</p>
        <div className="grid grid-cols-5 gap-1.5">
          <CalcButton variant="function" onClick={() => onFunction("x²")} className="text-xs py-2">
            x²
          </CalcButton>
          <CalcButton variant="function" onClick={() => onFunction("^")} className="text-xs py-2">
            xʸ
          </CalcButton>
          <CalcButton variant="function" onClick={() => onFunction("√")} className="text-xs py-2">
            √x
          </CalcButton>
          <CalcButton variant="function" onClick={() => onFunction("!")} className="text-xs py-2">
            n!
          </CalcButton>
          <CalcButton variant="function" onClick={() => onFunction("1/x")} className="text-xs py-2">
            1/x
          </CalcButton>
          <CalcButton variant="function" onClick={() => onFunction("EXP")} className="text-xs py-2">
            eˣ
          </CalcButton>
          <CalcButton variant="function" onClick={() => onFunction("π")} className="text-xs py-2">
            π
          </CalcButton>
          <CalcButton variant="function" onClick={() => onFunction("e")} className="text-xs py-2">
            e
          </CalcButton>
          <CalcButton variant="function" onClick={() => onFunction("(")} className="text-xs py-2">
            (
          </CalcButton>
          <CalcButton variant="function" onClick={() => onFunction(")")} className="text-xs py-2">
            )
          </CalcButton>
        </div>
      </div>

      {/* Memory Section */}
      <div className="glass-panel p-2">
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2 px-1">Memory</p>
        <div className="grid grid-cols-4 gap-1.5">
          <CalcButton variant="memory" onClick={() => onMemory("MC")} className="text-xs py-2">
            MC
          </CalcButton>
          <CalcButton variant="memory" onClick={() => onMemory("MR")} className="text-xs py-2">
            MR
          </CalcButton>
          <CalcButton variant="memory" onClick={() => onMemory("M+")} className="text-xs py-2">
            M+
          </CalcButton>
          <CalcButton variant="memory" onClick={() => onMemory("M-")} className="text-xs py-2">
            M-
          </CalcButton>
        </div>
      </div>

      {/* Main Keypad */}
      <div className="grid grid-cols-4 gap-2">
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

        <CalcButton onClick={() => onNumber("7")}>7</CalcButton>
        <CalcButton onClick={() => onNumber("8")}>8</CalcButton>
        <CalcButton onClick={() => onNumber("9")}>9</CalcButton>
        <CalcButton variant="operator" onClick={() => onOperator("×")}>
          <X className="w-4 h-4" />
        </CalcButton>

        <CalcButton onClick={() => onNumber("4")}>4</CalcButton>
        <CalcButton onClick={() => onNumber("5")}>5</CalcButton>
        <CalcButton onClick={() => onNumber("6")}>6</CalcButton>
        <CalcButton variant="operator" onClick={() => onOperator("-")}>
          <Minus className="w-4 h-4" />
        </CalcButton>

        <CalcButton onClick={() => onNumber("1")}>1</CalcButton>
        <CalcButton onClick={() => onNumber("2")}>2</CalcButton>
        <CalcButton onClick={() => onNumber("3")}>3</CalcButton>
        <CalcButton variant="operator" onClick={() => onOperator("+")}>
          <Plus className="w-4 h-4" />
        </CalcButton>

        <CalcButton onClick={onBackspace}>
          <Delete className="w-4 h-4" />
        </CalcButton>
        <CalcButton onClick={() => onNumber("0")}>0</CalcButton>
        <CalcButton onClick={() => onNumber(".")}>.</CalcButton>
        <CalcButton variant="equals" onClick={onEquals}>
          <Equal className="w-5 h-5" />
        </CalcButton>
      </div>
    </div>
  );
}
