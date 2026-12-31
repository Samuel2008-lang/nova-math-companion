import { describe, expect, it } from "vitest";
import { solve } from "../index";

describe("Phase Two targeted regression tests", () => {
  it("keeps conventional unary-minus and exponent precedence", () => {
    const result = solve("-3^2");
    expect(result.ok).toBe(true);
    expect(result.values[0]).toBe(-9);
  });

  it("evaluates exact fraction arithmetic numerically", () => {
    const result = solve("1/2 + 1/3");
    expect(result.ok).toBe(true);
    expect(result.values[0]).toBeCloseTo(5 / 6, 12);
  });

  it("returns a decimal-compatible value for fraction division", () => {
    const result = solve("3/2");
    expect(result.ok).toBe(true);
    expect(result.values[0]).toBe(1.5);
  });

  it("evaluates degree-based sine numerically, independent of display format", () => {
    const result = solve("sin(30)", { angleUnit: "deg" });
    expect(result.ok).toBe(true);
    expect(result.values[0]).toBeCloseTo(0.5, 12);
  });

  it("evaluates degree-based cosine numerically", () => {
    const result = solve("cos(60)", { angleUnit: "deg" });
    expect(result.ok).toBe(true);
    expect(result.values[0]).toBeCloseTo(0.5, 12);
  });

  it("applies parentheses and operator precedence", () => {
    expect(solve("2 + 3 * 4").values[0]).toBe(14);
    expect(solve("(2 + 3) * 4").values[0]).toBe(20);
  });

  it("keeps powers right-associative", () => {
    expect(solve("2^3^2").values[0]).toBe(512);
  });

  it("supports modulo as a binary operation", () => {
    const result = solve("10 mod 3");
    expect(result.ok).toBe(true);
    expect(result.values[0]).toBe(1);
  });

  it("rejects division by zero with a useful error", () => {
    const result = solve("5/(2-2)");
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/divide by zero/i);
  });

  it("rejects invalid real-domain square roots", () => {
    const result = solve("sqrt(-9)");
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/negative number is not real/i);
  });

  it("rejects incomplete expressions", () => {
    const result = solve("5+");
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/incomplete expression/i);
  });

  it("rejects malformed operator sequences", () => {
    const result = solve("3^^2");
    expect(result.ok).toBe(false);
  });
});
