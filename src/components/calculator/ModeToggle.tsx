import { cn } from "@/lib/utils";
import { Calculator, FlaskConical, ArrowLeftRight } from "lucide-react";

export type CalculatorMode = "basic" | "scientific" | "converter";

interface ModeToggleProps {
  mode: CalculatorMode;
  onModeChange: (mode: CalculatorMode) => void;
  className?: string;
}

const modes: { value: CalculatorMode; icon: typeof Calculator; label: string }[] = [
  { value: "basic", icon: Calculator, label: "Basic" },
  { value: "scientific", icon: FlaskConical, label: "Scientific" },
  { value: "converter", icon: ArrowLeftRight, label: "Convert" },
];

export function ModeToggle({ mode, onModeChange, className }: ModeToggleProps) {
  return (
    <div className={cn("flex gap-1 p-1 bg-secondary/50 rounded-xl", className)}>
      {modes.map(({ value, icon: Icon, label }) => (
        <button
          key={value}
          onClick={() => onModeChange(value)}
          className={cn(
            "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all",
            mode === value
              ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
              : "text-muted-foreground hover:text-foreground hover:bg-accent"
          )}
        >
          <Icon className="w-4 h-4" />
          <span className="hidden sm:inline">{label}</span>
        </button>
      ))}
    </div>
  );
}
