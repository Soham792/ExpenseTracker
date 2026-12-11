import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40 focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:pointer-events-none disabled:opacity-45 disabled:shadow-none cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "border-2 border-ink bg-lavender text-ink shadow-brutal-sm hover:-translate-x-px hover:-translate-y-px hover:shadow-brutal hover:bg-lavender-strong/70 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
        emerald:
          "border-2 border-ink bg-mint text-mint-ink shadow-brutal-sm hover:-translate-x-px hover:-translate-y-px hover:shadow-brutal hover:bg-mint-strong/70 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
        glass:
          "border-2 border-ink bg-card text-ink shadow-brutal-sm hover:-translate-x-px hover:-translate-y-px hover:shadow-brutal hover:bg-cream active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
        ghost:
          "border-2 border-transparent bg-transparent text-ink-soft hover:border-ink/15 hover:bg-ink/[0.05] hover:text-ink active:scale-[0.98]",
        destructive:
          "border-2 border-ink bg-blush text-blush-ink shadow-brutal-sm hover:-translate-x-px hover:-translate-y-px hover:shadow-brutal active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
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
