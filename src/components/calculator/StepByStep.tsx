import { ChevronDown, ChevronUp, Lightbulb } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface Step {
  description: string;
  result: string;
}

interface StepByStepProps {
  steps: Step[];
  className?: string;
}

export function StepByStep({ steps, className }: StepByStepProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (steps.length === 0) return null;

  return (
    <div className={cn("glass-panel overflow-hidden", className)}>
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-4 text-left hover:bg-accent/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Lightbulb className="w-4 h-4 text-primary" />
          <span className="font-medium text-sm">Step-by-Step Solution</span>
          <span className="text-xs text-muted-foreground">
            ({steps.length} steps)
          </span>
        </div>
        {isExpanded ? (
          <ChevronUp className="w-4 h-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="w-4 h-4 text-muted-foreground" />
        )}
      </button>

      {isExpanded && (
        <div className="px-4 pb-4 space-y-3 animate-fade-in">
          {steps.map((step, index) => (
            <div
              key={index}
              className="flex items-start gap-3 p-3 rounded-lg bg-secondary/30"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary text-xs font-bold flex items-center justify-center">
                {index + 1}
              </div>
              <div className="flex-1">
                <p className="text-sm text-muted-foreground">{step.description}</p>
                <p className="font-mono font-semibold text-foreground mt-1">
                  {step.result}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
