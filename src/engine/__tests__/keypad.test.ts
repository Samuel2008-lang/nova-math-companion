import { describe, it, expect } from "vitest";
import { solve } from "../index";

// Keypad builds "(left)op(right)" and sends it to the engine.
describe("keypad expressions", () => {
  const cases: [string, number][] = [
    ["(7)×(100)", 700], ["(9)÷(3)", 3], ["(-3)+(5)", 2], ["(2)^(10)", 1024], ["(0.1)+(0.2)", 0.3], ["(5)-(8)", -3],
  ];
  for (const [e, v] of cases) it(e, () => {
    const r = solve(e);
    expect(r.ok).toBe(true);
    expect(r.values[0]).toBeCloseTo(v, 9);
    expect(r.verification.passed).toBe(true);
  });
  it("divide by zero is an error, not a number", () => {
    const r = solve("(5)÷(0)");
    expect(r.ok && Number.isFinite(r.values[0])).toBe(false);
  });
});
