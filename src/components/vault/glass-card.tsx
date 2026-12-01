"use client";

import * as React from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

interface GlassCardProps extends HTMLMotionProps<"div"> {
  children: React.ReactNode;
  interactive?: boolean;
  highlight?: "none" | "violet" | "cyan" | "emerald";
  padding?: "none" | "sm" | "md" | "lg";
}

const paddingMap = {
  none: "",
  sm: "p-3.5 sm:p-4",
  md: "p-4 sm:p-5",
  lg: "p-5 sm:p-6",
};

const highlightMap = {
  none: "",
  violet:
    "before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:bg-gradient-to-br before:from-violet-500/[0.08] before:via-transparent before:to-cyan-500/[0.04]",
  cyan:
    "before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:bg-gradient-to-br before:from-cyan-500/[0.08] before:via-transparent before:to-violet-500/[0.04]",
  emerald:
    "before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:bg-gradient-to-br before:from-emerald-500/[0.08] before:via-transparent before:to-cyan-500/[0.04]",
};

export function GlassCard({
  children,
  className,
  interactive = false,
  highlight = "none",
  padding = "md",
  ...props
}: GlassCardProps) {
  return (
    <motion.div
      whileHover={interactive ? { y: -2 } : undefined}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className={cn(
        "relative overflow-hidden rounded-3xl border border-white/[0.085] bg-white/[0.035] backdrop-blur-xl",
        "shadow-[0_12px_40px_-14px_rgba(0,0,0,0.65),inset_0_1px_0_0_rgba(255,255,255,0.08)]",
        interactive &&
          "transition-colors duration-200 hover:border-white/[0.14] hover:bg-white/[0.05]",
        highlightMap[highlight],
        paddingMap[padding],
        className
      )}
      {...props}
    >
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
}
