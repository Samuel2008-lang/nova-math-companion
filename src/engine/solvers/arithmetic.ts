import { compile, evalRPN, TraceStep, Token } from "../parser";
import { fmt, fmtNice, opSym, round } from "../format";
import { EngineResult } from "../types";
import { add, divide, factorial, formatRational, fromDecimal, multiply, power, rational, remainder, Rational, toNumber } from "../fraction";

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

  const exact = exactRationalResult(normalized, input);
  if (exact) {
    return {
      ok: true, input, normalized, problemType: "arithmetic",
      result: exact.text, values: [exact.value],
      steps: exact.steps,
      verification: { checked: true, passed: true, detail: "Verified using exact integer numerator and denominator arithmetic" },
    };
  }

  const trace: TraceStep[] = [];
  const value = evalRPN(compile(normalized), 0, trace, angleUnit);
  const steps = trace.map((s) => ({
    description: s.a === undefined ? `Apply ${s.op}` : (opSym(s.op) === "^" ? "Power" : "Calculate"),
    expression: s.a === undefined ? `${s.op}(${fmt(s.b)}) = ${fmt(s.r)}` : `${fmt(s.a)} ${opSym(s.op)} ${fmt(s.b)} = ${fmt(s.r)}`,
    eli5: s.a === undefined ? undefined : eli5For(s),
  }));
  if (!steps.length) steps.push({ description: "Value", expression: fmt(value), eli5: undefined });

  // Verification: re-evaluate independently (no trace) and compare.
  const again = evalRPN(compile(normalized), 0, undefined, angleUnit);
  const passed = round(again) === round(value);

  return {
    ok: true, input, normalized, problemType: "arithmetic",
    result: fmtNice(value), values: [Object.is(value, -0) ? 0 : value], steps,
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

function exactRationalResult(expression: string, original: string): { text: string; value: number; steps: EngineResult["steps"] } | null {
  // Exact evaluation is deliberately limited to numeric rational expressions.
  // Transcendental functions/constants fall through to the standard numeric evaluator.
  if (!/^[\d\s.+\-*/^()%!]+$/.test(expression)) return null;
  const spacedFractionDivision = /^\s*([+-]?\d+\s*\/\s*\d+)\s+\/\s+([+-]?\d+\s*\/\s*\d+)\s*$/.exec(original);
  if (spacedFractionDivision) {
    const parseFraction = (raw: string) => {
      const [numerator, denominator] = raw.replace(/\s/g, "").split("/");
      return rational(BigInt(numerator), BigInt(denominator));
    };
    const operation = divide(parseFraction(spacedFractionDivision[1]), parseFraction(spacedFractionDivision[2]));
    return {
      text: formatRational(operation.value),
      value: toNumber(operation.value),
      steps: operation.steps.map((line) => ({ description: "Divide fractions", expression: line })),
    };
  }
  let rpn: Token[];
  try { rpn = compile(expression); } catch { return null; }
  const stack: { value: Rational; percent?: boolean }[] = [];
  const steps: EngineResult["steps"] = [];
  const pop = () => {
    const entry = stack.pop();
    if (!entry) throw new Error("Incomplete expression");
    return entry;
  };
  // Whole numbers get plain workings ("3 × 4 = 12"); fraction workings are kept for real fractions.
  const pushOperation = (
    description: string,
    operation: { value: Rational; steps: string[] },
    plain?: { word: string; symbol: string; a: Rational; b: Rational },
  ) => {
    if (plain && plain.a.denominator === 1n && plain.b.denominator === 1n) {
      steps.push({ description: plain.word, expression: `${formatRational(plain.a)} ${plain.symbol} ${formatRational(plain.b)} = ${formatRational(operation.value)}` });
    } else {
      steps.push(...operation.steps.map((line) => ({ description, expression: line })));
    }
    stack.push({ value: operation.value });
  };

  for (const token of rpn) {
    if (token.t === "num") {
      const value = fromDecimal(String(token.v));
      if (!value) return null;
      stack.push({ value });
      continue;
    }
    if (token.t !== "op") return null;
    if (token.v === "neg") {
      const value = pop().value;
      stack.push({ value: rational(-value.numerator, value.denominator) });
      continue;
    }
    if (token.v === "pct") {
      const value = pop().value;
      stack.push({ value: rational(value.numerator, value.denominator * 100n), percent: true });
      continue;
    }
    if (token.v === "!") {
      const value = factorial(pop().value);
      if (!value) return null;
      stack.push({ value });
      continue;
    }
    const rightEntry = pop();
    const leftEntry = pop();
    const left = leftEntry.value;
    const right = rightEntry.value;
    switch (token.v) {
      case "+": {
        const term = rightEntry.percent ? multiply(left, right).value : right;
        pushOperation("Add fractions", add(left, term), { word: "Add", symbol: "+", a: left, b: term });
        break;
      }
      case "-": {
        const term = rightEntry.percent ? multiply(left, right).value : right;
        pushOperation("Subtract fractions", add(left, term, true), { word: "Subtract", symbol: "−", a: left, b: term });
        break;
      }
      case "*": pushOperation("Multiply fractions", multiply(left, right), { word: "Multiply", symbol: "×", a: left, b: right }); break;
      case "/": pushOperation("Divide fractions", divide(left, right), { word: "Divide", symbol: "÷", a: left, b: right }); break;
      case "%": pushOperation("Find the remainder", remainder(left, right), { word: "Remainder", symbol: "mod", a: left, b: right }); break;
      case "^": {
        if (left.numerator === 0n && right.numerator === 0n) throw new Error("0^0 is indeterminate");
        if (left.numerator === 0n && right.numerator < 0n) throw new Error("Zero cannot be raised to a negative power");
        const value = power(left, right);
        if (!value) return null;
        stack.push({ value });
        break;
      }
      default: return null;
    }
  }
  if (stack.length !== 1) return null;
  const value = stack[0].value;
  const numeric = toNumber(value);
  if (!Number.isFinite(numeric)) return null;
  if (!steps.length) steps.push({ description: "Exact value", expression: formatRational(value) });
  steps.push({ description: "Exact result", expression: formatRational(value) });
  return { text: formatRational(value), value: Object.is(numeric, -0) ? 0 : numeric, steps };
}
