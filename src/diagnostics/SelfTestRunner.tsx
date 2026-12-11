import { NDD_SELF_TEST_BLOCKED, NDD_SELF_TEST_RUNNABLE, NDD_SELF_TEST_STEPS, writeNativeSelfTest, type NativeSelfTestSession } from "./nddSelfTest";
import { recordDiagnosticEvent } from "./ndd";
import { useState } from "react";

export default function SelfTestRunner() {
  const [runMode, setRunMode] = useState<"manual" | "continuous">("manual");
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
    const session: NativeSelfTestSession = { active: true, index: 0, results: blockedResults, startedAt, runMode };
    writeNativeSelfTest(session);
    recordDiagnosticEvent("ndd-self-test-started", {
      catalogueCount: NDD_SELF_TEST_STEPS.length,
      runnableCount: NDD_SELF_TEST_RUNNABLE.length,
      blockedCount: NDD_SELF_TEST_BLOCKED.length,
      workflow: "actual-calculator-workspace",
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
    <section className="space-y-4 rounded-xl border border-border bg-card p-4">
      <div>
        <h2 className="font-semibold">Calculator Calculation Self-Test</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Runs supported tests inside NovaCalc's real calculator workspaces. Manual mode pauses after every result; continuous mode rapidly runs the full supported set without waiting for approval between tests.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <div className="rounded-lg border border-border p-3"><p className="text-2xl font-bold tabular-nums">{NDD_SELF_TEST_STEPS.length}</p><p className="text-xs text-muted-foreground">Catalogue tests</p></div>
        <div className="rounded-lg border border-border p-3"><p className="text-2xl font-bold tabular-nums">{phaseOneCount}</p><p className="text-xs text-muted-foreground">Phase One</p></div>
        <div className="rounded-lg border border-border p-3"><p className="text-2xl font-bold tabular-nums">{phaseTwoCount}</p><p className="text-xs text-muted-foreground">Phase Two</p></div>
        <div className="rounded-lg border border-emerald-500/30 p-3"><p className="text-2xl font-bold tabular-nums text-emerald-500">{NDD_SELF_TEST_RUNNABLE.length}</p><p className="text-xs text-muted-foreground">Runnable now</p></div>
        <div className="rounded-lg border border-amber-500/30 p-3"><p className="text-2xl font-bold tabular-nums text-amber-500">{NDD_SELF_TEST_BLOCKED.length}</p><p className="text-xs text-muted-foreground">Awaiting UI support</p></div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {categories.map((category) => {
          const total = NDD_SELF_TEST_STEPS.filter((step) => step.category === category).length;
          const runnable = NDD_SELF_TEST_STEPS.filter((step) => step.category === category && step.runnable).length;
          return <div key={category} className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm">
            <span>{category}</span><span className="text-xs tabular-nums text-muted-foreground">{runnable}/{total} runnable</span>
          </div>;
        })}
      </div>
      <div className="space-y-2 rounded-lg border border-border p-3">
        <p className="text-sm font-medium">Test run mode</p>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" aria-pressed={runMode === "manual"} onClick={() => setRunMode("manual")} className={`rounded-lg border px-3 py-2 text-sm ${runMode === "manual" ? "border-primary bg-primary/10 text-primary" : "border-border"}`}>
            Manual · approve each test
          </button>
          <button type="button" aria-pressed={runMode === "continuous"} onClick={() => setRunMode("continuous")} className={`rounded-lg border px-3 py-2 text-sm ${runMode === "continuous" ? "border-primary bg-primary/10 text-primary" : "border-border"}`}>
            Continuous · fast automatic run
          </button>
        </div>
        <button className="rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50" onClick={begin} disabled={NDD_SELF_TEST_RUNNABLE.length === 0}>
          Start {runMode === "manual" ? "Manual" : "Continuous"} Self-Test
        </button>
      </div>
      <p className="text-xs text-muted-foreground">
        Unsupported tests remain in the catalogue and are recorded as BLOCKED, never as passed. The current preview is a browser build; Android-native verification must be performed separately on the installed Android app.
      </p>
    </section>
  );
}
