import { compile, evalRPN } from "../parser";
import { polyCoeffs } from "../classifier";
import { fmt, fmtNice, round } from "../format";
import { EngineResult, Step, EngineError } from "../types";

const lin = (a: number, b: number) => {
  const ax = a === 0 ? "" : a === 1 ? "x" : a === -1 ? "-x" : `${fmt(a)}x`;
  if (!ax) return fmt(b);
  if (b === 0) return ax;
  return `${ax} ${b < 0 ? "−" : "+"} ${fmt(Math.abs(b))}`;
};

function verify(left: string, right: string, xs: number[]) {
  const L = compile(left), R = compile(right);
  const lines: string[] = [];
  let passed = true;
  for (const x of xs) {
    const l = evalRPN(L, x), r = evalRPN(R, x);
    const ok = Math.abs(l - r) < 1e-6 * Math.max(1, Math.abs(l), Math.abs(r));
    passed &&= ok;
    lines.push(`x = ${fmt(x)}: left = ${fmt(l)}, right = ${fmt(r)} ${ok ? "✓" : "✗"}`);
  }
  return { checked: true, passed, detail: lines.join("; ") };
}

export function solveLinear(input: string, normalized: string): EngineResult {
  const [left, right] = normalized.split("=");
  const Lr = compile(left), Rr = compile(right);
  // Each side as ax + b
  const la = evalRPN(Lr, 1) - evalRPN(Lr, 0), lb = evalRPN(Lr, 0);
  const ra = evalRPN(Rr, 1) - evalRPN(Rr, 0), rb = evalRPN(Rr, 0);
  const a = la - ra, b = rb - lb;

  const steps: Step[] = [
    { description: "Simplify each side", expression: `${lin(la, lb)} = ${lin(ra, rb)}`, eli5: "Tidy up both sides so each has just one x-group and one number." },
  ];
  if (ra !== 0) steps.push({ description: `Move x terms to the left (subtract ${fmt(ra)}x from both sides)`, expression: `${lin(a, lb)} = ${fmt(rb)}`, eli5: "Put all the x's together on one side, like gathering toys in one box." });
  if (lb !== 0) steps.push({ description: `Move numbers to the right (${lb > 0 ? "subtract" : "add"} ${fmt(Math.abs(lb))} on both sides)`, expression: `${lin(a, 0)} = ${fmt(b)}`, eli5: "Whatever you do to one side, do to the other so it stays balanced." });

  if (a === 0) {
    const always = Math.abs(b) < 1e-12;
    return {
      ok: true, input, normalized, problemType: "linear_equation",
      result: always ? "Infinitely many solutions (true for every x)" : "No solution",
      values: [], steps: [...steps, { description: always ? "Both sides are always equal" : "This can never be true", expression: `0 = ${fmt(b)}` }],
      verification: { checked: true, passed: true, detail: always ? "Identity" : "Contradiction" },
    };
  }

  const x = b / a;
  if (a !== 1) steps.push({ description: `Divide both sides by ${fmt(a)}`, expression: `x = ${fmt(b)} ÷ ${fmt(a)}`, eli5: `Split ${fmt(b)} into ${fmt(a)} equal parts to find one x.` });
  steps.push({ description: "Answer", expression: `x = ${fmtNice(x)}` });

  return {
    ok: true, input, normalized, problemType: "linear_equation",
    result: `x = ${fmtNice(x)}`, values: [Object.is(x, -0) ? 0 : x], steps,
    verification: verify(left, right, [x]),
  };
}

export function solveQuadratic(input: string, normalized: string): EngineResult {
  const [left, right] = normalized.split("=");
  const p = polyCoeffs(left, right);
  if (!p) throw new EngineError("Not a quadratic");
  const a = round(p.a), b = round(p.b), c = round(p.c);
  const D = round(b * b - 4 * a * c);
  const coef = (n: number) => (Math.abs(n) === 1 ? "" : fmt(Math.abs(n)));
  const std = `${a < 0 ? "−" : ""}${coef(a)}x² ${b < 0 ? "−" : "+"} ${coef(b)}x ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))} = 0`;
  const bracketNeg = (n: number) => (n < 0 ? `(${fmt(n)})` : fmt(n)); // write (−5)², never −5² (which reads as −25)
  const steps: Step[] = [
    { description: "Write in standard form ax² + bx + c = 0", expression: std, eli5: "Move everything to one side so the other side is zero." },
    { description: "Identify a, b, c", expression: `a = ${fmt(a)}, b = ${fmt(b)}, c = ${fmt(c)}` },
    { description: "Discriminant D = b² − 4ac", expression: `D = ${bracketNeg(b)}² − 4(${bracketNeg(a)})(${bracketNeg(c)}) = ${fmt(D)}`, eli5: "D tells us how many answers there are: positive = 2, zero = 1, negative = none (real)." },
  ];
  if (D < 0) {
    const re = -b / (2 * a), im = Math.sqrt(-D) / (2 * a);
    steps.push({ description: "D is negative → no real solutions", expression: `x = ${fmt(re)} ± ${fmt(Math.abs(im))}i` });
    return {
      ok: true, input, normalized, problemType: "quadratic_equation",
      result: `No real solutions (x = ${fmt(re)} ± ${fmt(Math.abs(im))}i)`, values: [], steps,
      verification: { checked: false, passed: true, detail: "Complex roots not substituted" },
    };
  }
  const sq = Math.sqrt(D);
  const x1 = (-b + sq) / (2 * a), x2 = (-b - sq) / (2 * a);
  steps.push({ description: "Quadratic formula x = (−b ± √D) / 2a", expression: `x = (${fmt(-b)} ± ${fmt(sq)}) / ${fmt(2 * a)}`, eli5: "This formula is a magic recipe that always finds x for these equations." });
  const xs = D === 0 ? [x1] : [x1, x2].sort((m, n) => m - n);
  const result = xs.map((v) => `x = ${fmtNice(v)}`).join(" or ");
  steps.push({ description: "Answer", expression: result });
  return {
    ok: true, input, normalized, problemType: "quadratic_equation",
    result, values: xs.map((v) => round(v)), steps,
    verification: verify(left, right, xs),
  };
}
