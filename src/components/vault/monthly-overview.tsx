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
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>
    );
  }

  const cards = [
    {
      label: "Added",
      sublabel: "This month",
      value: metrics.monthlyAdded,
      icon: ArrowDownLeft,
      cardClass: "bg-mint",
      iconClass: "text-mint-ink bg-card",
      valueClass: "text-mint-ink",
      prefix: "+",
    },
    {
      label: "Expenses",
      sublabel: "This month",
      value: metrics.monthlyExpenses,
      icon: ArrowUpRight,
      cardClass: "bg-sky",
      iconClass: "text-sky-ink bg-card",
      valueClass: "text-sky-ink",
      prefix: "",
    },
    {
      label: "Saved",
      sublabel: `${metrics.monthlySavingsRate}% rate`,
      value: metrics.monthlySaved,
      icon: Sparkles,
      cardClass: "bg-butter",
      iconClass: "text-butter-ink bg-card",
      valueClass:
        metrics.monthlySaved >= 0 ? "text-butter-ink" : "text-blush-ink",
      prefix: "",
    },
  ];

  return (
    <section aria-labelledby="monthly-overview-heading" className="space-y-3">
      <div className="flex items-center justify-between px-0.5">
        <h2 id="monthly-overview-heading" className="nb-label">
          Monthly Overview
        </h2>
        <span className="rounded-full border-[1.5px] border-ink/20 bg-card px-2.5 py-0.5 text-[10px] font-bold text-ink-soft">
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
                padding="sm"
                className={`h-full rounded-2xl shadow-brutal-sm ${card.cardClass}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="whitespace-nowrap text-[10px] font-bold text-ink-soft sm:text-xs">
                    {card.label}
                  </span>
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-[1.5px] border-ink shadow-[1.5px_1.5px_0_0_#16151c] sm:h-7 sm:w-7 ${card.iconClass}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                </div>

                <div
                  className={`mt-2.5 truncate text-sm font-extrabold tracking-tight tabular-nums sm:text-lg ${card.valueClass}`}
                >
                  <AnimatedNumber
                    value={card.value}
                    decimals={false}
                    hidden={settings.hideBalance}
                    prefix={card.prefix}
                  />
                </div>
                <p className="mt-0.5 truncate text-[10px] font-medium text-ink-soft sm:text-[11px]">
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
