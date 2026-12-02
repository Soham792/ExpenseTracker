"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Check,
  Pencil,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { PageTransition } from "@/components/vault/page-transition";
import { GlassCard } from "@/components/vault/glass-card";
import { AnimatedNumber } from "@/components/vault/animated-number";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useVault } from "@/context/vault-context";
import { cn, formatINR, formatINRCompact } from "@/lib/utils";
import { toast } from "@/stores/toast-store";

interface ComparisonTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{ name: string; value: number; color: string }>;
  hideBalance: boolean;
}

function ComparisonTooltip({
  active,
  label,
  payload,
  hideBalance,
}: ComparisonTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-2xl border border-white/15 bg-[#0b1120]/95 px-3.5 py-2.5 backdrop-blur-xl shadow-2xl space-y-1.5">
      <p className="text-xs font-semibold text-white">{label}</p>
      {payload.map((entry) => (
        <div
          key={entry.name}
          className="flex items-center justify-between gap-4 text-xs"
        >
          <span className="flex items-center gap-1.5 text-slate-300">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            {entry.name}
          </span>
          <span className="font-semibold text-white tabular-nums">
            {hideBalance ? "₹••••" : formatINR(entry.value, false)}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function SavingsPage() {
  const { isHydrated, metrics, settings, setSavingsGoal } = useVault();
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState(String(settings.savingsGoal));
  const [goalError, setGoalError] = useState<string | null>(null);

  const goal = settings.savingsGoal;
  const progressPct =
    goal > 0
      ? Math.min(100, Math.max(0, Math.round((metrics.totalSavings / goal) * 100)))
      : 0;
  const remainingToGoal = Math.max(0, goal - metrics.totalSavings);

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    setGoalError(null);
    const parsed = Number(goalDraft);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setGoalError("Enter a savings goal greater than ₹0.");
      return;
    }

    try {
      await setSavingsGoal(parsed);
      toast("Savings goal updated", {
        description: `Target set to ${formatINR(parsed, false)}.`,
        variant: "success",
      });
      setEditingGoal(false);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to update savings goal.";
      setGoalError(message);
      toast("Goal not updated", { description: message, variant: "error" });
    }
  };

  if (!isHydrated) {
    return (
      <PageTransition>
        <Skeleton className="h-14 w-56 rounded-2xl" />
        <Skeleton className="h-52 w-full rounded-3xl" />
        <Skeleton className="h-64 w-full rounded-3xl" />
      </PageTransition>
    );
  }

  // SVG Radial Ring geometry
  const ringSize = 112;
  const strokeWidth = 9;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (progressPct / 100) * circumference;

  return (
    <PageTransition>
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            Savings
          </h1>
          <p className="mt-0.5 text-sm text-slate-400">
            Track your net savings, rate, and monthly habits
          </p>
        </div>
      </header>

      {/* Hero Savings Progress Card */}
      <GlassCard padding="lg" highlight="violet">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-3 flex-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-500/15 text-violet-300">
                <Wallet className="h-3.5 w-3.5" />
              </span>
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-300">
                Current Savings
              </span>
            </div>

            <div className="text-3xl sm:text-4xl font-semibold tracking-tight text-white tabular-nums">
              <AnimatedNumber
                value={metrics.totalSavings}
                decimals
                hidden={settings.hideBalance}
              />
            </div>

            {editingGoal ? (
              <form
                onSubmit={handleSaveGoal}
                className="flex items-center gap-2 max-w-xs"
              >
                <div className="relative flex-1">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                    ₹
                  </span>
                  <Input
                    type="number"
                    min="100"
                    step="100"
                    value={goalDraft}
                    onChange={(e) => {
                      setGoalDraft(e.target.value);
                      if (goalError) setGoalError(null);
                    }}
                    className="h-9 pl-7 text-xs tabular-nums"
                    aria-label="Savings goal in INR"
                    aria-invalid={Boolean(goalError)}
                    autoFocus
                  />
                </div>
                <button
                  type="submit"
                  aria-label="Save goal"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30 cursor-pointer"
                >
                  <Check className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span>
                  Target:{" "}
                  <span className="font-medium text-slate-200 tabular-nums">
                    {settings.hideBalance ? "₹••••" : formatINR(goal, false)}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setGoalDraft(String(goal));
                    setEditingGoal(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-300 hover:bg-white/[0.08] hover:text-white cursor-pointer"
                >
                  <Pencil className="h-2.5 w-2.5" />
                  Edit goal
                </button>
              </div>
            )}

            {goalError ? (
              <p className="text-xs text-rose-300">{goalError}</p>
            ) : null}

            <p className="text-xs text-slate-400">
              {remainingToGoal === 0
                ? "Target reached — your vault goal is 100% funded."
                : settings.hideBalance
                  ? "Remaining balance hidden"
                  : `${formatINR(remainingToGoal, false)} away from your savings goal.`}
            </p>
          </div>

          {/* Radial Progress Visualization */}
          <div className="flex items-center justify-center sm:justify-end">
            <div className="relative flex items-center justify-center">
              <svg
                width={ringSize}
                height={ringSize}
                className="-rotate-90"
                aria-label={`Savings goal ${progressPct}% complete`}
              >
                <defs>
                  <linearGradient
                    id="savingsRingGrad"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="#8b5cf6" />
                    <stop offset="55%" stopColor="#22d3ee" />
                    <stop offset="100%" stopColor="#34d399" />
                  </linearGradient>
                </defs>
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  fill="transparent"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth={strokeWidth}
                />
                <motion.circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  fill="transparent"
                  stroke="url(#savingsRingGrad)"
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset }}
                  transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xl font-semibold text-white tabular-nums">
                  {progressPct}%
                </span>
                <span className="text-[10px] uppercase tracking-wider text-slate-400">
                  Goal
                </span>
              </div>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* 4 Core Savings Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <GlassCard padding="sm" highlight="emerald" className="rounded-2xl">
          <span className="text-[11px] font-medium text-slate-400">
            Total Added
          </span>
          <div className="mt-1.5 text-base sm:text-lg font-semibold text-emerald-200 tabular-nums">
            <AnimatedNumber
              value={metrics.totalAddedAllTime}
              decimals={false}
              hidden={settings.hideBalance}
            />
          </div>
          <span className="text-[11px] text-slate-500">All recorded</span>
        </GlassCard>

        <GlassCard padding="sm" highlight="cyan" className="rounded-2xl">
          <span className="text-[11px] font-medium text-slate-400">
            Total Spent
          </span>
          <div className="mt-1.5 text-base sm:text-lg font-semibold text-white tabular-nums">
            <AnimatedNumber
              value={metrics.totalSpentAllTime}
              decimals={false}
              hidden={settings.hideBalance}
            />
          </div>
          <span className="text-[11px] text-slate-500">All recorded</span>
        </GlassCard>

        <GlassCard padding="sm" highlight="violet" className="rounded-2xl">
          <span className="text-[11px] font-medium text-slate-400">
            Net Savings
          </span>
          <div className="mt-1.5 text-base sm:text-lg font-semibold text-violet-200 tabular-nums">
            <AnimatedNumber
              value={metrics.monthlySaved}
              decimals={false}
              hidden={settings.hideBalance}
            />
          </div>
          <span className="text-[11px] text-slate-500">This month</span>
        </GlassCard>

        <GlassCard padding="sm" className="rounded-2xl">
          <span className="text-[11px] font-medium text-slate-400">
            Savings Rate
          </span>
          <div className="mt-1.5 text-base sm:text-lg font-semibold text-cyan-200 tabular-nums">
            {metrics.monthlySavingsRate}%
          </div>
          <span className="text-[11px] text-slate-500">Of monthly added</span>
        </GlassCard>
      </div>

      {/* Monthly Flow Visualization */}
      <GlassCard padding="lg">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-white">
              Monthly Cash Flow
            </h2>
            <p className="text-xs text-slate-400">
              Money added vs expenses vs net saved
            </p>
          </div>
        </div>

        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={metrics.monthlyComparisonSeries}
              barGap={8}
              margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255,255,255,0.06)"
                vertical={false}
              />
              <XAxis
                dataKey="period"
                tick={{ fill: "#94a3b8", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(val: number) =>
                  settings.hideBalance ? "••" : formatINRCompact(val)
                }
                tick={{ fill: "#64748b", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "rgba(255,255,255,0.03)" }}
                content={
                  <ComparisonTooltip hideBalance={settings.hideBalance} />
                }
              />
              <Bar
                dataKey="added"
                name="Added"
                fill="#34d399"
                radius={[8, 8, 2, 2]}
                maxBarSize={34}
              />
              <Bar
                dataKey="spent"
                name="Spent"
                fill="#8b5cf6"
                radius={[8, 8, 2, 2]}
                maxBarSize={34}
              />
              <Bar
                dataKey="saved"
                name="Net Saved"
                fill="#22d3ee"
                radius={[8, 8, 2, 2]}
                maxBarSize={34}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      {/* Your Saving Habits Section */}
      <section aria-labelledby="saving-habits-heading" className="space-y-3">
        <div className="flex items-center gap-2 px-0.5">
          <Sparkles className="h-4 w-4 text-violet-300" />
          <h2
            id="saving-habits-heading"
            className="text-base font-semibold tracking-tight text-white"
          >
            Your saving habits
          </h2>
        </div>

        {metrics.insights.length === 0 ? (
          <GlassCard padding="md">
            <p className="text-sm text-slate-300">
              Add transactions this month to unlock personalized saving habits.
            </p>
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 gap-2.5">
            {metrics.insights.map((insight, index) => {
              const Icon =
                insight.tone === "positive"
                  ? TrendingUp
                  : insight.tone === "attention"
                    ? TrendingDown
                    : Sparkles;
              return (
                <motion.div
                  key={insight.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.35,
                    delay: index * 0.06,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <GlassCard padding="md" interactive className="rounded-2xl">
                    <div className="flex items-start gap-3.5">
                      <span
                        className={cn(
                          "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
                          insight.tone === "positive"
                            ? "border-emerald-400/25 bg-emerald-500/15 text-emerald-300"
                            : insight.tone === "attention"
                              ? "border-violet-400/25 bg-violet-500/15 text-violet-300"
                              : "border-cyan-400/25 bg-cyan-500/15 text-cyan-300"
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-medium text-white">
                          {insight.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          {insight.detail}
                        </p>
                      </div>
                    </div>
                  </GlassCard>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>
    </PageTransition>
  );
}
