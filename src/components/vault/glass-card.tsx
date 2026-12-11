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
    "before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:bg-gradient-to-br before:from-lavender/80 before:via-transparent before:to-sky/40",
  cyan:
    "before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:bg-gradient-to-br before:from-sky/80 before:via-transparent before:to-mint/40",
  emerald:
    "before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:bg-gradient-to-br before:from-mint/80 before:via-transparent before:to-butter/40",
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
      transition={{ duration: 0.18, ease: "easeOut" }}
      className={cn(
        "nb-card overflow-hidden",
        "shadow-brutal",
        interactive && "nb-card-hover",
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
