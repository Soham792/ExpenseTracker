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
    return <Skeleton className="h-[420px] w-full rounded-[1.75rem]" />;
  }

  return (
    <motion.section
      aria-labelledby="recent-transactions-heading"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
    >
      <GlassCard padding="lg">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2
              id="recent-transactions-heading"
              className="text-base font-extrabold tracking-tight text-ink"
            >
              Recent Transactions
            </h2>
            <p className="text-xs font-medium text-ink-soft">
              Latest activity across your vault
            </p>
          </div>
          <Link
            href="/transactions"
            className="inline-flex shrink-0 items-center gap-1 rounded-full border-[1.5px] border-ink bg-card px-3 py-1.5 text-xs font-bold text-ink shadow-brutal-sm transition-all hover:-translate-y-px hover:bg-lavender hover:shadow-brutal active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Search & Category Filter */}
        <div className="mb-4 space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search transactions..."
              aria-label="Search recent transactions"
              className="h-10 rounded-xl pl-10 pr-9 text-xs sm:text-sm"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted transition-colors hover:text-ink cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
            {FILTER_CHIPS.map((chip) => {
              const active = selectedCategory === chip;
              const label = chip === "Income" ? "Added" : chip;
              return (
                <button
                  key={chip}
                  type="button"
                  data-active={active}
                  onClick={() => setSelectedCategory(chip)}
                  className="nb-chip shrink-0 px-3 py-1 text-xs"
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Transaction List */}
        {filtered.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-ink/20 bg-cream px-4 py-10 text-center">
            <p className="text-sm font-bold text-ink">
              No matching transactions
            </p>
            <p className="mt-1 text-xs font-medium text-ink-soft">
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
