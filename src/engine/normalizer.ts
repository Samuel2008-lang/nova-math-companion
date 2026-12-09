// Turns human, voice, and OCR input into parser-ready mathematical text.
const SUPERSCRIPTS: Record<string, string> = {
  "⁰":"0","¹":"1","²":"2","³":"3","⁴":"4","⁵":"5","⁶":"6","⁷":"7","⁸":"8","⁹":"9",
};

export function normalize(raw: string): string {
  let s = (raw ?? "").trim()
    .replace(/[×✕✖·∙⋅]/g, "*").replace(/[÷∶]/g, "/")
    .replace(/[−–—]/g, "-").replace(/π/g, "pi")
    .replace(/√\s*(\d+(?:\.\d+)?)/g, "sqrt($1)")
    .replace(/√/g, "sqrt");
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => "^" + [...m].map(c => SUPERSCRIPTS[c]).join(""));
  s = s.toLowerCase().replace(/\bmod\b/g, "%").replace(/\bof\b/g, "*");
  // Preserve the conventional mixed-number form only when the whole-number and fraction parts are space-separated.
  const mixed = /^(-?\d+)\s+(\d+)\/(\d+)$/.exec(s);
  if (mixed) return `(${mixed[1]}+(${mixed[1].startsWith("-") ? "-" : ""}${mixed[2]}/${mixed[3]}))`.replace("(--", "(-");
  s = s.replace(/\s+/g, "").replace(/=+$/, "");
  s = s.replace(/root\((\d+),(\-?\d+(?:\.\d+)?)\)/g, "($2)^(1/$1)");
  s = s.replace(/(\d+)√(\-?\d+(?:\.\d+)?)/g, "($2)^(1/$1)");
  s = s.replace(/sqrt(\d+(?:\.\d+)?)/g, "sqrt($1)");
  s = s.replace(/cbrt(\d+(?:\.\d+)?)/g, "cbrt($1)");
  s = s.replace(/(\d)([a-z(])/g, "$1*$2")
    .replace(/\)([\da-z(])/g, ")*$1")
    .replace(/x(\d)/g, "x*$1").replace(/x\(/g, "x*(");
  return s;
}
