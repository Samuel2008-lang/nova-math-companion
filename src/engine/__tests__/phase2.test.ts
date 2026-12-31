import { describe, expect, it } from "vitest";
import { solve } from "../index";
import type { EngineResult } from "../types";

const solveWithOptions = solve as (input: string, options?: { angleUnit?: "deg" | "rad" }) => EngineResult;

const value = (input: string, options?: { angleUnit?: "deg" | "rad" }) => {
  const result = solveWithOptions(input, options);
  expect(result.ok, result.error).toBe(true);
  return result.values[0];
};

describe("Phase 2 parser and precedence", () => {
  it("accepts unary minus after operators and in negative exponents", () => {
    expect(value("2^-3")).toBe(0.125);
    expect(value("10^-2")).toBe(0.01);
    expect(value("4^(-1/2)")).toBe(0.5);
    expect(value("2 * -3")).toBe(-6);
    expect(value("5 - -2")).toBe(7);
    expect(value("10 / -2")).toBe(-5);
  });

  it("preserves established exponent precedence and associativity", () => {
    expect(value("-2^4")).toBe(-16);
    expect(value("(-2)^4")).toBe(16);
    expect(value("2^3^2")).toBe(512);
    expect(value("2*3^2")).toBe(18);
  });

  it("distinguishes postfix percent from modulo", () => {
    expect(value("15%")).toBe(0.15);
    expect(value("10 mod 3")).toBe(1);
    expect(value("10 % 3")).toBe(1);
    expect(value("10%3")).toBe(1);
  });

  it("recognizes deliberately space-separated mixed fractions", () => {
    expect(value("1 1/2")).toBe(1.5);
    expect(value("-1 1/2")).toBe(-1.5);
  });
});

describe("exact rational arithmetic and working", () => {
  it("adds fractions exactly and shows common-denominator and simplification steps", () => {
    const result = solve("1/2 + 1/3");
    expect(result.ok).toBe(true);
    expect(result.values[0]).toBeCloseTo(5 / 6, 14);
    expect(result.result).toContain("5/6");
    expect(result.steps.map((step) => step.expression).join(" ")).toMatch(/common denominator.*6/i);
    expect(result.steps.map((step) => step.expression).join(" ")).toMatch(/gcd|simplif/i);
  });

  it("performs exact decimal arithmetic and fraction multiplication/division", () => {
    expect(value("0.1 + 0.2")).toBe(0.3);
    expect(solve("3/4 * 2/3").result).toContain("1/2");
    expect(solve("3/4 / 2/3").result).toContain("9/8");
  });
});

describe("percentage semantics", () => {
  it("evaluates standalone and of-percent expressions", () => {
    expect(value("15%")).toBe(0.15);
    expect(value("20% of 150")).toBe(30);
    expect(value("50% of 200")).toBe(100);
  });

  it("applies relative changes and ordinary percent multiplication/division", () => {
    expect(value("200 + 10%")).toBe(220);
    expect(value("200 - 10%")).toBe(180);
    expect(value("200 * 10%")).toBe(20);
    expect(value("200 / 10%")).toBe(2000);
  });
});

describe("higher roots and mathematical errors", () => {
  it("evaluates cube roots and indexed roots over the reals", () => {
    expect(value("cbrt(64)")).toBe(4);
    expect(value("root(4,16)")).toBe(2);
    expect(value("3√27")).toBe(3);
    expect(value("cbrt(-8)")).toBe(-2);
    expect(value("root(3,-8)")).toBe(-2);
  });

  it("rejects indeterminate, non-real, and invalid operations with clear errors", () => {
    expect(solve("0^0").error).toMatch(/indeterminate|undefined/i);
    expect(solve("0^-1").error).toMatch(/zero|undefined/i);
    expect(solve("sqrt(-4)").error).toMatch(/negative|real/i);
    expect(solve("root(4,-16)").error).toMatch(/even|negative|real/i);
    expect(solve("(-4)^0.5").error).toMatch(/real|invalid|defined/i);
    expect(solve("2 + +").error).toMatch(/incomplete|missing|invalid/i);
  });

  it("supports factorial through the shared engine with domain checks", () => {
    expect(value("5!")).toBe(120);
    expect(solve("(-1)!").ok).toBe(false);
    expect(solve("2.5!").ok).toBe(false);
  });
});

describe("angle-unit options", () => {
  it("defaults to radians and supports explicit degrees", () => {
    expect(value("sin(pi/2)")).toBeCloseTo(1, 12);
    expect(value("sin(90)", { angleUnit: "deg" })).toBeCloseTo(1, 12);
    expect(value("sin(90)")).toBeCloseTo(Math.sin(90), 12);
  });
});

describe("equation-solver regressions", () => {
  it("preserves existing linear and quadratic solving", () => {
    expect(value("3x = 1")).toBeCloseTo(1 / 3, 12);
    expect(solve("x^2 - 5x + 6 = 0").values).toEqual([2, 3]);
    expect(solve("x^2 + 1 = 0").result).toMatch(/no real/i);
  });
});

describe("compound exact rational expression evaluation", () => {
  it("evaluates chained and parenthesized fraction operations exactly", () => {
    expect(solve("1/2 + 1/3 + 1/6").result).toBe("1");
    expect(solve("(1/2 + 1/3) * 3/5").result).toBe("1/2");
    expect(solve("1/2 / (3/4)").result).toBe("2/3");
    expect(solve("2/3 - 1/6 * 2").result).toBe("1/3");
  });

  it("keeps exact powers, factorials, and decimal fractions where supported", () => {
    expect(solve("(2/3)^2").result).toBe("4/9");
    expect(solve("3! / 4").result).toBe("3/2");
    expect(solve("0.1 + 0.2").result).toBe("3/10");
  });

  it("preserves relative percentage semantics in exact evaluation", () => {
    expect(solve("200 + 10%").values[0]).toBe(220);
    expect(solve("200 - 10%").values[0]).toBe(180);
  });

  it("rejects a zero denominator and incomplete compound expressions", () => {
    expect(solve("1/2 / (3/4 - 3/4)").ok).toBe(false);
    expect(solve("(1/2 + )").ok).toBe(false);
  });
});
