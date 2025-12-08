import { cn } from "@/lib/utils";
import { ButtonHTMLAttributes, forwardRef } from "react";

export type CalcButtonVariant = 
  | "number" 
  | "operator" 
  | "function" 
  | "memory" 
  | "equals" 
  | "clear";

interface CalcButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: CalcButtonVariant;
  wide?: boolean;
}

const variantStyles: Record<CalcButtonVariant, string> = {
  number: "bg-calc-number hover:bg-calc-number-hover text-foreground",
  operator: "bg-calc-operator hover:bg-calc-operator-hover text-primary-foreground font-semibold",
  function: "bg-calc-function hover:bg-calc-function-hover text-foreground",
  memory: "bg-calc-memory/20 hover:bg-calc-memory/30 text-calc-memory border border-calc-memory/30",
  equals: "bg-gradient-to-br from-primary to-orange-500 hover:brightness-110 text-primary-foreground font-bold shadow-lg shadow-primary/30",
  clear: "bg-calc-clear/20 hover:bg-calc-clear/30 text-calc-clear border border-calc-clear/30",
};

export const CalcButton = forwardRef<HTMLButtonElement, CalcButtonProps>(
  ({ className, variant = "number", wide = false, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "calc-btn flex items-center justify-center rounded-xl font-mono text-xl",
          "h-16 transition-all duration-150",
          wide ? "col-span-2" : "",
          variantStyles[variant],
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);

CalcButton.displayName = "CalcButton";
