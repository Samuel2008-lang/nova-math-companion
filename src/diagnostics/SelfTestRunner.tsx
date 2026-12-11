import { NDD_SELF_TEST_BLOCKED, NDD_SELF_TEST_RUNNABLE, NDD_SELF_TEST_STEPS, writeNativeSelfTest, type NativeSelfTestSession } from "./nddSelfTest";
import { recordDiagnosticEvent } from "./ndd";
import { useState } from "react";

type RunMode = "manual" | "continuous";

export default function SelfTestRunner() {
  const [runMode, setRunMode] = useState<RunMode>("manual");

  const begin = () => {
    const startedAt = new Date().toISOString();
    const blockedResults = NDD_SELF_TEST_BLOCKED.map((step) => ({
      id: step.id,
      category: step.category,
      phase: step.phase,
      mode: step.mode,
      expected: step.expected,
      actual: `NOT RUN — ${step.blockedReason || "Required calculator input is not implemented"}`,
      status: "blocked" as const,
      passed: false,
      timestamp: startedAt,
      error: step.blockedReason,
    }));
    const session: NativeSelfTestSession = {
      active: true,
      index: 0,
      results: blockedResults,
      startedAt,
      runMode,
    };
    writeNativeSelfTest(session);
    recordDiagnosticEvent("ndd-self-test-started", {
      catalogueCount: NDD_SELF_TEST_STEPS.length,
      runnableCount: NDD_SELF_TEST_RUNNABLE.length,
      blockedCount: NDD_SELF_TEST_BLOCKED.length,
      workflow: "actual-calculator-workspace",
      runMode,
    });
    for (const step of NDD_SELF_TEST_BLOCKED) {
      recordDiagnosticEvent("ndd-self-test-blocked", {
        testId: step.id,
        category: step.category,
        mode: step.mode,
        expected: step.expected,
        reason: step.blockedReason || "Not implemented",
      });
    }
    window.location.assign(`/?nddSelfTest=1&nddMode=${runMode}`);
  };

  const categories = [...new Set(NDD_SELF_TEST_STEPS.map((step) => step.category))];
  const phaseOneCount = NDD_SELF_TEST_STEPS.filter((step) => step.phase === "Phase One").length;
  const phaseTwoCount = NDD_SELF_TEST_STEPS.filter((step) => step.phase === "Phase Two").length;

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
      <div>
        <h2 className="font-semibold">Calculator Calculation Self-Test</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose how NDD should run calculations through NovaCalc's real calculator screens.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        <div className="rounded-lg border border-border p-3">
          <p className="text-2xl font-bold tabular-nums">{NDD_SELF_TEST_STEPS.length}</p>
          <p className="text-xs text-muted-foreground">Catalogue tests</p>
        </div>
        <div className="rounded-lg border border-border p-3">
          <p className="text-2xl font-bold tabular-nums">{NDD_SELF_TEST_RUNNABLE.length}</p>
          <p className="text-xs text-muted-foreground">Runnable now</p>
        </div>
        <div className="rounded-lg border border-border p-3">
          <p className="text-2xl font-bold tabular-nums">{phaseOneCount}</p>
          <p className="text-xs text-muted-foreground">Phase One</p>
        </div>
        <div className="rounded-lg border border-border p-3">
          <p className="text-2xl font-bold tabular-nums">{phaseTwoCount}</p>
          <p className="text-xs text-muted-foreground">Phase Two</p>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {categories.map((category) => {
          const total = NDD_SELF_TEST_STEPS.filter((step) => step.category === category).length;
          const runnable = NDD_SELF_TEST_STEPS.filter((step) => step.category === category && step.runnable).length;
          return (
            <div key={category} className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm">
              <span>{category}</span>
              <span className="text-xs tabular-nums text-muted-foreground">{runnable}/{total} runnable</span>
            </div>
          );
        })}
      </div>

      <fieldset className="space-y-3 rounded-xl border border-primary/30 bg-background p-3 sm:p-4">
        <legend className="px-1 text-sm font-semibold">Choose testing mode</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            aria-pressed={runMode === "manual"}
            onClick={() => setRunMode("manual")}
            className={`min-h-28 rounded-lg border-2 p-3 text-left transition-colors ${runMode === "manual" ? "border-primary bg-primary/10" : "border-border hover:border-primary/50"}`}
          >
            <span className="block text-sm font-semibold">Step-by-step testing</span>
            <span className="mt-1 block text-xs text-muted-foreground">NDD runs one calculation, shows its result, then waits for you to press Next. You can Retry, Skip or Stop.</span>
            <span className="mt-2 block text-xs font-semibold">{runMode === "manual" ? "✓ Selected" : "Select this mode"}</span>
          </button>
          <button
            type="button"
            aria-pressed={runMode === "continuous"}
            onClick={() => setRunMode("continuous")}
            className={`min-h-28 rounded-lg border-2 p-3 text-left transition-colors ${runMode === "continuous" ? "border-primary bg-primary/10" : "border-border hover:border-primary/50"}`}
          >
            <span className="block text-sm font-semibold">Continuous automatic testing</span>
            <span className="mt-1 block text-xs text-muted-foreground">NDD runs every runnable calculation one after another without waiting for Next. You can Pause, Resume or Stop at any time.</span>
            <span className="mt-2 block text-xs font-semibold">{runMode === "continuous" ? "✓ Selected" : "Select this mode"}</span>
          </button>
        </div>
        <button
          type="button"
          className="w-full rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
          onClick={begin}
          disabled={NDD_SELF_TEST_RUNNABLE.length === 0}
        >
          Start {runMode === "manual" ? "Step-by-Step" : "Continuous Automatic"} Testing
        </button>
      </fieldset>

      <p className="text-xs leading-relaxed text-muted-foreground">
        {NDD_SELF_TEST_BLOCKED.length} tests currently require UI support and will be reported as BLOCKED, never as passed. Both modes use the actual calculator controls. The current preview is a browser build; Android-native verification must be performed separately on the installed Android app.
      </p>
    </section>
  );
}
