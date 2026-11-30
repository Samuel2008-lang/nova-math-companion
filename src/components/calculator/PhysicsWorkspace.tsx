import { Button } from "@/components/ui/button";
import { FlaskConical } from "lucide-react";

export function PhysicsWorkspace({ onReturnToMath }: { onReturnToMath: () => void }) {
  return (
    <section className="flex min-h-[min(68dvh,42rem)] flex-col items-center justify-center px-5 py-12 text-center">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
        <FlaskConical aria-hidden="true" className="h-6 w-6" />
      </div>
      <p className="mb-2 text-xs font-semibold uppercase text-primary">NovaCalc STEM</p>
      <h2 className="text-2xl font-semibold text-foreground">Physics workspace</h2>
      <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
        Mathematics is ready to use now. We’re preparing verified physics calculations, units, and reference information for this workspace.
      </p>
      <Button type="button" onClick={onReturnToMath} className="mt-7">
        <span>Return to Mathematics</span>
      </Button>
    </section>
  );
}