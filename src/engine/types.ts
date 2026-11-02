// Shared contract for every NovaCalc solver.
export type ProblemType =
  | "arithmetic"
  | "linear_equation"
  | "quadratic_equation"
  | "polynomial_equation"
  | "linear_system"
  | "inequality"
  | "factoring"
  | "radical"
  | "unsupported";

export interface Step {
  description: string;
  expression: string;
  /** Plain-language explanation for ELI5 mode */
  eli5?: string;
}

export interface Verification {
  checked: boolean;
  passed: boolean;
  detail: string;
}

export interface EngineResult {
  ok: boolean;
  input: string;
  normalized: string;
  problemType: ProblemType;
  /** Display answer, e.g. "12" or "x = 3" or "x = 2 or x = 3" */
  result: string;
  /** Numeric solutions (for equations) or the value (for arithmetic) */
  values: number[];
  steps: Step[];
  verification: Verification;
  error?: string;
}

export class EngineError extends Error {}
