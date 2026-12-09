// Turns human, voice, and OCR input into parser-ready mathematical text.
const SUPERSCRIPTS: Record<string, string> = {
  "⁰":"0","¹":"1","²":"2","³":"3","⁴":"4","⁵":"5","⁶":"6","⁷":"7","⁸":"8","⁹":"9",
};

export function normalize(raw: string): string {
  let s = (raw ?? "").trim()
    .replace(/[×✕✖·∙⋅]/g, "*").replace(/[÷∶]/g, "/")
    .replace(/[−–—]/g, "-").replace(/π/g, "pi");
  // Indexed-root notation must be recognized before the general square-root symbol.
  s = s.replace(/(\d+)\s*√\s*(-?\d+(?:\.\d+)?)/g, "root($1,$2)")
    .replace(/√\s*(\d+(?:\.\d+)?)/g, "sqrt($1)")
    .replace(/√/g, "sqrt");
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => "^" + [...m].map(c => SUPERSCRIPTS[c]).join(""));
  s = s.toLowerCase().replace(/\bmod\b/g, "%").replace(/\bof\b/g, "*");
  const mixed = /^(-?\d+)\s+(\d+)\/(\d+)$/.exec(s);
  if (mixed) {
    const sign = mixed[1].startsWith("-") ? "-" : "";
    const whole = Math.abs(Number(mixed[1]));
    return `(${sign}${whole}+${sign}${mixed[2]}/${mixed[3]})`;
  }
  s = s.replace(/\s+/g, "").replace(/=+$/, "");
  s = s.replace(/root\((\d+),(-?\d+(?:\.\d+)?)\)/g, (_m, index, radicand) => {
    const n = Number(index), value = Number(radicand);
    if (!Number.isInteger(n) || n <= 0) return "root(" + index + "," + radicand + ")";
    if (value < 0 && n % 2 === 1) return `-(${Math.abs(value)}^(1/${n}))`;
    return `(${radicand})^(1/${n})`;
  });
  s = s.replace(/sqrt(\d+(?:\.\d+)?)/g, "sqrt($1)")
    .replace(/cbrt\((-?\d+(?:\.\d+)?)\)/g, (_m, value) => Number(value) < 0 ? `-(${Math.abs(Number(value))}^(1/3))` : `(${value})^(1/3)`)
    .replace(/cbrt(\d+(?:\.\d+)?)/g, "cbrt($1)");
  s = s.replace(/(\d)([a-z(])/g, "$1*$2")
    .replace(/\)([\da-z(])/g, ")*$1")
    .replace(/x(\d)/g, "x*$1").replace(/x\(/g, "x*(");
  return s;
}
