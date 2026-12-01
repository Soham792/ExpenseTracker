"use client";

import React, { useState } from "react";
import { GlassSheetModal } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useVault } from "@/context/vault-context";
import { ALL_EXPENSE_CATEGORIES, CATEGORY_META } from "@/lib/categories";
import { cn, toISODateLocal } from "@/lib/utils";
import type { ExpenseCategory } from "@/types/vault";

export function AddExpenseSheet() {
  const {
    expenseModalOpen,
    setExpenseModalOpen,
    addExpense,
    settings,
    referenceDate,
  } = useVault();

  const visibleCategories = ALL_EXPENSE_CATEGORIES.filter(
    (c) => !settings.hiddenCategories.includes(c)
  );
  const categoryOptions =
    visibleCategories.length > 0 ? visibleCategories : ALL_EXPENSE_CATEGORIES;

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>(
    categoryOptions[0] ?? "Food"
  );
  const [date, setDate] = useState(referenceDate);
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<{
    title?: string;
    amount?: string;
    date?: string;
  }>({});

  const activeCategory = categoryOptions.includes(category)
    ? category
    : (categoryOptions[0] ?? "Food");

  const resetForm = () => {
    setTitle("");
    setAmount("");
    setCategory(categoryOptions[0] ?? "Food");
    setDate(toISODateLocal(new Date()));
    setNote("");
    setErrors({});
  };

  const handleOpenChange = (open: boolean) => {
    if (open) {
      resetForm();
    }
    setExpenseModalOpen(open);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { title?: string; amount?: string; date?: string } = {};

    if (!title.trim()) {
      nextErrors.title = "Enter an expense title.";
    }

    const numericAmount = Number(amount);
    if (!amount || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      nextErrors.amount = "Amount must be greater than ₹0.";
    }

    if (!date) {
      nextErrors.date = "Select a valid date.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    addExpense({
      title: title.trim(),
      amount: Math.round(numericAmount * 100) / 100,
      category: activeCategory,
      date,
      note: note.trim() || undefined,
    });
    resetForm();
    setExpenseModalOpen(false);
  };

  return (
    <GlassSheetModal
      open={expenseModalOpen}
      onOpenChange={handleOpenChange}
      title="Add Expense"
      description="Record a payment and update your vault balance immediately."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="expense-title">Expense title</Label>
          <Input
            id="expense-title"
            placeholder="e.g., Starbucks, Uber, Groceries"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (errors.title) setErrors((p) => ({ ...p, title: undefined }));
            }}
            autoFocus
            aria-invalid={Boolean(errors.title)}
          />
          {errors.title ? (
            <p className="text-xs text-rose-300">{errors.title}</p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="expense-amount">Amount (INR)</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-400">
                ₹
              </span>
              <Input
                id="expense-amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                className="pl-8 tabular-nums"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (errors.amount)
                    setErrors((p) => ({ ...p, amount: undefined }));
                }}
                aria-invalid={Boolean(errors.amount)}
              />
            </div>
            {errors.amount ? (
              <p className="text-xs text-rose-300">{errors.amount}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="expense-date">Date</Label>
            <Input
              id="expense-date"
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                if (errors.date) setErrors((p) => ({ ...p, date: undefined }));
              }}
              className="[color-scheme:dark]"
              aria-invalid={Boolean(errors.date)}
            />
            {errors.date ? (
              <p className="text-xs text-rose-300">{errors.date}</p>
            ) : null}
          </div>
        </div>

        <div className="space-y-2">
          <Label>Category</Label>
          <div className="grid grid-cols-4 gap-2">
            {categoryOptions.map((cat) => {
              const meta = CATEGORY_META[cat];
              const Icon = meta.icon;
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-2.5 text-[11px] font-medium transition-all cursor-pointer",
                    active
                      ? "border-violet-400/50 bg-violet-500/20 text-white shadow-[0_0_20px_-6px_rgba(139,92,246,0.5)]"
                      : "border-white/[0.08] bg-white/[0.03] text-slate-400 hover:bg-white/[0.07] hover:text-slate-200"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4",
                      active ? "text-violet-300" : "text-slate-400"
                    )}
                  />
                  <span className="truncate max-w-full">{cat}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="expense-note">
            Note <span className="text-slate-500 font-normal">(optional)</span>
          </Label>
          <Input
            id="expense-note"
            placeholder="Add a short detail..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-3 pt-2">
          <Button
            type="button"
            variant="glass"
            className="flex-1"
            onClick={() => handleOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" variant="default" className="flex-1">
            Add Expense
          </Button>
        </div>
      </form>
    </GlassSheetModal>
  );
}
