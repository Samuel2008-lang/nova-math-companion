import { describe, it, expect } from "vitest";
import { solve } from "../index";

describe("phase 2 algebra", () => {
  it("system", () => { const r = solve("x + y = 5, x - y = 1"); expect(r.values).toEqual([3, 2]); expect(r.verification.passed).toBe(true); });
  it("system with and", () => expect(solve("2x + 3y = 12 and x - y = 1").values).toEqual([3, 2]));
  it("parallel system", () => expect(solve("x + y = 1, 2x + 2y = 5").result).toMatch(/No solution/));
  it("linear inequality flips", () => expect(solve("-2x + 3 > 7").result).toBe("x < -2"));
  it("linear inequality", () => expect(solve("2x + 3 ≤ 11").result).toBe("x ≤ 4"));
  it("quadratic inequality", () => expect(solve("x^2 - 5x + 6 < 0").result).toBe("x ∈ (2, 3)"));
  it("factor quadratic", () => expect(solve("factor x^2 + 5x + 6").result).toBe("(x + 2)(x + 3)"));
  it("factor common + diff squares", () => expect(solve("factor 2x^2 - 8").result).toBe("2(x − 2)(x + 2)"));
  it("factor cubic", () => expect(solve("factorise x^3 - 6x^2 + 11x - 6").result).toBe("(x − 1)(x − 2)(x − 3)"));
  it("cubic equation", () => expect(solve("x^3 - 6x^2 + 11x - 6 = 0").values).toEqual([1, 2, 3]));
  it("quartic equation", () => expect(solve("x^4 - 5x^2 + 4 = 0").values).toEqual([-2, -1, 1, 2]));
  it("radical", () => expect(solve("simplify √72").result).toContain("6√2"));
  it("radical perfect square stays arithmetic-like", () => expect(solve("√(49)").result).toContain("7"));
});
