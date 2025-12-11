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
  eli5Mode?: boolean;
  onCalculationDone?: (expression: string, result: string) => void;
}

const EXAMPLES = [
  { eq: "2x + 4 = 10", label: "Linear" },
  { eq: "x^2 - 5x + 6 = 0", label: "Quadratic" },
  { eq: "3x - 9 = 0", label: "Simple" },
  { eq: "x^2 + 4x + 4 = 0", label: "Perfect Square" },
  { eq: "x^2 - 16 = 0", label: "Difference of Squares" },
  { eq: "5x + 3 = 2x + 15", label: "Both Sides" },
  { eq: "-2x + 8 = 0", label: "Negative Coefficient" },
  { eq: "x^2 - 2x - 15 = 0", label: "Factoring" },
];

export function AlgebraSolver({ className, eli5Mode, onCalculationDone }: AlgebraSolverProps) {
  const [equation, setEquation] = useState("");
  const [steps, setSteps] = useState<Step[]>([]);
  const [solution, setSolution] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const parseEquation = (eq: string) => {
    // Remove all spaces
    eq = eq.replace(/\s+/g, "");
    
    // Check for equation with = sign
    if (!eq.includes("=")) {
      return null;
    }

    const [left, right] = eq.split("=");
    
    // Check for linear equation: ax + b = cx + d or variations
    // Pattern: coefficients and constants on both sides
    const linearPattern = /^(-?\d*)x([+-]\d+)?$/;
    const constantPattern = /^-?\d+$/;
    const xOnlyPattern = /^(-?\d*)x$/;
    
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
    
    // Handle empty or just a number
    if (!side.includes("x")) {
      return { coefficient: 0, constant: parseFloat(side) || 0 };
    }
    
    // Split by + and - while keeping the operators
    const terms = side.match(/[+-]?[^+-]+/g) || [];
    
    for (const term of terms) {
      const trimmed = term.trim();
      if (trimmed.includes("x")) {
        // This is a term with x
        const coef = trimmed.replace("x", "").replace(/\s/g, "");
        if (coef === "" || coef === "+") {
          coefficient += 1;
        } else if (coef === "-") {
          coefficient -= 1;
        } else {
          coefficient += parseFloat(coef) || 0;
        }
      } else {
        // This is a constant term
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
      explanation: "First, let's identify all terms on each side of the equation.",
    });
    
    newSteps.push({
      description: "Identify the terms",
      equation: `Left side: ${leftParsed.coefficient}x + ${leftParsed.constant}\nRight side: ${rightParsed.coefficient}x + ${rightParsed.constant}`,
      explanation: "We separate the variable terms (with x) from the constant terms (numbers only).",
    });
    
    // Move all x terms to left, constants to right
    const totalXCoef = leftParsed.coefficient - rightParsed.coefficient;
    const totalConstant = rightParsed.constant - leftParsed.constant;
    
    newSteps.push({
      description: "Move all x terms to left side, constants to right",
      equation: `${totalXCoef}x = ${totalConstant}`,
      explanation: `Subtract ${rightParsed.coefficient}x from both sides and add ${leftParsed.constant} to both sides.`,
    });
    
    if (totalXCoef === 0) {
      if (totalConstant === 0) {
        return { steps: newSteps, solution: "Infinitely many solutions (identity)" };
      } else {
        return { steps: newSteps, solution: "No solution (contradiction)" };
      }
    }
    
    const result = totalConstant / totalXCoef;
    
    newSteps.push({
      description: `Divide both sides by ${totalXCoef}`,
      equation: `x = ${totalConstant} ÷ ${totalXCoef}`,
      explanation: `To isolate x, we divide both sides by the coefficient of x, which is ${totalXCoef}.`,
    });
    
    const finalResult = Number.isInteger(result) ? result : result.toFixed(4);
    
    newSteps.push({
      description: "Final solution",
      equation: `x = ${finalResult}`,
      explanation: `Simplifying ${totalConstant} ÷ ${totalXCoef} gives us the answer.`,
    });
    
    // Verification step
    const verification = leftParsed.coefficient * result + leftParsed.constant;
    const rightVerify = rightParsed.coefficient * result + rightParsed.constant;
    
    newSteps.push({
      description: "✓ Verification",
      equation: `Substituting x = ${finalResult}:\nLeft: ${verification.toFixed(4)}\nRight: ${rightVerify.toFixed(4)}`,
      explanation: "Always verify by substituting the answer back into the original equation.",
    });
    
    return { steps: newSteps, solution: `x = ${finalResult}` };
  };

  const parseQuadratic = (left: string, right: string): { a: number; b: number; c: number } | null => {
    // Normalize: move everything to left side (= 0)
    // Parse ax^2 + bx + c = d form
    let a = 0, b = 0, c = 0;
    
    // Replace x^2 with standardized form
    let expr = left.replace(/x²/g, "x^2").replace(/x\^2/g, "X");
    const rightVal = parseFloat(right) || 0;
    
    // Find coefficient of X (x^2)
    const x2Match = expr.match(/([+-]?\d*)X/);
    if (x2Match) {
      const coef = x2Match[1];
      a = coef === "" || coef === "+" ? 1 : coef === "-" ? -1 : parseFloat(coef);
      expr = expr.replace(/[+-]?\d*X/, "");
    }
    
    // Find coefficient of x
    const xMatch = expr.match(/([+-]?\d*)x/);
    if (xMatch) {
      const coef = xMatch[1];
      b = coef === "" || coef === "+" ? 1 : coef === "-" ? -1 : parseFloat(coef);
      expr = expr.replace(/[+-]?\d*x/, "");
    }
    
    // Remaining is the constant
    c = parseFloat(expr) || 0;
    c -= rightVal; // Move right side to left
    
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
      description: "Identify the quadratic equation in standard form",
      equation: `${a}x² ${b >= 0 ? "+" : ""}${b}x ${c >= 0 ? "+" : ""}${c} = 0`,
      explanation: "A quadratic equation has the form ax² + bx + c = 0, where a ≠ 0.",
    });

    newSteps.push({
      description: "Identify the coefficients",
      equation: `a = ${a}, b = ${b}, c = ${c}`,
      explanation: "These values will be used in the quadratic formula.",
    });

    newSteps.push({
      description: "Apply the quadratic formula",
      equation: `x = (-b ± √(b² - 4ac)) / (2a)`,
      explanation: "The quadratic formula always works for any quadratic equation.",
    });

    // Calculate discriminant
    const discriminant = b * b - 4 * a * c;
    
    newSteps.push({
      description: "Calculate the discriminant (Δ = b² - 4ac)",
      equation: `Δ = (${b})² - 4(${a})(${c})\nΔ = ${b * b} - ${4 * a * c}\nΔ = ${discriminant}`,
      explanation: discriminant > 0 
        ? "Δ > 0 means two distinct real solutions exist."
        : discriminant === 0 
          ? "Δ = 0 means one repeated real solution exists."
          : "Δ < 0 means no real solutions exist (only complex solutions).",
    });

    if (discriminant < 0) {
      newSteps.push({
        description: "Since Δ < 0, find complex solutions",
        equation: `x = (${-b} ± i√${Math.abs(discriminant)}) / ${2 * a}`,
        explanation: "When the discriminant is negative, solutions involve imaginary numbers.",
      });
      
      const realPart = -b / (2 * a);
      const imagPart = Math.sqrt(Math.abs(discriminant)) / (2 * a);
      
      return { 
        steps: newSteps, 
        solution: `x = ${realPart.toFixed(4)} ± ${imagPart.toFixed(4)}i (complex)` 
      };
    }

    const sqrtDiscriminant = Math.sqrt(discriminant);
    
    newSteps.push({
      description: "Calculate √Δ",
      equation: `√${discriminant} = ${sqrtDiscriminant.toFixed(4)}`,
    });

    const x1 = (-b + sqrtDiscriminant) / (2 * a);
    const x2 = (-b - sqrtDiscriminant) / (2 * a);

    newSteps.push({
      description: "Apply the formula with both ± values",
      equation: `x₁ = (${-b} + ${sqrtDiscriminant.toFixed(4)}) / ${2 * a} = ${x1.toFixed(4)}\nx₂ = (${-b} - ${sqrtDiscriminant.toFixed(4)}) / ${2 * a} = ${x2.toFixed(4)}`,
      explanation: "We calculate both solutions using + and - of the square root.",
    });

    const formatNumber = (n: number) => Number.isInteger(n) ? n.toString() : n.toFixed(4);

    if (discriminant === 0) {
      newSteps.push({
        description: "✓ Final solution (repeated root)",
        equation: `x = ${formatNumber(x1)}`,
        explanation: "Since the discriminant is 0, both solutions are the same.",
      });
      return { steps: newSteps, solution: `x = ${formatNumber(x1)}` };
    }

    newSteps.push({
      description: "✓ Final solutions",
      equation: `x₁ = ${formatNumber(x1)}\nx₂ = ${formatNumber(x2)}`,
      explanation: "The quadratic equation has two distinct real solutions.",
    });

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
      setError("Cannot parse equation. Try formats like:\n• 2x + 4 = 10\n• x^2 - 5x + 6 = 0\n• 3x - 9 = 2x + 3");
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
    <div className={cn("space-y-4 w-full", className)}>
      {/* Input area - stacks on mobile */}
      <div className="flex flex-col sm:flex-row gap-2 w-full">
        <input
          type="text"
          value={equation}
          onChange={(e) => setEquation(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && solve()}
          placeholder="Enter equation (e.g., 2x + 4 = 10)"
          className="flex-1 min-w-0 bg-secondary/50 border-0 rounded-lg px-4 py-3 font-mono text-base sm:text-lg focus:ring-2 focus:ring-primary focus:outline-none"
        />
        <button
          onClick={solve}
          className="w-full sm:w-auto px-4 py-3 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-medium transition-colors flex items-center justify-center gap-2 flex-shrink-0"
        >
          <Calculator className="w-5 h-5" />
          <span>Solve</span>
        </button>
      </div>

      {/* Quick examples */}
      <div className="flex gap-2 flex-wrap">
        {EXAMPLES.map((ex) => (
          <button
            key={ex.eq}
            onClick={() => setEquation(ex.eq)}
            className="px-3 py-1.5 rounded-lg text-sm font-medium bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground transition-all"
          >
            {ex.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="text-destructive text-sm bg-destructive/10 px-4 py-3 rounded-lg whitespace-pre-line">
          {error}
        </div>
      )}

      {/* Steps */}
      {steps.length > 0 && (
        <div className="glass-panel p-4 space-y-4">
          <p className="text-sm font-medium text-primary flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            Step-by-Step Solution
          </p>
          {steps.map((step, index) => (
            <div 
              key={index} 
              className="flex gap-3 animate-fade-in border-b border-border/20 pb-3 last:border-0 last:pb-0" 
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="flex-shrink-0 w-7 h-7 rounded-full bg-primary/20 text-primary text-sm font-bold flex items-center justify-center">
                {index + 1}
              </div>
              <div className="flex-1 space-y-1">
                <p className="text-sm font-medium text-foreground">{step.description}</p>
                <p className="font-mono text-foreground whitespace-pre-line bg-secondary/30 px-3 py-2 rounded-lg">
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
        <div className="glass-panel p-4 bg-primary/10 animate-fade-in">
          <p className="text-sm text-muted-foreground mb-1">✅ Solution:</p>
          <p className="text-2xl font-mono font-bold text-primary">{solution}</p>
        </div>
      )}
    </div>
  );
}
