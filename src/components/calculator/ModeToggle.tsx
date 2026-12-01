import { cn } from "@/lib/utils";
import { 
  Calculator, 
  FlaskConical, 
  ArrowLeftRight, 
  LineChart, 
  Variable, 
  Coins, 
  Sparkles 
} from "lucide-react";

export type CalculatorMode = 
  | "basic" 
  | "scientific" 
  | "converter" 
  | "graphing" 
  | "algebra" 
  | "currency" 
  | "challenge"
  | "assistant"
  | "packs"
  | "history";

interface ModeToggleProps {
  mode: CalculatorMode;
  onModeChange: (mode: CalculatorMode) => void;
  className?: string;
}

const modes: { value: CalculatorMode; icon: typeof Calculator; label: string }[] = [
  { value: "basic", icon: Calculator, label: "Basic" },
  { value: "scientific", icon: FlaskConical, label: "Scientific" },
  { value: "graphing", icon: LineChart, label: "Graph" },
  { value: "algebra", icon: Variable, label: "Algebra" },
  { value: "converter", icon: ArrowLeftRight, label: "Units" },
  { value: "currency", icon: Coins, label: "Currency" },
  { value: "challenge", icon: Sparkles, label: "Challenge" },
  { value: "assistant", icon: Sparkles, label: "Nova Assistant" },
];

export function ModeToggle({ mode, onModeChange, className }: ModeToggleProps) {
  return (
    <div className={cn("flex gap-1 p-1 bg-secondary/50 rounded-xl flex-wrap", className)}>
      {modes.map(({ value, icon: Icon, label }) => (
        <button
          key={value}
          onClick={() => onModeChange(value)}
          className={cn(
            "flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all",
            mode === value
              ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
              : "text-muted-foreground hover:text-foreground hover:bg-accent"
          )}
        >
          <Icon className="w-4 h-4" />
          <span className="hidden md:inline">{label}</span>
        </button>
      ))}
    </div>
  );
}
