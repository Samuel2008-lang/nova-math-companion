import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearDiagnosticRecords,
  downloadDiagnosticReport,
  getDiagnosticRecords,
  recordDiagnosticEvent,
  recordEngineCalculation,
  recordManualCalculation,
} from "./ndd";
import { parseNddNumericDisplay } from "./nddSelfTest";

class MemoryStorage {
  private values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, String(value)); }
  removeItem(key: string) { this.values.delete(key); }
  clear() { this.values.clear(); }
}

const storage = new MemoryStorage();

const successfulResult = {
  ok: true,
  input: "2+3",
  normalized: "2+3",
  problemType: "arithmetic" as const,
  result: "5",
  values: [5],
  steps: [{ description: "Add", expression: "2 + 3 = 5" }],
  verification: { checked: true, passed: true, detail: "Substitution check passed." },
};

describe("NDD numeric display normalization", () => {
  it("compares decimal, fraction, and approximate fraction displays by numeric value", () => {
    expect(parseNddNumericDisplay("0.5")).toBe(0.5);
    expect(parseNddNumericDisplay("1/2")).toBe(0.5);
    expect(parseNddNumericDisplay("1/2 (≈ 0.5)")).toBe(0.5);
    expect(parseNddNumericDisplay("1,000.25")).toBe(1000.25);
    expect(parseNddNumericDisplay("−1/2 (≈ −0.5)")).toBe(-0.5);
  });

  it("rejects invalid and zero-denominator displays", () => {
    expect(Number.isNaN(parseNddNumericDisplay("1/0"))).toBe(true);
    expect(Number.isNaN(parseNddNumericDisplay("not a number"))).toBe(true);
  });
});

describe("NovaCalc Developer Diagnostics", () => {
  beforeEach(() => {
    storage.clear();
    vi.stubGlobal("localStorage", storage);
  });

  afterEach(() => vi.unstubAllGlobals());

  it("records engine calculations with result, steps and verification", () => {
    recordEngineCalculation("unit-test", "2+3", successfulResult, { angleUnit: "deg", processingMs: 4 });
    const [record] = getDiagnosticRecords();

    expect(record).toMatchObject({
      kind: "calculation",
      source: "unit-test",
      status: "passed",
      expression: "2+3",
      normalized: "2+3",
      result: "5",
      values: [5],
      verification: { checked: true, passed: true },
      angleUnit: "deg",
      processingMs: 4,
    });
    expect(record.steps).toEqual([{ description: "Add", expression: "2 + 3 = 5" }]);
    expect(Number.isNaN(Date.parse(record.timestamp))).toBe(false);
  });

  it("marks engine failures as errors and unchecked results for review", () => {
    recordEngineCalculation("unit-test", "1/0", {
      ...successfulResult,
      ok: false,
      result: "",
      values: [],
      error: "Division by zero",
      verification: { checked: false, passed: false, detail: "Not verified." },
    });
    recordManualCalculation("legacy-solver", "x+1=2", "x=1", ["Subtract 1"]);

    const records = getDiagnosticRecords();
    expect(records[0]).toMatchObject({ status: "needs-review", source: "legacy-solver" });
    expect(records[1]).toMatchObject({ status: "error", error: "Division by zero" });
  });

  it("records app events separately from calculation results", () => {
    recordDiagnosticEvent("workspace-changed", { workspace: "physics", online: false });
    expect(getDiagnosticRecords()[0]).toMatchObject({
      kind: "event",
      source: "workspace-changed",
      status: "info",
      details: { workspace: "physics", online: false },
    });
  });

  it("keeps the newest 3,000 records and discards older entries", () => {
    const initial = Array.from({ length: 3000 }, (_, index) => ({
      id: String(index),
      kind: "event",
      timestamp: new Date(0).toISOString(),
      source: "seed",
      status: "info",
      details: { index },
    }));
    storage.setItem("novacalc-ndd-records", JSON.stringify(initial));
    recordDiagnosticEvent("sequence", { index: 3000 });
    const records = getDiagnosticRecords();
    expect(records).toHaveLength(3000);
    expect(records[0].details?.index).toBe(3000);
    expect(records[2999].details?.index).toBe(2998);
  });

  it("clears all locally stored diagnostic records", () => {
    recordDiagnosticEvent("before-clear");
    expect(getDiagnosticRecords()).toHaveLength(1);
    clearDiagnosticRecords();
    expect(getDiagnosticRecords()).toHaveLength(0);
  });

  it("recovers safely from malformed local storage data", () => {
    storage.setItem("novacalc-ndd-records", "{not valid json");
    expect(getDiagnosticRecords()).toEqual([]);
  });
  it("exports a reviewable JSON report containing locally recorded entries", async () => {
    recordDiagnosticEvent("report-test", { online: false });
    const click = vi.fn();
    const anchor = { href: "", download: "", click };
    const createObjectURL = vi.fn((_blob: Blob) => "blob:ndd-report");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("window", { screen: { width: 400, height: 800 } });
    vi.stubGlobal("navigator", { userAgent: "NDD test runner", language: "en" });
    vi.stubGlobal("document", { createElement: vi.fn(() => anchor) });
    vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });

    downloadDiagnosticReport();

    expect(click).toHaveBeenCalledOnce();
    expect(anchor.download).toMatch(/^novacalc-ndd-report-.*\.json$/);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:ndd-report");
    const reportBlob = createObjectURL.mock.calls[0][0];
    const report = JSON.parse(await reportBlob.text());
    expect(report.report).toBe("NDD concise diagnostic report");
    expect(report.calculationDiagnostics.total).toBe(0);
    expect(report.selfTest).toBeNull();
    expect(report.interpretation.join(" ")).toMatch(/non-passing/);
  });

  it("compacts old NDD history when the browser storage quota is reached", () => {
    const stored = new Map<string, string>();
    const quotaLimitedStorage = {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => {
        if (value.length > 700) throw new Error("Storage quota exceeded");
        stored.set(key, value);
      },
      removeItem: (key: string) => stored.delete(key),
    };
    const oldRecords = Array.from({ length: 80 }, (_, index) => ({
      id: String(index),
      kind: "event",
      timestamp: new Date(0).toISOString(),
      source: "older-record",
      status: "info",
      details: { payload: "x".repeat(30), index },
    }));
    stored.set("novacalc-ndd-records", JSON.stringify(oldRecords));
    vi.stubGlobal("localStorage", quotaLimitedStorage);

    expect(() => recordDiagnosticEvent("latest-record", { saved: true })).not.toThrow();
    expect(JSON.parse(stored.get("novacalc-ndd-records") ?? "[]")[0].source).toBe("latest-record");
  });

  it("does not interrupt app operations when local storage writes fail", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => "[]",
      setItem: () => { throw new Error("Storage quota exceeded"); },
      removeItem: () => undefined,
    });
    expect(() => recordDiagnosticEvent("storage-failure-test")).not.toThrow();
  });

});
