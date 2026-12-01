import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070a12] disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-violet-600/90 text-white shadow-[0_0_24px_-6px_rgba(139,92,246,0.65)] hover:bg-violet-500 border border-violet-400/30",
        emerald:
          "bg-emerald-500/18 text-emerald-200 border border-emerald-400/25 hover:bg-emerald-500/28 shadow-[0_0_22px_-8px_rgba(16,185,129,0.5)]",
        glass:
          "bg-white/[0.06] text-slate-100 border border-white/[0.1] hover:bg-white/[0.11] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]",
        ghost:
          "text-slate-300 hover:bg-white/[0.06] hover:text-white",
        destructive:
          "bg-rose-500/15 text-rose-200 border border-rose-400/25 hover:bg-rose-500/25",
      },
      size: {
        default: "h-11 px-4 py-2",
        sm: "h-9 rounded-lg px-3 text-xs",
        lg: "h-12 rounded-2xl px-6 text-sm",
        icon: "h-10 w-10 rounded-xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
