// Turns human, voice, and OCR input into parser-ready mathematical text.
const SUPERSCRIPTS: Record<string, string> = {
  "⁰":"0","¹":"1","²":"2","³":"3","⁴":"4","⁵":"5","⁶":"6","⁷":"7","⁸":"8","⁹":"9",
};
export function normalize(raw: string): string {
  let s = (raw ?? "").trim()
    .replace(/[×✕✖·∙⋅]/g, "*").replace(/[÷∶]/g, "/")
    .replace(/[−–—]/g, "-").replace(/π/g, "pi");
  s = s.replace(/(\d+)\s*√\s*(-?\d+(?:\.\d+)?)/g, "root($1,$2)")
    .replace(/√\s*(\d+(?:\.\d+)?)/g, "sqrt($1)").replace(/√/g, "sqrt");
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => "^" + [...m].map(c => SUPERSCRIPTS[c]).join(""));
  s = s.toLowerCase().replace(/\bmod\b/g, "%").replace(/\bof\b/g, "*");
  const mixed = /^(-?\d+)\s+(\d+)\/(\d+)$/.exec(s);
  if (mixed) {
    const sign = mixed[1].startsWith("-") ? "-" : "";
    return `(${sign}${Math.abs(Number(mixed[1]))}+${sign}${mixed[2]}/${mixed[3]})`;
  }
  s = s.replace(/\s+/g, "").replace(/=+$/, "");
  // |expr| is absolute value (one level; nested bars are not supported).
  s = s.replace(/\|([^|]+)\|/g, "abs($1)");
  s = s.replace(/root\((\d+),(-?\d+(?:\.\d+)?)\)/g, (_m, index, radicand) => {
    const n = Number(index), value = Number(radicand);
    if (!Number.isInteger(n) || n <= 0) return `root(${index},${radicand})`;
    if (value < 0 && n % 2 === 1) return `-(${Math.abs(value)}^(1/${n}))`;
    return `(${radicand})^(1/${n})`;
  });
  s = s.replace(/sqrt(\d+(?:\.\d+)?)/g, "sqrt($1)");
  // 1e5 / 2.5e-3 are scientific notation, so no "*" is inserted before that "e".
  s = s.replace(/(\d)(?!e[+-]?\d)([a-z(])/g, "$1*$2")
    .replace(/\)([\da-z(])/g, ")*$1")
    .replace(/x(\d)/g, "x*$1").replace(/x\(/g, "x*(");
  return s;
}
