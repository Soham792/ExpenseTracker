"use client";

import React, { useMemo, useState } from "react";
import { Plus, Minus, Search, X, ArrowLeftRight } from "lucide-react";
import { PageTransition } from "@/components/vault/page-transition";
import { GlassCard } from "@/components/vault/glass-card";
import { TransactionItem } from "@/components/vault/transaction-item";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useVault } from "@/context/vault-context";
import { ALL_EXPENSE_CATEGORIES } from "@/lib/categories";
import { cn, formatINR, getDateGroupLabel } from "@/lib/utils";
import type { ExpenseCategory, TransactionWithBalance } from "@/types/vault";

type TypeFilter = "all" | "expense" | "income";
type CategoryFilter = "All" | ExpenseCategory;

export default function TransactionsPage() {
  const {
    isHydrated,
    transactionsWithBalance,
    referenceDate,
    settings,
    deleteTransaction,
    setExpenseModalOpen,
    setMoneyModalOpen,
  } = useVault();

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("All");

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return transactionsWithBalance.filter((tx) => {
      if (typeFilter !== "all" && tx.type !== typeFilter) return false;
      if (categoryFilter !== "All" && tx.category !== categoryFilter) {
        return false;
      }
      if (!query) return true;
      return (
        tx.title.toLowerCase().includes(query) ||
        tx.category.toLowerCase().includes(query) ||
        (tx.note?.toLowerCase().includes(query) ?? false) ||
        (tx.source?.toLowerCase().includes(query) ?? false)
      );
    });
  }, [transactionsWithBalance, search, typeFilter, categoryFilter]);

  const grouped = useMemo(() => {
    const groups: Array<{
      label: string;
      items: TransactionWithBalance[];
    }> = [];
    const indexMap = new Map<string, number>();

    for (const tx of filtered) {
      const label = getDateGroupLabel(tx.date, referenceDate);
      const existingIdx = indexMap.get(label);
      if (existingIdx === undefined) {
        indexMap.set(label, groups.length);
        groups.push({ label, items: [tx] });
      } else {
        groups[existingIdx].items.push(tx);
      }
    }
    return groups;
  }, [filtered, referenceDate]);

  const filteredTotals = useMemo(() => {
    let added = 0;
    let spent = 0;
    for (const tx of filtered) {
      if (tx.type === "income") added += tx.amount;
      else spent += tx.amount;
    }
    return { added, spent };
  }, [filtered]);

  return (
    <PageTransition>
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            Transactions
          </h1>
          <p className="mt-0.5 text-sm text-slate-400">
            Complete history with running vault balance
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMoneyModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/25 bg-emerald-500/12 px-3 py-2 text-xs font-medium text-emerald-200 transition-colors hover:bg-emerald-500/20 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Money
          </button>
          <button
            type="button"
            onClick={() => setExpenseModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/30 bg-violet-500/18 px-3 py-2 text-xs font-medium text-violet-100 transition-colors hover:bg-violet-500/28 cursor-pointer"
          >
            <Minus className="h-3.5 w-3.5" />
            Expense
          </button>
        </div>
      </header>

      {/* Filters Card */}
      <GlassCard padding="md" className="space-y-3.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by merchant, note, source, or category..."
            aria-label="Search all transactions"
            className="pl-10 pr-9 rounded-2xl"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {/* Type Filter Segmented Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-2xl border border-white/[0.08] bg-white/[0.03] p-1">
            {(
              [
                { id: "all", label: "All" },
                { id: "expense", label: "Expenses" },
                { id: "income", label: "Money Added" },
              ] as const
            ).map((tab) => {
              const active = typeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setTypeFilter(tab.id);
                    if (tab.id === "income") setCategoryFilter("All");
                  }}
                  className={cn(
                    "rounded-xl px-3 py-1.5 text-xs font-medium transition-all cursor-pointer",
                    active
                      ? "bg-white/[0.12] text-white shadow-sm"
                      : "text-slate-400 hover:text-slate-200"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="text-xs text-slate-400 tabular-nums">
            {filtered.length} {filtered.length === 1 ? "entry" : "entries"}
            {!settings.hideBalance && filtered.length > 0 ? (
              <span className="ml-2 text-slate-500">
                • Net{" "}
                <span className="text-slate-200 font-medium">
                  {formatINR(filteredTotals.added - filteredTotals.spent, false)}
                </span>
              </span>
            ) : null}
          </div>
        </div>

        {/* Category Filter Strip (for All or Expenses) */}
        {typeFilter !== "income" ? (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {(["All", ...ALL_EXPENSE_CATEGORIES] as const).map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={cn(
                    "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                    active
                      ? "border-violet-400/45 bg-violet-500/20 text-white"
                      : "border-white/[0.07] bg-white/[0.03] text-slate-400 hover:bg-white/[0.07] hover:text-slate-200"
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        ) : null}
      </GlassCard>

      {/* Grouped Transaction List */}
      {!isHydrated ? (
        <div className="space-y-3">
          <Skeleton className="h-24 rounded-3xl" />
          <Skeleton className="h-24 rounded-3xl" />
          <Skeleton className="h-24 rounded-3xl" />
        </div>
      ) : grouped.length === 0 ? (
        <GlassCard padding="lg" className="py-12 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-slate-400">
            <ArrowLeftRight className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-white">
            No transactions match these filters
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Adjust your search or filter pills to view other activity.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setTypeFilter("all");
              setCategoryFilter("All");
            }}
            className="mt-4 rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.1] cursor-pointer"
          >
            Reset filters
          </button>
        </GlassCard>
      ) : (
        <div className="space-y-5">
          {grouped.map((group) => (
            <section key={group.label} className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                  {group.label}
                </h2>
                <span className="text-[11px] text-slate-500">
                  {group.items.length}{" "}
                  {group.items.length === 1 ? "item" : "items"}
                </span>
              </div>

              <div className="space-y-2">
                {group.items.map((tx, idx) => (
                  <TransactionItem
                    key={tx.id}
                    transaction={tx}
                    runningBalance={tx.runningBalance}
                    hideBalance={settings.hideBalance}
                    onDelete={deleteTransaction}
                    index={idx}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
