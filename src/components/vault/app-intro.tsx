"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { VaultLogo } from "@/components/vault/vault-logo";

const INTRO_HOLD_MS = 900;

export function AppIntro() {
  const reduceMotion = useReducedMotion();
  const [finished, setFinished] = useState(false);
  const visible = !finished && !reduceMotion;

  useEffect(() => {
    const timer = window.setTimeout(() => setFinished(true), INTRO_HOLD_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          key="app-intro"
          aria-hidden="true"
          data-testid="app-intro"
          initial={{ y: 0 }}
          animate={{ y: 0 }}
          exit={{ y: "-100%" }}
          transition={{ duration: 0.5, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-[120] flex items-center justify-center overflow-hidden bg-paper px-6"
        >
          <div className="pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full bg-lavender/80 blur-[90px]" />
          <div className="pointer-events-none absolute -right-24 top-1/3 h-80 w-80 rounded-full bg-mint/70 blur-[100px]" />
          <div className="pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-blush/60 blur-[90px]" />

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 240, damping: 20 }}
            className="relative w-full max-w-xs rounded-[1.75rem] border-2 border-ink bg-card px-6 py-7 text-center shadow-brutal-lg"
          >
            <div className="flex justify-center">
              <motion.div
                initial={{ rotate: -8, scale: 0.8 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{
                  type: "spring",
                  stiffness: 260,
                  damping: 14,
                  delay: 0.1,
                }}
              >
                <VaultLogo showSubtitle />
              </motion.div>
            </div>

            <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.22em] text-ink-soft">
              Opening your vault
            </p>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full border-2 border-ink bg-cream">
              <motion.div
                initial={{ width: "6%" }}
                animate={{ width: "100%" }}
                transition={{
                  duration: 0.85,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="h-full rounded-full bg-lavender"
              />
            </div>

            <div className="mt-4 flex items-center justify-center gap-1.5">
              {[0, 1, 2].map((index) => (
                <motion.span
                  key={index}
                  className="h-1.5 w-1.5 rounded-full bg-ink/30"
                  animate={{
                    opacity: [0.25, 1, 0.25],
                    scale: [1, 1.3, 1],
                  }}
                  transition={{
                    duration: 1.1,
                    repeat: Infinity,
                    delay: index * 0.16,
                  }}
                />
              ))}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
