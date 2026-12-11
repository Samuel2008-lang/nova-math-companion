import type { EngineResult } from "@/engine/types";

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
    localStorage.setItem(STORAGE_KEY, serialized);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("novacalc:ndd-updated"));
    }
  } catch (error) {
    // Diagnostics must never interrupt a calculation if device storage is full.
    console.warn("NDD could not save a diagnostic record", error);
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
    id: makeId(),
    kind: "calculation",
    timestamp: new Date().toISOString(),
    source,
    status,
    expression: input,
    normalized: engineResult.normalized,
    result: engineResult.result,
    values: engineResult.values,
    steps: engineResult.steps.map((step) => ({
      description: step.description,
      expression: step.expression,
    })),
    verification: engineResult.verification,
    error: engineResult.error,
    angleUnit: context.angleUnit,
    processingMs: context.processingMs,
  });
}

export function recordManualCalculation(
  source: string,
  expression: string,
  result: string,
  steps: string[] = [],
): void {
  if (!NDD_ENABLED) return;
  writeRecord({
    id: makeId(),
    kind: "calculation",
    timestamp: new Date().toISOString(),
    source,
    status: "needs-review",
    expression,
    result,
    steps: steps.map((step, index) => ({
      description: `Step ${index + 1}`,
      expression: step,
    })),
    verification: {
      checked: false,
      passed: false,
      detail: "This feature did not provide an engine verification result.",
    },
  });
}

export function recordDiagnosticEvent(
  source: string,
  details: Record<string, string | number | boolean | null> = {},
): void {
  if (!NDD_ENABLED) return;
  writeRecord({
    id: makeId(),
    kind: "event",
    timestamp: new Date().toISOString(),
    source,
    status: "info",
    details,
  });
}

export function getDiagnosticRecords(): DiagnosticRecord[] {
  return readRecords();
}

export function clearDiagnosticRecords(): void {
  if (!NDD_ENABLED || typeof localStorage === "undefined") return;
  try {
    localStorage.removeItem(STORAGE_KEY);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("novacalc:ndd-updated"));
    }
  } catch (error) {
    console.warn("NDD could not clear diagnostic records", error);
  }
}

export function downloadDiagnosticReport(): void {
  if (!NDD_ENABLED || typeof window === "undefined") return;
  const report = {
    product: "NovaCalc STEM",
    system: "NovaCalc Developer Diagnostics (NDD)",
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    app: {
      mode: import.meta.env.MODE,
      developmentDiagnosticsEnabled: NDD_ENABLED,
      userAgent: navigator.userAgent,
      language: navigator.language,
      screen: { width: window.screen.width, height: window.screen.height },
    },
    records: getDiagnosticRecords(),
    selfTestSession: (() => {
      try {
        const raw = sessionStorage.getItem("novacalc-ndd-native-self-test");
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    })(),
    notes: [
      "Records are collected locally by the development build.",
      "A passed calculation self-test means the displayed result matched the catalogue expectation through the selected calculator workspace.",
      "Tests marked blocked require calculator UI or input functionality that is not yet implemented; blocked tests are not passed.",
      "The self-test session includes expected and actual values, status, duration, and timestamps.",
      "Review this file before sharing. It may contain expressions you entered.",
    ],
  };
  const blob = new Blob([JSON.stringify(report, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `novacalc-ndd-report-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}
