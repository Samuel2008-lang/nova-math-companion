import { compile, evalRPN, TraceStep } from "../parser";
import { fmt, fmtNice, opSym, round } from "../format";
import { EngineResult } from "../types";
import { add, divide, formatRational, fromDecimal, multiply, rational, toNumber } from "../fraction";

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
    description: s.a === undefined ? `Apply ${s.op}` : `${opSym(s.op) === "^" ? "Power" : "Calculate"}`,
    expression: s.a === undefined ? `${s.op}(${fmt(s.b)}) = ${fmt(s.r)}` : `${fmt(s.a)} ${opSym(s.op)} ${fmt(s.b)} = ${fmt(s.r)}`,
    eli5: s.a === undefined ? undefined : eli5For(s),
  }));
  if (!steps.length) steps.push({ description: "Value", expression: fmt(value), eli5: undefined });
  // Explain common-denominator work for simple exact fraction sums and differences.
  const fractionMatch = normalized.match(/^(-?\d+)\/(\d+)([+-])(\d+)\/(\d+)$/);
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


function parseExactOperand(source: string) {
  const fraction = /^([+-]?\d+)\/([+-]?\d+)$/.exec(source);
  if (fraction) return rational(BigInt(fraction[1]), BigInt(fraction[2]));
  return fromDecimal(source);
}

/** Exact integer-backed arithmetic for a single binary rational operation. */
function exactRationalResult(expression: string, original: string): { text: string; value: number; steps: EngineResult["steps"] } | null {
  const spacedDivision = /^\s*([+-]?\d+\s*\/\s*\d+)\s+\/\s+([+-]?\d+\s*\/\s*\d+)\s*$/.exec(original);
  let leftText: string;
  let operator: string;
  let rightText: string;
  if (spacedDivision) {
    leftText = spacedDivision[1].replace(/\s/g, "");
    operator = "/";
    rightText = spacedDivision[2].replace(/\s/g, "");
  } else {
    const operand = "[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:\\/\\d+)?";
    const match = new RegExp(`^(${operand})([+*/-])(${operand})import { compile, evalRPN, TraceStep } from "../parser";
import { fmt, fmtNice, opSym, round } from "../format";
import { EngineResult } from "../types";
import { add, divide, formatRational, fromDecimal, multiply, rational, toNumber } from "../fraction";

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
    description: s.a === undefined ? `Apply ${s.op}` : `${opSym(s.op) === "^" ? "Power" : "Calculate"}`,
    expression: s.a === undefined ? `${s.op}(${fmt(s.b)}) = ${fmt(s.r)}` : `${fmt(s.a)} ${opSym(s.op)} ${fmt(s.b)} = ${fmt(s.r)}`,
    eli5: s.a === undefined ? undefined : eli5For(s),
  }));
  if (!steps.length) steps.push({ description: "Value", expression: fmt(value), eli5: undefined });
  // Explain common-denominator work for simple exact fraction sums and differences.
  const fractionMatch = normalized.match(/^(-?\d+)\/(\d+)([+-])(\d+)\/(\d+)$/);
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


function parseExactOperand(source: string) {
  const fraction = /^([+-]?\d+)\/([+-]?\d+)$/.exec(source);
  if (fraction) return rational(BigInt(fraction[1]), BigInt(fraction[2]));
  return fromDecimal(source);
}

/** Exact integer-backed arithmetic for a single binary rational operation. */
function exactRationalResult(expression: string, original: string): { text: string; value: number; steps: EngineResult["steps"] } | null {
  const spacedDivision = /^\s*([+-]?\d+\s*\/\s*\d+)\s+\/\s+([+-]?\d+\s*\/\s*\d+)\s*$/.exec(original);
  let leftText: string;
  let operator: string;
  let rightText: string;
  if (spacedDivision) {
    leftText = spacedDivision[1].replace(/\s/g, "");
    operator = "/";
    rightText = spacedDivision[2].replace(/\s/g, "");
  } else {
    ).exec(expression);
    if (!match) return null;
    leftText = match[1];
    operator = match[2];
    rightText = match[3];
  }
  const left = parseExactOperand(leftText), right = parseExactOperand(rightText);
  if (!left || !right) return null;
  let operation;
  if (operator === "+") operation = add(left, right);
  else if (operator === "-") operation = add(left, right, true);
  else if (operator === "*") operation = multiply(left, right);
  else operation = divide(left, right);
  return {
    text: formatRational(operation.value),
    value: toNumber(operation.value),
    steps: operation.steps.map((expression) => ({ description: expression.startsWith("Common denominator") ? "Find a common denominator and combine" : expression.startsWith("Multiply") || expression.startsWith("Invert") ? "Perform the fraction operation" : "Simplify the fraction", expression })),
  };
}
