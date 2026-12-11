"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  Minus,
  Search,
  X,
  ArrowLeftRight,
  ShieldAlert,
} from "lucide-react";
import { PageTransition } from "@/components/vault/page-transition";
import { GlassCard } from "@/components/vault/glass-card";
import { TransactionItem } from "@/components/vault/transaction-item";
import { Button } from "@/components/ui/button";
import { GlassSheetModal } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useVault } from "@/context/vault-context";
import { ALL_EXPENSE_CATEGORIES } from "@/lib/categories";
import { sortTransactionsDesc } from "@/lib/calculations/finance";
import {
  cn,
  formatFullDate,
  formatINR,
  getDateGroupLabel,
} from "@/lib/utils";
import { toast } from "@/stores/toast-store";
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
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [pendingDelete, setPendingDelete] =
    useState<TransactionWithBalance | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return sortTransactionsDesc(transactionsWithBalance).filter((tx) => {
      if (typeFilter !== "all" && tx.type !== typeFilter) return false;
      if (categoryFilter !== "All" && tx.category !== categoryFilter) {
        return false;
      }
      if (dateFrom && tx.date < dateFrom) return false;
      if (dateTo && tx.date > dateTo) return false;
      if (!query) return true;
      return (
        tx.title.toLowerCase().includes(query) ||
        tx.category.toLowerCase().includes(query) ||
        (tx.note?.toLowerCase().includes(query) ?? false) ||
        (tx.source?.toLowerCase().includes(query) ?? false)
      );
    });
  }, [
    transactionsWithBalance,
    search,
    typeFilter,
    categoryFilter,
    dateFrom,
    dateTo,
  ]);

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
    let addedPaise = 0;
    let spentPaise = 0;
    for (const tx of filtered) {
      if (tx.type === "income") addedPaise += tx.amountPaise;
      else spentPaise += tx.amountPaise;
    }
    return { addedPaise, spentPaise };
  }, [filtered]);

  const requestDelete = (id: string) => {
    const transaction = transactionsWithBalance.find((tx) => tx.id === id);
    if (transaction) setPendingDelete(transaction);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;

    setIsDeleting(true);
    try {
      await deleteTransaction(pendingDelete.id);
      toast("Transaction deleted", {
        description: `${pendingDelete.title} was removed and balances were recalculated.`,
        variant: "success",
      });
      setPendingDelete(null);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to delete transaction.";
      toast("Delete failed", { description: message, variant: "error" });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <PageTransition>
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-[1.9rem]">
            Transactions
          </h1>
          <p className="mt-0.5 text-sm font-medium text-ink-soft">
            Complete history with running vault balance
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMoneyModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-ink bg-mint px-3 py-2 text-xs font-bold text-mint-ink shadow-brutal-sm transition-all hover:-translate-y-px hover:shadow-brutal active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Money
          </button>
          <button
            type="button"
            onClick={() => setExpenseModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-ink bg-peach px-3 py-2 text-xs font-bold text-peach-ink shadow-brutal-sm transition-all hover:-translate-y-px hover:shadow-brutal active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer"
          >
            <Minus className="h-3.5 w-3.5" />
            Expense
          </button>
        </div>
      </header>

      {/* Filters Card */}
      <GlassCard padding="md" className="space-y-3.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by merchant, note, source, or category..."
            aria-label="Search all transactions"
            className="rounded-xl pl-10 pr-9"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted transition-colors hover:text-ink cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {/* Type Filter Segmented Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl border-[1.5px] border-ink/15 bg-cream p-1">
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
                    "rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer",
                    active
                      ? "border-2 border-ink bg-lavender text-ink shadow-brutal-sm"
                      : "border-2 border-transparent text-ink-soft hover:text-ink"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="text-xs font-medium text-ink-soft tabular-nums">
            {filtered.length} {filtered.length === 1 ? "entry" : "entries"}
            {!settings.hideBalance && filtered.length > 0 ? (
              <span className="ml-2 text-ink-muted">
                • Net{" "}
                <span className="font-bold text-ink">
                  {formatINR(
                    (filteredTotals.addedPaise - filteredTotals.spentPaise) /
                      100,
                    false
                  )}
                </span>
              </span>
            ) : null}
          </div>
        </div>

        {/* Category Filter Strip (for All or Expenses) */}
        {typeFilter !== "income" ? (
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {(["All", ...ALL_EXPENSE_CATEGORIES] as const).map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  data-active={active}
                  onClick={() => setCategoryFilter(cat)}
                  className="nb-chip shrink-0 px-3 py-1 text-xs"
                >
                  {cat}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Optional date range */}
        <div className="flex flex-wrap items-end gap-2 border-t-[1.5px] border-ink/10 pt-3">
          <div className="min-w-[130px] flex-1 space-y-1">
            <Label
              htmlFor="transaction-date-from"
              className="text-[11px] text-ink-soft"
            >
              From date
            </Label>
            <Input
              id="transaction-date-from"
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(event) => {
                const value = event.target.value;
                setDateFrom(value);
                if (value && dateTo && value > dateTo) setDateTo("");
              }}
              className="h-9 rounded-lg text-xs"
            />
          </div>

          <div className="min-w-[130px] flex-1 space-y-1">
            <Label
              htmlFor="transaction-date-to"
              className="text-[11px] text-ink-soft"
            >
              To date
            </Label>
            <Input
              id="transaction-date-to"
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(event) => {
                const value = event.target.value;
                setDateTo(value);
                if (value && dateFrom && value < dateFrom) setDateFrom("");
              }}
              className="h-9 rounded-lg text-xs"
            />
          </div>

          {dateFrom || dateTo ? (
            <button
              type="button"
              onClick={() => {
                setDateFrom("");
                setDateTo("");
              }}
              className="h-9 shrink-0 rounded-lg border-2 border-ink bg-card px-3 text-xs font-bold text-ink shadow-brutal-sm transition-all hover:bg-cream active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer"
            >
              Clear dates
            </button>
          ) : null}
        </div>
      </GlassCard>

      {/* Grouped Transaction List */}
      {!isHydrated ? (
        <div className="space-y-3">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
      ) : grouped.length === 0 ? (
        <GlassCard padding="lg" className="py-12 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border-2 border-ink bg-sky text-ink shadow-brutal-sm">
            <ArrowLeftRight className="h-5 w-5" />
          </div>
          <p className="text-sm font-bold text-ink">
            No transactions match these filters
          </p>
          <p className="mt-1 text-xs font-medium text-ink-soft">
            Adjust your search or filter pills to view other activity.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setTypeFilter("all");
              setCategoryFilter("All");
              setDateFrom("");
              setDateTo("");
            }}
            className="mt-4 rounded-xl border-2 border-ink bg-card px-4 py-2 text-xs font-bold text-ink shadow-brutal-sm transition-all hover:bg-lavender active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer"
          >
            Reset filters
          </button>
        </GlassCard>
      ) : (
        <div className="space-y-5">
          {grouped.map((group) => (
            <section key={group.label} className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-ink-soft">
                  {group.label}
                </h2>
                <span className="rounded-full border-[1.5px] border-ink/15 bg-card px-2 py-0.5 text-[10px] font-bold text-ink-muted">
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
                    onDelete={requestDelete}
                    index={idx}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Delete Confirmation */}
      <GlassSheetModal
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setPendingDelete(null);
        }}
        title="Delete transaction?"
        description="Your available balance and monthly totals will be recalculated."
      >
        {pendingDelete ? (
          <div className="space-y-4">
            <div className="rounded-xl border-[1.5px] border-ink/20 bg-cream px-4 py-3.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-ink">
                    {pendingDelete.title}
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-ink-soft">
                    {pendingDelete.category} •{" "}
                    {formatFullDate(pendingDelete.date)}
                  </p>
                </div>
                <p
                  className={cn(
                    "shrink-0 text-sm font-extrabold tabular-nums",
                    pendingDelete.type === "income"
                      ? "text-mint-ink"
                      : "text-ink"
                  )}
                >
                  {pendingDelete.type === "income" ? "+" : "−"}
                  {formatINR(pendingDelete.amount, false)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border-2 border-ink bg-blush p-3.5 text-xs font-medium leading-relaxed text-blush-ink">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                This removes the encrypted transaction from this device and
                cannot be undone.
              </span>
            </div>

            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="glass"
                className="flex-1"
                onClick={() => setPendingDelete(null)}
                disabled={isDeleting}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                className="flex-1"
                onClick={confirmDelete}
                disabled={isDeleting}
              >
                {isDeleting ? "Deleting..." : "Delete Transaction"}
              </Button>
            </div>
          </div>
        ) : null}
      </GlassSheetModal>
    </PageTransition>
  );
}
