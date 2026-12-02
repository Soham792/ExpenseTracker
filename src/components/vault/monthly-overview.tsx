"use client";

import { motion } from "framer-motion";
import { ArrowDownLeft, ArrowUpRight, Sparkles } from "lucide-react";
import { GlassCard } from "@/components/vault/glass-card";
import { AnimatedNumber } from "@/components/vault/animated-number";
import { useVault } from "@/context/vault-context";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMonthLabel } from "@/lib/utils";

export function MonthlyOverview() {
  const { isHydrated, metrics, settings, referenceDate } = useVault();

  if (!isHydrated) {
    return (
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
        <Skeleton className="h-24 rounded-3xl" />
        <Skeleton className="h-24 rounded-3xl" />
        <Skeleton className="h-24 rounded-3xl" />
      </div>
    );
  }

  const cards = [
    {
      label: "Added",
      sublabel: "This month",
      value: metrics.monthlyAdded,
      icon: ArrowDownLeft,
      iconClass: "text-emerald-300 bg-emerald-500/15 border-emerald-400/25",
      highlight: "emerald" as const,
      valueClass: "text-emerald-200",
      prefix: "+",
    },
    {
      label: "Expenses",
      sublabel: "This month",
      value: metrics.monthlyExpenses,
      icon: ArrowUpRight,
      iconClass: "text-cyan-300 bg-cyan-500/15 border-cyan-400/25",
      highlight: "cyan" as const,
      valueClass: "text-white",
      prefix: "",
    },
    {
      label: "Saved",
      sublabel: `${metrics.monthlySavingsRate}% rate`,
      value: metrics.monthlySaved,
      icon: Sparkles,
      iconClass: "text-violet-300 bg-violet-500/15 border-violet-400/25",
      highlight: "violet" as const,
      valueClass:
        metrics.monthlySaved >= 0 ? "text-violet-100" : "text-rose-200",
      prefix: "",
    },
  ];

  return (
    <section aria-labelledby="monthly-overview-heading" className="space-y-3">
      <div className="flex items-center justify-between px-0.5">
        <h2
          id="monthly-overview-heading"
          className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400"
        >
          Monthly Overview
        </h2>
        <span className="text-[11px] text-slate-500">
          {formatMonthLabel(referenceDate)}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
        {cards.map((card, index) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.4,
                delay: 0.1 + index * 0.05,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <GlassCard
                interactive
                highlight={card.highlight}
                padding="sm"
                className="h-full rounded-2xl sm:rounded-3xl"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[11px] sm:text-xs font-medium text-slate-300 truncate">
                    {card.label}
                  </span>
                  <span
                    className={`flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-lg border ${card.iconClass}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                </div>

                <div
                  className={`mt-2.5 text-sm sm:text-lg font-semibold tracking-tight tabular-nums truncate ${card.valueClass}`}
                >
                  <AnimatedNumber
                    value={card.value}
                    decimals={false}
                    hidden={settings.hideBalance}
                    prefix={card.prefix}
                  />
                </div>
                <p className="mt-0.5 text-[10px] sm:text-[11px] text-slate-400 truncate">
                  {card.sublabel}
                </p>
              </GlassCard>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
