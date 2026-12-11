import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        "flex h-11 w-full rounded-xl border-2 border-ink/70 bg-card px-3.5 py-2 text-sm font-medium text-ink placeholder:font-normal placeholder:text-ink-muted/80 transition-all focus-visible:outline-none focus-visible:border-ink focus-visible:shadow-brutal-sm disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = "Input";

export { Input };
