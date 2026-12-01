"use client";

import { motion } from "framer-motion";
import { useVault } from "@/context/vault-context";
import type { ThemeAccent } from "@/types/vault";

const BLOB_PALETTE: Record<
  ThemeAccent,
  { primary: string; secondary: string; tertiary: string }
> = {
  violet: {
    primary: "bg-violet-600/18",
    secondary: "bg-cyan-500/12",
    tertiary: "bg-indigo-600/14",
  },
  cyan: {
    primary: "bg-cyan-500/16",
    secondary: "bg-sky-600/14",
    tertiary: "bg-violet-600/10",
  },
  emerald: {
    primary: "bg-emerald-500/15",
    secondary: "bg-cyan-500/12",
    tertiary: "bg-teal-600/12",
  },
};

const PARTICLES = [
  { top: "14%", left: "18%", size: 2, duration: 16, delay: 0 },
  { top: "28%", left: "78%", size: 2.5, duration: 20, delay: 2 },
  { top: "52%", left: "12%", size: 1.5, duration: 18, delay: 4 },
  { top: "68%", left: "84%", size: 2, duration: 22, delay: 1 },
  { top: "82%", left: "34%", size: 2, duration: 19, delay: 3 },
  { top: "22%", left: "54%", size: 1.5, duration: 24, delay: 5 },
];

export function AmbientBackground() {
  const { settings } = useVault();
  const palette = BLOB_PALETTE[settings.themeAccent] ?? BLOB_PALETTE.violet;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#05070e]"
    >
      {/* Base midnight gradient */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(24,33,64,0.45)_0%,_rgba(7,10,20,0.92)_52%,_#04060c_100%)]" />

      {/* Primary ambient light blob */}
      <motion.div
        animate={{
          x: [0, 28, -12, 0],
          y: [0, -18, 16, 0],
          scale: [1, 1.06, 0.96, 1],
        }}
        transition={{
          duration: 24,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className={`absolute -top-36 -left-24 h-[420px] w-[420px] rounded-full blur-[130px] transition-colors duration-700 ${palette.primary}`}
      />

      {/* Secondary ambient light blob */}
      <motion.div
        animate={{
          x: [0, -24, 18, 0],
          y: [0, 20, -14, 0],
          scale: [1, 0.95, 1.05, 1],
        }}
        transition={{
          duration: 28,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className={`absolute top-1/4 -right-32 h-[380px] w-[380px] rounded-full blur-[130px] transition-colors duration-700 ${palette.secondary}`}
      />

      {/* Bottom ambient wash */}
      <motion.div
        animate={{
          x: [0, 16, -20, 0],
          y: [0, -14, 10, 0],
        }}
        transition={{
          duration: 30,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className={`absolute -bottom-44 left-1/3 h-[360px] w-[460px] rounded-full blur-[140px] transition-colors duration-700 ${palette.tertiary}`}
      />

      {/* Ultra-subtle floating particles */}
      {PARTICLES.map((p, idx) => (
        <motion.span
          key={idx}
          style={{
            top: p.top,
            left: p.left,
            width: p.size,
            height: p.size,
          }}
          animate={{
            y: [0, -14, 0],
            opacity: [0.12, 0.35, 0.12],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute rounded-full bg-white/50"
        />
      ))}

      {/* Subtle architectural vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_45%,rgba(3,5,10,0.55)_100%)]" />
    </div>
  );
}
