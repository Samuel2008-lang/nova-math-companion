// Safe tokenizer + shunting-yard parser + RPN evaluator. No eval().
import { EngineError } from "./types";

export type Token =
  | { t: "num"; v: number }
  | { t: "var"; v: string }
  | { t: "op"; v: string }
  | { t: "fn"; v: string; implicit?: boolean }
  | { t: "lp" }
  | { t: "rp" };

const FUNCS = ["sqrt", "cbrt", "floor", "ceil", "round", "exp", "asin", "acos", "atan", "sin", "cos", "tan", "log", "ln", "abs"];
const CONSTS: Record<string, number> = { pi: Math.PI, e: Math.E };

export function tokenize(s: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[\d.]/.test(c)) {
      let j = i;
      while (j < s.length && /[\d.]/.test(s[j])) j++;
      // Scientific notation: 1e5, 2.5e-3, 4e+2 (only when digits follow the "e").
      const exp = /^e[+-]?\d+/.exec(s.slice(j));
      if (exp) j += exp[0].length;
      const str = s.slice(i, j);
      if ((str.split("e")[0].match(/\./g) || []).length > 1 || str === ".") throw new EngineError(`Invalid number "${str}"`);
      const n = Number(str);
      if (!Number.isFinite(n)) throw new EngineError(`Invalid number "${str}"`);
      out.push({ t: "num", v: n }); i = j;
    } else if (/[a-z]/i.test(c)) {
      let j = i;
      while (j < s.length && /[a-z]/i.test(s[j])) j++;
      let word = s.slice(i, j).toLowerCase();
      while (word.length) {
        const fn = FUNCS.find((f) => word.startsWith(f));
        const k = Object.keys(CONSTS).find((f) => word.startsWith(f));
        if (fn) { out.push({ t: "fn", v: fn }); word = word.slice(fn.length); }
        else if (k) { out.push({ t: "num", v: CONSTS[k] }); word = word.slice(k.length); }
        else if (word[0] === "x") { out.push({ t: "var", v: "x" }); word = word.slice(1); }
        else throw new EngineError(`Unknown symbol "${word}"`);
        if (word.length) out.push({ t: "op", v: "*" });
      }
      i = j;
    } else if ("+-*/^!".includes(c)) {
      out.push({ t: "op", v: c }); i++;
    } else if (c === "%") {
      // A percent sign followed by another operand is modulo; otherwise it is postfix percent.
      const rest = s.slice(i + 1);
      const isModulo = /^[\d.(a-z]/i.test(rest);
      out.push({ t: "op", v: isModulo ? "%" : "pct" }); i++;
    } else if (c === "(") { out.push({ t: "lp" }); i++; }
    else if (c === ")") { out.push({ t: "rp" }); i++; }
    else throw new EngineError(`Unexpected character "${c}"`);
  }
  return out;
}

const PREC: Record<string, number> = { "+": 1, "-": 1, "*": 2, "/": 2, "%": 2, neg: 3, "^": 4 };
const RIGHT = new Set(["^", "neg"]);

export function toRPN(tokens: Token[]): Token[] {
  const out: Token[] = [], stack: Token[] = [];
  let prev: Token | null = null;
  for (let idx = 0; idx < tokens.length; idx++) {
    const tok = tokens[idx], next = tokens[idx + 1];
    if (tok.t === "num" || tok.t === "var") out.push(tok);
    else if (tok.t === "fn") stack.push(next && next.t === "lp" ? tok : { ...tok, implicit: true });
    else if (tok.t === "lp") stack.push(tok);
    else if (tok.t === "rp") {
      while (stack.length && stack[stack.length - 1].t !== "lp") out.push(stack.pop()!);
      if (!stack.length) throw new EngineError("Mismatched brackets");
      stack.pop();
      if (stack.length && stack[stack.length - 1].t === "fn") out.push(stack.pop()!);
    } else {
      let op = tok.v;
      if (op === "!" || op === "pct") {
        if (!prev || prev.t === "op" || prev.t === "lp") throw new EngineError(`"${op}" needs a value before it`);
        out.push(tok); prev = { t: "num", v: 0 }; continue;
      }
      const unary = !prev || prev.t === "op" || prev.t === "lp" || prev.t === "fn";
      if (unary) {
        if (op === "+") { prev = tok; continue; }
        if (op === "-") op = "neg";
        else throw new EngineError(`Operator "${op}" is missing a number before it`);
      }
      if (op !== "neg") {
        while (stack.length) {
          const top = stack[stack.length - 1];
          // A function written without brackets (sin30, log100) takes only the next
          // value, so it is finished before any binary operator other than ^.
          if (top.t === "fn" && top.implicit && op !== "^") { out.push(stack.pop()!); continue; }
          if (top.t !== "op") break;
          const pt = PREC[top.v], po = PREC[op];
          if (pt > po || (pt === po && !RIGHT.has(op))) out.push(stack.pop()!);
          else break;
        }
      }
      stack.push({ t: "op", v: op });
    }
    prev = tok;
  }
  while (stack.length) {
    const top = stack.pop()!;
    if (top.t === "lp") throw new EngineError("Mismatched brackets");
    out.push(top);
  }
  return out;
}

