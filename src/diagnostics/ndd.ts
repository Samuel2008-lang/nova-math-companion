import type { EngineResult } from "@/engine/types";
import { NDD_SELF_TEST_STEPS, readNativeSelfTest, type NativeSelfTestResult, type NativeSelfTestSession } from "./nddSelfTest";

export const NDD_ENABLED =
  import.meta.env.DEV ||
  import.meta.env.MODE === "development" ||
  (import.meta.env.MODE === "test" && import.meta.env.VITE_NDD_ENABLED === "true");

const STORAGE_KEY = "novacalc-ndd-records";
const MAX_RECORDS = 3000;
const MAX_STORAGE_CHARS = 2_000_000;

export type DiagnosticStatus = "passed" | "needs-review" | "error" | "info";

export interface DiagnosticRecord {
  id: string;
  kind: "calculation" | "event";
  timestamp: string;
  source: string;
  status: DiagnosticStatus;
  expression?: string;
  normalized?: string;
  result?: string;
  values?: number[];
  steps?: Array<{ description: string; expression: string }>;
  verification?: EngineResult["verification"];
  error?: string;
  angleUnit?: "deg" | "rad";
  processingMs?: number;
  details?: Record<string, string | number | boolean | null>;
}

function makeId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function readRecords(): DiagnosticRecord[] {
  if (!NDD_ENABLED || typeof localStorage === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? (parsed as DiagnosticRecord[]).slice(0, MAX_RECORDS) : [];
  } catch {
    return [];
  }
}

function writeRecord(record: DiagnosticRecord): void {
  if (!NDD_ENABLED || typeof localStorage === "undefined") return;
  try {
    const records = readRecords();
    records.unshift(record);
    const bounded = records.slice(0, MAX_RECORDS);
    let serialized = JSON.stringify(bounded);
    while (serialized.length > MAX_STORAGE_CHARS && bounded.length > 1) {
      bounded.pop();
      serialized = JSON.stringify(bounded);
    }
    try {
      localStorage.setItem(STORAGE_KEY, serialized);
    } catch (initialError) {
      // Browser storage quotas vary. Preserve the newest diagnostic and progressively
      // compact this NDD key rather than silently losing every future record.
      let saved = false;
      for (const keepCount of [500, 100, 25, 1]) {
        const compacted = JSON.stringify(bounded.slice(0, keepCount));
        try {
          localStorage.setItem(STORAGE_KEY, compacted);
          saved = true;
          break;
        } catch {
          // Try a smaller NDD history; never clear unrelated application storage.
        }
      }
      if (!saved) throw initialError;
    }
    if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("novacalc:ndd-updated"));
  } catch (error) {
    console.warn("NDD could not save a diagnostic record after compacting its history", error);
  }
}

export function recordEngineCalculation(
  source: string,
  input: string,
  engineResult: EngineResult,
  context: { angleUnit?: "deg" | "rad"; processingMs?: number } = {},
): void {
  if (!NDD_ENABLED) return;
  const status: DiagnosticStatus = !engineResult.ok
    ? "error"
    : engineResult.verification.checked && engineResult.verification.passed
      ? "passed"
      : "needs-review";

  writeRecord({
    id: makeId(), kind: "calculation", timestamp: new Date().toISOString(), source, status,
    expression: input, normalized: engineResult.normalized, result: engineResult.result,
    values: engineResult.values,
    steps: engineResult.steps.map((step) => ({ description: step.description, expression: step.expression })),
    verification: engineResult.verification, error: engineResult.error,
    angleUnit: context.angleUnit, processingMs: context.processingMs,
  });
}

export function recordManualCalculation(source: string, expression: string, result: string, steps: string[] = []): void {
  if (!NDD_ENABLED) return;
  writeRecord({
    id: makeId(), kind: "calculation", timestamp: new Date().toISOString(), source,
    status: "needs-review", expression, result,
    steps: steps.map((step, index) => ({ description: `Step ${index + 1}`, expression: step })),
    verification: { checked: false, passed: false, detail: "This feature did not provide an engine verification result." },
  });
}

