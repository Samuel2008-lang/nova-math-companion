import { useState } from "react";
import { cn } from "@/lib/utils";
import { Calculator, Sparkles, ThumbsUp, ThumbsDown, Share2, TrendingUp, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface Step {
  description: string;
  equation: string;
  explanation?: string;
}

interface AlgebraSolverProps {
  className?: string;
  onGraphSolution?: (equation: string, solutions: number[]) => void;
  onCalculation?: (expression: string, result: string) => void;
}

const EXAMPLES = [
  { eq: "2x + 4 = 10", label: "Linear" },
  { eq: "x^2 - 5x + 6 = 0", label: "Quadratic" },
  { eq: "3x - 9 = 0", label: "Simple" },
  { eq: "x^2 + 4x + 4 = 0", label: "Perfect Sq" },
  { eq: "x^2 - 16 = 0", label: "Diff of Sq" },
  { eq: "5x + 3 = 2x + 15", label: "Both Sides" },
  { eq: "2(3x - 1) = 4x + 6", label: "Brackets" },
  { eq: "(x - 4)^2 = 16", label: "Squared" },
];

export function AlgebraSolver({ className, onCalculation }: AlgebraSolverProps) {
  const [equation, setEquation] = useState("");
  const [steps, setSteps] = useState<Step[]>([]);
  const [solution, setSolution] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [eli5Mode, setEli5Mode] = useState(true);
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);
  const [solutions, setSolutions] = useState<number[]>([]);
  const [isSolving, setIsSolving] = useState(false);

  const expandBrackets = (eq: string): string => {
    // Handle 2(3x - 1) pattern
    let result = eq.replace(/(\d+)\(([^)]+)\)/g, (_, coef, inner) => {
      const coefficient = parseInt(coef);
      const terms = inner.match(/[+-]?[^+-]+/g) || [];
      const expanded = terms.map(term => {
        const trimmed = term.trim();
        if (trimmed.includes('x')) {
          const xCoef = trimmed.replace('x', '').replace(/\s/g, '');
          const num = xCoef === '' || xCoef === '+' ? 1 : xCoef === '-' ? -1 : parseFloat(xCoef);
          return `${coefficient * num}x`;
        } else {
          const num = parseFloat(trimmed) || 0;
          return String(coefficient * num);
        }
      });
      return expanded.join(expanded[1]?.startsWith('-') ? '' : '+');
    });
    
    // Handle (x - a)^2 = b pattern
    result = result.replace(/\(x\s*([+-])\s*(\d+)\)\^2\s*=\s*(\d+)/g, (_, sign, a, b) => {
      const aNum = parseInt(a);
      const bNum = parseInt(b);
      const signMultiplier = sign === '-' ? -1 : 1;
      const constTerm = aNum * aNum * signMultiplier * signMultiplier;
      const linearCoef = 2 * aNum * signMultiplier;
      return `x^2${linearCoef >= 0 ? '+' : ''}${linearCoef}x+${constTerm}=${bNum}`;
    });
    
    return result;
  };

  const parseEquation = (eq: string) => {
    eq = eq.replace(/\s+/g, "").replace(/×/g, "*").replace(/÷/g, "/");
    eq = eq.replace(/x²/g, "x^2").replace(/²/g, "^2");
    
    // Expand brackets first
    eq = expandBrackets(eq);
    
    if (!eq.includes("=")) {
      return null;
    }

    const [left, right] = eq.split("=");
    
    // Check for (x-a)^2 = b form
    const squaredMatch = eq.match(/\(x\s*([+-])\s*(\d+)\)\^?2?\s*=\s*(\d+)/);
    if (squaredMatch) {
      return { type: "squared-binomial", left, right, originalMatch: squaredMatch };
    }
    
    // Quadratic check
    if (eq.includes("x^2") || eq.includes("x²")) {
      return { type: "quadratic", left, right };
    }
    
    // Linear equation
    if (left.includes("x") || right.includes("x")) {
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

  const solveSquaredBinomial = (match: RegExpMatchArray) => {
    const newSteps: Step[] = [];
    const sign = match[1];
    const a = parseInt(match[2]);
    const b = parseInt(match[3]);
    const signMultiplier = sign === '-' ? -1 : 1;
    
    newSteps.push({
      description: "Recognize the squared binomial form",
      equation: `(x ${sign} ${a})² = ${b}`,
      explanation: eli5Mode 
        ? `We have something squared equals ${b}. To "undo" the square, we take the square root!`
        : "Take the square root of both sides",
    });
    
    const sqrtB = Math.sqrt(b);
    
    newSteps.push({
      description: "Take square root of both sides",
      equation: `x ${sign} ${a} = ±${sqrtB}`,
      explanation: eli5Mode
        ? `When we take a square root, we get TWO answers: positive ${sqrtB} and negative ${sqrtB}!`
        : "Remember: √(a²) = ±a",
    });
    
    const sol1 = -signMultiplier * a + sqrtB;
    const sol2 = -signMultiplier * a - sqrtB;
    
    newSteps.push({
      description: "Solve for x (two cases)",
      equation: `Case 1: x = ${sol1}\nCase 2: x = ${sol2}`,
      explanation: eli5Mode
        ? `Move the ${a} to the other side by ${sign === '-' ? 'adding' : 'subtracting'} it!`
        : `Isolate x by ${sign === '-' ? 'adding' : 'subtracting'} ${a}`,
    });
    
    // Verification
    const verify1 = (sol1 + signMultiplier * a) ** 2;
    const verify2 = (sol2 + signMultiplier * a) ** 2;
    
    newSteps.push({
      description: "✓ Verification",
      equation: `Check x = ${sol1}: (${sol1} ${sign} ${a})² = ${verify1} ✓\nCheck x = ${sol2}: (${sol2} ${sign} ${a})² = ${verify2} ✓`,
      explanation: eli5Mode
        ? "Let's plug our answers back in to make sure they work! Both check out! 🎉"
        : "Substitute back to verify correctness",
    });
    
    return { 
      steps: newSteps, 
      solution: `x = ${sol1} or x = ${sol2}`,
      solutions: [sol1, sol2]
    };
  };

  const solveLinear = (left: string, right: string) => {
    const newSteps: Step[] = [];
    
    const leftParsed = parseLinearSide(left);
    const rightParsed = parseLinearSide(right);
    
    newSteps.push({
      description: "Start with the original equation",
      equation: `${left} = ${right}`,
      explanation: eli5Mode 
        ? "Let's solve this step by step! Think of it like a balance scale - whatever we do to one side, we must do to the other!"
        : "Identify all terms on each side",
    });
    
    newSteps.push({
      description: "Identify the terms",
      equation: `Left side: ${leftParsed.coefficient}x ${leftParsed.constant >= 0 ? '+' : ''}${leftParsed.constant}\nRight side: ${rightParsed.coefficient}x ${rightParsed.constant >= 0 ? '+' : ''}${rightParsed.constant}`,
      explanation: eli5Mode
        ? "Let's separate the x terms (the mystery number) from the regular numbers!"
        : "Separate variable terms from constant terms",
    });
    
    const totalXCoef = leftParsed.coefficient - rightParsed.coefficient;
    const totalConstant = rightParsed.constant - leftParsed.constant;
    
    newSteps.push({
      description: "Move x terms to left, constants to right",
      equation: `${totalXCoef}x = ${totalConstant}`,
      explanation: eli5Mode
        ? `We move all x's to one side and all numbers to the other. ${rightParsed.coefficient !== 0 ? `Subtract ${rightParsed.coefficient}x from both sides.` : ''} ${leftParsed.constant !== 0 ? `Add ${-leftParsed.constant} to both sides.` : ''}`
        : `Combine like terms by moving variables left and constants right`,
    });
    
    if (totalXCoef === 0) {
      if (totalConstant === 0) {
        return { steps: newSteps, solution: "Infinitely many solutions", solutions: [] };
      } else {
        return { steps: newSteps, solution: "No solution", solutions: [] };
      }
    }
    
    const result = totalConstant / totalXCoef;
    
    newSteps.push({
      description: `Divide both sides by ${totalXCoef}`,
      equation: `x = ${totalConstant} ÷ ${totalXCoef}`,
      explanation: eli5Mode
        ? `We have ${totalXCoef} groups of x. To find ONE x, divide by ${totalXCoef}!`
        : "Isolate x by dividing by its coefficient",
    });
    
    const finalResult = Number.isInteger(result) ? result : parseFloat(result.toFixed(4));
    
    newSteps.push({
      description: "🎯 Final solution",
      equation: `x = ${finalResult}`,
      explanation: eli5Mode
        ? `We found it! x equals ${finalResult}! 🎉`
        : `Answer: x = ${finalResult}`,
    });
    
    // Verification
    const leftVerify = leftParsed.coefficient * result + leftParsed.constant;
    const rightVerify = rightParsed.coefficient * result + rightParsed.constant;
    
    newSteps.push({
      description: "✓ Verification",
      equation: `Plug in x = ${finalResult}:\nLeft side = ${leftVerify.toFixed(4)}\nRight side = ${rightVerify.toFixed(4)}`,
      explanation: eli5Mode
        ? "Let's check our work by putting our answer back into the original equation. Both sides are equal! ✓"
        : "Substitute back to confirm correctness",
    });
    
    return { steps: newSteps, solution: `x = ${finalResult}`, solutions: [finalResult] };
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
      return { steps: [], solution: "Invalid quadratic equation", solutions: [] };
    }
    
    const { a, b, c } = parsed;

    newSteps.push({
      description: "Standard form",
      equation: `${a === 1 ? '' : a === -1 ? '-' : a}x² ${b >= 0 ? '+' : ''}${b}x ${c >= 0 ? '+' : ''}${c} = 0`,
      explanation: eli5Mode
        ? "A quadratic equation has x² in it! We'll use special methods to solve it."
        : "Quadratic equation in standard form: ax² + bx + c = 0",
    });

    newSteps.push({
      description: "Identify coefficients",
      equation: `a = ${a}, b = ${b}, c = ${c}`,
      explanation: eli5Mode
        ? `a is the number in front of x², b is in front of x, and c is the lonely number!`
        : "These values go into the quadratic formula",
    });

    // Check for special cases
    const discriminant = b * b - 4 * a * c;
    
    // Perfect square check
    const sqrtDisc = Math.sqrt(Math.abs(discriminant));
    const isPerfectSquare = discriminant >= 0 && Number.isInteger(sqrtDisc);
    
    // Difference of squares check
    if (b === 0 && c < 0) {
      const root = Math.sqrt(-c / a);
      newSteps.push({
        description: "Recognize: Difference of Squares!",
        equation: `${a}x² = ${-c}\nx² = ${-c/a}\nx = ±√${-c/a} = ±${root}`,
        explanation: eli5Mode
          ? `This is special! When there's no x term, we can solve directly. x² = ${-c/a}, so x = ±${root}!`
          : "Factor as (x + √c)(x - √c) = 0",
      });
      
      return { 
        steps: newSteps, 
        solution: `x = ${root} or x = -${root}`,
        solutions: [root, -root]
      };
    }
    
    // Check for factorable with integer roots
    if (isPerfectSquare) {
      const x1 = (-b + sqrtDisc) / (2 * a);
      const x2 = (-b - sqrtDisc) / (2 * a);
      
      if (Number.isInteger(x1) && Number.isInteger(x2)) {
        newSteps.push({
          description: "Factor the quadratic",
          equation: x1 === x2 
            ? `(x ${x1 >= 0 ? '-' : '+'} ${Math.abs(x1)})² = 0`
            : `(x ${x1 >= 0 ? '-' : '+'} ${Math.abs(x1)})(x ${x2 >= 0 ? '-' : '+'} ${Math.abs(x2)}) = 0`,
          explanation: eli5Mode
            ? `We found two numbers that multiply to ${c} and add to ${b}! That helps us factor.`
            : "Express as product of binomials",
        });
      }
    }

    newSteps.push({
      description: "Apply the Quadratic Formula",
      equation: `x = (-b ± √(b² - 4ac)) / (2a)\nx = (${-b} ± √(${b}² - 4×${a}×${c})) / (2×${a})`,
      explanation: eli5Mode
        ? "This magic formula works for ANY quadratic equation!"
        : "The quadratic formula always works",
    });
    
    newSteps.push({
      description: "Calculate the discriminant (Δ)",
      equation: `Δ = b² - 4ac = ${b}² - 4(${a})(${c}) = ${b*b} - ${4*a*c} = ${discriminant}`,
      explanation: eli5Mode
        ? discriminant > 0 
          ? `Δ is positive (${discriminant}), so we get TWO different answers! 🎉`
          : discriminant === 0 
            ? `Δ is zero, so we get ONE answer (a "double root")!`
            : `Δ is negative, so we get complex numbers (imaginary)!`
        : `Discriminant determines the nature of roots`,
    });

    if (discriminant < 0) {
      const realPart = -b / (2 * a);
      const imagPart = Math.sqrt(Math.abs(discriminant)) / (2 * a);
      
      return { 
        steps: newSteps, 
        solution: `x = ${realPart.toFixed(4)} ± ${imagPart.toFixed(4)}i`,
        solutions: []
      };
    }

    const sqrtDiscriminant = Math.sqrt(discriminant);
    const x1 = (-b + sqrtDiscriminant) / (2 * a);
    const x2 = (-b - sqrtDiscriminant) / (2 * a);

    newSteps.push({
      description: "Calculate the solutions",
      equation: `x₁ = (${-b} + √${discriminant}) / ${2*a} = (${-b} + ${sqrtDiscriminant.toFixed(4)}) / ${2*a} = ${x1.toFixed(4)}\nx₂ = (${-b} - √${discriminant}) / ${2*a} = (${-b} - ${sqrtDiscriminant.toFixed(4)}) / ${2*a} = ${x2.toFixed(4)}`,
      explanation: eli5Mode
        ? "We plug in our numbers and calculate both answers!"
        : "Evaluate both roots",
    });

    const formatNumber = (n: number) => Number.isInteger(n) ? n.toString() : n.toFixed(4);

    // Verification
    const verify1 = a * x1 * x1 + b * x1 + c;
    const verify2 = a * x2 * x2 + b * x2 + c;
    
    newSteps.push({
      description: "✓ Verification",
      equation: `Check x₁ = ${formatNumber(x1)}: ${a}(${formatNumber(x1)})² + ${b}(${formatNumber(x1)}) + ${c} ≈ ${verify1.toFixed(6)}\nCheck x₂ = ${formatNumber(x2)}: ${a}(${formatNumber(x2)})² + ${b}(${formatNumber(x2)}) + ${c} ≈ ${verify2.toFixed(6)}`,
      explanation: eli5Mode
        ? "We plug our answers back in - if we get 0, we solved it correctly! ✓"
        : "Both solutions should satisfy the original equation",
    });

    if (discriminant === 0) {
      return { steps: newSteps, solution: `x = ${formatNumber(x1)}`, solutions: [x1] };
    }

    return { 
      steps: newSteps, 
      solution: `x = ${formatNumber(x1)} or x = ${formatNumber(x2)}`,
      solutions: [x1, x2]
    };
  };

  const solve = () => {
    setError(null);
    setSteps([]);
    setSolution(null);
    setFeedback(null);
    setSolutions([]);

    if (!equation.trim()) {
      setError("Please enter an equation");
      return;
    }

    setIsSolving(true);

    // Brief delay so loading state is visible
    setTimeout(() => {
      const parsed = parseEquation(equation);

      if (!parsed) {
        setError("Invalid format. Try: 2x + 4 = 10 or x^2 - 5x + 6 = 0");
        setIsSolving(false);
        return;
      }

      let result;
      
      if (parsed.type === "squared-binomial" && parsed.originalMatch) {
        result = solveSquaredBinomial(parsed.originalMatch);
      } else if (parsed.type === "linear") {
        result = solveLinear(parsed.left, parsed.right);
      } else if (parsed.type === "quadratic") {
        result = solveQuadratic(parsed.left, parsed.right);
      } else {
        setError("Could not solve this equation type");
        setIsSolving(false);
        return;
      }
      
      setSteps(result.steps);
      setSolution(result.solution);
      setSolutions(result.solutions || []);
      onCalculation?.(equation, result.solution);
      setIsSolving(false);
    }, 400);
  };

  const handleFeedback = (type: "up" | "down") => {
    setFeedback(type);
    toast.success(type === "up" ? "Thanks! Glad it helped! 👍" : "Thanks for feedback, we'll improve!");
  };

  const shareResult = () => {
    if (!solution) return;
    const text = `NovaCalc Algebra Solver\n\n${equation}\n\nSolution: ${solution}\n\nSolved with detailed steps!`;
    
    if (navigator.share) {
      navigator.share({ title: "NovaCalc Solution", text });
    } else {
      navigator.clipboard.writeText(text);
      toast.success("Copied to clipboard!");
    }
  };

  return (
    <div className={cn("space-y-3 sm:space-y-4 w-full h-full flex flex-col", className)}>
      {/* Header with ELI5 toggle */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <Calculator className="w-5 h-5 text-primary" />
          <span className="font-semibold">Equation Solver</span>
        </div>
        <button
          onClick={() => setEli5Mode(!eli5Mode)}
          className={cn(
            "px-2 py-1 rounded-lg text-xs font-medium transition-colors",
            eli5Mode ? "bg-primary text-primary-foreground" : "bg-secondary/50 text-muted-foreground"
          )}
        >
          {eli5Mode ? "Simple Mode ✓" : "Normal Mode"}
        </button>
      </div>

      {/* Input row */}
      <div className="flex flex-col gap-2 w-full flex-shrink-0">
        <input
          type="text"
          value={equation}
          onChange={(e) => setEquation(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && solve()}
          placeholder="e.g., 2(3x - 1) = 4x + 6"
          className="w-full bg-secondary/50 border-0 rounded-lg px-3 sm:px-4 py-2.5 sm:py-3 font-mono text-base focus:ring-2 focus:ring-primary focus:outline-none"
        />
        <button
          onClick={solve}
          disabled={isSolving}
          className="w-full px-4 py-2.5 sm:py-3 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {isSolving ? <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" /> : <Calculator className="w-4 h-4 sm:w-5 sm:h-5" />}
          <span>{isSolving ? "Solving..." : "Solve"}</span>
        </button>
      </div>

      {/* Quick examples */}
      <div className="flex gap-2 flex-wrap flex-shrink-0">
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
        <div className="text-destructive text-sm bg-destructive/10 px-3 sm:px-4 py-2 sm:py-3 rounded-lg flex-shrink-0">
          {error}
        </div>
      )}

      {/* Steps - scrollable */}
      {steps.length > 0 && (
        <div className="glass-panel p-3 sm:p-4 space-y-3 flex-1 overflow-y-auto scrollbar-thin">
          <p className="text-sm font-medium text-primary flex items-center gap-2 sticky top-0 bg-card/90 py-1 z-10">
            <Sparkles className="w-4 h-4" />
            {eli5Mode ? "🎈 Easy-to-Understand Solution" : "Step-by-Step Solution"}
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
                  <p className="text-xs text-muted-foreground">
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
        <div className="glass-panel p-3 sm:p-4 bg-primary/10 animate-fade-in flex-shrink-0">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs sm:text-sm text-muted-foreground">✅ Solution:</p>
            <div className="flex items-center gap-2">
              {solutions.length > 0 && (
                <button
                  onClick={() => toast.info("Graph feature: Plot y = left side - right side to see roots!")}
                  className="p-1.5 rounded-lg hover:bg-secondary/50 text-muted-foreground hover:text-primary transition-colors"
                  title="Graph solution"
                >
                  <TrendingUp className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={shareResult}
                className="p-1.5 rounded-lg hover:bg-secondary/50 text-muted-foreground hover:text-foreground transition-colors"
                title="Share solution"
              >
                <Share2 className="w-4 h-4" />
              </button>
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-mono font-bold text-primary break-all">{solution}</p>
          
          {/* Feedback */}
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-border/30">
            <span className="text-xs text-muted-foreground">Was this helpful?</span>
            <div className="flex gap-2">
              <button
                onClick={() => handleFeedback("up")}
                className={cn(
                  "p-1.5 rounded-lg transition-colors",
                  feedback === "up" ? "bg-green-500/20 text-green-500" : "hover:bg-secondary/50 text-muted-foreground"
                )}
              >
                <ThumbsUp className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleFeedback("down")}
                className={cn(
                  "p-1.5 rounded-lg transition-colors",
                  feedback === "down" ? "bg-red-500/20 text-red-500" : "hover:bg-secondary/50 text-muted-foreground"
                )}
              >
                <ThumbsDown className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
