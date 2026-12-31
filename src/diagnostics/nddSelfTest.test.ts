import { describe, expect, it } from "vitest";
import { buildConciseDiagnosticReport } from "./ndd";
import {
  NDD_SELF_TEST_BLOCKED,
  NDD_SELF_TEST_RUNNABLE,
  NDD_SELF_TEST_STEPS,
} from "./nddSelfTest";

describe("NDD calculation acceptance catalogue", () => {
  it("contains the full Phase One and Phase Two catalogue plus expression-entry regressions", () => {
    expect(NDD_SELF_TEST_STEPS).toHaveLength(144);
  });

  it("uses unique, stable test IDs", () => {
    const ids = NDD_SELF_TEST_STEPS.map((step) => step.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("accounts for every catalogue case as runnable or explicitly blocked", () => {
    expect(NDD_SELF_TEST_RUNNABLE.length + NDD_SELF_TEST_BLOCKED.length).toBe(144);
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
    expect(phaseTwo).toHaveLength(134);
  });


  it("runs every new expression-entry regression through visible calculator actions", () => {
    const expressionCases = NDD_SELF_TEST_STEPS.filter((step) => step.id.startsWith("expr-"));
    expect(expressionCases).toHaveLength(36);
    expect(expressionCases.every((step) =>
      step.runnable &&
      step.actions.some((action) => action.type === "expression") &&
      step.actions.some((action) => action.type === "click" && action.action === "solve-expression"),
    )).toBe(true);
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


describe("NDD concise report", () => {
  it("exports one compact summary and retains actionable non-passing cases only", () => {
    const report = buildConciseDiagnosticReport([], {
      active: false,
      index: 2,
      startedAt: "2026-12-11T10:00:00.000Z",
      completedAt: "2026-12-11T10:00:02.000Z",
      runMode: "continuous",
      results: [
        { id: "a", category: "Basic arithmetic", phase: "Phase One", mode: "basic", expected: "2", actual: "2", status: "passed", passed: true, timestamp: "2026-12-11T10:00:01.000Z" },
        { id: "b", category: "Powers and roots", phase: "Phase Two", mode: "scientific", expected: "8", actual: "7", status: "failed", passed: false, timestamp: "2026-12-11T10:00:02.000Z", error: "Result mismatch" },
        { id: "c", category: "Fractions", phase: "Phase Two", mode: "basic", expected: "1/2", actual: "NOT RUN", status: "blocked", passed: false, timestamp: "2026-12-11T10:00:02.000Z", error: "Unsupported input" },
      ],
    }, "development");

    expect(report.selfTest?.passed).toBe(1);
    expect(report.selfTest?.totalCatalogueTests).toBe(NDD_SELF_TEST_STEPS.length);
    expect(report.selfTest?.remaining).toBe(NDD_SELF_TEST_STEPS.length - 3);
    expect(report.selfTest?.failed).toBe(1);
    expect(report.selfTest?.blocked).toBe(1);
    expect(report.selfTest?.issues).toHaveLength(2);
    expect(JSON.stringify(report)).not.toContain('"status":"passed"');
    expect(JSON.stringify(report)).toContain("Result mismatch");
    expect(report.calculationDiagnostics.total).toBe(0);
  });
});
