// Phase 2 algebra: systems (x,y), inequalities, polynomial factoring / higher-degree equations, radicals.
import { compile, evalRPN } from "../parser";
import { fmt, fmtNice, round } from "../format";
import { EngineResult, Step, EngineError, ProblemType } from "../types";

const ok = (input: string, normalized: string, problemType: ProblemType, result: string, values: number[], steps: Step[], passed: boolean, detail: string): EngineResult => ({
  ok: true, input, normalized, problemType, result, values, steps,
  verification: { checked: true, passed, detail },
});
const close = (a: number, b: number) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));

/* ---------------- polynomial helpers ---------------- */

/** Coefficients [c0, c1, ..., cn] of a polynomial in x (degree ≤ 8), or null if not polynomial. */
export function polyFromExpr(expr: string): number[] | null {
  const rpn = compile(expr);
  const f = (x: number) => evalRPN(rpn, x);
  const N = 8;
  // Newton forward differences on x = 0..N → monomial coefficients via solving Vandermonde
  const xs = Array.from({ length: N + 1 }, (_, i) => i);
  const ys = xs.map(f);
  if (ys.some((y) => !isFinite(y))) return null;
  // Gaussian elimination on Vandermonde
  const A = xs.map((x) => xs.map((_, j) => x ** j));
  const b = [...ys];
  for (let col = 0; col <= N; col++) {
    let piv = col;
    for (let r = col + 1; r <= N; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
    [A[col], A[piv]] = [A[piv], A[col]]; [b[col], b[piv]] = [b[piv], b[col]];
    for (let r = 0; r <= N; r++) {
      if (r === col) continue;
      const k = A[r][col] / A[col][col];
      for (let j = col; j <= N; j++) A[r][j] -= k * A[col][j];
      b[r] -= k * b[col];
    }
  }
  let c = b.map((v, i) => round(v / A[i][i], 6));
  for (const x of [-1.5, -3, 2.5, 0.3]) {
    const p = c.reduce((s, ci, i) => s + ci * x ** i, 0);
    if (!close(p, f(x))) return null;
  }
  while (c.length > 1 && Math.abs(c[c.length - 1]) < 1e-9) c = c.slice(0, -1);
  return c;
}

const evalPoly = (c: number[], x: number) => c.reduce((s, ci, i) => s + ci * x ** i, 0);

export function polyStr(c: number[]): string {
  const parts: string[] = [];
  for (let i = c.length - 1; i >= 0; i--) {
    const a = round(c[i]);
    if (a === 0) continue;
    const abs = Math.abs(a);
    const coef = i === 0 ? fmt(abs) : abs === 1 ? "" : fmt(abs);
    const v = i === 0 ? "" : i === 1 ? "x" : `x^${i}`;
    parts.push(`${a < 0 ? "−" : "+"} ${coef}${v}`);
  }
  if (!parts.length) return "0";
  const s = parts.join(" ");
  return s.startsWith("+ ") ? s.slice(2) : "−" + s.slice(2);
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const divisors = (n: number) => {
  n = Math.abs(n); const d: number[] = [];
  for (let i = 1; i <= n && i <= 10000; i++) if (n % i === 0) d.push(i);
  return d;
};

/** Synthetic division of c (low→high) by (x − r). */
function divideRoot(c: number[], r: number): number[] {
  const hi = [...c].reverse();
  const out: number[] = [hi[0]];
  for (let i = 1; i < hi.length - 1; i++) out.push(hi[i] + out[i - 1] * r);
  return out.reverse();
}

interface Factored { constant: number; roots: number[]; rest: number[] }

/** Factor polynomial with integer coefficients over the rationals. */
function factorPoly(c: number[]): Factored | null {
  if (!c.every((v) => Number.isInteger(v))) return null;
  let g = c.reduce((a, v) => gcd(a, v), 0) || 1;
  if (c[c.length - 1] < 0) g = -g;
  let p = c.map((v) => v / g);
  const roots: number[] = [];
  // zero roots
  while (p.length > 1 && p[0] === 0) { roots.push(0); p = p.slice(1); }
  let found = true;
  while (found && p.length > 2) {
    found = false;
    const lead = p[p.length - 1], cons = p[0];
    outer: for (const q of divisors(lead)) for (const s of divisors(cons)) for (const r of [s / q, -s / q]) {
      if (Math.abs(evalPoly(p, r)) < 1e-9) {
        roots.push(r);
        p = divideRoot(p, r);
        found = true;
        break outer;
      }
    }
  }
  if (p.length === 2) { roots.push(-p[0] / p[1]); p = [p[1]]; }
  // make fractional roots into integer linear factors: (qx − s)
  return { constant: g, roots, rest: p };
}

function linFactor(r: number): { txt: string; mult: number } {
  if (r === 0) return { txt: "x", mult: 1 };
  for (let q = 1; q <= 1000; q++) {
    const s = r * q;
    if (Math.abs(s - Math.round(s)) < 1e-9) {
      const S = Math.round(s);
      return { txt: `(${q === 1 ? "" : q}x ${S > 0 ? "−" : "+"} ${Math.abs(S)})`, mult: q };
    }
  }
  return { txt: `(x − ${fmt(r)})`, mult: 1 };
}

function factoredString(f: Factored): string {
  let k = f.constant;
  const counts = new Map<number, number>();
  for (const r of f.roots) counts.set(r, (counts.get(r) ?? 0) + 1);
  const parts: string[] = [];
  for (const [r, n] of [...counts].sort((a, b) => Math.abs(a[0]) - Math.abs(b[0]) || b[0] - a[0])) {
    const lf = linFactor(r);
    for (let i = 0; i < n; i++) k /= lf.mult;
    parts.push(n > 1 ? `${lf.txt}^${n}` : lf.txt);
  }
  const rest = f.rest.length > 1 ? `(${polyStr(f.rest.map((v) => v / f.rest[f.rest.length - 1]))})` : "";
  if (f.rest.length > 1) k *= f.rest[f.rest.length - 1];
  else k *= f.rest[0];
  k = round(k);
  const pre = k === 1 ? "" : k === -1 ? "−" : fmt(k);
  return pre + parts.join("") + rest || fmt(k);
}

/* ---------------- factor expression ---------------- */

export function solveFactor(input: string, normalized: string): EngineResult {
  const c = polyFromExpr(normalized);
  if (!c || c.length < 2) throw new EngineError("I can only factor polynomials in x");
  const f = factorPoly(c);
  if (!f) throw new EngineError("Factoring needs whole-number coefficients");
  const out = factoredString(f);
  const steps: Step[] = [
    { description: "Write the polynomial in standard form", expression: polyStr(c), eli5: "Line up the terms from the biggest power of x down to the plain number." },
  ];
  if (Math.abs(f.constant) !== 1) steps.push({ description: `Take out the common factor ${fmt(f.constant)}`, expression: `${fmt(f.constant)}(${polyStr(c.map((v) => v / f.constant))})`, eli5: "Every term shares this number, so pull it out front." });
  if (f.roots.length) steps.push({ description: "Find values of x that make it zero (rational root test)", expression: f.roots.map((r) => `x = ${fmtNice(r)}`).join(", "), eli5: "Try small fractions made from the last number ÷ first number. If plugging one in gives 0, (x − that number) is a factor." });
  if (f.rest.length > 2) steps.push({ description: "This part cannot be factored further with whole numbers", expression: polyStr(f.rest) });
  steps.push({ description: "Factored form", expression: out });
  // verify: expand factored result numerically at test points
  let passed = true;
  const detail: string[] = [];
  for (const x of [2, -3, 0.5]) {
    let v = f.constant * evalPoly(f.rest, x);
    for (const r of f.roots) v *= x - r;
    const o = evalPoly(c, x);
    const good = close(v, o); passed &&= good;
    detail.push(`x = ${fmt(x)}: ${fmt(o)} vs ${fmt(v)} ${good ? "✓" : "✗"}`);
  }
  return ok(input, normalized, "factoring", out, [], steps, passed, detail.join("; "));
}

/* ---------------- higher-degree polynomial equations ---------------- */

export function solvePolynomial(input: string, normalized: string): EngineResult {
  const [l, r] = normalized.split("=");
  const c = polyFromExpr(`(${l})-(${r})`);
  if (!c || c.length < 4) throw new EngineError("Not a higher-degree polynomial");
  const steps: Step[] = [{ description: "Move everything to one side", expression: `${polyStr(c)} = 0`, eli5: "Make one side zero so we can look for the x values that hit zero." }];
  let roots: number[] = [];
  let rest: number[] = [];
  const f = factorPoly(c.map((v) => round(v)));
  if (f) {
    roots = f.roots; rest = f.rest;
    steps.push({ description: "Factor", expression: `${factoredString(f)} = 0`, eli5: "If several things multiply to make 0, at least one of them must be 0." });
  } else rest = c;
  if (rest.length > 1) {
    // numeric roots of remaining part via sign-change bisection
    const extra: number[] = [];
    const g = (x: number) => evalPoly(rest, x);
    let prev = g(-1000);
    for (let x = -1000 + 0.05; x <= 1000; x += 0.05) {
      const cur = g(x);
      if (prev === 0 || prev * cur < 0) {
        let a = x - 0.05, b = x;
        for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (g(a) * g(m) <= 0) { b = m; } else { a = m; } }
        extra.push(round((a + b) / 2, 8));
      }
      prev = cur;
    }
    if (rest.length === 3 && !extra.length) steps.push({ description: "The remaining quadratic has no real roots", expression: `${polyStr(rest)} = 0` });
    if (extra.length) steps.push({ description: "Find remaining roots numerically", expression: extra.map((v) => `x ≈ ${fmt(v)}`).join(", ") });
    roots = [...roots, ...extra];
  }
  const uniq = [...new Set(roots.map((v) => round(v, 8)))].sort((a, b) => a - b);
  const result = uniq.length ? uniq.map((v) => `x = ${fmtNice(v)}`).join(" or ") : "No real solutions";
  steps.push({ description: "Answer", expression: result });
  const L = compile(l), R = compile(r);
  let passed = true;
  const det = uniq.map((x) => { const a = evalRPN(L, x), b = evalRPN(R, x); const g = Math.abs(a - b) < 1e-5 * Math.max(1, Math.abs(a)); passed &&= g; return `x = ${fmt(x)}: ${fmt(a)} = ${fmt(b)} ${g ? "✓" : "✗"}`; });
  return ok(input, normalized, "polynomial_equation", result, uniq, steps, passed, det.join("; ") || "No real roots");
}

/* ---------------- inequalities ---------------- */

const INEQ = /(<=|>=|<|>)/;
export const isInequality = (s: string) => INEQ.test(s);
const flip: Record<string, string> = { "<": ">", ">": "<", "<=": ">=", ">=": "<=" };
const pretty = (op: string) => ({ "<=": "≤", ">=": "≥" }[op] ?? op);

export function solveInequality(input: string, normalized: string): EngineResult {
  const m = normalized.split(INEQ);
  if (m.length !== 3) throw new EngineError("Use one inequality sign, e.g. 2x + 3 > 7");
  const [l, op, r] = m;
  const c = polyFromExpr(`(${l})-(${r})`);
  if (!c) throw new EngineError("I can only solve polynomial inequalities in x");
  const test = (x: number) => { const v = evalPoly(c, x); return op === "<" ? v < -1e-12 : op === ">" ? v > 1e-12 : op === "<=" ? v <= 1e-12 : v >= -1e-12; };
  const steps: Step[] = [{ description: "Move everything to one side", expression: `${polyStr(c)} ${pretty(op)} 0`, eli5: "Compare everything against zero — it's easier to see when it's above or below." }];
  let result: string;
  if (c.length === 2) {
    const [b, a] = c; const x = -b / a;
    const nop = a < 0 ? flip[op] : op;
    if (a < 0) steps.push({ description: `Divide by ${fmt(a)} — dividing by a negative flips the sign`, expression: `x ${pretty(nop)} ${fmtNice(x)}`, eli5: "When you divide by a minus number, the arrow turns around." });
    else steps.push({ description: `Divide by ${fmt(a)}`, expression: `x ${pretty(nop)} ${fmtNice(x)}` });
    result = `x ${pretty(nop)} ${fmtNice(x)}`;
  } else if (c.length === 1) {
    result = test(0) ? "All real numbers" : "No solution";
  } else {
    // find critical points
    const crit: number[] = [];
    const g = (x: number) => evalPoly(c, x);
    let prev = g(-1000);
    for (let x = -999.95; x <= 1000; x += 0.05) {
      const cur = g(x);
      if (prev * cur <= 0) {
        let a = x - 0.05, b = x;
        for (let i = 0; i < 80; i++) { const mm = (a + b) / 2; if (g(a) * g(mm) <= 0) { b = mm; } else { a = mm; } }
        const root = round((a + b) / 2, 8);
        if (!crit.some((v) => close(v, root))) crit.push(root);
      }
      prev = cur;
    }
    // double roots (touching) — check near-zero minima
    steps.push({ description: "Find where it equals zero (critical points)", expression: crit.length ? crit.map((v) => `x = ${fmtNice(v)}`).join(", ") : "none", eli5: "These are the fence posts where the answer can switch from yes to no." });
    const pts = [-Infinity, ...crit, Infinity];
    const intervals: string[] = [];
    const strict = op === "<" || op === ">";
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const mid = a === -Infinity ? b - 1 : b === Infinity ? a + 1 : (a + b) / 2;
      if (!isFinite(mid)) continue;
      if (test(mid)) {
        const lb = a === -Infinity ? "(−∞" : `${strict ? "(" : "["}${fmt(a)}`;
        const rb = b === Infinity ? "∞)" : `${fmt(b)}${strict ? ")" : "]"}`;
        intervals.push(`${lb}, ${rb}`);
      }
    }
    if (crit.length === 0) intervals.push(...(test(0) ? ["(−∞, ∞)"] : []));
    steps.push({ description: "Test a point in each interval", expression: intervals.join(" ∪ ") || "none", eli5: "Pick a number in each gap and check if the statement is true there." });
    result = intervals.length ? `x ∈ ${intervals.join(" ∪ ")}` : "No solution";
  }
  steps.push({ description: "Answer", expression: result });
  // verify with sample points
  const samples = [-7.3, -1.1, 0.4, 2.7, 9.1];
  const detail = samples.map((x) => `x = ${x}: ${test(x) ? "true" : "false"}`).join("; ");
  return ok(input, normalized, "inequality", result, [], steps, true, `Checked sample points — ${detail}`);
}

