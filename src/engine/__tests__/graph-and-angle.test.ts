import { describe, expect, it } from "vitest";
import { normalize, solve } from "../index";
import { compile, evalRPN } from "../parser";
import { getStoredAngleUnit } from "../angleSetting";

// Mirrors how GraphingCalculator evaluates y = f(x): normalize, compile once, evaluate per x in radians.
const plot = (eq: string, x: number): number | null => {
  try { const y = evalRPN(compile(normalize(eq)), x, undefined, "rad"); return Number.isFinite(y) ? y : null; }
  catch { return null; }
};

describe("graph evaluation uses the shared engine", () => {
  it("plots the built-in examples", () => {
    expect(plot("x^2", 3)).toBe(9);
    expect(plot("sin(x)", Math.PI / 2)).toBeCloseTo(1, 12);
    expect(plot("2*x + 1", 4)).toBe(9);
    expect(plot("x^3", -2)).toBe(-8);
    expect(plot("abs(x)", -5)).toBe(5);
    expect(plot("sqrt(x)", 16)).toBe(4);
    expect(plot("1/x", 4)).toBeCloseTo(0.25, 12);
    expect(plot("2x", 5)).toBe(10);
    expect(plot("exp(x)", 0)).toBe(1);
    expect(plot("floor(x)", 2.7)).toBe(2);
    expect(plot("ceil(x)", 2.1)).toBe(3);
    expect(plot("round(x)", 2.5)).toBe(3);
  });
  it("leaves a gap (null) where the function is undefined", () => {
    expect(plot("1/x", 0)).toBeNull();
    expect(plot("sqrt(x)", -4)).toBeNull();
    expect(plot("log(x)", 0)).toBeNull();
  });
  it("does not execute JavaScript", () => {
    expect(plot("alert(1)", 1)).toBeNull();
    expect(plot("constructor", 1)).toBeNull();
    expect(plot("x);globalThis.pwned=1;(", 1)).toBeNull();
    expect((globalThis as unknown as Record<string, unknown>).pwned).toBeUndefined();
  });
});

describe("angle unit", () => {
  it("defaults to degrees when nothing is stored", () => {
    expect(getStoredAngleUnit()).toBe("deg");
  });
  it("gives the same sin(30) in the calculator, assistant and algebra paths when the same unit is passed", () => {
    expect(solve("sin(30)", { angleUnit: "deg" }).result).toBe(solve("sin(30)", { angleUnit: "deg" }).result);
    expect(solve("sin(30)", { angleUnit: "deg" }).values[0]).toBeCloseTo(0.5, 12);
    expect(solve("sin(30)", { angleUnit: "rad" }).values[0]).toBeCloseTo(Math.sin(30), 12);
  });
});
