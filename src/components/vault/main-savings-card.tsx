"use client";

import { motion } from "framer-motion";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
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
      <Skeleton className="h-[208px] w-full rounded-3xl border border-white/[0.08] bg-white/[0.04]" />
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="relative rounded-3xl p-[1px]"
    >
      {/* Subtle animated gradient halo border */}
      <motion.div
        aria-hidden="true"
        animate={{
          opacity: [0.45, 0.72, 0.45],
        }}
        transition={{
          duration: 6,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="pointer-events-none absolute inset-0 rounded-3xl bg-gradient-to-br from-violet-400/35 via-white/10 to-cyan-400/30"
      />

      {/* Inner glass surface */}
      <div className="relative overflow-hidden rounded-[23px] bg-[#0b1120]/85 backdrop-blur-2xl p-5 sm:p-7 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85),inset_0_1px_0_0_rgba(255,255,255,0.14)]">
        {/* Soft internal radial light */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full bg-violet-500/18 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 h-52 w-52 rounded-full bg-cyan-500/12 blur-3xl"
        />

        <div className="relative z-10 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-300/90">
                TOTAL SAVINGS
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/20 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                <ShieldCheck className="h-3 w-3" />
                Active
              </span>
            </div>
            <p className="text-xs text-slate-400">Available balance</p>
          </div>

          <button
            type="button"
            onClick={toggleHideBalance}
            aria-label={
              settings.hideBalance ? "Show balance" : "Hide balance"
            }
            className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/[0.1] bg-white/[0.05] text-slate-300 transition-all hover:bg-white/[0.1] hover:text-white active:scale-95 cursor-pointer"
          >
            {settings.hideBalance ? (
              <EyeOff className="h-[18px] w-[18px]" />
            ) : (
              <Eye className="h-[18px] w-[18px]" />
            )}
          </button>
        </div>

        {/* Hero Balance Figure */}
        <div className="relative z-10 mt-4 mb-6">
          <div className="text-[2.15rem] sm:text-[2.75rem] font-semibold tracking-tight text-white tabular-nums leading-none">
            <AnimatedNumber
              value={metrics.totalSavings}
              decimals
              hidden={settings.hideBalance}
            />
          </div>
        </div>

        {/* Subtle Savings Goal Progress */}
        <div className="relative z-10 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">
              Vault goal{" "}
              <span className="text-slate-300 font-medium tabular-nums">
                {settings.hideBalance ? "₹••••" : formatINR(goal, false)}
              </span>
            </span>
            <span className="font-medium text-violet-200 tabular-nums">
              {progressPct}% reached
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full bg-gradient-to-r from-violet-400 via-cyan-300 to-emerald-300 shadow-[0_0_12px_rgba(139,92,246,0.5)]"
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
