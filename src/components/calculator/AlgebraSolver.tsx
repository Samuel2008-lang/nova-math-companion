import { useState } from "react";
import { cn } from "@/lib/utils";
import { Calculator, ChevronRight, Sparkles } from "lucide-react";

interface Step {
  description: string;
  equation: string;
}

interface AlgebraSolverProps {
  className?: string;
}

const EXAMPLES = [
  { eq: "2x + 4 = 10", label: "Linear" },
  { eq: "x^2 - 5x + 6 = 0", label: "Quadratic" },
  { eq: "3x - 9 = 0", label: "Simple" },
  { eq: "x^2 + 4x + 4 = 0", label: "Perfect Square" },
  { eq: "x^2 - 16 = 0", label: "Difference of Squares" },
];

export function AlgebraSolver({ className }: AlgebraSolverProps) {
  const [equation, setEquation] = useState("");
  const [steps, setSteps] = useState<Step[]>([]);
  const [solution, setSolution] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const parseEquation = (eq: string) => {
    // Remove spaces
    eq = eq.replace(/\s/g, "");
    
    // Check if it's a linear equation (ax + b = c)
    const linearMatch = eq.match(/^(-?\d*)x([+-]\d+)?=(-?\d+)$/);
    if (linearMatch) {
      return { type: "linear" as const, match: linearMatch };
    }

    // Check if it's a quadratic (ax^2 + bx + c = 0)
    const quadraticMatch = eq.match(/^(-?\d*)x\^2([+-]\d*x)?([+-]\d+)?=0$/);
    if (quadraticMatch) {
      return { type: "quadratic" as const, match: quadraticMatch };
    }

    // Try more flexible quadratic parsing
    const flexQuadMatch = eq.match(/^(-?\d*)x\^2([+-]\d*)x([+-]\d+)=0$/);
    if (flexQuadMatch) {
      return { type: "quadratic-flex" as const, match: flexQuadMatch };
    }

    return null;
  };

  const solveLinear = (match: RegExpMatchArray) => {
    const newSteps: Step[] = [];
    
    // Parse coefficients
    let a = match[1] === "" || match[1] === "+" ? 1 : match[1] === "-" ? -1 : parseInt(match[1]);
    let b = match[2] ? parseInt(match[2]) : 0;
    let c = parseInt(match[3]);

    newSteps.push({
      description: "Start with the original equation",
      equation: `${a}x ${b >= 0 ? "+" : ""} ${b} = ${c}`,
    });

    // Move constant to right side
    const rightSide = c - b;
    newSteps.push({
      description: `Subtract ${b} from both sides`,
      equation: `${a}x = ${c} ${b >= 0 ? "-" : "+"} ${Math.abs(b)} = ${rightSide}`,
    });

    // Divide by coefficient
    const result = rightSide / a;
    newSteps.push({
      description: `Divide both sides by ${a}`,
      equation: `x = ${rightSide} ÷ ${a} = ${result}`,
    });

    return { steps: newSteps, solution: `x = ${result}` };
  };

  const solveQuadratic = (a: number, b: number, c: number) => {
    const newSteps: Step[] = [];

    newSteps.push({
      description: "Identify the quadratic equation in standard form",
      equation: `${a}x² ${b >= 0 ? "+" : ""}${b}x ${c >= 0 ? "+" : ""}${c} = 0`,
    });

    newSteps.push({
      description: "Use the quadratic formula: x = (-b ± √(b²-4ac)) / 2a",
      equation: `a = ${a}, b = ${b}, c = ${c}`,
    });

    // Calculate discriminant
    const discriminant = b * b - 4 * a * c;
    newSteps.push({
      description: "Calculate the discriminant (b² - 4ac)",
      equation: `Δ = ${b}² - 4(${a})(${c}) = ${b * b} - ${4 * a * c} = ${discriminant}`,
    });

    if (discriminant < 0) {
      newSteps.push({
        description: "Since discriminant < 0, there are no real solutions",
        equation: "No real roots (complex solutions exist)",
      });
      return { steps: newSteps, solution: "No real solutions" };
    }

    if (discriminant === 0) {
      const x = -b / (2 * a);
      newSteps.push({
        description: "Since discriminant = 0, there is one repeated root",
        equation: `x = -${b} / (2 × ${a}) = ${x}`,
      });
      return { steps: newSteps, solution: `x = ${x}` };
    }

    const sqrtDiscriminant = Math.sqrt(discriminant);
    const x1 = (-b + sqrtDiscriminant) / (2 * a);
    const x2 = (-b - sqrtDiscriminant) / (2 * a);

    newSteps.push({
      description: "Calculate √Δ",
      equation: `√${discriminant} ≈ ${sqrtDiscriminant.toFixed(4)}`,
    });

    newSteps.push({
      description: "Apply the quadratic formula",
      equation: `x = (${-b} ± ${sqrtDiscriminant.toFixed(4)}) / ${2 * a}`,
    });

    newSteps.push({
      description: "Calculate both solutions",
      equation: `x₁ = ${x1.toFixed(4)}, x₂ = ${x2.toFixed(4)}`,
    });

    const x1Clean = Number.isInteger(x1) ? x1 : x1.toFixed(4);
    const x2Clean = Number.isInteger(x2) ? x2 : x2.toFixed(4);

    return { steps: newSteps, solution: `x = ${x1Clean} or x = ${x2Clean}` };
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
      setError("Cannot parse equation. Try formats like: 2x + 4 = 10 or x^2 - 5x + 6 = 0");
      return;
    }

    if (parsed.type === "linear") {
      const result = solveLinear(parsed.match);
      setSteps(result.steps);
      setSolution(result.solution);
    } else if (parsed.type === "quadratic" || parsed.type === "quadratic-flex") {
      const match = parsed.match;
      let a = match[1] === "" || match[1] === "+" ? 1 : match[1] === "-" ? -1 : parseInt(match[1]);
      let b = 0;
      let c = 0;

      if (parsed.type === "quadratic") {
        if (match[2]) {
          const bStr = match[2].replace("x", "");
          b = bStr === "+" || bStr === "" ? 1 : bStr === "-" ? -1 : parseInt(bStr);
        }
        c = match[3] ? parseInt(match[3]) : 0;
      } else {
        b = match[2] === "+" || match[2] === "" ? 1 : match[2] === "-" ? -1 : parseInt(match[2]);
        c = parseInt(match[3]);
      }

      const result = solveQuadratic(a, b, c);
      setSteps(result.steps);
      setSolution(result.solution);
    }
  };

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex gap-2">
        <input
          type="text"
          value={equation}
          onChange={(e) => setEquation(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && solve()}
          placeholder="Enter equation (e.g., 2x + 4 = 10)"
          className="flex-1 bg-secondary/50 border-0 rounded-lg px-4 py-3 font-mono text-lg focus:ring-2 focus:ring-primary focus:outline-none"
        />
        <button
          onClick={solve}
          className="px-4 py-3 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-medium transition-colors flex items-center gap-2"
        >
          <Calculator className="w-5 h-5" />
          Solve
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
        <div className="text-destructive text-sm bg-destructive/10 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Steps */}
      {steps.length > 0 && (
        <div className="glass-panel p-4 space-y-3">
          <p className="text-sm font-medium text-primary flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            Step-by-Step Solution
          </p>
          {steps.map((step, index) => (
            <div key={index} className="flex gap-3 animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary text-xs font-bold flex items-center justify-center">
                {index + 1}
              </div>
              <div className="flex-1">
                <p className="text-sm text-muted-foreground">{step.description}</p>
                <p className="font-mono text-foreground">{step.equation}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Final solution */}
      {solution && (
        <div className="glass-panel p-4 bg-primary/10 animate-fade-in">
          <p className="text-sm text-muted-foreground mb-1">Solution:</p>
          <p className="text-2xl font-mono font-bold text-primary">{solution}</p>
        </div>
      )}
    </div>
  );
}
