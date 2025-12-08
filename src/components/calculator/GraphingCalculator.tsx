import { useState, useMemo } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, ReferenceLine } from "recharts";
import { cn } from "@/lib/utils";
import { Play, Trash2, Info } from "lucide-react";

interface GraphingCalculatorProps {
  className?: string;
}

const EXAMPLES = [
  { equation: "x^2", label: "Parabola" },
  { equation: "sin(x)", label: "Sine Wave" },
  { equation: "cos(x)", label: "Cosine" },
  { equation: "2*x + 1", label: "Linear" },
  { equation: "x^3", label: "Cubic" },
];

export function GraphingCalculator({ className }: GraphingCalculatorProps) {
  const [equation, setEquation] = useState("x^2");
  const [xMin, setXMin] = useState(-10);
  const [xMax, setXMax] = useState(10);
  const [error, setError] = useState<string | null>(null);
  const [explanation, setExplanation] = useState<string | null>(null);

  const evaluateEquation = (x: number, eq: string): number | null => {
    try {
      // Replace common math functions
      let parsed = eq
        .replace(/\^/g, "**")
        .replace(/sin\(/g, "Math.sin(")
        .replace(/cos\(/g, "Math.cos(")
        .replace(/tan\(/g, "Math.tan(")
        .replace(/sqrt\(/g, "Math.sqrt(")
        .replace(/abs\(/g, "Math.abs(")
        .replace(/log\(/g, "Math.log10(")
        .replace(/ln\(/g, "Math.log(")
        .replace(/pi/g, "Math.PI")
        .replace(/e(?![a-z])/g, "Math.E")
        .replace(/(\d)(x)/g, "$1*x")
        .replace(/(x)(\d)/g, "x*$2")
        .replace(/\)(x)/g, ")*x")
        .replace(/(x)\(/g, "x*(");

      const func = new Function("x", `return ${parsed}`);
      const result = func(x);
      return isFinite(result) ? result : null;
    } catch {
      return null;
    }
  };

  const data = useMemo(() => {
    setError(null);
    const points: { x: number; y: number | null }[] = [];
    const step = (xMax - xMin) / 200;

    for (let x = xMin; x <= xMax; x += step) {
      const y = evaluateEquation(x, equation);
      points.push({ x: parseFloat(x.toFixed(4)), y });
    }

    if (points.every((p) => p.y === null)) {
      setError("Invalid equation. Try: x^2, sin(x), 2*x+1");
    }

    return points;
  }, [equation, xMin, xMax]);

  const getExplanation = () => {
    const eq = equation.toLowerCase().trim();
    let desc = "";

    if (eq.includes("x^2") || eq.includes("x**2")) {
      desc = "This is a QUADRATIC function (parabola). The graph is U-shaped. When the coefficient of x² is positive, it opens upward; negative opens downward. The vertex is the minimum/maximum point.";
    } else if (eq.includes("x^3") || eq.includes("x**3")) {
      desc = "This is a CUBIC function. The graph has an S-shape, passing through the origin if there's no constant term. It can have up to 2 turning points.";
    } else if (eq.includes("sin")) {
      desc = "This is a SINE function. It oscillates between -1 and 1, with a period of 2π (≈6.28). The wave starts at 0 when x=0.";
    } else if (eq.includes("cos")) {
      desc = "This is a COSINE function. Like sine, it oscillates between -1 and 1 with period 2π, but starts at 1 when x=0.";
    } else if (eq.includes("tan")) {
      desc = "This is a TANGENT function. It has vertical asymptotes at x = ±π/2, ±3π/2, etc. The function is undefined at these points.";
    } else if (eq.includes("sqrt")) {
      desc = "This is a SQUARE ROOT function. It only exists for x ≥ 0 and grows slowly as x increases. The graph curves and flattens.";
    } else if (eq.includes("log") || eq.includes("ln")) {
      desc = "This is a LOGARITHMIC function. It only exists for x > 0, crosses the x-axis at x=1, and grows slowly. It's the inverse of exponential functions.";
    } else if (eq.includes("*x") || eq.match(/^\d*x[+-]?\d*$/)) {
      desc = "This is a LINEAR function (y = mx + b). The graph is a straight line. The coefficient of x is the slope, and the constant is the y-intercept.";
    } else {
      desc = "Enter a function of x to see its graph. Try: x^2, sin(x), cos(x), sqrt(x), log(x), or combinations like 2*x^2 + 3*x - 1";
    }

    setExplanation(desc);
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* Input area */}
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-mono">
            y =
          </span>
          <input
            type="text"
            value={equation}
            onChange={(e) => setEquation(e.target.value)}
            placeholder="Enter equation (e.g., x^2 + 2*x + 1)"
            className="w-full bg-secondary/50 border-0 rounded-lg pl-12 pr-4 py-3 font-mono text-lg focus:ring-2 focus:ring-primary focus:outline-none"
          />
        </div>
        <button
          onClick={getExplanation}
          className="p-3 rounded-lg bg-calc-function hover:bg-calc-function-hover text-white transition-colors"
          title="Explain equation"
        >
          <Info className="w-5 h-5" />
        </button>
        <button
          onClick={() => setEquation("")}
          className="p-3 rounded-lg bg-destructive/20 hover:bg-destructive/30 text-destructive transition-colors"
        >
          <Trash2 className="w-5 h-5" />
        </button>
      </div>

      {/* Quick examples */}
      <div className="flex gap-2 flex-wrap">
        {EXAMPLES.map((ex) => (
          <button
            key={ex.equation}
            onClick={() => setEquation(ex.equation)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-sm font-medium transition-all",
              equation === ex.equation
                ? "bg-primary text-primary-foreground"
                : "bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground"
            )}
          >
            {ex.label}
          </button>
        ))}
      </div>

      {/* Range controls */}
      <div className="flex gap-4 items-center">
        <div className="flex items-center gap-2">
          <label className="text-sm text-muted-foreground">X Range:</label>
          <input
            type="number"
            value={xMin}
            onChange={(e) => setXMin(Number(e.target.value))}
            className="w-16 bg-secondary/50 border-0 rounded-lg px-2 py-1 text-sm font-mono focus:ring-2 focus:ring-primary focus:outline-none"
          />
          <span className="text-muted-foreground">to</span>
          <input
            type="number"
            value={xMax}
            onChange={(e) => setXMax(Number(e.target.value))}
            className="w-16 bg-secondary/50 border-0 rounded-lg px-2 py-1 text-sm font-mono focus:ring-2 focus:ring-primary focus:outline-none"
          />
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="text-destructive text-sm bg-destructive/10 px-3 py-2 rounded-lg">
          {error}
        </div>
      )}

      {/* Explanation */}
      {explanation && (
        <div className="glass-panel p-4 text-sm animate-fade-in">
          <p className="font-medium text-primary mb-1">Equation Explained:</p>
          <p className="text-muted-foreground leading-relaxed">{explanation}</p>
        </div>
      )}

      {/* Graph */}
      <div className="glass-panel p-4 h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis 
              dataKey="x" 
              stroke="hsl(var(--muted-foreground))"
              tick={{ fontSize: 12 }}
              tickFormatter={(v) => v.toFixed(1)}
            />
            <YAxis 
              stroke="hsl(var(--muted-foreground))"
              tick={{ fontSize: 12 }}
              domain={['auto', 'auto']}
            />
            <ReferenceLine x={0} stroke="hsl(var(--muted-foreground))" strokeWidth={1} />
            <ReferenceLine y={0} stroke="hsl(var(--muted-foreground))" strokeWidth={1} />
            <Line
              type="monotone"
              dataKey="y"
              stroke="hsl(var(--primary))"
              strokeWidth={2}
              dot={false}
              connectNulls={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
