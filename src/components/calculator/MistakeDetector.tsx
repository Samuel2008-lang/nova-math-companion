import { AlertTriangle, CheckCircle, Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface MistakeDetectorProps {
  expression: string;
  result: string;
  className?: string;
}

interface Mistake {
  type: "error" | "warning" | "info";
  message: string;
  suggestion?: string;
}

export function detectMistakes(expression: string, result: string): Mistake[] {
  const mistakes: Mistake[] = [];
  
  if (!expression || expression === "0") return mistakes;
  
  // Check for division by zero
  if (expression.includes("÷ 0") || expression.includes("/ 0")) {
    if (result === "Infinity" || result === "NaN" || result === "undefined") {
      mistakes.push({
        type: "error",
        message: "Division by zero detected",
        suggestion: "Check if the divisor should be a different number"
      });
    }
  }
  
  // Check for very large numbers that might indicate an error
  const numResult = parseFloat(result);
  if (Math.abs(numResult) > 1e15) {
    mistakes.push({
      type: "warning",
      message: "Result is extremely large",
      suggestion: "Verify the numbers in your calculation"
    });
  }
  
  // Check for potential operator precedence issues
  const hasMultipleOps = /[+\-]\s*\d+\s*[×÷]/.test(expression);
  if (hasMultipleOps && !expression.includes("(")) {
    mistakes.push({
      type: "info",
      message: "This expression has mixed operators",
      suggestion: "Remember: × and ÷ are calculated before + and -"
    });
  }
  
  // Check for potential decimal precision issues
  if (result.includes(".") && result.split(".")[1]?.length > 10) {
    mistakes.push({
      type: "info",
      message: "Result has many decimal places",
      suggestion: "Consider rounding for practical use"
    });
  }
  
  // Check for NaN result
  if (result === "NaN") {
    mistakes.push({
      type: "error",
      message: "Invalid calculation result",
      suggestion: "Check if you're using correct input values"
    });
  }
  
  // Check for negative square root
  if (expression.includes("√") && result === "NaN") {
    mistakes.push({
      type: "error",
      message: "Cannot take square root of negative number",
      suggestion: "Use a non-negative number for square root"
    });
  }
  
  // Check for log of zero or negative
  if ((expression.includes("log") || expression.includes("ln")) && (result === "-Infinity" || result === "NaN")) {
    mistakes.push({
      type: "error",
      message: "Invalid logarithm input",
      suggestion: "Logarithms require positive numbers"
    });
  }
  
  return mistakes;
}

export function MistakeDetector({ expression, result, className }: MistakeDetectorProps) {
  const mistakes = detectMistakes(expression, result);
  
  if (mistakes.length === 0) return null;
  
  return (
    <div className={cn("space-y-2", className)}>
      {mistakes.map((mistake, i) => (
        <div
          key={i}
          className={cn(
            "flex items-start gap-2 p-3 rounded-lg text-sm animate-fade-in",
            mistake.type === "error" && "bg-destructive/10 text-destructive",
            mistake.type === "warning" && "bg-yellow-500/10 text-yellow-500",
            mistake.type === "info" && "bg-primary/10 text-primary"
          )}
        >
          {mistake.type === "error" && <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />}
          {mistake.type === "warning" && <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />}
          {mistake.type === "info" && <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />}
          <div>
            <p className="font-medium">{mistake.message}</p>
            {mistake.suggestion && (
              <p className="text-xs opacity-80 mt-1">💡 {mistake.suggestion}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// Simple verification component
export function VerificationBadge({ isCorrect }: { isCorrect: boolean }) {
  if (!isCorrect) return null;
  
  return (
    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-500/20 text-green-500 text-xs">
      <CheckCircle className="w-3 h-3" />
      Verified
    </div>
  );
}
