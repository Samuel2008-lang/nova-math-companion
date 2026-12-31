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

export function ScientificKeypad({ onNumber, onOperator, onFunction, onEquals, onClear, onBackspace, onMemory, angleUnit, onAngleUnitChange }: ScientificKeypadProps) {
  return (
    <div data-ndd-keypad="scientific" className="space-y-3">
      <div className="glass-panel p-2">
        <div className="mb-2 flex items-center justify-between px-1">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Trigonometry & Logs</p>
          <div className="flex items-center gap-1" role="group" aria-label="Angle unit">
            <button type="button" data-ndd-angle="deg" onClick={() => onAngleUnitChange("deg")} aria-pressed={angleUnit === "deg"} className={`rounded px-2 py-1 text-[10px] font-semibold ${angleUnit === "deg" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>DEG</button>
            <button type="button" data-ndd-angle="rad" onClick={() => onAngleUnitChange("rad")} aria-pressed={angleUnit === "rad"} className={`rounded px-2 py-1 text-[10px] font-semibold ${angleUnit === "rad" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>RAD</button>
          </div>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          <CalcButton data-ndd-key="sin" variant="function" onClick={() => onFunction("sin")} className="text-xs py-2">sin</CalcButton>
          <CalcButton data-ndd-key="cos" variant="function" onClick={() => onFunction("cos")} className="text-xs py-2">cos</CalcButton>
          <CalcButton data-ndd-key="tan" variant="function" onClick={() => onFunction("tan")} className="text-xs py-2">tan</CalcButton>
          <CalcButton data-ndd-key="log" variant="function" onClick={() => onFunction("log")} className="text-xs py-2">log</CalcButton>
          <CalcButton data-ndd-key="ln" variant="function" onClick={() => onFunction("ln")} className="text-xs py-2">ln</CalcButton>
        </div>
      </div>
      <div className="glass-panel p-2">
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2 px-1">Powers & Roots</p>
        <div className="grid grid-cols-5 gap-1.5">
          <CalcButton data-ndd-key="x²" variant="function" onClick={() => onFunction("x²")} className="text-xs py-2">x²</CalcButton>
          <CalcButton data-ndd-key="^" variant="function" onClick={() => onFunction("^")} className="text-xs py-2">xʸ</CalcButton>
          <CalcButton data-ndd-key="√x" variant="function" onClick={() => onFunction("√")} className="text-xs py-2">√x</CalcButton>
          <CalcButton data-ndd-key="n!" variant="function" onClick={() => onFunction("!")} className="text-xs py-2">n!</CalcButton>
          <CalcButton data-ndd-key="1/x" variant="function" onClick={() => onFunction("1/x")} className="text-xs py-2">1/x</CalcButton>
          <CalcButton data-ndd-key="eˣ" variant="function" onClick={() => onFunction("EXP")} className="text-xs py-2">eˣ</CalcButton>
          <CalcButton data-ndd-key="π" variant="function" onClick={() => onFunction("π")} className="text-xs py-2">π</CalcButton>
          <CalcButton data-ndd-key="e" variant="function" onClick={() => onFunction("e")} className="text-xs py-2">e</CalcButton>
          <CalcButton data-ndd-key="(" variant="function" onClick={() => onFunction("(")} className="text-xs py-2">(</CalcButton>
          <CalcButton data-ndd-key=")" variant="function" onClick={() => onFunction(")")} className="text-xs py-2">)</CalcButton>
        </div>
      </div>
      <div className="glass-panel p-2">
        <div className="mb-2 flex items-center justify-between px-1">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Memory</p>
          <span className="text-[10px] text-muted-foreground">Store · Recall · Add · Subtract</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1.5 rounded-lg bg-secondary/40 p-2">
            <p className="px-1 text-[9px] uppercase tracking-wide text-muted-foreground">Storage</p>
            <div className="grid grid-cols-2 gap-1.5">
              <CalcButton data-ndd-key="STO" variant="memory" onClick={() => onMemory("STO")} className="text-xs py-2">STO</CalcButton>
              <CalcButton data-ndd-key="RCL" variant="memory" onClick={() => onMemory("RCL")} className="text-xs py-2">RCL</CalcButton>
            </div>
          </div>
          <div className="space-y-1.5 rounded-lg bg-secondary/40 p-2">
            <p className="px-1 text-[9px] uppercase tracking-wide text-muted-foreground">Memory operations</p>
            <div className="grid grid-cols-4 gap-1.5">
              <CalcButton data-ndd-key="MC" variant="memory" onClick={() => onMemory("MC")} className="text-xs py-2 px-0">MC</CalcButton>
              <CalcButton data-ndd-key="MR" variant="memory" onClick={() => onMemory("MR")} className="text-xs py-2 px-0">MR</CalcButton>
              <CalcButton data-ndd-key="M+" variant="memory" onClick={() => onMemory("M+")} className="text-xs py-2 px-0">M+</CalcButton>
              <CalcButton data-ndd-key="M-" variant="memory" onClick={() => onMemory("M-")} className="text-xs py-2 px-0">M−</CalcButton>
            </div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-4 gap-2">
        <CalcButton data-ndd-key="AC" variant="clear" onClick={onClear}>AC</CalcButton>
        <CalcButton data-ndd-key="±" variant="function" onClick={() => onFunction("±")}>±</CalcButton>
        <CalcButton data-ndd-key="%" variant="function" onClick={() => onFunction("%")}><Percent className="w-4 h-4" /></CalcButton>
        <CalcButton data-ndd-key="÷" variant="operator" onClick={() => onOperator("÷")}><Divide className="w-4 h-4" /></CalcButton>
        <CalcButton data-ndd-key="7" onClick={() => onNumber("7")}>7</CalcButton>
        <CalcButton data-ndd-key="8" onClick={() => onNumber("8")}>8</CalcButton>
        <CalcButton data-ndd-key="9" onClick={() => onNumber("9")}>9</CalcButton>
        <CalcButton data-ndd-key="×" variant="operator" onClick={() => onOperator("×")}><X className="w-4 h-4" /></CalcButton>
        <CalcButton data-ndd-key="4" onClick={() => onNumber("4")}>4</CalcButton>
        <CalcButton data-ndd-key="5" onClick={() => onNumber("5")}>5</CalcButton>
        <CalcButton data-ndd-key="6" onClick={() => onNumber("6")}>6</CalcButton>
        <CalcButton data-ndd-key="-" variant="operator" onClick={() => onOperator("-")}><Minus className="w-4 h-4" /></CalcButton>
        <CalcButton data-ndd-key="1" onClick={() => onNumber("1")}>1</CalcButton>
        <CalcButton data-ndd-key="2" onClick={() => onNumber("2")}>2</CalcButton>
        <CalcButton data-ndd-key="3" onClick={() => onNumber("3")}>3</CalcButton>
        <CalcButton data-ndd-key="+" variant="operator" onClick={() => onOperator("+")}><Plus className="w-4 h-4" /></CalcButton>
        <CalcButton data-ndd-key="backspace" onClick={onBackspace}><Delete className="w-4 h-4" /></CalcButton>
        <CalcButton data-ndd-key="0" onClick={() => onNumber("0")}>0</CalcButton>
        <CalcButton data-ndd-key="." onClick={() => onNumber(".")}>.</CalcButton>
        <CalcButton data-ndd-key="=" variant="equals" onClick={onEquals}><Equal className="w-5 h-5" /></CalcButton>
      </div>
    </div>
  );
}
