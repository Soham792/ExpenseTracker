"use client";

import React, { useState } from "react";
import { GlassSheetModal } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useVault } from "@/context/vault-context";
import { ALL_EXPENSE_CATEGORIES, CATEGORY_META } from "@/lib/categories";
import { cn, toISODateLocal } from "@/lib/utils";
import { toast } from "@/stores/toast-store";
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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{
    title?: string;
    amount?: string;
    date?: string;
    form?: string;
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
    setIsSubmitting(false);
  };

  const handleOpenChange = (open: boolean) => {
    if (isSubmitting) return;
    if (open) {
      resetForm();
    }
    setExpenseModalOpen(open);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: {
      title?: string;
      amount?: string;
      date?: string;
    } = {};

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

    setErrors({});
    setIsSubmitting(true);
    try {
      await addExpense({
        title: title.trim(),
        amount: numericAmount,
        category: activeCategory,
        date,
        note: note.trim() || undefined,
      });
      toast("Expense added", {
        description: `${title.trim()} was encrypted and your balance updated.`,
        variant: "success",
      });
      resetForm();
      setExpenseModalOpen(false);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to save this expense.";
      setErrors({ form: message });
      toast("Expense not saved", { description: message, variant: "error" });
    } finally {
      setIsSubmitting(false);
    }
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
            <p className="text-xs font-medium text-blush-ink">{errors.title}</p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="expense-amount">Amount (INR)</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-ink-soft">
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
              <p className="text-xs font-medium text-blush-ink">
                {errors.amount}
              </p>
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
              aria-invalid={Boolean(errors.date)}
            />
            {errors.date ? (
              <p className="text-xs font-medium text-blush-ink">
                {errors.date}
              </p>
            ) : null}
          </div>
        </div>

        <div className="space-y-2">
          <Label>Category</Label>
          <div className="grid grid-cols-4 gap-1.5">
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
                    "flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 px-1 py-2.5 text-[10px] font-bold tracking-tight transition-all cursor-pointer sm:text-[11px]",
                    active
                      ? "border-ink bg-lavender text-ink shadow-brutal-sm"
                      : "border-ink/15 bg-cream text-ink-soft hover:border-ink/40 hover:bg-card hover:text-ink"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4",
                      active ? "text-ink" : "text-ink-soft"
                    )}
                  />
                  <span className="max-w-full truncate">{cat}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="expense-note">
            Note <span className="font-normal text-ink-muted">(optional)</span>
          </Label>
          <Input
            id="expense-note"
            placeholder="Add a short detail..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        {errors.form ? (
          <p className="rounded-xl border-2 border-ink bg-blush px-3.5 py-2.5 text-xs font-medium text-blush-ink">
            {errors.form}
          </p>
        ) : null}

        <div className="flex items-center gap-3 pt-2">
          <Button
            type="button"
            variant="glass"
            className="flex-1"
            onClick={() => handleOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="default"
            className="flex-1"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Encrypting..." : "Add Expense"}
          </Button>
        </div>
      </form>
    </GlassSheetModal>
  );
}
