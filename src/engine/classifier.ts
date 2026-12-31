import { compile, evalRPN, hasVar } from "./parser";
import { ProblemType, EngineError } from "./types";

const near = (a: number, b: number) => Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));

/** Polynomial coefficients [c, b, a] of f(x)=L-R, if degree ≤ 2; null otherwise. */
export function polyCoeffs(left: string, right: string): { a: number; b: number; c: number } | null {
  const L = compile(left), R = compile(right);
  const f = (x: number) => evalRPN(L, x) - evalRPN(R, x);
  const f0 = f(0), f1 = f(1), fm1 = f(-1);
  const c = f0;
  const a = (f1 + fm1 - 2 * f0) / 2;
  const b = (f1 - fm1) / 2;
  // Validate at extra points to confirm it's really a ≤2 degree polynomial
  for (const x of [2, -3, 0.5, 7]) {
    if (!near(f(x), a * x * x + b * x + c)) return null;
  }
  return { a, b, c };
}

export function classify(normalized: string): ProblemType {
  const parts = normalized.split("=");
  if (parts.length > 2) throw new EngineError("Only one '=' sign is allowed");
  if (parts.length === 1) {
    if (hasVar(compile(parts[0]))) return "unsupported";
    return "arithmetic";
  }
  const [l, r] = parts;
  if (!l || !r) throw new EngineError("Both sides of '=' need something");
  if (!hasVar(compile(l)) && !hasVar(compile(r))) return "arithmetic";
  // If x appears somewhere the sample points can't evaluate (1/x, sqrt(x), log(x)...),
  // this is not a linear/quadratic equation. Say "unsupported" rather than showing
  // a misleading divide-by-zero or square-root error from a probe value.
  let p: ReturnType<typeof polyCoeffs>;
  try { p = polyCoeffs(l, r); } catch (e) {
    if (e instanceof EngineError) return "unsupported";
    throw e;
  }
  if (!p) return "unsupported";
  if (Math.abs(p.a) > 1e-12) return "quadratic_equation";
  return "linear_equation";
}
