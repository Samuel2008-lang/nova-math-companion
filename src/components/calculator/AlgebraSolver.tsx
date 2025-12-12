import { useState } from "react";
import { cn } from "@/lib/utils";
import { Calculator, Sparkles } from "lucide-react";

interface Step {
  description: string;
  equation: string;
  explanation?: string;
}

interface AlgebraSolverProps {
  className?: string;
}

const EXAMPLES = [
  { eq: "2x + 4 = 10", label: "Linear" },
  { eq: "x^2 - 5x + 6 = 0", label: "Quadratic" },
  { eq: "3x - 9 = 0", label: "Simple" },
  { eq: "x^2 + 4x + 4 = 0", label: "Perfect Sq" },
  { eq: "x^2 - 16 = 0", label: "Diff of Sq" },
  { eq: "5x + 3 = 2x + 15", label: "Both Sides" },
];

export function AlgebraSolver({ className }: AlgebraSolverProps) {
  const [equation, setEquation] = useState("");
  const [steps, setSteps] = useState<Step[]>([]);
  const [solution, setSolution] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const parseEquation = (eq: string) => {
    eq = eq.replace(/\s+/g, "");
    
    if (!eq.includes("=")) {
      return null;
    }

    const [left, right] = eq.split("=");
    
    const leftHasX = left.includes("x");
    const rightHasX = right.includes("x");
    
    // Quadratic check: contains x^2
    if (eq.includes("x^2") || eq.includes("x²")) {
      return { type: "quadratic", left, right };
    }
    
    // Linear equation
    if (leftHasX || rightHasX) {
      return { type: "linear", left, right };
    }
    
    return null;
  };

  const parseLinearSide = (side: string): { coefficient: number; constant: number } => {
    let coefficient = 0;
    let constant = 0;
    
    if (!side.includes("x")) {
      return { coefficient: 0, constant: parseFloat(side) || 0 };
    }
    
    const terms = side.match(/[+-]?[^+-]+/g) || [];
    
    for (const term of terms) {
      const trimmed = term.trim();
      if (trimmed.includes("x")) {
        const coef = trimmed.replace("x", "").replace(/\s/g, "");
        if (coef === "" || coef === "+") {
          coefficient += 1;
        } else if (coef === "-") {
          coefficient -= 1;
        } else {
          coefficient += parseFloat(coef) || 0;
        }
      } else {
        constant += parseFloat(trimmed) || 0;
      }
    }
    
    return { coefficient, constant };
  };

  const solveLinear = (left: string, right: string) => {
    const newSteps: Step[] = [];
    
    const leftParsed = parseLinearSide(left);
    const rightParsed = parseLinearSide(right);
    
    newSteps.push({
      description: "Start with the original equation",
      equation: `${left} = ${right}`,
      explanation: "Let's identify all terms on each side.",
    });
    
    newSteps.push({
      description: "Identify the terms",
      equation: `Left: ${leftParsed.coefficient}x + ${leftParsed.constant}\nRight: ${rightParsed.coefficient}x + ${rightParsed.constant}`,
      explanation: "Separate variable terms (with x) from constant terms.",
    });
    
    const totalXCoef = leftParsed.coefficient - rightParsed.coefficient;
    const totalConstant = rightParsed.constant - leftParsed.constant;
    
    newSteps.push({
      description: "Move x terms to left, constants to right",
      equation: `${totalXCoef}x = ${totalConstant}`,
      explanation: `Subtract ${rightParsed.coefficient}x from both sides, add ${leftParsed.constant} to both sides.`,
    });
    
    if (totalXCoef === 0) {
      if (totalConstant === 0) {
        return { steps: newSteps, solution: "Infinitely many solutions" };
      } else {
        return { steps: newSteps, solution: "No solution" };
      }
    }
    
    const result = totalConstant / totalXCoef;
    
    newSteps.push({
      description: `Divide both sides by ${totalXCoef}`,
      equation: `x = ${totalConstant} ÷ ${totalXCoef}`,
      explanation: `Isolate x by dividing by its coefficient.`,
    });
    
    const finalResult = Number.isInteger(result) ? result : result.toFixed(4);
    
    newSteps.push({
      description: "Final solution",
      equation: `x = ${finalResult}`,
      explanation: `Answer: x equals ${finalResult}`,
    });
    
    // Verification
    const verification = leftParsed.coefficient * result + leftParsed.constant;
    const rightVerify = rightParsed.coefficient * result + rightParsed.constant;
    
    newSteps.push({
      description: "✓ Verification",
      equation: `Check: Left = ${verification.toFixed(4)}, Right = ${rightVerify.toFixed(4)}`,
      explanation: "Substitute back to confirm the answer is correct.",
    });
    
    return { steps: newSteps, solution: `x = ${finalResult}` };
  };

  const parseQuadratic = (left: string, right: string): { a: number; b: number; c: number } | null => {
    let a = 0, b = 0, c = 0;
    
    let expr = left.replace(/x²/g, "x^2").replace(/x\^2/g, "X");
    const rightVal = parseFloat(right) || 0;
    
    const x2Match = expr.match(/([+-]?\d*)X/);
    if (x2Match) {
      const coef = x2Match[1];
      a = coef === "" || coef === "+" ? 1 : coef === "-" ? -1 : parseFloat(coef);
      expr = expr.replace(/[+-]?\d*X/, "");
    }
    
    const xMatch = expr.match(/([+-]?\d*)x/);
    if (xMatch) {
      const coef = xMatch[1];
      b = coef === "" || coef === "+" ? 1 : coef === "-" ? -1 : parseFloat(coef);
      expr = expr.replace(/[+-]?\d*x/, "");
    }
    
    c = parseFloat(expr) || 0;
    c -= rightVal;
    
    return { a, b, c };
  };

  const solveQuadratic = (left: string, right: string) => {
    const newSteps: Step[] = [];
    const parsed = parseQuadratic(left, right);
    
    if (!parsed || parsed.a === 0) {
      return { steps: [], solution: "Invalid quadratic equation" };
    }
    
    const { a, b, c } = parsed;

    newSteps.push({
      description: "Standard form",
      equation: `${a}x² ${b >= 0 ? "+" : ""}${b}x ${c >= 0 ? "+" : ""}${c} = 0`,
      explanation: "Quadratic equation: ax² + bx + c = 0",
    });

    newSteps.push({
      description: "Coefficients",
      equation: `a = ${a}, b = ${b}, c = ${c}`,
      explanation: "These go into the quadratic formula.",
    });

    newSteps.push({
      description: "Quadratic formula",
      equation: `x = (-b ± √(b² - 4ac)) / (2a)`,
      explanation: "This formula works for any quadratic.",
    });

    const discriminant = b * b - 4 * a * c;
    
    newSteps.push({
      description: "Calculate discriminant (Δ)",
      equation: `Δ = ${b}² - 4(${a})(${c}) = ${discriminant}`,
      explanation: discriminant > 0 
        ? "Δ > 0: Two distinct real solutions."
        : discriminant === 0 
          ? "Δ = 0: One repeated solution."
          : "Δ < 0: Complex solutions.",
    });

    if (discriminant < 0) {
      const realPart = -b / (2 * a);
      const imagPart = Math.sqrt(Math.abs(discriminant)) / (2 * a);
      
      return { 
        steps: newSteps, 
        solution: `x = ${realPart.toFixed(4)} ± ${imagPart.toFixed(4)}i` 
      };
    }

    const sqrtDiscriminant = Math.sqrt(discriminant);
    const x1 = (-b + sqrtDiscriminant) / (2 * a);
    const x2 = (-b - sqrtDiscriminant) / (2 * a);

    newSteps.push({
      description: "Apply formula",
      equation: `x₁ = ${x1.toFixed(4)}, x₂ = ${x2.toFixed(4)}`,
      explanation: "Calculate both solutions.",
    });

    const formatNumber = (n: number) => Number.isInteger(n) ? n.toString() : n.toFixed(4);

    if (discriminant === 0) {
      return { steps: newSteps, solution: `x = ${formatNumber(x1)}` };
    }

    return { 
      steps: newSteps, 
      solution: `x = ${formatNumber(x1)} or x = ${formatNumber(x2)}` 
    };
  };

  const solve = () => {
    setError(null);
    setSteps([]);
    setSolution(null);

    if (!equation.trim()) {
      setError("Please enter an equation");
      return;
    }

    const parsed = parseEquation(equation);

    if (!parsed) {
      setError("Invalid format. Try: 2x + 4 = 10 or x^2 - 5x + 6 = 0");
      return;
    }

    if (parsed.type === "linear") {
      const result = solveLinear(parsed.left, parsed.right);
      setSteps(result.steps);
      setSolution(result.solution);
    } else if (parsed.type === "quadratic") {
      const result = solveQuadratic(parsed.left, parsed.right);
      setSteps(result.steps);
      setSolution(result.solution);
    }
  };

  return (
    <div className={cn("space-y-3 sm:space-y-4 w-full", className)}>
      {/* Input row - responsive */}
      <div className="flex flex-col gap-2 w-full">
        <input
          type="text"
          value={equation}
          onChange={(e) => setEquation(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && solve()}
          placeholder="e.g., 2x + 4 = 10"
          className="w-full bg-secondary/50 border-0 rounded-lg px-3 sm:px-4 py-2.5 sm:py-3 font-mono text-base focus:ring-2 focus:ring-primary focus:outline-none"
        />
        <button
          onClick={solve}
          className="w-full px-4 py-2.5 sm:py-3 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-medium transition-colors flex items-center justify-center gap-2"
        >
          <Calculator className="w-4 h-4 sm:w-5 sm:h-5" />
          <span>Solve</span>
        </button>
      </div>

      {/* Quick examples - scrollable on small screens */}
      <div className="flex gap-2 flex-wrap">
        {EXAMPLES.map((ex) => (
          <button
            key={ex.eq}
            onClick={() => setEquation(ex.eq)}
            className="px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg text-xs sm:text-sm font-medium bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground transition-all whitespace-nowrap"
          >
            {ex.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="text-destructive text-sm bg-destructive/10 px-3 sm:px-4 py-2 sm:py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Steps */}
      {steps.length > 0 && (
        <div className="glass-panel p-3 sm:p-4 space-y-3 max-h-[40vh] overflow-y-auto scrollbar-thin">
          <p className="text-sm font-medium text-primary flex items-center gap-2 sticky top-0 bg-card/90 py-1">
            <Sparkles className="w-4 h-4" />
            Step-by-Step Solution
          </p>
          {steps.map((step, index) => (
            <div 
              key={index} 
              className="flex gap-2 sm:gap-3 animate-fade-in border-b border-border/20 pb-2 sm:pb-3 last:border-0 last:pb-0" 
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary text-xs font-bold flex items-center justify-center">
                {index + 1}
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <p className="text-xs sm:text-sm font-medium text-foreground">{step.description}</p>
                <p className="font-mono text-xs sm:text-sm text-foreground whitespace-pre-line bg-secondary/30 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg overflow-x-auto">
                  {step.equation}
                </p>
                {step.explanation && (
                  <p className="text-xs text-muted-foreground italic">
                    💡 {step.explanation}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Final solution */}
      {solution && (
        <div className="glass-panel p-3 sm:p-4 bg-primary/10 animate-fade-in">
          <p className="text-xs sm:text-sm text-muted-foreground mb-1">✅ Solution:</p>
          <p className="text-xl sm:text-2xl font-mono font-bold text-primary break-all">{solution}</p>
        </div>
      )}
    </div>
  );
}
