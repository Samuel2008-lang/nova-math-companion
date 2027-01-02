export function parseNddNumericDisplay(raw: string): number {
  const normalized = raw
    .replace(/,/g, "")
    .replace(/[−–]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\s*\(≈.*\)$/u, "")
    .trim();
  const fraction = normalized.match(/^(-?\d+)\s*\/\s*(\d+)$/);
  if (fraction) {
    const denominator = Number(fraction[2]);
    return denominator === 0 ? Number.NaN : Number(fraction[1]) / denominator;
  }
  return Number(normalized);
}

export type NativeSelfTestMode = "basic" | "scientific" | "graphing" | "algebra";
export type NativeSelfTestAction =
  | { type: "key"; key: string }
  | { type: "angle"; unit: "deg" | "rad" }
  | { type: "field"; field: "graph-equation" | "algebra-equation"; value: string }
  | { type: "click"; action: "solve-equation" | "solve-expression" }
  | { type: "expression"; value: string };

export type NativeSelfTestStep = {
  id: string;
  category: string;
  phase: "Phase One" | "Phase Two";
  label: string;
  mode: NativeSelfTestMode;
  actions: NativeSelfTestAction[];
  expected: string;
  expectedKind: "number" | "contains" | "graph" | "error";
  tolerance?: number;
  runnable: boolean;
  blockedReason?: string;
};

const k = (...keys: string[]): NativeSelfTestAction[] => keys.map((key) => ({ type: "key", key }));
const angle = (unit: "deg" | "rad"): NativeSelfTestAction => ({ type: "angle", unit });
const field = (name: "graph-equation" | "algebra-equation", value: string): NativeSelfTestAction => ({ type: "field", field: name, value });
const solve = (): NativeSelfTestAction => ({ type: "click", action: "solve-equation" });
const expr = (value: string): NativeSelfTestAction[] => [{ type: "expression", value }, { type: "click", action: "solve-expression" }];
const num = (id: string, category: string, label: string, mode: NativeSelfTestMode, actions: NativeSelfTestAction[], expected: string, tolerance = 1e-9): NativeSelfTestStep =>
  ({ id, category, phase: category === "Basic arithmetic" ? "Phase One" : "Phase Two", label, mode, actions, expected, expectedKind: "number", tolerance, runnable: true });
const blocked = (id: string, category: string, label: string, mode: NativeSelfTestMode, expected: string, reason: string): NativeSelfTestStep =>
  ({ id, category, phase: category === "Basic arithmetic" ? "Phase One" : "Phase Two", label, mode, actions: [], expected, expectedKind: "number", runnable: false, blockedReason: reason });
const algebra = (id: string, label: string, equation: string, expected: string): NativeSelfTestStep =>
  ({ id, category: "Equation solving", phase: "Phase Two", label, mode: "algebra", actions: [field("algebra-equation", equation), solve()], expected, expectedKind: "contains", runnable: true });
const graph = (id: string, label: string, equation: string): NativeSelfTestStep =>
  ({ id, category: "Graphing", phase: "Phase Two", label, mode: "graphing", actions: [field("graph-equation", equation)], expected: equation, expectedKind: "graph", runnable: true });

/**
 * Phase One + Phase Two calculation acceptance catalogue.
 * Runnable entries use the real calculator screen and its existing keypad handlers.
 * Blocked entries remain visible in the catalogue but are not falsely counted as passed:
 * they require expression-entry, modulo, inverse-root, or error-display functionality
 * that the current UI does not yet expose.
 */