const fmtAngle = (n: number) => String(Number(n.toPrecision(10)));

export interface TraceStep { a?: number; b: number; op: string; r: number }
type StackValue = { n: number; percent?: boolean };

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0) throw new EngineError("Factorial is defined here only for non-negative whole numbers");
  if (n > 170) throw new EngineError("Factorial is too large to represent");
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

export function evalRPN(rpn: Token[], x = 0, trace?: TraceStep[], angleUnit: "deg" | "rad" = "rad"): number {
  const st: StackValue[] = [];
  const pop = () => { const v = st.pop(); if (!v) throw new EngineError("Incomplete expression"); return v; };
  for (const tok of rpn) {
    if (tok.t === "num") st.push({ n: tok.v });
    else if (tok.t === "var") st.push({ n: x });
    else if (tok.t === "fn") {
      const a = pop().n;
      const angle = angleUnit === "deg" ? a * Math.PI / 180 : a;
      let r: number;
      switch (tok.v) {
        case "sqrt": if (a < 0) throw new EngineError("Square root of a negative number is not real"); r = Math.sqrt(a); break;
        case "cbrt": r = Math.cbrt(a); break;
        case "sin": r = Math.sin(angle); break;
        case "cos": r = Math.cos(angle); break;
        case "tan":
          if (Math.abs(Math.cos(angle)) < 1e-14) throw new EngineError(angleUnit === "deg" ? `tan is undefined at ${fmtAngle(a)}°` : "tan is undefined at this angle");
          r = Math.tan(angle); break;
        case "asin": case "acos": case "atan": {
          const v = tok.v === "asin" ? Math.asin(a) : tok.v === "acos" ? Math.acos(a) : Math.atan(a);
          r = angleUnit === "deg" ? v * 180 / Math.PI : v; break;
        }
        case "log": if (a <= 0) throw new EngineError("log needs a positive number"); r = Math.log10(a); break;
        case "ln": if (a <= 0) throw new EngineError("ln needs a positive number"); r = Math.log(a); break;
        case "abs": r = Math.abs(a); break;
        case "exp": r = Math.exp(a); break;
        case "floor": r = Math.floor(a); break;
        case "ceil": r = Math.ceil(a); break;
        case "round": r = Math.round(a); break;
        default: throw new EngineError(`Unknown function ${tok.v}`);
      }
      if ((tok.v === "sin" || tok.v === "cos" || tok.v === "tan") && Math.abs(r) < 1e-14) r = 0;
      r = Number(r.toPrecision(15));
      trace?.push({ b: a, op: tok.v, r }); st.push({ n: r });
    } else if (tok.t === "op") {
      if (tok.v === "neg") { st.push({ n: -pop().n }); continue; }
      if (tok.v === "pct") { const a = pop().n; st.push({ n: a / 100, percent: true }); continue; }
      if (tok.v === "!") { const a = pop().n, r = factorial(a); trace?.push({ b: a, op: "!", r }); st.push({ n: r }); continue; }
      const bv = pop(), av = pop(), a = av.n, b = bv.n;
      let r: number;
      switch (tok.v) {
        case "+": r = bv.percent ? a + a * b : a + b; break;
        case "-": r = bv.percent ? a - a * b : a - b; break;
        case "*": r = a * b; break;
        case "/": if (b === 0) throw new EngineError("Cannot divide by zero"); r = a / b; break;
        case "%": if (b === 0) throw new EngineError("Cannot divide by zero"); r = a % b; break;
        case "^":
          if (a === 0 && b === 0) throw new EngineError("0^0 is indeterminate");
          if (a === 0 && b < 0) throw new EngineError("Zero cannot be raised to a negative power");
          if (a < 0 && !Number.isInteger(b)) throw new EngineError("A negative base with a fractional exponent is not real");
          r = Math.pow(a, b); break;
        default: throw new EngineError(`Unknown operator ${tok.v}`);
      }
      r = Number(r.toPrecision(15));
      trace?.push({ a, b, op: tok.v, r }); st.push({ n: r });
    }
  }
  if (st.length !== 1) throw new EngineError("Incomplete expression");
  if (!Number.isFinite(st[0].n)) throw new EngineError("The result is outside the real finite number range");
  return st[0].n;
}

export function compile(expr: string) {
  if (!expr) throw new EngineError("Empty expression");
  return toRPN(tokenize(expr));
}
export const hasVar = (rpn: Token[]) => rpn.some((t) => t.t === "var");
