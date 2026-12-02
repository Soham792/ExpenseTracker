"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, IndianRupee, Sparkles, Wallet } from "lucide-react";
import { GlassCard } from "@/components/vault/glass-card";
import { VaultLogo } from "@/components/vault/vault-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { onboardingSchema } from "@/lib/validation/schemas";
import { useVaultStore } from "@/stores/vault-store";
import { toast } from "@/stores/toast-store";

export default function OnboardingPage() {
  const router = useRouter();
  const user = useVaultStore((s) => s.user);
  const completeOnboarding = useVaultStore((s) => s.completeOnboarding);
  const isBusy = useVaultStore((s) => s.isBusy);

  const [initialSavings, setInitialSavings] = useState("");
  const [currency] = useState<"INR">("INR");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericValue =
      initialSavings.trim() === "" ? NaN : Number(initialSavings);

    const parsed = onboardingSchema.safeParse({
      initialSavings: numericValue,
      currency,
    });

    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ??
          "Enter a valid starting savings amount."
      );
      return;
    }

    setError(null);
    try {
      await completeOnboarding({
        initialSavings: parsed.data.initialSavings,
        currency: parsed.data.currency,
      });
      toast("Vault initialized", {
        description: "Your encrypted wallet is ready.",
        variant: "success",
      });
      router.replace("/");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to initialize wallet.";
      setError(message);
      toast("Setup failed", { description: message, variant: "error" });
    }
  };

  return (
    <div className="min-h-dvh flex items-center justify-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md space-y-6"
      >
        <div className="flex justify-center">
          <VaultLogo showSubtitle />
        </div>

        <GlassCard padding="lg" highlight="emerald">
          <div className="flex items-center gap-3 mb-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-400/30 bg-emerald-500/18 text-emerald-300">
              <Wallet className="h-5 w-5" />
            </span>
            <div>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300">
                <Sparkles className="h-3 w-3" />
                One-time setup
              </span>
              <h1 className="text-lg font-semibold tracking-tight text-white">
                Welcome{user?.fullName ? `, ${user.fullName.split(" ")[0]}` : ""}
              </h1>
            </div>
          </div>

          <p className="text-sm font-medium text-slate-200 mb-1">
            How much money do you currently have saved?
          </p>
          <p className="text-xs text-slate-400 mb-5">
            This sets your starting balance. Future deposits and expenses will
            automatically adjust from here.
          </p>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="initial-savings">Initial savings amount</Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-emerald-300">
                  ₹
                </span>
                <Input
                  id="initial-savings"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={initialSavings}
                  onChange={(e) => {
                    setInitialSavings(e.target.value);
                    if (error) setError(null);
                  }}
                  className="pl-8 h-12 text-base tabular-nums focus-visible:border-emerald-400/50 focus-visible:ring-emerald-500/20"
                  autoFocus
                  aria-invalid={Boolean(error)}
                />
              </div>
              {error ? <p className="text-xs text-rose-300">{error}</p> : null}
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <IndianRupee className="h-4 w-4 text-slate-300" />
                <div>
                  <p className="text-xs font-medium text-white">Currency</p>
                  <p className="text-[11px] text-slate-400">
                    Indian Rupee formatting
                  </p>
                </div>
              </div>
              <Badge variant="emerald">INR ₹</Badge>
            </div>

            <Button
              type="submit"
              variant="emerald"
              size="lg"
              className="w-full"
              disabled={isBusy}
            >
              {isBusy ? "Encrypting Wallet..." : "Continue to Dashboard"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        </GlassCard>
      </motion.div>
    </div>
  );
}
