import { useState } from "react";
import { NDD_SELF_TEST_STEPS, writeNativeSelfTest, type NativeSelfTestSession } from "./nddSelfTest";

export default function SelfTestRunner() {
  const [started, setStarted] = useState(false);
  const begin = () => {
    const session: NativeSelfTestSession = { active: true, index: 0, results: [] };
    writeNativeSelfTest(session);
    window.location.assign("/?nddSelfTest=1");
  };
  return <section className="space-y-3 rounded-xl border border-border bg-card p-4">
    <div>
      <h2 className="font-semibold">Native Calculator Self-Test</h2>
      <p className="text-xs text-muted-foreground">Runs on NovaCalc’s actual calculator screens. Each test navigates to its required mode, enters the calculation visibly, then pauses for your approval.</p>
    </div>
    <div className="grid gap-2 sm:grid-cols-3 text-sm">
      {NDD_SELF_TEST_STEPS.map((step, i) => <div key={step.id} className="rounded-lg border border-border p-3"><p className="text-xs text-muted-foreground">TEST {i + 1}</p><p className="font-medium">{step.label}</p></div>)}
    </div>
    <button className="rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground" onClick={begin}>Start Self-Test</button>
    <p className="text-xs text-muted-foreground">The report is saved with the normal NDD records. Export it from this dashboard after the session.</p>
  </section>;
}
