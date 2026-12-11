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
    <div className="space-y-1.5 rounded-xl border-2 border-ink bg-card px-3.5 py-2.5 shadow-brutal-sm">
      <p className="text-xs font-extrabold text-ink">{label}</p>
      {payload.map((entry) => (
        <div
          key={entry.name}
          className="flex items-center justify-between gap-4 text-xs"
        >
          <span className="flex items-center gap-1.5 font-medium text-ink-soft">
            <span
              className="h-2 w-2 rounded-full border border-ink/40"
              style={{ backgroundColor: entry.color }}
            />
            {entry.name}
          </span>
          <span className="font-bold text-ink tabular-nums">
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
        <Skeleton className="h-52 w-full rounded-[1.75rem]" />
        <Skeleton className="h-64 w-full rounded-[1.75rem]" />
      </PageTransition>
    );
  }

  // SVG Radial Ring geometry
  const ringSize = 120;
  const strokeWidth = 10;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (progressPct / 100) * circumference;

  return (
    <PageTransition>
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-[1.9rem]">
            Savings
          </h1>
          <p className="mt-0.5 text-sm font-medium text-ink-soft">
            Track your net savings, rate, and monthly habits
          </p>
        </div>
      </header>

      {/* Hero Savings Progress Card */}
      <GlassCard padding="lg" className="bg-lavender">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex-1 space-y-3">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border-[1.5px] border-ink bg-card text-ink shadow-[1.5px_1.5px_0_0_#16151c]">
                <Wallet className="h-4 w-4" />
              </span>
              <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-ink-soft">
                Current Savings
              </span>
            </div>

            <div className="text-3xl font-extrabold tracking-tight text-ink tabular-nums sm:text-4xl">
              <AnimatedNumber
                value={metrics.totalSavings}
                decimals
                hidden={settings.hideBalance}
              />
            </div>

            {editingGoal ? (
              <form
                onSubmit={handleSaveGoal}
                className="flex max-w-xs items-center gap-2"
              >
                <div className="relative flex-1">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-ink-soft">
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
                    className="h-9 rounded-lg bg-card pl-7 text-xs tabular-nums"
                    aria-label="Savings goal in INR"
                    aria-invalid={Boolean(goalError)}
                    autoFocus
                  />
                </div>
                <button
                  type="submit"
                  aria-label="Save goal"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-ink bg-mint text-mint-ink shadow-brutal-sm transition-all hover:-translate-y-px hover:shadow-brutal active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer"
                >
                  <Check className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-ink-soft">
                <span>
                  Target:{" "}
                  <span className="font-bold text-ink tabular-nums">
                    {settings.hideBalance ? "₹••••" : formatINR(goal, false)}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setGoalDraft(String(goal));
                    setEditingGoal(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border-[1.5px] border-ink/25 bg-card px-2 py-0.5 text-[11px] font-bold text-ink transition-all hover:border-ink hover:shadow-[1.5px_1.5px_0_0_#16151c] cursor-pointer"
                >
                  <Pencil className="h-2.5 w-2.5" />
                  Edit goal
                </button>
              </div>
            )}

            {goalError ? (
              <p className="text-xs font-medium text-blush-ink">{goalError}</p>
            ) : null}

            <p className="text-xs font-medium text-ink-soft">
              {remainingToGoal === 0
                ? "Target reached — your vault goal is 100% funded."
                : settings.hideBalance
                  ? "Remaining balance hidden"
                  : `${formatINR(remainingToGoal, false)} away from your savings goal.`}
            </p>
          </div>

          {/* Radial Progress Visualization */}
          <div className="flex items-center justify-center sm:justify-end">
            <div className="relative flex items-center justify-center rounded-full border-2 border-ink bg-card p-1.5 shadow-brutal-sm">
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
                    <stop offset="55%" stopColor="#0ea5e9" />
                    <stop offset="100%" stopColor="#10b981" />
                  </linearGradient>
                </defs>
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  fill="transparent"
                  stroke="rgba(22,21,28,0.1)"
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
                <span className="text-xl font-extrabold text-ink tabular-nums">
                  {progressPct}%
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                  Goal
                </span>
              </div>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* 4 Core Savings Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <GlassCard
          padding="sm"
          className="rounded-2xl border-2 bg-mint shadow-brutal-sm"
        >
          <span className="text-[11px] font-bold text-ink-soft">
            Total Added
          </span>
          <div className="mt-1.5 text-base font-extrabold text-mint-ink tabular-nums sm:text-lg">
            <AnimatedNumber
              value={metrics.totalAddedAllTime}
              decimals={false}
              hidden={settings.hideBalance}
            />
          </div>
          <span className="text-[11px] font-medium text-ink-soft">
            All recorded
          </span>
        </GlassCard>

        <GlassCard
          padding="sm"
          className="rounded-2xl border-2 bg-sky shadow-brutal-sm"
        >
          <span className="text-[11px] font-bold text-ink-soft">
            Total Spent
          </span>
          <div className="mt-1.5 text-base font-extrabold text-sky-ink tabular-nums sm:text-lg">
            <AnimatedNumber
              value={metrics.totalSpentAllTime}
              decimals={false}
              hidden={settings.hideBalance}
            />
          </div>
          <span className="text-[11px] font-medium text-ink-soft">
            All recorded
          </span>
        </GlassCard>

        <GlassCard
          padding="sm"
          className="rounded-2xl border-2 bg-lavender shadow-brutal-sm"
        >
          <span className="text-[11px] font-bold text-ink-soft">
            Net Savings
          </span>
          <div className="mt-1.5 text-base font-extrabold text-lavender-ink tabular-nums sm:text-lg">
            <AnimatedNumber
              value={metrics.monthlySaved}
              decimals={false}
              hidden={settings.hideBalance}
            />
          </div>
          <span className="text-[11px] font-medium text-ink-soft">
            This month
          </span>
        </GlassCard>

        <GlassCard
          padding="sm"
          className="rounded-2xl border-2 bg-butter shadow-brutal-sm"
        >
          <span className="text-[11px] font-bold text-ink-soft">
            Savings Rate
          </span>
          <div className="mt-1.5 text-base font-extrabold text-butter-ink tabular-nums sm:text-lg">
            {metrics.monthlySavingsRate}%
          </div>
          <span className="text-[11px] font-medium text-ink-soft">
            Of monthly added
          </span>
        </GlassCard>
      </div>

      {/* Monthly Flow Visualization */}
      <GlassCard padding="lg">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold tracking-tight text-ink">
              Monthly Cash Flow
            </h2>
            <p className="text-xs font-medium text-ink-soft">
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
                stroke="rgba(22,21,28,0.1)"
                vertical={false}
              />
              <XAxis
                dataKey="period"
                tick={{ fill: "#726e7e", fontSize: 12, fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(val: number) =>
                  settings.hideBalance ? "••" : formatINRCompact(val)
                }
                tick={{ fill: "#726e7e", fontSize: 11, fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "rgba(22,21,28,0.04)" }}
                content={
                  <ComparisonTooltip hideBalance={settings.hideBalance} />
                }
              />
              <Bar
                dataKey="added"
                name="Added"
                fill="#6ee7b7"
                stroke="#16151c"
                strokeWidth={1.5}
                radius={[8, 8, 2, 2]}
                maxBarSize={34}
              />
              <Bar
                dataKey="spent"
                name="Spent"
                fill="#c4b5fd"
                stroke="#16151c"
                strokeWidth={1.5}
                radius={[8, 8, 2, 2]}
                maxBarSize={34}
              />
              <Bar
                dataKey="saved"
                name="Net Saved"
                fill="#93c5fd"
                stroke="#16151c"
                strokeWidth={1.5}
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
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border-[1.5px] border-ink bg-butter shadow-[1.5px_1.5px_0_0_#16151c]">
            <Sparkles className="h-3.5 w-3.5 text-butter-ink" />
          </span>
          <h2
            id="saving-habits-heading"
            className="text-base font-extrabold tracking-tight text-ink"
          >
            Your saving habits
          </h2>
        </div>

        {metrics.insights.length === 0 ? (
          <GlassCard padding="md">
            <p className="text-sm font-medium text-ink-soft">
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
                  <GlassCard
                    padding="md"
                    interactive
                    className="rounded-2xl shadow-brutal-sm"
                  >
                    <div className="flex items-start gap-3.5">
                      <span
                        className={cn(
                          "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-[1.5px] border-ink shadow-[1.5px_1.5px_0_0_#16151c]",
                          insight.tone === "positive"
                            ? "bg-mint text-mint-ink"
                            : insight.tone === "attention"
                              ? "bg-blush text-blush-ink"
                              : "bg-sky text-sky-ink"
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-ink">
                          {insight.title}
                        </p>
                        <p className="mt-0.5 text-xs font-medium text-ink-soft">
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
