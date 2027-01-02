import { describe, expect, it } from "vitest";
import { solve } from "@/engine";
import { NDD_SELF_TEST_STEPS, parseNddNumericDisplay } from "./nddSelfTest";

// Replays every typed-expression NDD test straight through the engine and applies the same
// pass rule the on-screen runner uses, so a wrong expectation is caught in CI before anyone runs NDD.
const expressionSteps = NDD_SELF_TEST_STEPS.filter((step) => step.actions.some((a) => a.type === "expression"));

describe("NDD typed-expression tests agree with the engine", () => {
  it("covers a substantial set of expression tests", () => {
    expect(expressionSteps.length).toBeGreaterThanOrEqual(45);
  });

  it.each(expressionSteps.map((step) => [step.id, step] as const))("%s", (_id, step) => {
    const typed = step.actions.find((a) => a.type === "expression");
    const angleAction = step.actions.find((a) => a.type === "angle");
    if (typed?.type !== "expression") throw new Error("no expression action");
    const result = solve(typed.value, { angleUnit: angleAction?.type === "angle" ? angleAction.unit : "deg" });

    if (step.expectedKind === "error") {
      expect(result.ok, `${typed.value} should be rejected`).toBe(false);
      expect(result.error).toBeTruthy();
      return;
    }
    expect(result.ok, `${typed.value}: ${result.error}`).toBe(true);
    const actual = parseNddNumericDisplay(result.result);
    const expected = parseNddNumericDisplay(step.expected);
    const tolerance = (step.tolerance ?? 1e-9) * Math.max(1, Math.abs(expected));
    expect(Number.isFinite(actual)).toBe(true);
    expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance);
  });
});
