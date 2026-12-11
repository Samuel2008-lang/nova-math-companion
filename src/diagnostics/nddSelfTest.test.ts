import { describe, expect, it } from "vitest";
import {
  NDD_SELF_TEST_BLOCKED,
  NDD_SELF_TEST_RUNNABLE,
  NDD_SELF_TEST_STEPS,
} from "./nddSelfTest";

describe("NDD calculation acceptance catalogue", () => {
  it("contains all 108 agreed Phase One and Phase Two calculation cases", () => {
    expect(NDD_SELF_TEST_STEPS).toHaveLength(108);
  });

  it("uses unique, stable test IDs", () => {
    const ids = NDD_SELF_TEST_STEPS.map((step) => step.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("accounts for every catalogue case as runnable or explicitly blocked", () => {
    expect(NDD_SELF_TEST_RUNNABLE.length + NDD_SELF_TEST_BLOCKED.length).toBe(108);
    expect(NDD_SELF_TEST_RUNNABLE.every((step) => step.actions.length > 0)).toBe(true);
    expect(NDD_SELF_TEST_BLOCKED.every((step) => Boolean(step.blockedReason))).toBe(true);
  });

  it("keeps the basic arithmetic acceptance tests in Phase One", () => {
    const phaseOne = NDD_SELF_TEST_STEPS.filter((step) => step.phase === "Phase One");
    expect(phaseOne).toHaveLength(10);
    expect(phaseOne.every((step) => step.category === "Basic arithmetic")).toBe(true);
  });

  it("assigns the remaining advanced calculation cases to Phase Two", () => {
    const phaseTwo = NDD_SELF_TEST_STEPS.filter((step) => step.phase === "Phase Two");
    expect(phaseTwo).toHaveLength(98);
  });

  it("drives the 150% of 60 test through the intended basic keypad sequence", () => {
    const test = NDD_SELF_TEST_STEPS.find((step) => step.id === "percent-009");
    expect(test?.actions.filter((action) => action.type === "key").map((action) => action.key)).toEqual([
      "AC", "6", "0", "×", "1", "5", "0", "%", "=",
    ]);
    expect(test?.expected).toBe("90");
  });

  it("keeps division-by-zero checks explicitly classified as error-state tests", () => {
    const errorTests = NDD_SELF_TEST_STEPS.filter((step) => step.id === "error-001" || step.id === "error-002");
    expect(errorTests).toHaveLength(2);
    expect(errorTests.every((step) => step.expectedKind === "error" && step.runnable)).toBe(true);
  });

  it("does not mark unsupported calculator operations as runnable", () => {
    const unsupported = NDD_SELF_TEST_STEPS.filter((step) =>
      /expression parser|modulo|nth-root|fraction simplification|parenthesis|error presentation|empty-input/i.test(step.blockedReason || ""),
    );
    expect(unsupported.length).toBeGreaterThan(0);
    expect(unsupported.every((step) => !step.runnable)).toBe(true);
  });
});
