import { useState, useMemo, useCallback } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, ReferenceLine, Tooltip } from "recharts";
import { cn } from "@/lib/utils";
import { Trash2, Info, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";

interface GraphingCalculatorProps {
  className?: string;
  onCalculationDone?: (expression: string, result: string) => void;
}

const EXAMPLES = [
  { equation: "x^2", label: "Parabola (x²)" },
  { equation: "sin(x)", label: "Sine Wave" },
  { equation: "cos(x)", label: "Cosine" },
  { equation: "2*x + 1", label: "Linear" },
  { equation: "x^3", label: "Cubic" },
  { equation: "abs(x)", label: "Absolute" },
  { equation: "sqrt(x)", label: "Square Root" },
  { equation: "1/x", label: "Reciprocal" },
];

export function GraphingCalculator({ className, onCalculationDone }: GraphingCalculatorProps) {
  const [equation, setEquation] = useState("x^2");
  const [xMinInput, setXMinInput] = useState("-10");
  const [xMaxInput, setXMaxInput] = useState("10");
  const [error, setError] = useState<string | null>(null);
  const [explanation, setExplanation] = useState<string | null>(null);

  const xMin = parseFloat(xMinInput) || -10;
  const xMax = parseFloat(xMaxInput) || 10;

  const evaluateEquation = useCallback((x: number, eq: string): number | null => {
    try {
      // Replace common math functions with proper JavaScript equivalents
      let parsed = eq
        .replace(/\^/g, "**")
        .replace(/sin\s*\(/g, "Math.sin(")
        .replace(/cos\s*\(/g, "Math.cos(")
        .replace(/tan\s*\(/g, "Math.tan(")
        .replace(/sqrt\s*\(/g, "Math.sqrt(")
        .replace(/abs\s*\(/g, "Math.abs(")
        .replace(/log\s*\(/g, "Math.log10(")
        .replace(/ln\s*\(/g, "Math.log(")
        .replace(/exp\s*\(/g, "Math.exp(")
        .replace(/floor\s*\(/g, "Math.floor(")
        .replace(/ceil\s*\(/g, "Math.ceil(")
        .replace(/round\s*\(/g, "Math.round(")
        .replace(/\bpi\b/gi, "Math.PI")
        .replace(/\be\b(?!\w)/g, "Math.E")
        // Handle implicit multiplication
        .replace(/(\d)([a-zA-Z])/g, "$1*$2")
        .replace(/(\))(\d)/g, "$1*$2")
        .replace(/(\d)\(/g, "$1*(")
        .replace(/\)([a-zA-Z])/g, ")*$1")
        .replace(/([a-zA-Z])\(/g, "$1*(")
        .replace(/\)\(/g, ")*(");

      // Create and execute the function
      const func = new Function("x", `"use strict"; return ${parsed}`);
      const result = func(x);
      
      // Check for valid number
      if (typeof result === "number" && isFinite(result) && !isNaN(result)) {
        return result;
      }
      return null;
    } catch {
      return null;
    }
  }, []);

  const data = useMemo(() => {
    setError(null);
    const points: { x: number; y: number | null }[] = [];
    const numPoints = 300;
    const step = (xMax - xMin) / numPoints;

    for (let i = 0; i <= numPoints; i++) {
      const x = xMin + i * step;
      const y = evaluateEquation(x, equation);
      points.push({ x: parseFloat(x.toFixed(6)), y });
    }

    // Check if all points are null
    if (points.every((p) => p.y === null)) {
      setError("Invalid equation. Try: x^2, sin(x), 2*x+1, abs(x), sqrt(x)");
    }

    return points;
  }, [equation, xMin, xMax, evaluateEquation]);

  const getExplanation = () => {
    const eq = equation.toLowerCase().trim();
    let desc = "";

    if (eq.includes("x^2") || eq.includes("x**2")) {
      desc = `📊 QUADRATIC FUNCTION (Parabola)

• Shape: U-shaped curve (parabola)
• Vertex: The lowest/highest point of the curve
• When coefficient is positive → opens upward (minimum)
• When coefficient is negative → opens downward (maximum)
• Symmetry: Always symmetric around its vertex
• Example: y = x² has vertex at (0, 0)

🔢 How to find the vertex:
For y = ax² + bx + c, vertex x = -b/(2a)`;
    } else if (eq.includes("x^3") || eq.includes("x**3")) {
      desc = `📊 CUBIC FUNCTION

• Shape: S-curve that passes through the origin
• Can have 0, 1, or 2 turning points
• Always has exactly one inflection point
• Extends from -∞ to +∞ on both axes
• Example: y = x³ passes through (0,0), (-1,-1), (1,1)

🔢 Properties:
• Odd function: f(-x) = -f(x)
• No maximum or minimum bounds`;
    } else if (eq.includes("sin")) {
      desc = `📊 SINE FUNCTION

• Shape: Smooth wave oscillating between -1 and 1
• Period: 2π (≈ 6.28) - one complete wave cycle
• Starts at 0 when x = 0
• Maximum at π/2, minimum at 3π/2
• Used in: physics, sound waves, circular motion

🔢 Key values:
• sin(0°) = 0
• sin(90°) = 1
• sin(180°) = 0
• sin(270°) = -1`;
    } else if (eq.includes("cos")) {
      desc = `📊 COSINE FUNCTION

• Shape: Wave identical to sine, but shifted left by π/2
• Range: [-1, 1]
• Period: 2π (≈ 6.28)
• Starts at 1 when x = 0
• Used in: physics, engineering, signal processing

🔢 Key values:
• cos(0°) = 1
• cos(90°) = 0
• cos(180°) = -1
• cos(270°) = 0`;
    } else if (eq.includes("tan")) {
      desc = `📊 TANGENT FUNCTION

• Shape: Repeating curve with vertical asymptotes
• Period: π (≈ 3.14)
• Undefined at x = ±π/2, ±3π/2, etc.
• Range: all real numbers (-∞ to +∞)
• tan(x) = sin(x)/cos(x)

⚠️ Asymptotes:
Vertical lines where the function is undefined`;
    } else if (eq.includes("sqrt")) {
      desc = `📊 SQUARE ROOT FUNCTION

• Domain: x ≥ 0 (only positive numbers have real square roots)
• Range: y ≥ 0
• Shape: Starts at origin, curves upward, flattens as x increases
• Inverse of y = x² (for x ≥ 0)

🔢 Key points:
• √0 = 0
• √1 = 1
• √4 = 2
• √9 = 3`;
    } else if (eq.includes("abs")) {
      desc = `📊 ABSOLUTE VALUE FUNCTION

• Shape: V-shaped graph
• Always returns non-negative values
• |x| = x when x ≥ 0
• |x| = -x when x < 0
• Vertex at origin (0, 0)

🔢 Examples:
• |5| = 5
• |-5| = 5
• |0| = 0`;
    } else if (eq.includes("log") || eq.includes("ln")) {
      desc = `📊 LOGARITHMIC FUNCTION

• Domain: x > 0 (only positive numbers)
• Range: all real numbers
• Inverse of exponential function
• Crosses x-axis at x = 1
• log₁₀(x): base 10 logarithm
• ln(x): natural logarithm (base e)

🔢 Key properties:
• log(1) = 0
• log(10) = 1 (for log₁₀)
• ln(e) = 1`;
    } else if (eq.includes("1/x") || eq.includes("x^-1")) {
      desc = `📊 RECIPROCAL FUNCTION

• Shape: Two separate curves (hyperbola)
• Asymptotes: x = 0 (vertical) and y = 0 (horizontal)
• Domain: all x ≠ 0
• Range: all y ≠ 0
• Symmetric about origin

🔢 Behavior:
• As x → ∞, y → 0
• As x → 0⁺, y → +∞
• As x → 0⁻, y → -∞`;
    } else if (/^\d*\.?\d*\s*\*?\s*x\s*[+-]/.test(eq) || /^x\s*[+-]/.test(eq)) {
      desc = `📊 LINEAR FUNCTION (y = mx + b)

• Shape: Straight line
• m = slope (steepness of the line)
• b = y-intercept (where line crosses y-axis)
• Positive slope → line goes up from left to right
• Negative slope → line goes down from left to right

🔢 Slope formula:
m = (y₂ - y₁) / (x₂ - x₁)`;
    } else {
      desc = `📊 FUNCTION GRAPHING

Enter any mathematical function of x to visualize it.

Common functions to try:
• x^2 - Parabola
• sin(x), cos(x), tan(x) - Trigonometry
• sqrt(x) - Square root
• abs(x) - Absolute value
• log(x), ln(x) - Logarithms
• 2*x + 1 - Linear
• 1/x - Reciprocal

💡 Tips:
• Use * for multiplication
• Use ^ or ** for powers
• Use parentheses for grouping`;
    }

    setExplanation(desc);
  };

  const resetRange = () => {
    setXMinInput("-10");
    setXMaxInput("10");
  };

  const zoomIn = () => {
    const center = (xMin + xMax) / 2;
    const range = (xMax - xMin) / 4;
    setXMinInput((center - range).toString());
    setXMaxInput((center + range).toString());
  };

  const zoomOut = () => {
    const center = (xMin + xMax) / 2;
    const range = (xMax - xMin);
    setXMinInput((center - range).toString());
    setXMaxInput((center + range).toString());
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
          className="p-3 rounded-lg bg-calc-function hover:bg-calc-function-hover text-foreground transition-colors"
          title="Explain equation"
        >
          <Info className="w-5 h-5" />
        </button>
        <button
          onClick={() => { setEquation(""); setExplanation(null); }}
          className="p-3 rounded-lg bg-destructive/20 hover:bg-destructive/30 text-destructive transition-colors"
          title="Clear equation"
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
      <div className="flex gap-4 items-center flex-wrap">
        <div className="flex items-center gap-2">
          <label className="text-sm text-muted-foreground">X Range:</label>
          <input
            type="text"
            value={xMinInput}
            onChange={(e) => setXMinInput(e.target.value)}
            className="w-20 bg-secondary/50 border-0 rounded-lg px-2 py-1 text-sm font-mono focus:ring-2 focus:ring-primary focus:outline-none text-center"
            placeholder="-10"
          />
          <span className="text-muted-foreground">to</span>
          <input
            type="text"
            value={xMaxInput}
            onChange={(e) => setXMaxInput(e.target.value)}
            className="w-20 bg-secondary/50 border-0 rounded-lg px-2 py-1 text-sm font-mono focus:ring-2 focus:ring-primary focus:outline-none text-center"
            placeholder="10"
          />
        </div>
        <div className="flex gap-1">
          <button
            onClick={zoomIn}
            className="p-1.5 rounded-lg bg-secondary/50 hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
            title="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={zoomOut}
            className="p-1.5 rounded-lg bg-secondary/50 hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
            title="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={resetRange}
            className="p-1.5 rounded-lg bg-secondary/50 hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
            title="Reset range"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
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
        <div className="glass-panel p-4 text-sm animate-fade-in max-h-[200px] overflow-y-auto scrollbar-thin">
          <p className="font-medium text-primary mb-2">📖 Function Explained:</p>
          <p className="text-muted-foreground whitespace-pre-line leading-relaxed">
            {explanation}
          </p>
        </div>
      )}

      {/* Graph */}
      <div className="glass-panel p-4 h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
            <XAxis 
              dataKey="x" 
              stroke="hsl(var(--muted-foreground))"
              tick={{ fontSize: 11 }}
              tickFormatter={(v) => v.toFixed(1)}
              domain={[xMin, xMax]}
            />
            <YAxis 
              stroke="hsl(var(--muted-foreground))"
              tick={{ fontSize: 11 }}
              domain={['auto', 'auto']}
              tickFormatter={(v) => typeof v === 'number' ? v.toFixed(1) : v}
            />
            <Tooltip 
              content={({ active, payload }) => {
                if (active && payload && payload.length > 0) {
                  const point = payload[0].payload;
                  if (point.y !== null) {
                    return (
                      <div className="bg-background/95 border border-border rounded-lg px-3 py-2 text-sm">
                        <p className="font-mono">x = {point.x.toFixed(4)}</p>
                        <p className="font-mono text-primary">y = {point.y.toFixed(4)}</p>
                      </div>
                    );
                  }
                }
                return null;
              }}
            />
            <ReferenceLine x={0} stroke="hsl(var(--muted-foreground))" strokeWidth={1} opacity={0.7} />
            <ReferenceLine y={0} stroke="hsl(var(--muted-foreground))" strokeWidth={1} opacity={0.7} />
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

      {/* Current equation display */}
      <div className="text-center text-sm text-muted-foreground">
        Graphing: <span className="font-mono text-primary">y = {equation}</span>
      </div>
    </div>
  );
}
