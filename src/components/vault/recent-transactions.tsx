"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Search, X } from "lucide-react";
import { GlassCard } from "@/components/vault/glass-card";
import { TransactionItem } from "@/components/vault/transaction-item";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useVault } from "@/context/vault-context";
import { CORE_DASHBOARD_CATEGORIES } from "@/lib/categories";
import { sortTransactionsDesc } from "@/lib/calculations/finance";
import { cn } from "@/lib/utils";
import type { ExpenseCategory } from "@/types/vault";

type FilterOption = "All" | ExpenseCategory | "Income";

const FILTER_CHIPS: FilterOption[] = [
  "All",
  ...CORE_DASHBOARD_CATEGORIES,
  "Income",
];

export function RecentTransactions() {
  const { isHydrated, transactions, settings } = useVault();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<FilterOption>("All");

  const filtered = useMemo(() => {
    const sorted = sortTransactionsDesc(transactions);
    const query = search.trim().toLowerCase();

    return sorted
      .filter((tx) => {
        if (selectedCategory !== "All" && tx.category !== selectedCategory) {
          return false;
        }
        if (!query) return true;
        return (
          tx.title.toLowerCase().includes(query) ||
          tx.category.toLowerCase().includes(query) ||
          (tx.note?.toLowerCase().includes(query) ?? false) ||
          (tx.source?.toLowerCase().includes(query) ?? false)
        );
      })
      .slice(0, 6);
  }, [transactions, search, selectedCategory]);

  if (!isHydrated) {
    return <Skeleton className="h-[420px] w-full rounded-3xl" />;
  }

  return (
    <motion.section
      aria-labelledby="recent-transactions-heading"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
    >
      <GlassCard padding="lg">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2
              id="recent-transactions-heading"
              className="text-base font-semibold tracking-tight text-white"
            >
              Recent Transactions
            </h2>
            <p className="text-xs text-slate-400">
              Latest activity across your vault
            </p>
          </div>
          <Link
            href="/transactions"
            className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-violet-200 transition-colors hover:bg-white/[0.09] hover:text-white"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Search & Category Filter */}
        <div className="space-y-3 mb-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search transactions..."
              aria-label="Search recent transactions"
              className="pl-10 pr-9 h-10 rounded-2xl text-xs sm:text-sm"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {FILTER_CHIPS.map((chip) => {
              const active = selectedCategory === chip;
              const label = chip === "Income" ? "Added" : chip;
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setSelectedCategory(chip)}
                  className={cn(
                    "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                    active
                      ? "border-violet-400/45 bg-violet-500/20 text-white"
                      : "border-white/[0.07] bg-white/[0.03] text-slate-400 hover:bg-white/[0.07] hover:text-slate-200"
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Transaction List */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/[0.1] bg-white/[0.015] py-10 px-4 text-center">
            <p className="text-sm font-medium text-slate-200">
              No matching transactions
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Try clearing your search or selecting a different category.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((tx, idx) => (
              <TransactionItem
                key={tx.id}
                transaction={tx}
                hideBalance={settings.hideBalance}
                index={idx}
              />
            ))}
          </div>
        )}
      </GlassCard>
    </motion.section>
  );
}
