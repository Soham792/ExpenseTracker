"use client";

import { motion } from "framer-motion";
import { useVault } from "@/context/vault-context";
import type { ThemeAccent } from "@/types/vault";

const BLOB_PALETTE: Record<
  ThemeAccent,
  { primary: string; secondary: string; tertiary: string }
> = {
  violet: {
    primary: "bg-lavender/80",
    secondary: "bg-sky/60",
    tertiary: "bg-blush/50",
  },
  cyan: {
    primary: "bg-sky/75",
    secondary: "bg-mint/60",
    tertiary: "bg-lavender/45",
  },
  emerald: {
    primary: "bg-mint/75",
    secondary: "bg-butter/55",
    tertiary: "bg-sky/45",
  },
};

const FLOATING_SHAPES = [
  { top: "12%", left: "9%", size: 14, rotate: 12, duration: 18, delay: 0 },
  { top: "24%", left: "85%", size: 10, rotate: -18, duration: 22, delay: 2 },
  { top: "55%", left: "6%", size: 8, rotate: 8, duration: 20, delay: 4 },
  { top: "72%", left: "90%", size: 12, rotate: 22, duration: 24, delay: 1 },
  { top: "86%", left: "22%", size: 9, rotate: -10, duration: 21, delay: 3 },
];

export function AmbientBackground() {
  const { settings } = useVault();
  const palette = BLOB_PALETTE[settings.themeAccent] ?? BLOB_PALETTE.violet;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Primary ambient pastel blob */}
      <motion.div
        animate={{
          x: [0, 26, -12, 0],
          y: [0, -16, 14, 0],
          scale: [1, 1.05, 0.97, 1],
        }}
        transition={{
          duration: 24,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className={`absolute -top-32 -left-24 h-[380px] w-[380px] rounded-full blur-[110px] transition-colors duration-700 ${palette.primary}`}
      />

      {/* Secondary ambient pastel blob */}
      <motion.div
        animate={{
          x: [0, -22, 16, 0],
          y: [0, 18, -12, 0],
          scale: [1, 0.96, 1.04, 1],
        }}
        transition={{
          duration: 28,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className={`absolute top-1/4 -right-28 h-[340px] w-[340px] rounded-full blur-[110px] transition-colors duration-700 ${palette.secondary}`}
      />

      {/* Bottom pastel wash */}
      <motion.div
        animate={{
          x: [0, 14, -18, 0],
          y: [0, -12, 9, 0],
        }}
        transition={{
          duration: 30,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className={`absolute -bottom-40 left-1/3 h-[320px] w-[420px] rounded-full blur-[120px] transition-colors duration-700 ${palette.tertiary}`}
      />

      {/* Subtle floating geometric confetti */}
      {FLOATING_SHAPES.map((shape, idx) => (
        <motion.span
          key={idx}
          style={{
            top: shape.top,
            left: shape.left,
            width: shape.size,
            height: shape.size,
            rotate: shape.rotate,
          }}
          animate={{
            y: [0, -12, 0],
            rotate: [shape.rotate, shape.rotate + 12, shape.rotate],
            opacity: [0.22, 0.45, 0.22],
          }}
          transition={{
            duration: shape.duration,
            delay: shape.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute rounded-[3px] border-[1.5px] border-ink/25 bg-card/40"
        />
      ))}
    </div>
  );
}