export const NDD_SELF_TEST_STEPS: NativeSelfTestStep[] = [
  // 1. Basic arithmetic — 10
  num("arith-001", "Basic arithmetic", "5 + 7", "basic", k("AC", "5", "+", "7", "="), "12"),
  num("arith-002", "Basic arithmetic", "15 − 8", "basic", k("AC", "1", "5", "-", "8", "="), "7"),
  num("arith-003", "Basic arithmetic", "9 × 6", "basic", k("AC", "9", "×", "6", "="), "54"),
  num("arith-004", "Basic arithmetic", "48 ÷ 6", "basic", k("AC", "4", "8", "÷", "6", "="), "8"),
  num("arith-005", "Basic arithmetic", "2.5 + 3.75", "basic", k("AC", "2", ".", "5", "+", "3", ".", "7", "5", "="), "6.25"),
  num("arith-006", "Basic arithmetic", "12.5 − 4.25", "basic", k("AC", "1", "2", ".", "5", "-", "4", ".", "2", "5", "="), "8.25"),
  num("arith-007", "Basic arithmetic", "7.5 × 2", "basic", k("AC", "7", ".", "5", "×", "2", "="), "15"),
  num("arith-008", "Basic arithmetic", "81 ÷ 9", "basic", k("AC", "8", "1", "÷", "9", "="), "9"),
  num("arith-009", "Basic arithmetic", "0.1 + 0.2", "basic", k("AC", "0", ".", "1", "+", "0", ".", "2", "="), "0.3", 1e-8),
  num("arith-010", "Basic arithmetic", "125 × 8", "basic", k("AC", "1", "2", "5", "×", "8", "="), "1000"),

  // 2. Negative numbers and signs — 10
  num("negative-001", "Negative numbers", "−5 + 8", "basic", k("AC", "5", "±", "+", "8", "="), "3"),
  num("negative-002", "Negative numbers", "−7 − 3", "basic", k("AC", "7", "±", "-", "3", "="), "-10"),
  num("negative-003", "Negative numbers", "−4 × 5", "basic", k("AC", "4", "±", "×", "5", "="), "-20"),
  num("negative-004", "Negative numbers", "−24 ÷ −6", "basic", k("AC", "2", "4", "±", "÷", "6", "±", "="), "4"),
  num("negative-005", "Negative numbers", "8 − (−4)", "basic", k("AC", "8", "-", "4", "±", "="), "12"),
  num("negative-006", "Negative numbers", "(−3) × (−3)", "basic", k("AC", "3", "±", "×", "3", "±", "="), "9"),
  blocked("negative-007", "Negative numbers", "−3²", "scientific", "-9", "The current keypad evaluates unary square on the displayed value; it does not parse the conventional −3² precedence expression."),
  num("negative-008", "Negative numbers", "(−3)²", "scientific", k("AC", "3", "±", "x²"), "9"),
  num("negative-009", "Negative numbers", "5 + (−2 × 3)", "basic", k("MC", "AC", "2", "±", "×", "3", "=", "M+", "AC", "5", "+", "MR", "="), "-1"),
  num("negative-010", "Negative numbers", "−2³", "scientific", k("AC", "2", "±", "^", "3", "="), "-8"),

  // 3. Fractions — 10 (division and memory-based fraction arithmetic are runnable)
  num("fraction-001", "Fractions", "1/2", "basic", k("AC", "1", "÷", "2", "="), "0.5"),
  num("fraction-002", "Fractions", "1/3", "basic", k("AC", "1", "÷", "3", "="), "0.3333333333333333", 1e-8),
  num("fraction-003", "Fractions", "3/4", "basic", k("AC", "3", "÷", "4", "="), "0.75"),
  num("fraction-004", "Fractions", "5/6", "basic", k("AC", "5", "÷", "6", "="), "0.8333333333333334", 1e-8),
  num("fraction-005", "Fractions", "7/8", "basic", k("AC", "7", "÷", "8", "="), "0.875"),
  num("fraction-006", "Fractions", "1/2 + 1/3 (decimal result)", "basic", k("MC", "AC", "1", "÷", "2", "=", "M+", "AC", "1", "÷", "3", "=", "M+", "MR"), "0.8333333333333333", 1e-8),
  num("fraction-007", "Fractions", "3/4 − 1/4 (decimal result)", "basic", k("MC", "AC", "3", "÷", "4", "=", "M+", "AC", "1", "÷", "4", "=", "M-", "MR"), "0.5"),
  num("fraction-008", "Fractions", "2/3 × 3/4 (decimal result)", "basic", k("MC", "AC", "2", "÷", "3", "=", "M+", "AC", "3", "÷", "4", "=", "×", "MR", "="), "0.5", 1e-8),
  blocked("fraction-009", "Fractions", "3/4 ÷ 1/2", "basic", "1.5", "The current keypad cannot retain an exact fractional operand while entering a second fraction without an additional expression-entry workflow."),
  blocked("fraction-010", "Fractions", "12/18 simplified to 2/3", "basic", "2/3", "The current calculator displays decimal values and has no fraction simplification/display control."),

  // 4. Percentages — 10
  num("percent-001", "Percentages", "25%", "basic", k("AC", "2", "5", "%"), "0.25"),
  num("percent-002", "Percentages", "50% of 200", "basic", k("AC", "2", "0", "0", "×", "5", "0", "%", "="), "100"),
  num("percent-003", "Percentages", "15% of 240", "basic", k("AC", "2", "4", "0", "×", "1", "5", "%", "="), "36"),
  num("percent-004", "Percentages", "10% of 850", "basic", k("AC", "8", "5", "0", "×", "1", "0", "%", "="), "85"),
  num("percent-005", "Percentages", "200 increased by 10%", "basic", k("MC", "AC", "2", "0", "0", "×", "1", "0", "%", "=", "M+", "AC", "2", "0", "0", "+", "MR", "="), "220"),
  num("percent-006", "Percentages", "200 decreased by 10%", "basic", k("MC", "AC", "2", "0", "0", "×", "1", "0", "%", "=", "M+", "AC", "2", "0", "0", "-", "MR", "="), "180"),
  num("percent-007", "Percentages", "20 is what percentage of 80?", "basic", k("AC", "2", "0", "÷", "8", "0", "=", "×", "1", "0", "0", "="), "25"),
  num("percent-008", "Percentages", "45 is what percentage of 90?", "basic", k("AC", "4", "5", "÷", "9", "0", "=", "×", "1", "0", "0", "="), "50"),
  num("percent-009", "Percentages", "150% of 60", "basic", k("AC", "6", "0", "×", "1", "5", "0", "%", "="), "90"),
  num("percent-010", "Percentages", "12.5% of 400", "basic", k("AC", "4", "0", "0", "×", "1", "2", ".", "5", "%", "="), "50"),

  // 5. Powers and roots — 12
  num("power-001", "Powers and roots", "2²", "scientific", k("AC", "2", "x²"), "4"),
  num("power-002", "Powers and roots", "3³", "scientific", k("AC", "3", "^", "3", "="), "27"),
  num("power-003", "Powers and roots", "5⁴", "scientific", k("AC", "5", "^", "4", "="), "625"),
  num("power-004", "Powers and roots", "10⁰", "scientific", k("AC", "1", "0", "^", "0", "="), "1"),
  num("power-005", "Powers and roots", "2⁻³", "scientific", k("AC", "2", "^", "3", "±", "="), "0.125"),
  num("power-006", "Powers and roots", "√144", "scientific", k("AC", "1", "4", "4", "√x"), "12"),
  num("power-007", "Powers and roots", "√225", "scientific", k("AC", "2", "2", "5", "√x"), "15"),
  blocked("power-008", "Powers and roots", "∛27", "scientific", "3", "The current scientific keypad does not expose an nth-root operation."),
  blocked("power-009", "Powers and roots", "∛−27", "scientific", "-3", "The current scientific keypad does not expose an nth-root operation."),
  blocked("power-010", "Powers and roots", "⁴√16", "scientific", "2", "The current scientific keypad does not expose an nth-root operation."),
  blocked("power-011", "Powers and roots", "⁵√32", "scientific", "2", "The current scientific keypad does not expose an nth-root operation."),
  blocked("power-012", "Powers and roots", "⁴√625", "scientific", "5", "The current scientific keypad does not expose an nth-root operation."),

  // 6. Order of operations and expression parsing — 10
  ...[
    ["2 + 3 × 4", "14"], ["(2 + 3) × 4", "20"], ["2 + 3 × 4²", "50"],
    ["(2 + 3)²", "25"], ["20 ÷ 5 × 2", "8"], ["18 − 6 ÷ 3", "16"],
    ["2³²", "4294967296"], ["2^(3²)", "512"], ["2^(−3)", "0.125"],
    ["3 + 4 × (5 − 2)²", "39"],
  ].map(([expression, expected], i) => blocked(`precedence-${String(i + 1).padStart(3, "0")}`, "Order of operations", expression, "scientific", expected, "The current keypad performs immediate binary operations and does not yet provide a full editable expression parser with working parentheses.")),

  // 7. Factorials and modulo — 10
  num("factorial-001", "Factorials and modulo", "0!", "scientific", k("AC", "0", "n!"), "1"),
  num("factorial-002", "Factorials and modulo", "1!", "scientific", k("AC", "1", "n!"), "1"),
  num("factorial-003", "Factorials and modulo", "3!", "scientific", k("AC", "3", "n!"), "6"),
  num("factorial-004", "Factorials and modulo", "5!", "scientific", k("AC", "5", "n!"), "120"),
  num("factorial-005", "Factorials and modulo", "6!", "scientific", k("AC", "6", "n!"), "720"),
  num("factorial-006", "Factorials and modulo", "10!", "scientific", k("AC", "1", "0", "n!"), "3628800"),
  blocked("modulo-007", "Factorials and modulo", "10 mod 3", "scientific", "1", "Modulo is not exposed as a calculator keypad operation."),
  blocked("modulo-008", "Factorials and modulo", "25 mod 4", "scientific", "1", "Modulo is not exposed as a calculator keypad operation."),
  blocked("modulo-009", "Factorials and modulo", "100 mod 9", "scientific", "1", "Modulo is not exposed as a calculator keypad operation."),
  blocked("modulo-010", "Factorials and modulo", "17 mod 5", "scientific", "2", "Modulo is not exposed as a calculator keypad operation."),

  // 8. Trigonometry — 13
  num("trig-001", "Trigonometry", "sin(30°)", "scientific", [...k("AC", "3", "0"), angle("deg"), ...k("sin")], "0.5", 1e-8),
  num("trig-002", "Trigonometry", "cos(60°)", "scientific", [...k("AC", "6", "0"), angle("deg"), ...k("cos")], "0.5", 1e-8),
  num("trig-003", "Trigonometry", "tan(45°)", "scientific", [...k("AC", "4", "5"), angle("deg"), ...k("tan")], "1", 1e-8),
  num("trig-004", "Trigonometry", "sin(90°)", "scientific", [...k("AC", "9", "0"), angle("deg"), ...k("sin")], "1", 1e-8),
  num("trig-005", "Trigonometry", "cos(0°)", "scientific", [...k("AC", "0"), angle("deg"), ...k("cos")], "1", 1e-8),
  num("trig-006", "Trigonometry", "tan(0°)", "scientific", [...k("AC", "0"), angle("deg"), ...k("tan")], "0", 1e-8),
  num("trig-007", "Trigonometry", "sin(180°)", "scientific", [...k("AC", "1", "8", "0"), angle("deg"), ...k("sin")], "0", 1e-8),
  num("trig-008", "Trigonometry", "cos(180°)", "scientific", [...k("AC", "1", "8", "0"), angle("deg"), ...k("cos")], "-1", 1e-8),
  num("trig-009", "Trigonometry", "sin(π/2) in RAD (numeric input)", "scientific", [...k("AC", "1", ".", "5", "7", "0", "7", "9", "6", "3", "2", "6", "7", "9", "4", "8", "9", "6", "6"), angle("rad"), ...k("sin")], "1", 1e-8),
  num("trig-010", "Trigonometry", "cos(π) in RAD", "scientific", [...k("AC", "π"), angle("rad"), ...k("cos")], "-1", 1e-8),
  num("trig-011", "Trigonometry", "sin(π) in RAD", "scientific", [...k("AC", "π"), angle("rad"), ...k("sin")], "0", 1e-8),
  num("trig-012", "Trigonometry", "cos(0) in RAD", "scientific", [...k("AC", "0"), angle("rad"), ...k("cos")], "1", 1e-8),
  num("trig-013", "Trigonometry", "tan(π/4) in RAD (numeric input)", "scientific", [...k("AC", "0", ".", "7", "8", "5", "3", "9", "8", "1", "6", "3", "3", "9", "7", "4", "4", "8", "3"), angle("rad"), ...k("tan")], "1", 1e-8),

  // 9. Error and invalid-input handling — 10
  { id: "error-001", category: "Error handling", phase: "Phase Two", label: "10 ÷ 0", mode: "basic", actions: k("AC", "1", "0", "÷", "0", "="), expected: "error", expectedKind: "error", runnable: true },
  { id: "error-002", category: "Error handling", phase: "Phase Two", label: "0 ÷ 0", mode: "basic", actions: k("AC", "0", "÷", "0", "="), expected: "error", expectedKind: "error", runnable: true },
  blocked("error-003", "Error handling", "√(−9)", "scientific", "Domain error", "The current calculator does not expose a dedicated visible error state for invalid real-domain results."),
  blocked("error-004", "Error handling", "0⁰", "scientific", "Undefined/domain error", "Undefined-power error presentation needs a dedicated result state."),
  blocked("error-005", "Error handling", "Incomplete expression: 5 +", "basic", "Input error", "The keypad's immediate-operation model does not expose an editable incomplete expression."),
  blocked("error-006", "Error handling", "Expression beginning with × 5", "basic", "Input error", "The keypad does not accept a full expression string."),
  blocked("error-007", "Error handling", "Unmatched parenthesis", "scientific", "Input error", "Parenthesis keys are currently non-operative."),
  blocked("error-008", "Error handling", "5 ÷ (2 − 2)", "scientific", "Division-by-zero error", "Nested expression entry is not yet supported by the keypad."),
  blocked("error-009", "Error handling", "Invalid operator sequence 3^^2", "scientific", "Input error", "The keypad does not expose arbitrary operator-sequence parsing."),
  blocked("error-010", "Error handling", "Empty input", "basic", "No calculation", "Empty-input validation needs a dedicated expression-entry control."),

  // 10. Linear and quadratic equations — 10
  algebra("equation-001", "2x + 3 = 11", "2x + 3 = 11", "4"),
  algebra("equation-002", "3x − 9 = 0", "3x - 9 = 0", "3"),
  algebra("equation-003", "5x = 25", "5x = 25", "5"),
  algebra("equation-004", "4x + 8 = 20", "4x + 8 = 20", "3"),
  algebra("equation-005", "7x − 14 = 0", "7x - 14 = 0", "2"),
  algebra("equation-006", "x² − 5x + 6 = 0", "x^2 - 5x + 6 = 0", "2|3"),
  algebra("equation-007", "x² − 9 = 0", "x^2 - 9 = 0", "-3|3"),
  algebra("equation-008", "x² + 5x + 6 = 0", "x^2 + 5x + 6 = 0", "-2|-3"),
  algebra("equation-009", "x² − 4x + 4 = 0", "x^2 - 4x + 4 = 0", "2"),
  algebra("equation-010", "x² + 1 = 0", "x^2 + 1 = 0", "i"),

  // 11. Graphing — 3
  graph("graph-001", "Graph y = x²", "x^2"),
  graph("graph-002", "Graph y = sin(x)", "sin(x)"),
  graph("graph-003", "Graph y = 2x + 1", "2*x + 1"),

  // Full-expression acceptance tests: real text entry through the visible calculator UI.
  ...[
    ["expr-precedence-001", "2 + 3 × 4", "2+3*4", "14"],
    ["expr-precedence-002", "(2 + 3) × 4", "(2+3)*4", "20"],
    ["expr-precedence-003", "2 + 3 × 4²", "2+3*4^2", "50"],
    ["expr-precedence-004", "(2 + 3)²", "(2+3)^2", "25"],
    ["expr-precedence-005", "20 ÷ 5 × 2", "20/5*2", "8"],
    ["expr-precedence-006", "18 − 6 ÷ 3", "18-6/3", "16"],
    ["expr-precedence-007", "2³²", "2^3^2", "512"],
    ["expr-precedence-008", "3 + 4 × (5 − 2)²", "3+4*(5-2)^2", "39"],
    ["expr-negative-001", "−3² follows conventional precedence", "-3^2", "-9"],
    ["expr-negative-002", "(−3)²", "(-3)^2", "9"],
    ["expr-negative-003", "5 − (−2)", "5-(-2)", "7"],
    ["expr-negative-004", "2 × −3", "2*-3", "-6"],
    ["expr-fraction-001", "1/2 + 1/3", "1/2+1/3", "5/6"],
    ["expr-fraction-002", "3/4 ÷ 1/2", "3/4/(1/2)", "1.5"],
    ["expr-fraction-003", "12/18 simplified", "12/18", "2/3"],
    ["expr-fraction-004", "3/2 + 9/4", "3/2 + 9/4", "3.75"],
    ["expr-modulo-001", "10 mod 3", "10 mod 3", "1"],
    ["expr-modulo-002", "25 mod 4", "25 mod 4", "1"],
    ["expr-modulo-003", "100 mod 9", "100 mod 9", "1"],
    ["expr-modulo-004", "−17 mod 5", "-17 mod 5", "-2"],
    ["expr-root-001", "Cube root of 27", "cbrt(27)", "3"],
    ["expr-root-002", "Cube root of −27", "cbrt(-27)", "-3"],
    ["expr-root-003", "Fourth root of 16", "root(4,16)", "2"],
    ["expr-root-004", "Fifth root of 32", "root(5,32)", "2"],
    ["expr-root-005", "Fourth root of 625", "root(4,625)", "5"],
    ["expr-error-001", "Square root of −9", "sqrt(-9)", "domain"],
    ["expr-error-002", "Zero to the zero power", "0^0", "domain"],
    ["expr-error-003", "Zero to a negative power", "0^-1", "domain"],
    ["expr-error-004", "Division by zero in brackets", "5/(2-2)", "domain"],
    ["expr-error-005", "Incomplete expression", "5+", "syntax"],
    ["expr-error-006", "Invalid operator sequence", "3^^2", "syntax"],
    ["expr-trig-001", "sin(30°)", "sin(30)", "0.5"],
    ["expr-trig-002", "cos(60°)", "cos(60)", "0.5"],
    ["expr-trig-003", "tan(45°)", "tan(45)", "1"],
    ["expr-log-001", "log base 10 of 1000", "log(1000)", "3"],
    ["expr-log-002", "Natural log of e", "ln(e)", "1"],
  ].map(([id, label, value, expected]) => ({
    id, category: id.includes("precedence") ? "Order of operations" : id.includes("negative") ? "Negative numbers" : id.includes("fraction") ? "Fractions" : id.includes("modulo") ? "Modulo" : id.includes("root") ? "Powers and roots" : id.includes("error") ? "Error handling" : id.includes("trig") ? "Trigonometry" : "Logarithms",
    phase: "Phase Two" as const, label, mode: "scientific" as const, actions: [...(id.includes("trig") ? [angle("deg")] : []), ...expr(value)], expected,
    expectedKind: id.includes("error") ? "error" as const : "number" as const,
    tolerance: 1e-8, runnable: true,
  })),
];

export const NDD_SELF_TEST_RUNNABLE = NDD_SELF_TEST_STEPS.filter((step) => step.runnable);
export const NDD_SELF_TEST_BLOCKED = NDD_SELF_TEST_STEPS.filter((step) => !step.runnable);

export type NativeSelfTestResult = {
  id: string;
  category: string;
  phase: "Phase One" | "Phase Two";
  mode: string;
  expected: string;
  actual: string;
  status: "passed" | "failed" | "blocked" | "skipped";
  passed: boolean;
  timestamp: string;
  durationMs?: number;
  error?: string;
};

export type NativeSelfTestSession = {
  active: boolean;
  index: number;
  results: NativeSelfTestResult[];
  startedAt: string;
  runMode?: "manual" | "continuous";
  completedAt?: string;
};

const KEY = "novacalc-ndd-native-self-test";

export function readNativeSelfTest(): NativeSelfTestSession | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as NativeSelfTestSession) : null;
  } catch {
    return null;
  }
}

export function writeNativeSelfTest(value: NativeSelfTestSession | null) {
  if (value) sessionStorage.setItem(KEY, JSON.stringify(value));
  else sessionStorage.removeItem(KEY);
  window.dispatchEvent(new CustomEvent("novacalc:ndd-self-test"));
}
