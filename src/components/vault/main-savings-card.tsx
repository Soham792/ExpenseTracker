"use client";

import { motion } from "framer-motion";
import { Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { AnimatedNumber } from "@/components/vault/animated-number";
import { useVault } from "@/context/vault-context";
import { formatINR } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

export function MainSavingsCard() {
  const { isHydrated, metrics, settings, toggleHideBalance } = useVault();

  const goal = settings.savingsGoal;
  const progressPct =
    goal > 0
      ? Math.min(100, Math.max(0, Math.round((metrics.totalSavings / goal) * 100)))
      : 0;

  if (!isHydrated) {
    return (
      <Skeleton className="h-[232px] w-full rounded-[1.75rem] border-2 border-ink/20" />
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-[1.75rem] border-2 border-ink bg-lavender p-5 shadow-brutal-lg sm:p-7"
    >
      {/* Playful pastel decoration */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-14 h-40 w-40 rounded-full border-2 border-ink/10 bg-mint/70"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 right-16 h-28 w-28 rotate-12 rounded-[1.5rem] border-2 border-ink/10 bg-blush/60"
      />
      <div className="relative z-10 flex items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-ink-soft">
              TOTAL SAVINGS
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border-[1.5px] border-ink/30 bg-card px-2 py-0.5 text-[10px] font-bold text-mint-ink">
              <ShieldCheck className="h-3 w-3" />
              Active
            </span>
          </div>
          <p className="flex items-center gap-1.5 text-xs font-medium text-ink-soft">
            <Lock className="h-3 w-3" />
            Available balance
          </p>
        </div>

        <button
          type="button"
          onClick={toggleHideBalance}
          aria-label={settings.hideBalance ? "Show balance" : "Hide balance"}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-card text-ink shadow-brutal-sm transition-all hover:-translate-y-px hover:shadow-brutal active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer"
        >
          {settings.hideBalance ? (
            <EyeOff className="h-[18px] w-[18px]" />
          ) : (
            <Eye className="h-[18px] w-[18px]" />
          )}
        </button>
      </div>

      {/* Hero Balance Figure */}
      <div className="relative z-10 my-6">
        <div className="text-[2.2rem] font-extrabold leading-none tracking-tight text-ink tabular-nums sm:text-[2.9rem]">
          <AnimatedNumber
            value={metrics.totalSavings}
            decimals
            hidden={settings.hideBalance}
          />
        </div>
      </div>

      {/* Savings Goal Progress */}
      <div className="relative z-10 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-ink-soft">
          <span>
            Vault goal{" "}
            <span className="font-bold text-ink tabular-nums">
              {settings.hideBalance ? "₹••••" : formatINR(goal, false)}
            </span>
          </span>
          <span className="rounded-full border-[1.5px] border-ink/25 bg-card px-2 py-0.5 text-[10px] font-extrabold text-ink tabular-nums">
            {progressPct}% reached
          </span>
        </div>
        <div className="h-3 w-full overflow-hidden rounded-full border-2 border-ink bg-card">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="h-full rounded-full bg-gradient-to-r from-mint-strong via-mint to-sky"
          />
        </div>
      </div>
    </motion.div>
  );
}
