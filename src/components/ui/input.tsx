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
        "flex h-11 w-full rounded-xl border border-white/[0.1] bg-white/[0.04] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] transition-colors focus-visible:outline-none focus-visible:border-violet-400/50 focus-visible:bg-white/[0.06] focus-visible:ring-2 focus-visible:ring-violet-500/20 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = "Input";

export { Input };
