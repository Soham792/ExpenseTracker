"use client";

import { motion } from "framer-motion";
import { Trash2 } from "lucide-react";
import { CATEGORY_META, INCOME_META } from "@/lib/categories";
import { formatINR, formatShortDate, cn } from "@/lib/utils";
import type { ExpenseCategory, Transaction } from "@/types/vault";

interface TransactionItemProps {
  transaction: Transaction;
  runningBalance?: number;
  hideBalance?: boolean;
  onDelete?: (id: string) => void;
  index?: number;
}

export function TransactionItem({
  transaction,
  runningBalance,
  hideBalance = false,
  onDelete,
  index = 0,
}: TransactionItemProps) {
  const isIncome = transaction.type === "income";
  const categoryMeta = isIncome
    ? null
    : CATEGORY_META[transaction.category as ExpenseCategory] ??
      CATEGORY_META.Other;

  const Icon = isIncome ? INCOME_META.icon : categoryMeta!.icon;
  const badgeBg = isIncome ? INCOME_META.badgeBg : categoryMeta!.badgeBg;
  const badgeText = isIncome ? INCOME_META.badgeText : categoryMeta!.badgeText;

  const subtitle = isIncome
    ? transaction.source
      ? `${transaction.source} • ${formatShortDate(transaction.date)}`
      : `Money Added • ${formatShortDate(transaction.date)}`
    : `${transaction.category} • ${formatShortDate(transaction.date)}`;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.28,
        delay: Math.min(index * 0.03, 0.24),
        ease: [0.22, 1, 0.36, 1],
      }}
      className="nb-row group flex items-center justify-between gap-3 px-3.5 py-3"
    >
      <div className="flex min-w-0 items-center gap-3">
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-ink shadow-[1.5px_1.5px_0_0_#16151c]",
            badgeBg,
            badgeText
          )}
        >
          <Icon className="h-[18px] w-[18px]" />
        </div>

        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-ink">
            {transaction.title}
          </p>
          <p className="truncate text-xs font-medium text-ink-soft">{subtitle}</p>
          {transaction.note ? (
            <p className="mt-0.5 truncate text-[11px] text-ink-muted">
              {transaction.note}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <div className="text-right">
          <p
            className={cn(
              "text-sm font-extrabold tabular-nums",
              isIncome ? "text-mint-ink" : "text-ink"
            )}
          >
            {hideBalance
              ? "₹••••"
              : `${isIncome ? "+" : "−"}${formatINR(transaction.amount, false)}`}
          </p>
          {typeof runningBalance === "number" ? (
            <p className="mt-0.5 text-[11px] font-medium text-ink-muted tabular-nums">
              {hideBalance
                ? "Bal ••••"
                : `Bal ${formatINR(runningBalance, false)}`}
            </p>
          ) : null}
        </div>

        {onDelete ? (
          <button
            type="button"
            onClick={() => onDelete(transaction.id)}
            aria-label={`Delete ${transaction.title}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg border-[1.5px] border-transparent text-ink-muted opacity-100 transition-all hover:border-ink hover:bg-blush hover:text-blush-ink focus-visible:border-ink focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
    </motion.div>
  );
}
