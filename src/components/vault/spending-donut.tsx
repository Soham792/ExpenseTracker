"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { GlassCard } from "@/components/vault/glass-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useVault } from "@/context/vault-context";
import { formatINR } from "@/lib/utils";
import type { CategoryBreakdownItem } from "@/types/vault";

interface DonutTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: CategoryBreakdownItem }>;
  hideBalance: boolean;
}

function CustomDonutTooltip({
  active,
  payload,
  hideBalance,
}: DonutTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;

  return (
    <div className="rounded-xl border-2 border-ink bg-card px-3.5 py-2.5 shadow-brutal-sm">
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 rounded-full border border-ink/40"
          style={{ backgroundColor: item.color }}
        />
        <span className="text-xs font-bold text-ink">{item.category}</span>
      </div>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="text-sm font-extrabold text-ink tabular-nums">
          {hideBalance ? "₹••••" : formatINR(item.amount, false)}
        </span>
        <span className="text-[11px] font-bold text-lavender-ink tabular-nums">
          {item.percentage}%
        </span>
      </div>
    </div>
  );
}

export function SpendingDonut() {
  const { isHydrated, metrics, settings } = useVault();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  if (!isHydrated) {
    return <Skeleton className="h-[370px] w-full rounded-[1.75rem]" />;
  }

  const data = metrics.categoryBreakdown;
  const activeItem =
    activeIndex !== null && data[activeIndex] ? data[activeIndex] : null;

  return (
    <motion.section
      aria-labelledby="spending-breakdown-heading"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
    >
      <GlassCard padding="lg">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h2
              id="spending-breakdown-heading"
              className="text-base font-extrabold tracking-tight text-ink"
            >
              Spending Breakdown
            </h2>
            <p className="text-xs font-medium text-ink-soft">
              Tap or hover a slice to inspect
            </p>
          </div>
          <span className="shrink-0 rounded-full border-[1.5px] border-ink/20 bg-cream px-2.5 py-1 text-[10px] font-bold text-ink-soft">
            This month
          </span>
        </div>

        {data.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border-2 border-ink bg-lavender text-sm font-extrabold text-ink shadow-brutal-sm">
              ₹0
            </div>
            <p className="text-sm font-bold text-ink">
              No expenses recorded this month
            </p>
            <p className="mt-1 max-w-xs text-xs font-medium text-ink-soft">
              Add an expense to see how your spending is distributed across
              categories.
            </p>
          </div>
        ) : (
          <>
            {/* Interactive Donut Container */}
            <div className="relative h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="amount"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={64}
                    outerRadius={88}
                    paddingAngle={3}
                    stroke="#fffdf9"
                    strokeWidth={2}
                    animationBegin={100}
                    animationDuration={750}
                    onMouseEnter={(_, index) => setActiveIndex(index)}
                    onMouseLeave={() => setActiveIndex(null)}
                    onClick={(_, index) =>
                      setActiveIndex((prev) => (prev === index ? null : index))
                    }
                  >
                    {data.map((entry, idx) => {
                      const isDimmed =
                        activeIndex !== null && activeIndex !== idx;
                      return (
                        <Cell
                          key={entry.category}
                          fill={entry.color}
                          opacity={isDimmed ? 0.35 : 1}
                          style={{
                            cursor: "pointer",
                            transition: "opacity 180ms ease",
                            outline: "none",
                          }}
                        />
                      );
                    })}
                  </Pie>
                  <Tooltip
                    content={
                      <CustomDonutTooltip hideBalance={settings.hideBalance} />
                    }
                  />
                </PieChart>
              </ResponsiveContainer>

              {/* Center Callout */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
                <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">
                  {activeItem ? activeItem.category : "Total Spent"}
                </span>
                <span className="mt-0.5 text-lg font-extrabold tracking-tight text-ink tabular-nums">
                  {settings.hideBalance
                    ? "₹••••"
                    : formatINR(
                        activeItem ? activeItem.amount : metrics.monthlyExpenses,
                        false
                      )}
                </span>
                {activeItem ? (
                  <span className="mt-0.5 text-[11px] font-bold text-lavender-ink tabular-nums">
                    {activeItem.percentage}% of spend
                  </span>
                ) : (
                  <span className="mt-0.5 text-[11px] font-medium text-ink-muted">
                    {data.length} categories
                  </span>
                )}
              </div>
            </div>

            {/* Clean Legend Beneath Chart */}
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {data.map((item, idx) => {
                const isActive = activeIndex === idx;
                return (
                  <button
                    key={item.category}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onMouseLeave={() => setActiveIndex(null)}
                    onClick={() =>
                      setActiveIndex((prev) => (prev === idx ? null : idx))
                    }
                    className={`flex items-center justify-between gap-2 rounded-xl border-[1.5px] px-2.5 py-2 text-left transition-all cursor-pointer ${
                      isActive
                        ? "border-ink bg-lavender shadow-brutal-sm"
                        : "border-ink/15 bg-cream hover:border-ink/40 hover:bg-card"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full border border-ink/40"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate text-xs font-bold text-ink">
                        {item.category}
                      </span>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="block text-[11px] font-extrabold text-ink tabular-nums">
                        {item.percentage}%
                      </span>
                      <span className="block text-[10px] font-medium text-ink-muted tabular-nums">
                        {settings.hideBalance
                          ? "•••"
                          : formatINR(item.amount, false)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </GlassCard>
    </motion.section>
  );
}
