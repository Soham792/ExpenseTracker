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
    <div className="rounded-2xl border border-white/15 bg-[#0b1120]/95 px-3.5 py-2.5 backdrop-blur-xl shadow-2xl">
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: item.color }}
        />
        <span className="text-xs font-semibold text-white">
          {item.category}
        </span>
      </div>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="text-sm font-semibold text-slate-100 tabular-nums">
          {hideBalance ? "₹••••" : formatINR(item.amount, false)}
        </span>
        <span className="text-[11px] font-medium text-violet-300 tabular-nums">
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
    return <Skeleton className="h-[370px] w-full rounded-3xl" />;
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
      <GlassCard padding="lg" highlight="violet">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h2
              id="spending-breakdown-heading"
              className="text-base font-semibold tracking-tight text-white"
            >
              Spending Breakdown
            </h2>
            <p className="text-xs text-slate-400">
              Tap or hover a slice to inspect
            </p>
          </div>
          <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-slate-300">
            This month
          </span>
        </div>

        {data.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="h-12 w-12 rounded-2xl border border-white/10 bg-white/[0.04] flex items-center justify-center text-slate-400 mb-3">
              ₹0
            </div>
            <p className="text-sm font-medium text-slate-200">
              No expenses recorded this month
            </p>
            <p className="mt-1 text-xs text-slate-400 max-w-xs">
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
                    stroke="rgba(7,10,20,0.65)"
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
                          opacity={isDimmed ? 0.38 : 1}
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
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">
                  {activeItem ? activeItem.category : "Total Spent"}
                </span>
                <span className="mt-0.5 text-lg font-semibold tracking-tight text-white tabular-nums">
                  {settings.hideBalance
                    ? "₹••••"
                    : formatINR(
                        activeItem ? activeItem.amount : metrics.monthlyExpenses,
                        false
                      )}
                </span>
                {activeItem ? (
                  <span className="mt-0.5 text-[11px] font-medium text-violet-300 tabular-nums">
                    {activeItem.percentage}% of spend
                  </span>
                ) : (
                  <span className="mt-0.5 text-[11px] text-slate-500">
                    {data.length} categories
                  </span>
                )}
              </div>
            </div>

            {/* Clean Legend Beneath Chart */}
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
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
                    className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-left transition-all cursor-pointer ${
                      isActive
                        ? "border-white/20 bg-white/[0.08]"
                        : "border-white/[0.06] bg-white/[0.025] hover:bg-white/[0.05]"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate text-xs font-medium text-slate-200">
                        {item.category}
                      </span>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="block text-[11px] font-semibold text-white tabular-nums">
                        {item.percentage}%
                      </span>
                      <span className="block text-[10px] text-slate-400 tabular-nums">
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
