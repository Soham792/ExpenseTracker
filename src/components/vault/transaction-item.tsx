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
  const badgeBorder = isIncome
    ? INCOME_META.badgeBorder
    : categoryMeta!.badgeBorder;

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
      className="group flex items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.025] px-3.5 py-3 transition-colors hover:border-white/[0.12] hover:bg-white/[0.045]"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border",
            badgeBg,
            badgeText,
            badgeBorder
          )}
        >
          <Icon className="h-[18px] w-[18px]" />
        </div>

        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-slate-100">
            {transaction.title}
          </p>
          <p className="truncate text-xs text-slate-400">{subtitle}</p>
          {transaction.note ? (
            <p className="mt-0.5 truncate text-[11px] text-slate-500">
              {transaction.note}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <div className="text-right">
          <p
            className={cn(
              "text-sm font-semibold tabular-nums",
              isIncome ? "text-emerald-300" : "text-slate-100"
            )}
          >
            {hideBalance
              ? "₹••••"
              : `${isIncome ? "+" : "−"}${formatINR(transaction.amount, false)}`}
          </p>
          {typeof runningBalance === "number" ? (
            <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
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
            className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 opacity-75 sm:opacity-0 transition-all hover:bg-rose-500/15 hover:text-rose-300 group-hover:opacity-100 focus-visible:opacity-100 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
    </motion.div>
  );
}
