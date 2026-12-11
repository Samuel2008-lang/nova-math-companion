import { cn } from "@/lib/utils";

interface DisplayProps {
  expression: string;
  result: string;
  memory: number;
  className?: string;
}

export function Display({ expression, result, memory, className }: DisplayProps) {
  const isCalculationError = result === "Error" || result === "NaN" || result === "Infinity" || result === "-Infinity";
  const formatDisplay = (value: string) => {
    if (!value) return "0";
    if (value === "NaN" || value === "Infinity" || value === "-Infinity") return "Error";
    // Add thousands separators for the integer part
    const parts = value.split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return parts.join(".");
  };

  return (
    <div className={cn("calc-display relative overflow-hidden", className)}>
      {/* Subtle glow effect */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-1 bg-gradient-to-r from-transparent via-primary/20 to-transparent rounded-full" />
      
      {/* Memory indicator */}
      {memory !== 0 && (
        <div className="absolute top-4 left-4 flex items-center gap-1.5 text-calc-memory text-xs font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-calc-memory animate-pulse" />
          M = {memory}
        </div>
      )}

      {/* Expression */}
      <div className="text-right text-muted-foreground text-sm min-h-[1.5rem] font-mono tracking-wide overflow-x-auto scrollbar-thin">
        {expression || "\u00A0"}
      </div>

      {/* Result */}
      <div
        className={cn("text-right font-mono text-5xl font-semibold tracking-tight text-foreground mt-2 overflow-x-auto scrollbar-thin", isCalculationError && "text-destructive")}
        data-ndd-calculation-error={isCalculationError ? "true" : undefined}
        role={isCalculationError ? "alert" : undefined}
        aria-live={isCalculationError ? "assertive" : "polite"}
      >
        {formatDisplay(result)}
      </div>
    </div>
  );
}