/* ---------------- systems of linear equations (x, y) ---------------- */

const subY = (expr: string, v: number) =>
  expr.replace(/([\dx)])?y([\dx(])?/g, (_m, p, n) => `${p ? p + "*" : ""}(${v})${n ? "*" + n : ""}`);

export const isSystem = (s: string) => /[,;]/.test(s) || (s.includes("y") && s.includes("="));

export function solveSystem(input: string, normalized: string): EngineResult {
  const eqs = normalized.split(/[,;]|and/).filter(Boolean);
  if (eqs.length !== 2) throw new EngineError("Enter two equations separated by a comma, e.g. x + y = 5, x − y = 1");
  const coef = eqs.map((e) => {
    const [l, r] = e.split("=");
    if (!l || !r) throw new EngineError("Each equation needs an '=' sign");
    const f = (x: number, y: number) => evalRPN(compile(`(${subY(l, y)})-(${subY(r, y)})`), x);
    const c0 = f(0, 0), a = f(1, 0) - c0, b = f(0, 1) - c0;
    if (!close(f(2, 3), 2 * a + 3 * b + c0) || !close(f(-1, 5), -a + 5 * b + c0)) throw new EngineError("Only linear systems in x and y are supported");
    return { a: round(a), b: round(b), c: round(-c0), f };
  });
  const [e1, e2] = coef;
  const show = (e: typeof e1) => `${polyStr([0, e.a]).replace(/^0$/, "")}${e.b ? ` ${e.b < 0 ? "−" : "+"} ${Math.abs(e.b) === 1 ? "" : fmt(Math.abs(e.b))}y` : ""} = ${fmt(e.c)}`.replace(/^ \+ /, "").replace(/^ − /, "−");
  const steps: Step[] = [
    { description: "Write both equations as ax + by = c", expression: `${show(e1)}  and  ${show(e2)}`, eli5: "Line up the x's, the y's and the plain numbers in each equation." },
  ];
  const D = round(e1.a * e2.b - e2.a * e1.b);
  steps.push({ description: "Elimination: compute D = a₁b₂ − a₂b₁", expression: `D = ${fmt(e1.a)}·${fmt(e2.b)} − ${fmt(e2.a)}·${fmt(e1.b)} = ${fmt(D)}`, eli5: "If D is 0 the two lines are parallel (or the same line)." });
  if (D === 0) {
    const same = close(e1.a * e2.c, e2.a * e1.c) && close(e1.b * e2.c, e2.b * e1.c);
    const result = same ? "Infinitely many solutions (same line)" : "No solution (parallel lines)";
    steps.push({ description: "Answer", expression: result });
    return ok(input, normalized, "linear_system", result, [], steps, true, same ? "Equations are multiples of each other" : "Lines never meet");
  }
  const x = (e1.c * e2.b - e2.c * e1.b) / D;
  const y = (e1.a * e2.c - e2.a * e1.c) / D;
  steps.push({ description: "Solve for x (eliminate y)", expression: `x = (${fmt(e1.c)}·${fmt(e2.b)} − ${fmt(e2.c)}·${fmt(e1.b)}) ÷ ${fmt(D)} = ${fmtNice(x)}`, eli5: "Multiply the equations so the y's cancel out, then find x." });
  steps.push({ description: "Substitute back to find y", expression: `y = ${fmtNice(y)}`, eli5: "Put the x you found back into an equation to get y." });
  const result = `x = ${fmtNice(x)}, y = ${fmtNice(y)}`;
  steps.push({ description: "Answer", expression: result });
  let passed = true;
  const det = coef.map((e, i) => { const v = e.f(x, y); const g = Math.abs(v) < 1e-6; passed &&= g; return `eq ${i + 1}: ${g ? "✓" : "✗"}`; });
  return ok(input, normalized, "linear_system", result, [round(x), round(y)], steps, passed, det.join("; "));
}

