// Clean number display: removes float noise and shows simple fractions.
export function round(n: number, dp = 10): number {
  const r = Math.round(n * 10 ** dp) / 10 ** dp;
  return Object.is(r, -0) ? 0 : r;
}

export function fmt(n: number): string {
  if (!isFinite(n)) return n > 0 ? "∞" : n < 0 ? "-∞" : "undefined";
  const r = round(n);
  if (Math.abs(r) >= 1e15 || (Math.abs(r) < 1e-9 && r !== 0)) return r.toExponential(6);
  return String(r);
}

/** Returns "a/b" if n is a simple fraction (denominator ≤ 1000), else null. */
export function toFraction(n: number): string | null {
  if (Number.isInteger(round(n))) return null;
  for (let d = 2; d <= 1000; d++) {
    const num = n * d;
    if (Math.abs(num - Math.round(num)) < 1e-9) return `${Math.round(num)}/${d}`;
  }
  return null;
}

export function fmtNice(n: number): string {
  const f = toFraction(n);
  return f ? `${f} (≈ ${fmt(n)})` : fmt(n);
}

const OP_SYM: Record<string, string> = { "+": "+", "-": "−", "*": "×", "/": "÷", "^": "^", "%": "mod" };
export const opSym = (op: string) => OP_SYM[op] ?? op;
