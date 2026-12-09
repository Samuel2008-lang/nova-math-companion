// NovaCalc offline engine: Input → Clean-up → Parse → Classify → Solve → Steps → Verify → Format
import { normalize } from "./normalizer";
import { classify } from "./classifier";
import { solveArithmetic } from "./solvers/arithmetic";
import { solveLinear, solveQuadratic } from "./solvers/equations";
import { EngineResult } from "./types";
import { solveFactor, solvePolynomial, solveInequality, solveSystem, solveRadical, isInequality, isSystem, RADICAL, polyFromExpr } from "./solvers/algebra2";

export * from "./types";
export { normalize };

export interface SolveOptions { angleUnit?: "deg" | "rad"; }

export function solve(input: string, options: SolveOptions = {}): EngineResult {
  let normalized = "";
  try {
    let text = (input ?? "").replace(/≤/g, "<=").replace(/≥/g, ">=");
    const cmd = text.trim().match(/^(factori[sz]e|factor|simplify|solve)\b\s*:?\s*/i);
    const wantsFactor = !!cmd && /^factor/i.test(cmd[1]);
    if (cmd) text = text.trim().slice(cmd[0].length);
    text = text.replace(/\s+and\s+/gi, ", ");
    normalized = normalize(text);
    if (!normalized) throw new Error("Please enter a problem");
    if (RADICAL.test(normalized)) return solveRadical(input, normalized);
    if (isInequality(normalized)) return solveInequality(input, normalized);
    if (isSystem(normalized)) return solveSystem(input, normalized);
    if (wantsFactor) return solveFactor(input, normalized);
    if (!normalized.includes("=") && /x/.test(normalized.replace(/exp/g, ""))) {
      const c = polyFromExpr(normalized);
      if (c && c.length >= 3) return solveFactor(input, normalized);
    }
    const type = classify(normalized);
    switch (type) {
      case "arithmetic": return solveArithmetic(input, normalized, options.angleUnit ?? "rad");
      case "linear_equation": return solveLinear(input, normalized);
      case "quadratic_equation": return solveQuadratic(input, normalized);
      default:
        if (normalized.includes("=")) {
          try { return solvePolynomial(input, normalized); } catch { /* fall through */ }
        }
        return fail(input, normalized, "This type of problem isn't supported offline yet.", "unsupported");
    }
  } catch (e) {
    return fail(input, normalized, e instanceof Error ? e.message : "Could not understand the problem");
  }
}

function fail(input: string, normalized: string, error: string, problemType: EngineResult["problemType"] = "unsupported"): EngineResult {
  return {
    ok: false, input, normalized, problemType, result: "", values: [], steps: [],
    verification: { checked: false, passed: false, detail: "" }, error,
  };
}
