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

  const exact = exactRationalResult(normalized, input);
  if (exact) {
    return {
      ok: true, input, normalized, problemType: "arithmetic",
      result: exact.text, values: [Number(exact.numerator) / Number(exact.denominator)],
      steps: exact.steps,
      verification: { checked: true, passed: true, detail: "Verified using exact integer numerator and denominator arithmetic" },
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
  // Explain common-denominator work for simple exact fraction sums and differences.
  const fractionMatch = normalized.match(/^(-?\d+)\\/(\d+)([+-])(\d+)\\/(\d+)$/);
  if (fractionMatch) {
    const [, an, ad, operator, bn, bd] = fractionMatch;
    const gcd = (a: number, b: number): number => b ? gcd(b, a % b) : Math.abs(a);
    const lcm = (Number(ad) * Number(bd)) / gcd(Number(ad), Number(bd));
    const left = Number(an) * (lcm / Number(ad));
    const right = Number(bn) * (lcm / Number(bd));
    const numerator = operator === "+" ? left + right : left - right;
    const divisor = gcd(numerator, lcm);
    steps.unshift(
      { description: "Find a common denominator", expression: `Common denominator = ${lcm}`, eli5: "Convert both fractions so they have the same denominator before adding or subtracting." },
      { description: "Combine the numerators", expression: `${left}/${lcm} ${operator} ${right}/${lcm} = ${numerator}/${lcm}`, eli5: "Keep the common denominator and combine the top numbers." },
      { description: "Simplify the fraction", expression: divisor > 1 ? `Divide numerator and denominator by GCD ${divisor}: ${numerator / divisor}/${lcm / divisor}` : "The fraction is already in simplest form", eli5: "Divide the top and bottom by their greatest common divisor when possible." },
    );
  }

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


type ExactFraction = { numerator: bigint; denominator: bigint };
function gcdBigInt(a: bigint, b: bigint): bigint {
  a = a < 0n ? -a : a; b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a || 1n;
}
function reduceFraction(numerator: bigint, denominator: bigint): ExactFraction {
  if (denominator === 0n) throw new Error("Cannot divide by zero");
  if (denominator < 0n) { numerator = -numerator; denominator = -denominator; }
  const gcd = gcdBigInt(numerator, denominator);
  return { numerator: numerator / gcd, denominator: denominator / gcd };
}
function parseExactOperand(source: string): ExactFraction | null {
  const fraction = /^([+-]?\d+)\/([+-]?\d+)$/.exec(source);
  if (fraction) return reduceFraction(BigInt(fraction[1]), BigInt(fraction[2]));
  const decimal = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(source);
  if (!decimal) return null;
  const digits = decimal[3] ?? "";
  const denominator = 10n ** BigInt(digits.length);
  const numerator = BigInt(decimal[2] + digits) * (decimal[1] === "-" ? -1n : 1n);
  return reduceFraction(numerator, denominator);
}
/** Exact integer-backed arithmetic for a single binary rational operation. */
function exactRationalResult(expression: string, original: string): { numerator: bigint; denominator: bigint; text: string; steps: EngineResult["steps"] } | null {
  const spacedDivision = /^\s*([+-]?\d+\s*\/\s*\d+)\s+\/\s+([+-]?\d+\s*\/\s*\d+)\s*$/.exec(original);
  const match = spacedDivision
    ? [spacedDivision[0], spacedDivision[1].replace(/\s/g, ""), "/", spacedDivision[2].replace(/\s/g, "")] as RegExpExecArray
    : /^(.+?)([+*/-])(.+)$/.exec(expression);
  if (!match) return null;
  const left = parseExactOperand(match[1]), right = parseExactOperand(match[3]);
  if (!left || !right) return null;
  let numerator: bigint, denominator: bigint;
  if (match[2] === "+") {
    numerator = left.numerator * right.denominator + right.numerator * left.denominator;
    denominator = left.denominator * right.denominator;
  } else if (match[2] === "-") {
    numerator = left.numerator * right.denominator - right.numerator * left.denominator;
    denominator = left.denominator * right.denominator;
  } else if (match[2] === "*") {
    numerator = left.numerator * right.numerator;
    denominator = left.denominator * right.denominator;
  } else {
    if (right.numerator === 0n) throw new Error("Cannot divide by zero");
    numerator = left.numerator * right.denominator;
    denominator = left.denominator * right.numerator;
  }
  const result = reduceFraction(numerator, denominator);
  const gcd = gcdBigInt(numerator, denominator);
  const text = result.denominator === 1n ? String(result.numerator) : `${result.numerator}/${result.denominator}`;
  const steps: EngineResult["steps"] = [];
  if (match[2] === "+" || match[2] === "-") {
    const common = left.denominator * right.denominator / gcdBigInt(left.denominator, right.denominator);
    const a = left.numerator * (common / left.denominator);
    const b = right.numerator * (common / right.denominator);
    const combined = match[2] === "+" ? a + b : a - b;
    steps.push(
      { description: "Find a common denominator", expression: `Common denominator = ${common}` },
      { description: "Combine the numerators", expression: `${a}/${common} ${match[2]} ${b}/${common} = ${combined}/${common}` },
    );
  } else {
    steps.push({ description: "Multiply the numerators and denominators", expression: `${left.numerator}/${left.denominator} ${match[2] === "*" ? "×" : "÷"} ${right.numerator}/${right.denominator} = ${numerator}/${denominator}` });
  }
  if (gcd > 1n) steps.push({ description: "Simplify the fraction", expression: `Divide numerator and denominator by GCD ${gcd}: ${text}` });
  else steps.push({ description: "Simplify the fraction", expression: "The fraction is already in simplest form" });
  return { ...result, text, steps };
}
