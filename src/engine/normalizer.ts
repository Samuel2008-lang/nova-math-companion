// Turns messy human/voice/OCR input into a clean, parser-ready string.
const SUPERSCRIPTS: Record<string, string> = {
  "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4",
  "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9",
};

export function normalize(raw: string): string {
  let s = (raw ?? "").trim();

  // Unicode operators
  s = s
    .replace(/[×✕✖·∙⋅]/g, "*")
    .replace(/[÷∶]/g, "/")
    .replace(/[−–—]/g, "-")
    .replace(/π/g, "pi")
    .replace(/√/g, "sqrt");

  // Superscripts → ^n
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => "^" + [...m].map((c) => SUPERSCRIPTS[c]).join(""));

  s = s.toLowerCase().replace(/\s+/g, "");
  // Bare roots: sqrt72 → sqrt(72)
  s = s.replace(/sqrt(\d+(?:\.\d+)?)/g, "sqrt($1)");
  // Remove trailing "=" (e.g. "3+4=")
  s = s.replace(/=+$/, "");

  // Implicit multiplication
  s = s
    .replace(/(\d)([a-z(])/g, (m, a, b) => `${a}*${b}`) // 2x, 2(…), 2pi, 2sqrt
    .replace(/\)([\d a-z(])/g, ")*$1") // )(  )x  )2
    .replace(/x(\d)/g, "x*$1")
    .replace(/x\(/g, "x*(");

  // Fix "*" accidentally inserted inside function names (e.g. "log*2(" not an issue) and exponent like "2*e" is fine.
  return s;
}
