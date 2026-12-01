import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide transition-colors",
  {
    variants: {
      variant: {
        default: "border-white/10 bg-white/[0.06] text-slate-200",
        violet: "border-violet-400/25 bg-violet-500/15 text-violet-200",
        cyan: "border-cyan-400/25 bg-cyan-500/15 text-cyan-200",
        emerald: "border-emerald-400/25 bg-emerald-500/15 text-emerald-200",
        muted: "border-white/[0.07] bg-white/[0.03] text-slate-400",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
