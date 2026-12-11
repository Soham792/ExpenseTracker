"use client";

import React, { useState } from "react";
import { GlassSheetModal } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useVault } from "@/context/vault-context";
import { toISODateLocal } from "@/lib/utils";
import { toast } from "@/stores/toast-store";

const QUICK_SOURCES = ["Salary", "Freelance", "Refund", "Bonus", "Transfer"];

export function AddMoneySheet() {
  const { moneyModalOpen, setMoneyModalOpen, addMoney, referenceDate } =
    useVault();

  const [amount, setAmount] = useState("");
  const [source, setSource] = useState("");
  const [date, setDate] = useState(referenceDate);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{
    amount?: string;
    date?: string;
    form?: string;
  }>({});

  const resetForm = () => {
    setAmount("");
    setSource("");
    setDate(toISODateLocal(new Date()));
    setErrors({});
    setIsSubmitting(false);
  };

  const handleOpenChange = (open: boolean) => {
    if (isSubmitting) return;
    if (open) {
      resetForm();
    }
    setMoneyModalOpen(open);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { amount?: string; date?: string } = {};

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
      await addMoney({
        amount: numericAmount,
        source: source.trim() || undefined,
        date,
      });
      toast("Money added", {
        description: "Income was encrypted and your available balance updated.",
        variant: "success",
      });
      resetForm();
      setMoneyModalOpen(false);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to save this income entry.";
      setErrors({ form: message });
      toast("Money not added", { description: message, variant: "error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <GlassSheetModal
      open={moneyModalOpen}
      onOpenChange={handleOpenChange}
      title="Add Money"
      description="Add income or deposits directly to your total savings."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="money-amount">Amount (INR)</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-mint-ink">
                ₹
              </span>
              <Input
                id="money-amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                className="pl-8 font-semibold tabular-nums"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (errors.amount)
                    setErrors((p) => ({ ...p, amount: undefined }));
                }}
                autoFocus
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
            <Label htmlFor="money-date">Date</Label>
            <Input
              id="money-date"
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
          <Label htmlFor="money-source">
            Source <span className="font-normal text-ink-muted">(optional)</span>
          </Label>
          <Input
            id="money-source"
            placeholder="e.g., Salary, Freelance, Refund"
            value={source}
            onChange={(e) => setSource(e.target.value)}
          />
          <div className="flex flex-wrap gap-1.5 pt-1">
            {QUICK_SOURCES.map((item) => {
              const selected = source.toLowerCase() === item.toLowerCase();
              return (
                <button
                  key={item}
                  type="button"
                  data-active={selected}
                  onClick={() => setSource(selected ? "" : item)}
                  className="nb-chip px-3 py-1 text-xs data-[active=true]:bg-mint data-[active=true]:text-mint-ink"
                >
                  {item}
                </button>
              );
            })}
          </div>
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
            variant="emerald"
            className="flex-1"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Encrypting..." : "Add Money"}
          </Button>
        </div>
      </form>
    </GlassSheetModal>
  );
}
