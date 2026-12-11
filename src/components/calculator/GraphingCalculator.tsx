import { useState, useMemo, useCallback } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, ReferenceLine, Tooltip } from "recharts";
import { cn } from "@/lib/utils";
import { Trash2, Info, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";

interface GraphingCalculatorProps {
  className?: string;
  onCalculation?: (expression: string, result: string, steps?: string[]) => void;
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

export function GraphingCalculator({ className, onCalculation }: GraphingCalculatorProps) {
  const [equation, setEquation] = useState("x^2");
  const [xMinInput, setXMinInput] = useState("-10");
  const [xMaxInput, setXMaxInput] = useState("10");
  const [error, setError] = useState<string | null>(null);
  const [explanation, setExplanation] = useState<string | null>(null);

  const xMin = parseFloat(xMinInput) || -10;
  const xMax = parseFloat(xMaxInput) || 10;

  const evaluateEquation = useCallback((x: number, eq: string): number | null => {
    try {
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
        .replace(/(\d)([a-zA-Z])/g, "$1*$2")
        .replace(/(\))(\d)/g, "$1*$2")
        .replace(/(\d)\(/g, "$1*(")
        .replace(/\)([a-zA-Z])/g, ")*$1")
        .replace(/([a-zA-Z])\(/g, "$1*(")
        .replace(/\)\(/g, ")*(");

      const func = new Function("x", `"use strict"; return ${parsed}`);
      const result = func(x);
      
      if (typeof result === "number" && isFinite(result) && !isNaN(result)) return result;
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

    if (points.every((p) => p.y === null)) {
      setError("Invalid equation. Try: x^2, sin(x), 2*x+1");
    }

    onCalculation?.(`y = ${equation}`, `Graph [${xMin}, ${xMax}]`);
    return points;
  }, [equation, xMin, xMax, evaluateEquation]);

  const toggleExplanation = () => {
    if (explanation) { setExplanation(null); return; }
    const eq = equation.toLowerCase().trim();
    let desc = "";
    if (eq.includes("x^2") || eq.includes("x**2")) desc = `📊 QUADRATIC: U-shaped parabola. Vertex is the turning point.`;
    else if (eq.includes("x^3")) desc = `📊 CUBIC: S-curve through origin.`;
    else if (eq.includes("sin")) desc = `📊 SINE: Wave oscillating between -1 and 1, period 2π.`;
    else if (eq.includes("cos")) desc = `📊 COSINE: Wave like sine, shifted left by π/2.`;
    else if (eq.includes("tan")) desc = `📊 TANGENT: Repeating curve with vertical asymptotes.`;
    else if (eq.includes("sqrt")) desc = `📊 SQUARE ROOT: Domain x ≥ 0, inverse of y = x².`;
    else if (eq.includes("abs")) desc = `📊 ABSOLUTE VALUE: V-shaped graph.`;
    else if (eq.includes("log") || eq.includes("ln")) desc = `📊 LOGARITHMIC: Domain x > 0, inverse of exponential.`;
    else if (eq.includes("1/x")) desc = `📊 RECIPROCAL: Hyperbola with asymptotes x=0, y=0.`;
    else desc = `📊 Enter any function of x to visualize.`;
    setExplanation(desc);
  };

  const resetRange = () => { setXMinInput("-10"); setXMaxInput("10"); };
  const zoomIn = () => { const c = (xMin+xMax)/2, r = (xMax-xMin)/4; setXMinInput((c-r).toString()); setXMaxInput((c+r).toString()); };
  const zoomOut = () => { const c = (xMin+xMax)/2, r = (xMax-xMin); setXMinInput((c-r).toString()); setXMaxInput((c+r).toString()); };

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-mono">y =</span>
          <input type="text" value={equation} onChange={(e) => setEquation(e.target.value)} placeholder="Enter equation" data-ndd-field="graph-equation" className="ndd-graph-equation w-full bg-secondary/50 border-0 rounded-lg pl-12 pr-4 py-3 font-mono text-lg focus:ring-2 focus:ring-primary focus:outline-none" />
        </div>
        <button onClick={toggleExplanation} className={cn("p-3 rounded-lg transition-colors", explanation ? "bg-primary text-primary-foreground" : "bg-calc-function hover:bg-calc-function-hover text-foreground")} title="Toggle explanation">
          <Info className="w-5 h-5" />
        </button>
        <button onClick={() => { setEquation(""); setExplanation(null); }} className="p-3 rounded-lg bg-destructive/20 hover:bg-destructive/30 text-destructive transition-colors">
          <Trash2 className="w-5 h-5" />
        </button>
      </div>

      <div className="flex gap-2 flex-wrap">
        {EXAMPLES.map((ex) => (
          <button key={ex.equation} onClick={() => setEquation(ex.equation)} className={cn("px-3 py-1.5 rounded-lg text-sm font-medium transition-all", equation === ex.equation ? "bg-primary text-primary-foreground" : "bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground")}>
            {ex.label}
          </button>
        ))}
      </div>

      <div className="flex gap-4 items-center flex-wrap">
        <div className="flex items-center gap-2">
          <label className="text-sm text-muted-foreground">X Range:</label>
          <input type="text" value={xMinInput} onChange={(e) => setXMinInput(e.target.value)} className="w-20 bg-secondary/50 border-0 rounded-lg px-2 py-1 text-sm font-mono focus:ring-2 focus:ring-primary focus:outline-none text-center" />
          <span className="text-muted-foreground">to</span>
          <input type="text" value={xMaxInput} onChange={(e) => setXMaxInput(e.target.value)} className="w-20 bg-secondary/50 border-0 rounded-lg px-2 py-1 text-sm font-mono focus:ring-2 focus:ring-primary focus:outline-none text-center" />
        </div>
        <div className="flex gap-1">
          <button onClick={zoomIn} className="p-1.5 rounded-lg bg-secondary/50 hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"><ZoomIn className="w-4 h-4" /></button>
          <button onClick={zoomOut} className="p-1.5 rounded-lg bg-secondary/50 hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"><ZoomOut className="w-4 h-4" /></button>
          <button onClick={resetRange} className="p-1.5 rounded-lg bg-secondary/50 hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"><RotateCcw className="w-4 h-4" /></button>
        </div>
      </div>

      {error && <div className="text-destructive text-sm bg-destructive/10 px-3 py-2 rounded-lg">{error}</div>}
      {explanation && (
        <div className="glass-panel p-4 text-sm animate-fade-in">
          <p className="text-muted-foreground whitespace-pre-line leading-relaxed">{explanation}</p>
        </div>
      )}

      <div data-ndd-graph-output className="glass-panel p-4 h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
            <XAxis dataKey="x" stroke="hsl(var(--muted-foreground))" tick={{ fontSize: 11 }} tickFormatter={(v) => v.toFixed(1)} domain={[xMin, xMax]} />
            <YAxis stroke="hsl(var(--muted-foreground))" tick={{ fontSize: 11 }} domain={['auto', 'auto']} tickFormatter={(v) => typeof v === 'number' ? v.toFixed(1) : v} />
            <Tooltip content={({ active, payload }) => {
              if (active && payload && payload.length > 0) {
                const point = payload[0].payload;
                if (point.y !== null) return (<div className="bg-background/95 border border-border rounded-lg px-3 py-2 text-sm"><p className="font-mono">x = {point.x.toFixed(4)}</p><p className="font-mono text-primary">y = {point.y.toFixed(4)}</p></div>);
              }
              return null;
            }} />
            <ReferenceLine x={0} stroke="hsl(var(--muted-foreground))" strokeWidth={1} opacity={0.7} />
            <ReferenceLine y={0} stroke="hsl(var(--muted-foreground))" strokeWidth={1} opacity={0.7} />
            <Line type="monotone" dataKey="y" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} connectNulls={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="text-center text-sm text-muted-foreground">
        Graphing: <span className="font-mono text-primary">y = {equation}</span>
      </div>
    </div>
  );
}
