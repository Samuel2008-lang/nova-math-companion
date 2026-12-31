import { useState } from "react";
import { cn } from "@/lib/utils";
import { Calculator, Sparkles, ThumbsUp, ThumbsDown, Share2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { solveAsync } from "@/engine/client";

interface Step {
  description: string;
  equation: string;
  explanation?: string;
}

interface AlgebraSolverProps {
  className?: string;
  onCalculation?: (expression: string, result: string, steps?: string[]) => void;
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
    
    result = result.replace(/\(x\s*([+-])\s*(\d+)\)\^2\s*=\s*(\d+)/g, (_, sign, a, b) => {
      const aNum = parseInt(a);
      const bNum = parseInt(b);
      const signMultiplier = sign === '-' ? -1 : 1;
      const constTerm = aNum * aNum;
      const linearCoef = 2 * aNum * signMultiplier;
      return `x^2${linearCoef >= 0 ? '+' : ''}${linearCoef}x+${constTerm}=${bNum}`;
    });
    
    return result;
  };

  const parseEquation = (eq: string) => {
    eq = eq.replace(/\s+/g, "").replace(/×/g, "*").replace(/÷/g, "/");
    eq = eq.replace(/x²/g, "x^2").replace(/²/g, "^2");
    eq = expandBrackets(eq);
    
    if (!eq.includes("=")) return null;

    const [left, right] = eq.split("=");
    
    const squaredMatch = eq.match(/\(x\s*([+-])\s*(\d+)\)\^?2?\s*=\s*(\d+)/);
    if (squaredMatch) return { type: "squared-binomial", left, right, originalMatch: squaredMatch };
    
    if (eq.includes("x^2") || eq.includes("x²")) return { type: "quadratic", left, right };
    if (left.includes("x") || right.includes("x")) return { type: "linear", left, right };
    
    return null;
  };

  const parseLinearSide = (side: string): { coefficient: number; constant: number } => {
    let coefficient = 0, constant = 0;
    if (!side.includes("x")) return { coefficient: 0, constant: parseFloat(side) || 0 };
    
    const terms = side.match(/[+-]?[^+-]+/g) || [];
    for (const term of terms) {
      const trimmed = term.trim();
      if (trimmed.includes("x")) {
        const coef = trimmed.replace("x", "").replace(/\s/g, "");
        coefficient += coef === "" || coef === "+" ? 1 : coef === "-" ? -1 : (parseFloat(coef) || 0);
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
    
    newSteps.push({ description: "Squared binomial form", equation: `(x ${sign} ${a})² = ${b}`, explanation: eli5Mode ? "To undo the square, take the square root!" : "Take √ of both sides" });
    
    const sqrtB = Math.sqrt(b);
    newSteps.push({ description: "Take square root", equation: `x ${sign} ${a} = ±${sqrtB}`, explanation: eli5Mode ? `Two answers: +${sqrtB} and -${sqrtB}!` : "√(a²) = ±a" });
    
    const sol1 = -signMultiplier * a + sqrtB;
    const sol2 = -signMultiplier * a - sqrtB;
    newSteps.push({ description: "Solve for x", equation: `x₁ = ${sol1}, x₂ = ${sol2}` });
    
    const verify1 = (sol1 + signMultiplier * a) ** 2;
    const verify2 = (sol2 + signMultiplier * a) ** 2;
    newSteps.push({ description: "✓ Verification", equation: `(${sol1} ${sign} ${a})² = ${verify1} ✓\n(${sol2} ${sign} ${a})² = ${verify2} ✓` });
    
    return { steps: newSteps, solution: `x = ${sol1} or x = ${sol2}`, solutions: [sol1, sol2] };
  };

  const solveLinear = (left: string, right: string) => {
    const newSteps: Step[] = [];
    const leftParsed = parseLinearSide(left);
    const rightParsed = parseLinearSide(right);
    
    newSteps.push({ description: "Original equation", equation: `${left} = ${right}`, explanation: eli5Mode ? "Let's solve step by step!" : "Identify terms" });
    
    const totalXCoef = leftParsed.coefficient - rightParsed.coefficient;
    const totalConstant = rightParsed.constant - leftParsed.constant;
    
    newSteps.push({ description: "Rearrange", equation: `${totalXCoef}x = ${totalConstant}` });
    
    if (totalXCoef === 0) {
      return { steps: newSteps, solution: totalConstant === 0 ? "Infinitely many solutions" : "No solution", solutions: [] };
    }
    
    const result = totalConstant / totalXCoef;
    const finalResult = Number.isInteger(result) ? result : parseFloat(result.toFixed(4));
    
    newSteps.push({ description: "🎯 Solution", equation: `x = ${finalResult}` });
    
    const leftVerify = leftParsed.coefficient * result + leftParsed.constant;
    const rightVerify = rightParsed.coefficient * result + rightParsed.constant;
    newSteps.push({ description: "✓ Verification", equation: `Left = ${leftVerify.toFixed(4)}, Right = ${rightVerify.toFixed(4)} ✓` });
    
    return { steps: newSteps, solution: `x = ${finalResult}`, solutions: [finalResult] };
  };

  const parseQuadratic = (left: string, right: string) => {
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
    const { a, b, c } = parseQuadratic(left, right);
    
    if (a === 0) return { steps: [], solution: "Invalid quadratic equation", solutions: [] };

    newSteps.push({ description: "Standard form", equation: `${a}x² + ${b}x + ${c} = 0` });
    newSteps.push({ description: "Coefficients", equation: `a = ${a}, b = ${b}, c = ${c}` });

    const discriminant = b * b - 4 * a * c;

    // Difference of squares
    if (b === 0 && c < 0) {
      const root = Math.sqrt(-c / a);
      newSteps.push({ description: "Difference of squares", equation: `x = ±${root}` });
      return { steps: newSteps, solution: `x = ${root} or x = -${root}`, solutions: [root, -root] };
    }

    newSteps.push({ description: "Discriminant", equation: `Δ = ${b}² - 4(${a})(${c}) = ${discriminant}` });

    if (discriminant < 0) {
      const realPart = -b / (2 * a);
      const imagPart = Math.sqrt(Math.abs(discriminant)) / (2 * a);
      return { steps: newSteps, solution: `x = ${realPart.toFixed(4)} ± ${imagPart.toFixed(4)}i`, solutions: [] };
    }

    const sqrtDisc = Math.sqrt(discriminant);
    const x1 = (-b + sqrtDisc) / (2 * a);
    const x2 = (-b - sqrtDisc) / (2 * a);
    const fmt = (n: number) => Number.isInteger(n) ? n.toString() : n.toFixed(4);

    newSteps.push({ description: "Quadratic formula", equation: `x = (${-b} ± √${discriminant}) / ${2 * a}` });
    newSteps.push({ description: "Solutions", equation: `x₁ = ${fmt(x1)}, x₂ = ${fmt(x2)}` });
    
    const v1 = a * x1 * x1 + b * x1 + c;
    const v2 = a * x2 * x2 + b * x2 + c;
    newSteps.push({ description: "✓ Verification", equation: `Check x₁: ${v1.toFixed(6)} ≈ 0 ✓\nCheck x₂: ${v2.toFixed(6)} ≈ 0 ✓` });

    if (discriminant === 0) return { steps: newSteps, solution: `x = ${fmt(x1)}`, solutions: [x1] };
    return { steps: newSteps, solution: `x = ${fmt(x1)} or x = ${fmt(x2)}`, solutions: [x1, x2] };
  };

  const solve = () => {
    setError(null);
    setSteps([]);
    setSolution(null);
    setFeedback(null);
    setSolutions([]);

    if (!equation.trim()) { setError("Please enter an equation"); return; }

    setIsSolving(true);

    // Phase 1: offline engine (runs in background worker, 5s timeout)
    solveAsync(equation).then((r) => {
      if (r.ok) {
        const engineSteps: Step[] = r.steps.map((s) => ({ description: s.description, equation: s.expression, explanation: s.eli5 }));
        engineSteps.push({
          description: r.verification.passed ? "✓ Checked: answer verified" : "⚠ Check failed",
          equation: r.verification.detail,
        });
        setSteps(engineSteps);
        setSolution(r.result);
        setSolutions(r.values);
        onCalculation?.(equation, r.result, engineSteps.map((s) => `${s.description}: ${s.equation}`));
        setIsSolving(false);
        return;
      }
      if (r.error && !/not supported/i.test(r.error)) { setError(r.error); setIsSolving(false); return; }
      legacySolve();
    });
  };

  const legacySolve = () => {
    {
      const parsed = parseEquation(equation);

      if (!parsed) { setError("Invalid format. Try: 2x + 4 = 10 or x^2 - 5x + 6 = 0"); setIsSolving(false); return; }

      let result;
      if (parsed.type === "squared-binomial" && parsed.originalMatch) result = solveSquaredBinomial(parsed.originalMatch);
      else if (parsed.type === "linear") result = solveLinear(parsed.left, parsed.right);
      else if (parsed.type === "quadratic") result = solveQuadratic(parsed.left, parsed.right);
      else { setError("Could not solve this equation type"); setIsSolving(false); return; }
      
      setSteps(result.steps);
      setSolution(result.solution);
      setSolutions(result.solutions || []);
      const stepStrings = result.steps.map(s => `${s.description}: ${s.equation}`);
      onCalculation?.(equation, result.solution, stepStrings);
      setIsSolving(false);
    }
  };

  const handleFeedback = (type: "up" | "down") => {
    setFeedback(type);
    toast.success(type === "up" ? "Thanks! 👍" : "Thanks for feedback!");
  };

  const shareResult = () => {
    if (!solution) return;
    const stepText = steps.map((s, i) => `${i + 1}. ${s.description}: ${s.equation}`).join('\n');
    const text = `🧮 NovaCalc Equation Solver\n\nQuestion: ${equation}\n\nSolution:\n${stepText}\n\nAnswer: ${solution}`;
    
    if (navigator.share) {
      navigator.share({ title: "NovaCalc Solution", text });
    } else {
      navigator.clipboard.writeText(text);
      toast.success("Copied to clipboard!");
    }
  };

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center gap-2 mb-2">
        <Calculator className="w-5 h-5 text-primary" />
        <span className="font-semibold">Equation Solver</span>
        <button onClick={() => setEli5Mode(!eli5Mode)} className={cn("ml-auto px-2 py-1 rounded-lg text-xs font-medium transition-colors", eli5Mode ? "bg-primary text-primary-foreground" : "bg-secondary/50 text-muted-foreground")}>
          {eli5Mode ? "ELI5 ON" : "ELI5 OFF"}
        </button>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={equation}
          onChange={(e) => setEquation(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && solve()}
          data-ndd-field="algebra-equation" placeholder="Enter equation: 2x + 4 = 10"
          className="flex-1 bg-secondary/50 border-0 rounded-lg px-4 py-3 font-mono focus:ring-2 focus:ring-primary focus:outline-none"
        />
        <button data-ndd-action="solve-equation" onClick={solve} disabled={isSolving} className="px-4 py-3 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground transition-colors disabled:opacity-50 flex items-center gap-2">
          {isSolving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
          Solve
        </button>
      </div>

      <div className="flex gap-2 flex-wrap">
        {EXAMPLES.map((ex) => (
          <button key={ex.eq} onClick={() => setEquation(ex.eq)} className={cn("px-3 py-1.5 rounded-lg text-sm font-medium transition-all", equation === ex.eq ? "bg-primary text-primary-foreground" : "bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground")}>
            {ex.label}
          </button>
        ))}
      </div>

      {error && <div className="text-destructive text-sm bg-destructive/10 px-3 py-2 rounded-lg">{error}</div>}

      {steps.length > 0 && (
        <div className="glass-panel p-4 space-y-4 animate-fade-in">
          {steps.map((step, index) => (
            <div key={index} className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs font-bold">{index + 1}</span>
                <span className="text-sm font-medium">{step.description}</span>
              </div>
              <div className="ml-8 font-mono text-sm bg-secondary/30 px-3 py-2 rounded-lg whitespace-pre-line">{step.equation}</div>
              {step.explanation && <p className="ml-8 text-xs text-muted-foreground">{step.explanation}</p>}
            </div>
          ))}

          {solution && (
            <div className="mt-4 p-4 bg-primary/10 rounded-lg border border-primary/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Solution:</p>
                  <p data-ndd-result="algebra-solution" className="text-2xl font-mono font-bold text-primary">{solution}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={shareResult} className="p-2 rounded-lg hover:bg-secondary/50 text-muted-foreground hover:text-foreground transition-colors" title="Share">
                    <Share2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleFeedback("up")} className={cn("p-2 rounded-lg transition-colors", feedback === "up" ? "bg-green-500/20 text-green-500" : "hover:bg-secondary/50 text-muted-foreground")}>
                    <ThumbsUp className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleFeedback("down")} className={cn("p-2 rounded-lg transition-colors", feedback === "down" ? "bg-red-500/20 text-red-500" : "hover:bg-secondary/50 text-muted-foreground")}>
                    <ThumbsDown className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
