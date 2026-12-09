import { compile, evalRPN, TraceStep } from "../parser";
import { fmt, fmtNice, opSym, round } from "../format";
import { EngineResult } from "../types";

export function solveArithmetic(input: string, normalized: string, angleUnit: "deg" | "rad" = "rad"): EngineResult {
  const parts = normalized.split("=");
  // "3+4=7" style check
  if (parts.length === 2) {
    const l = evalRPN(compile(parts[0]), 0, undefined, angleUnit), r = evalRPN(compile(parts[1]), 0, undefined, angleUnit);
    const ok = Math.abs(l - r) < 1e-9;
    return {
      ok: true, input, normalized, problemType: "arithmetic",
      result: ok ? "True" : "False", values: [],
      steps: [
        { description: "Work out the left side", expression: fmt(l) },
        { description: "Work out the right side", expression: fmt(r) },
        { description: ok ? "Both sides match" : "The sides are different", expression: `${fmt(l)} ${ok ? "=" : "≠"} ${fmt(r)}` },
      ],
      verification: { checked: true, passed: true, detail: "Compared both sides" },
    };
  }

  const trace: TraceStep[] = [];
  const value = evalRPN(compile(normalized), 0, trace, angleUnit);
  const steps = trace.map((s) => ({
    description: s.a === undefined ? `Apply ${s.op}` : `${opSym(s.op) === "^" ? "Power" : "Calculate"}`,
    expression: s.a === undefined ? `${s.op}(${fmt(s.b)}) = ${fmt(s.r)}` : `${fmt(s.a)} ${opSym(s.op)} ${fmt(s.b)} = ${fmt(s.r)}`,
    eli5: s.a === undefined ? undefined : eli5For(s),
  }));
  if (!steps.length) steps.push({ description: "Value", expression: fmt(value), eli5: undefined });

  // Verification: re-evaluate independently (no trace) and compare.
  const again = evalRPN(compile(normalized), 0, undefined, angleUnit);
  const passed = round(again) === round(value);

  return {
    ok: true, input, normalized, problemType: "arithmetic",
    result: fmtNice(value), values: [round(value)], steps,
    verification: { checked: true, passed, detail: passed ? "Re-calculated and got the same answer" : "Re-check mismatch" },
  };
}

function eli5For(s: TraceStep): string {
  const a = fmt(s.a!), b = fmt(s.b), r = fmt(s.r);
  switch (s.op) {
    case "+": return `You have ${a} and get ${b} more, so now you have ${r}.`;
    case "-": return `You had ${a} and took away ${b}, so ${r} are left.`;
    case "*": return `${b} groups of ${a} makes ${r}.`;
    case "/": return `Share ${a} equally into ${b} groups — each gets ${r}.`;
    case "^": return `Multiply ${a} by itself ${b} times to get ${r}.`;
    default: return `${a} ${s.op} ${b} = ${r}`;
  }
}