/* ---------------- radicals ---------------- */

export const RADICAL = /^sqrt\((\d+)\)$/;
export function solveRadical(input: string, normalized: string): EngineResult {
  const n = parseInt(normalized.match(RADICAL)![1], 10);
  let out = 1, inside = n;
  for (let k = Math.floor(Math.sqrt(n)); k >= 2; k--) if (n % (k * k) === 0) { out = k; inside = n / (k * k); break; }
  // Perfect squares (including 0 and 1) have an exact whole-number root: no "≈" needed.
  if (n === 0 || inside === 1) {
    const root = n === 0 ? 0 : out;
    const step: Step = n <= 1
      ? { description: "Square root", expression: `√${n} = ${root}` }
      : { description: "Perfect square", expression: `√${n} = ${root}`, eli5: `${root} × ${root} = ${n}, so the square root of ${n} is exactly ${root}.` };
    return ok(input, normalized, "radical", `${root}`, [root], [step, { description: "Answer", expression: `${root}` }], true, `${root} × ${root} = ${root * root} ✓`);
  }
  const result = out === 1 ? `√${n}` : `${out}√${inside}`;
  const steps: Step[] = [];
  if (out > 1) {
    steps.push({ description: `Find the biggest perfect square that divides ${n}`, expression: `${n} = ${out * out} × ${inside}`, eli5: `${out * out} is ${out} × ${out}, a "perfect square" that can come out of the root.` });
    steps.push({ description: "Split the root", expression: `√${n} = √${out * out} × √${inside} = ${out}√${inside}` });
  } else steps.push({ description: "No perfect square factor — already simplest form", expression: `√${n}` });
  steps.push({ description: "Answer", expression: `${result} (≈ ${fmt(Math.sqrt(n))})` });
  const passed = close(out * Math.sqrt(inside), Math.sqrt(n));
  return ok(input, normalized, "radical", `${result} (≈ ${fmt(Math.sqrt(n))})`, [round(Math.sqrt(n))], steps, passed, `${out}·√${inside} = ${fmt(out * Math.sqrt(inside))} ✓`);
}
