import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

interface CalculatingSpinnerProps {
  className?: string;
  message?: string;
}

export function CalculatingSpinner({ className, message = "Calculating..." }: CalculatingSpinnerProps) {
  return (
    <div className={cn("flex items-center justify-center gap-3 py-6", className)}>
      <Loader2 className="w-6 h-6 text-primary animate-spin" />
      <span className="text-sm text-muted-foreground animate-pulse">{message}</span>
    </div>
  );
}
