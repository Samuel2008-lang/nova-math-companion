import { describe, it, expect } from "vitest";
import { solve, normalize } from "../index";

const val = (s: string) => solve(s).values;

describe("normalizer", () => {
  it("converts unicode operators and superscripts", () => {
    expect(normalize("7 × 100 ÷ 2 − 1")).toBe("7*100/2-1");
    expect(normalize("x² + 2x")).toBe("x^2+2*x");
    expect(normalize("2(3+4)")).toBe("2*(3+4)");
  });
});

describe("arithmetic", () => {
  it("order of operations", () => expect(val("2 + 3 × 4")).toEqual([14]));
  it("brackets", () => expect(val("(2 + 3) × 4")).toEqual([20]));
  it("nested brackets", () => expect(val("2 × (3 + (4 − 1))")).toEqual([12]));
  it("negatives", () => expect(val("-5 + 3")).toEqual([-2]));
  it("double negative", () => expect(val("5 - -3")).toEqual([8]));
  it("power is right-associative", () => expect(val("2^3^2")).toEqual([512]));
  it("-2^2 = -4", () => expect(val("-2^2")).toEqual([-4]));
  it("decimals without float noise", () => expect(val("0.1 + 0.2")).toEqual([0.3]));
  it("7 × 100", () => expect(val("7 × 100")).toEqual([700]));
  it("fraction display", () => expect(solve("1/3").result).toContain("1/3"));
  it("sqrt", () => expect(val("√(16) + 1")).toEqual([5]));
  it("division by zero", () => {
    const r = solve("5 / 0");
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/divide by zero/i);
  });
  it("mismatched brackets", () => expect(solve("(2+3").ok).toBe(false));
  it("garbage input", () => expect(solve("2 + + ").ok).toBe(false));
  it("verifies", () => expect(solve("12 * 12").verification.passed).toBe(true));
});

describe("linear equations", () => {
  it("2x + 4 = 10", () => expect(val("2x + 4 = 10")).toEqual([3]));
  it("5x + 3 = 2x + 15", () => expect(val("5x + 3 = 2x + 15")).toEqual([4]));
  it("brackets 2(3x - 1) = 4x + 6", () => expect(val("2(3x - 1) = 4x + 6")).toEqual([4]));
  it("fraction answer", () => expect(solve("3x = 1").result).toContain("1/3"));
  it("5x + 2x = 7 → x = 1", () => expect(val("5x + 2x = 7")).toEqual([1]));
  it("no solution", () => expect(solve("x + 1 = x + 2").result).toMatch(/no solution/i));
  it("identity", () => expect(solve("2x = x + x").result).toMatch(/infinitely/i));
  it("verified by substitution", () => expect(solve("7x - 3 = 18").verification.passed).toBe(true));
});

describe("quadratic equations", () => {
  it("x^2 - 5x + 6 = 0", () => expect(val("x^2 - 5x + 6 = 0")).toEqual([2, 3]));
  it("perfect square", () => expect(val("x^2 + 4x + 4 = 0")).toEqual([-2]));
  it("difference of squares", () => expect(val("x² - 16 = 0")).toEqual([-4, 4]));
  it("(x - 4)^2 = 16", () => expect(val("(x - 4)^2 = 16")).toEqual([0, 8]));
  it("no real roots", () => expect(solve("x^2 + 1 = 0").result).toMatch(/no real/i));
});
