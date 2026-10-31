// NovaCalc offline engine: Input → Clean-up → Parse → Classify → Solve → Steps → Verify → Format
import { normalize } from "./normalizer";
import { classify } from "./classifier";
import { solveArithmetic } from "./solvers/arithmetic";
import { solveLinear, solveQuadratic } from "./solvers/equations";
import { EngineResult } from "./types";

export * from "./types";
export { normalize };

export function solve(input: string): EngineResult {
  let normalized = "";
  try {
    normalized = normalize(input);
    if (!normalized) throw new Error("Please enter a problem");
    const type = classify(normalized);
    switch (type) {
      case "arithmetic": return solveArithmetic(input, normalized);
      case "linear_equation": return solveLinear(input, normalized);
      case "quadratic_equation": return solveQuadratic(input, normalized);
      default:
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