export function recordDiagnosticEvent(source: string, details: Record<string, string | number | boolean | null> = {}): void {
  if (!NDD_ENABLED) return;
  writeRecord({ id: makeId(), kind: "event", timestamp: new Date().toISOString(), source, status: "info", details });
}

export function getDiagnosticRecords(): DiagnosticRecord[] { return readRecords(); }

export function clearDiagnosticRecords(): void {
  if (!NDD_ENABLED || typeof localStorage === "undefined") return;
  try {
    localStorage.removeItem(STORAGE_KEY);
    if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("novacalc:ndd-updated"));
  } catch (error) {
    console.warn("NDD could not clear diagnostic records", error);
  }
}

function durationBetween(start?: string, end?: string): number | null {
  if (!start || !end) return null;
  const duration = Date.parse(end) - Date.parse(start);
  return Number.isFinite(duration) && duration >= 0 ? duration : null;
}

function compactResult(result: NativeSelfTestResult) {
  return {
    id: result.id,
    category: result.category,
    phase: result.phase,
    mode: result.mode,
    status: result.status,
    expected: result.expected,
    actual: result.actual,
    ...(result.error ? { reason: result.error } : {}),
    ...(result.durationMs !== undefined ? { durationMs: result.durationMs } : {}),
  };
}

/** Builds one concise, actionable report. Passing test rows and verbose calculation traces are intentionally omitted. */
export function buildConciseDiagnosticReport(
  records: DiagnosticRecord[],
  session: NativeSelfTestSession | null,
  appMode: string,
) {
  const calculations = records.filter((record) => record.kind === "calculation");
  const selfResults = session?.results ?? [];
  const count = (status: NativeSelfTestResult["status"]) => selfResults.filter((result) => result.status === status).length;
  const issues = selfResults.filter((result) => result.status !== "passed").map(compactResult);
  const engineIssues = calculations
    .filter((record) => record.status === "error" || record.status === "needs-review")
    .slice(0, 10)
    .map((record) => ({
      source: record.source,
      status: record.status,
      expression: record.expression ?? "",
      ...(record.result ? { result: record.result } : {}),
      ...(record.error ? { error: record.error } : {}),
      ...(record.verification?.detail ? { verification: record.verification.detail } : {}),
      time: record.timestamp,
    }));

  return {
    product: "NovaCalc",
    report: "NDD concise diagnostic report",
    version: 2,
    generatedAt: new Date().toISOString(),
    appMode,
    selfTest: session ? {
      runMode: session.runMode ?? "manual",
      startedAt: session.startedAt,
      ...(session.completedAt ? { completedAt: session.completedAt } : {}),
      durationMs: durationBetween(session.startedAt, session.completedAt),
      totalCatalogueTests: NDD_SELF_TEST_STEPS.length,
      recorded: selfResults.length,
      passed: count("passed"),
      failed: count("failed"),
      blocked: count("blocked"),
      skipped: count("skipped"),
      remaining: Math.max(0, NDD_SELF_TEST_STEPS.length - selfResults.length),
      issues,
    } : null,
    calculationDiagnostics: {
      total: calculations.length,
      passed: calculations.filter((record) => record.status === "passed").length,
      needsReview: calculations.filter((record) => record.status === "needs-review").length,
      errors: calculations.filter((record) => record.status === "error").length,
      latestIssues: engineIssues,
    },
    interpretation: [
      "Only non-passing self-test cases are listed; passing cases are included in the totals.",
      "BLOCKED means the required calculator UI/function is not available; it is not a failed or passed test.",
      "NEEDS REVIEW means the calculation was not independently verified by the engine.",
    ],
  };
}

export function downloadDiagnosticReport(): void {
  if (!NDD_ENABLED || typeof window === "undefined") return;
  let session: NativeSelfTestSession | null = null;
  try { session = readNativeSelfTest(); } catch { /* session storage may be unavailable */ }
  const report = buildConciseDiagnosticReport(getDiagnosticRecords(), session, import.meta.env.MODE);
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `novacalc-ndd-report-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}
