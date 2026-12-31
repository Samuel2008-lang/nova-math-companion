import { describe, expect, it } from "vitest";
import { solve } from "../index";

const deg = { angleUnit: "deg" as const };
const num = (input: string, options = {}) => {
  const r = solve(input, options);
  expect(r.ok, `${input}: ${r.error}`).toBe(true);
  return r.values[0];
};

describe("Phase 2 close-out: functions written without brackets", () => {
  it("applies sin/cos/log only to the next value", () => {
    expect(num("sin30+1", deg)).toBeCloseTo(1.5, 12);
    expect(num("sin-30+1", deg)).toBeCloseTo(0.5, 12);
    expect(num("log100+1")).toBeCloseTo(3, 12);
    expect(num("sqrt9+1")).toBe(4);
    expect(num("2sin30", deg)).toBeCloseTo(1, 12);
  });
  it("still supports bracketed calls", () => {
    expect(num("sin(30)+1", deg)).toBeCloseTo(1.5, 12);
    expect(num("sin(30+60)", deg)).toBeCloseTo(1, 12);
  });
});

describe("Phase 2 close-out: scientific notation", () => {
  it("reads 1e5, 2.5e3 and negative exponents", () => {
    expect(num("1e5+1")).toBe(100001);
    expect(num("2.5e3")).toBe(2500);
    expect(num("1e-3*2")).toBeCloseTo(0.002, 12);
    expect(num("4e+2")).toBe(400);
  });
  it("keeps 2e meaning 2 times Euler's number", () => {
    expect(num("2e")).toBeCloseTo(2 * Math.E, 10);
  });
  it("uses scientific notation inside equations", () => {
    expect(num("3e2x=6")).toBeCloseTo(0.02, 12);
  });
});

describe("Phase 2 close-out: trig edge cases in degrees", () => {
  it("returns exact zero for sin180 and cos90", () => {
    expect(num("sin180", deg)).toBe(0);
    expect(num("cos90", deg)).toBe(0);
  });
  it("reports tan90 as undefined instead of a huge number", () => {
    const r = solve("tan90", deg);
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/undefined/i);
  });
});

describe("Phase 2 close-out: honest errors for unsupported equations", () => {
  it.each(["1/x+1/2=1", "sqrt(x)=2", "2^x=32", "|x-2|=5", "x/0=1"])("%s is reported as unsupported, not as a misleading maths error", (input) => {
    const r = solve(input);
    expect(r.ok).toBe(false);
    expect(r.error).not.toMatch(/divide by zero|negative number/i);
  });
  it("supported equations are unaffected", () => {
    expect(solve("2x+3=7").result).toBe("x = 2");
    expect(solve("x^2-5x+6=0").result).toBe("x = 2 or x = 3");
  });
});

describe("Phase 2 close-out: absolute value bars", () => {
  it("evaluates |-3|+1", () => { expect(num("|-3|+1")).toBe(4); });
});
