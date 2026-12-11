import SelfTestRunner from "@/diagnostics/SelfTestRunner";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, AlertTriangle, ArrowLeft, Bug, Download, RefreshCw, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import {
  clearDiagnosticRecords,
  downloadDiagnosticReport,
  getDiagnosticRecords,
  type DiagnosticRecord,
} from "@/diagnostics/ndd";

export default function DeveloperDiagnostics() {
  const [records, setRecords] = useState<DiagnosticRecord[]>(() => getDiagnosticRecords());
  const refresh = useCallback(() => setRecords(getDiagnosticRecords()), []);

  useEffect(() => {
    window.addEventListener("novacalc:ndd-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("novacalc:ndd-updated", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [refresh]);

  const calculations = useMemo(() => records.filter((record) => record.kind === "calculation"), [records]);
  const errors = calculations.filter((record) => record.status === "error");
  const review = calculations.filter((record) => record.status === "needs-review");
  const passed = calculations.filter((record) => record.status === "passed");
  const events = records.filter((record) => record.kind === "event");

  const clearAll = () => {
    if (window.confirm("Delete all locally stored NDD records? This cannot be undone.")) {
      clearDiagnosticRecords();
      refresh();
    }
  };

  return (
    <main className="min-h-screen bg-background text-foreground p-4 sm:p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link to="/" className="mb-3 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4" /> Back to NovaCalc
            </Link>
            <div className="flex items-center gap-2">
              <Activity className="h-6 w-6 text-primary" />
              <h1 className="text-2xl font-bold">Developer Diagnostics</h1>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">NDD · Development build only · One concise JSON report</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={refresh} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm">
              <RefreshCw className="h-4 w-4" /> Refresh
            </button>
            <button onClick={downloadDiagnosticReport} className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground">
              <Download className="h-4 w-4" /> Export report
            </button>
          </div>
        </header>

        <SelfTestRunner />

        <section className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <Metric label="Calculations" value={calculations.length} />
          <Metric label="Engine check passed" value={passed.length} />
          <Metric label="Needs review" value={review.length} />
          <Metric label="Engine errors" value={errors.length} />
          <Metric label="App events" value={events.length} />
        </section>

        <section className="rounded-xl border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Recorded activity</h2>
              <p className="text-xs text-muted-foreground">{records.length} records · newest first · up to 3,000 records / 2 MB</p>
            </div>
            <button onClick={clearAll} className="inline-flex items-center gap-2 rounded-lg border border-destructive/40 px-3 py-2 text-xs text-destructive">
              <Trash2 className="h-4 w-4" /> Clear records
            </button>
          </div>

          {records.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              <Bug className="mx-auto mb-2 h-8 w-8 opacity-50" />
              No diagnostic records yet. Use NovaCalc to start recording development activity.
            </div>
          ) : (
            <div className="max-h-[65vh] space-y-2 overflow-y-auto">
              {records.map((record) => <RecordCard key={record.id} record={record} />)}
            </div>
          )}
        </section>

        <p className="text-xs leading-relaxed text-muted-foreground">
          Privacy: records stay in this browser/app's local storage until you export or clear them.
          The concise export includes test totals and only failed, blocked, skipped, or unverified items. Review it before sharing.
          “Engine check passed” means the engine self-check passed; it does not independently prove
          that the answer is mathematically correct.
        </p>
      </div>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-2xl font-bold tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function RecordCard({ record }: { record: DiagnosticRecord }) {
  const statusStyle =
    record.status === "error"
      ? "border-destructive/40 text-destructive"
      : record.status === "needs-review"
        ? "border-amber-500/40 text-amber-500"
        : record.status === "info"
          ? "border-border text-muted-foreground"
          : "border-emerald-500/30 text-emerald-500";

  return (
    <details className="rounded-lg border border-border bg-background p-3">
      <summary className="cursor-pointer list-none">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate font-mono text-sm">
              {record.kind === "calculation" ? record.expression : record.source}
            </p>
            {record.kind === "calculation" && (
              <p className="mt-1 truncate text-sm text-muted-foreground">Result: {record.result || record.error || "No result"}</p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">{record.source} · {new Date(record.timestamp).toLocaleString()}</p>
          </div>
          <span className={`rounded-full border px-2 py-1 text-xs ${statusStyle}`}>
            {record.status === "passed" ? "Engine check passed" : record.status === "error" ? "Error" : record.status === "info" ? "Event" : "Needs review"}
          </span>
        </div>
      </summary>
      <div className="mt-3 space-y-2 border-t border-border pt-3 text-xs">
        {record.normalized && <p><strong>Normalized:</strong> <code>{record.normalized}</code></p>}
        {record.values && <p><strong>Numeric values:</strong> <code>{record.values.join(", ")}</code></p>}
        {record.angleUnit && <p><strong>Angle mode:</strong> {record.angleUnit.toUpperCase()}</p>}
        {record.processingMs !== undefined && <p><strong>Processing time:</strong> {record.processingMs} ms</p>}
        {record.verification && <p><strong>Verification:</strong> {record.verification.detail || "Not available"}</p>}
        {record.error && <p className="text-destructive"><strong>Error:</strong> {record.error}</p>}
        {record.steps?.map((step, index) => (
          <p key={index}><strong>{index + 1}. {step.description}:</strong> <code>{step.expression}</code></p>
        ))}
        {record.details && <pre className="overflow-x-auto whitespace-pre-wrap">{JSON.stringify(record.details, null, 2)}</pre>}
        {!record.verification?.checked && record.kind === "calculation" && (
          <p className="flex items-center gap-1 text-amber-500"><AlertTriangle className="h-3 w-3" /> No engine verification was supplied for this calculation.</p>
        )}
      </div>
    </details>
  );
}
