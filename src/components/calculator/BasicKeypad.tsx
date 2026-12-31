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

export function BasicKeypad({ onNumber, onOperator, onFunction, onEquals, onClear, onBackspace, onMemory }: BasicKeypadProps) {
  return (
    <div data-ndd-keypad="basic" className="grid grid-cols-4 gap-1.5 sm:gap-2">
      <CalcButton data-ndd-key="MC" variant="memory" onClick={() => onMemory("MC")}>MC</CalcButton>
      <CalcButton data-ndd-key="MR" variant="memory" onClick={() => onMemory("MR")}>MR</CalcButton>
      <CalcButton data-ndd-key="M+" variant="memory" onClick={() => onMemory("M+")}>M+</CalcButton>
      <CalcButton data-ndd-key="M-" variant="memory" onClick={() => onMemory("M-")}>M-</CalcButton>
      <CalcButton data-ndd-key="AC" variant="clear" onClick={onClear}>AC</CalcButton>
      <CalcButton data-ndd-key="±" variant="function" onClick={() => onFunction("±")}>±</CalcButton>
      <CalcButton data-ndd-key="%" variant="function" onClick={() => onFunction("%")}><Percent className="w-4 h-4 sm:w-5 sm:h-5" /></CalcButton>
      <CalcButton data-ndd-key="÷" variant="operator" onClick={() => onOperator("÷")}><Divide className="w-4 h-4 sm:w-5 sm:h-5" /></CalcButton>
      <CalcButton data-ndd-key="7" onClick={() => onNumber("7")}>7</CalcButton>
      <CalcButton data-ndd-key="8" onClick={() => onNumber("8")}>8</CalcButton>
      <CalcButton data-ndd-key="9" onClick={() => onNumber("9")}>9</CalcButton>
      <CalcButton data-ndd-key="×" variant="operator" onClick={() => onOperator("×")}><X className="w-4 h-4 sm:w-5 sm:h-5" /></CalcButton>
      <CalcButton data-ndd-key="4" onClick={() => onNumber("4")}>4</CalcButton>
      <CalcButton data-ndd-key="5" onClick={() => onNumber("5")}>5</CalcButton>
      <CalcButton data-ndd-key="6" onClick={() => onNumber("6")}>6</CalcButton>
      <CalcButton data-ndd-key="-" variant="operator" onClick={() => onOperator("-")}><Minus className="w-4 h-4 sm:w-5 sm:h-5" /></CalcButton>
      <CalcButton data-ndd-key="1" onClick={() => onNumber("1")}>1</CalcButton>
      <CalcButton data-ndd-key="2" onClick={() => onNumber("2")}>2</CalcButton>
      <CalcButton data-ndd-key="3" onClick={() => onNumber("3")}>3</CalcButton>
      <CalcButton data-ndd-key="+" variant="operator" onClick={() => onOperator("+")}><Plus className="w-4 h-4 sm:w-5 sm:h-5" /></CalcButton>
      <CalcButton data-ndd-key="backspace" variant="function" onClick={onBackspace}><Delete className="w-4 h-4 sm:w-5 sm:h-5" /></CalcButton>
      <CalcButton data-ndd-key="0" onClick={() => onNumber("0")}>0</CalcButton>
      <CalcButton data-ndd-key="." onClick={() => onNumber(".")}>.</CalcButton>
      <CalcButton data-ndd-key="=" variant="equals" onClick={onEquals}><Equal className="w-4 h-4 sm:w-5 sm:h-5" /></CalcButton>
    </div>
  );
}
