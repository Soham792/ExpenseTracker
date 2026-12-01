"use client";

import React, { useState } from "react";
import {
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  IndianRupee,
  Palette,
  RotateCcw,
  Shield,
  Tags,
} from "lucide-react";
import { PageTransition } from "@/components/vault/page-transition";
import { GlassCard } from "@/components/vault/glass-card";
import { VaultLogo } from "@/components/vault/vault-logo";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GlassSheetModal } from "@/components/ui/dialog";
import { useVault } from "@/context/vault-context";
import { ALL_EXPENSE_CATEGORIES, CATEGORY_META } from "@/lib/categories";
import { cn } from "@/lib/utils";
import type { ThemeAccent } from "@/types/vault";

const THEME_OPTIONS: Array<{
  id: ThemeAccent;
  label: string;
  swatch: string;
}> = [
  { id: "violet", label: "Midnight Violet", swatch: "bg-violet-500" },
  { id: "cyan", label: "Arctic Cyan", swatch: "bg-cyan-400" },
  { id: "emerald", label: "Obsidian Emerald", swatch: "bg-emerald-400" },
];

export default function SettingsPage() {
  const {
    settings,
    toggleHideBalance,
    setThemeAccent,
    toggleCategoryVisibility,
    resetDemoData,
  } = useVault();

  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const activeCategoryCount =
    ALL_EXPENSE_CATEGORIES.length - settings.hiddenCategories.length;

  const handleReset = () => {
    resetDemoData();
    setResetDone(true);
    window.setTimeout(() => setResetDone(false), 2600);
  };

  return (
    <PageTransition>
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          Settings
        </h1>
        <p className="mt-0.5 text-sm text-slate-400">
          Customize your VAULT experience and local preferences
        </p>
      </header>

      {/* Preferences Group */}
      <section className="space-y-2.5">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
          Preferences
        </h2>

        <GlassCard padding="none" className="divide-y divide-white/[0.06]">
          {/* Currency */}
          <div className="flex items-center justify-between gap-4 px-4 sm:px-5 py-4">
            <div className="flex items-center gap-3.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-200">
                <IndianRupee className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium text-white">Currency</p>
                <p className="text-xs text-slate-400">
                  Primary display currency
                </p>
              </div>
            </div>
            <Badge variant="violet">INR ₹</Badge>
          </div>

          {/* Balance Visibility */}
          <div className="flex items-center justify-between gap-4 px-4 sm:px-5 py-4">
            <div className="flex items-center gap-3.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-200">
                {settings.hideBalance ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </span>
              <div>
                <p className="text-sm font-medium text-white">
                  Hide balances
                </p>
                <p className="text-xs text-slate-400">
                  Mask savings and transaction amounts
                </p>
              </div>
            </div>
            <Switch
              checked={settings.hideBalance}
              onCheckedChange={toggleHideBalance}
              aria-label="Toggle balance visibility"
            />
          </div>

          {/* Theme Appearance */}
          <div className="px-4 sm:px-5 py-4 space-y-3">
            <div className="flex items-center gap-3.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-200">
                <Palette className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium text-white">
                  Theme appearance
                </p>
                <p className="text-xs text-slate-400">
                  Dark glass ambient glow palette
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              {THEME_OPTIONS.map((opt) => {
                const selected = settings.themeAccent === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setThemeAccent(opt.id)}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-2xl border px-2.5 py-2.5 text-xs font-medium transition-all cursor-pointer",
                      selected
                        ? "border-white/25 bg-white/[0.1] text-white"
                        : "border-white/[0.07] bg-white/[0.03] text-slate-400 hover:bg-white/[0.07] hover:text-slate-200"
                    )}
                  >
                    <span className={cn("h-2.5 w-2.5 rounded-full", opt.swatch)} />
                    <span className="truncate">{opt.label.split(" ")[1]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Manage Categories */}
          <button
            type="button"
            onClick={() => setCategoriesOpen(true)}
            className="flex w-full items-center justify-between gap-4 px-4 sm:px-5 py-4 text-left transition-colors hover:bg-white/[0.03] cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-200">
                <Tags className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium text-white">
                  Manage categories
                </p>
                <p className="text-xs text-slate-400">
                  {activeCategoryCount} of {ALL_EXPENSE_CATEGORIES.length}{" "}
                  expense categories active
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-500" />
          </button>
        </GlassCard>
      </section>

      {/* Data Group */}
      <section className="space-y-2.5">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
          Data
        </h2>

        <GlassCard padding="md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-200">
                <RotateCcw className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium text-white">
                  Reset demo data
                </p>
                <p className="text-xs text-slate-400">
                  Restore sample INR transactions and ₹56,850.00 balance
                </p>
              </div>
            </div>

            <Button
              type="button"
              variant={resetDone ? "emerald" : "glass"}
              size="sm"
              onClick={handleReset}
              className="shrink-0"
            >
              {resetDone ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Restored
                </>
              ) : (
                "Reset Data"
              )}
            </Button>
          </div>
        </GlassCard>
      </section>

      {/* About VAULT */}
      <section className="space-y-2.5">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
          About VAULT
        </h2>

        <GlassCard padding="lg" highlight="violet">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <VaultLogo showSubtitle />
            <Badge variant="muted">v1.0 • Frontend Preview</Badge>
          </div>
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3.5 text-xs text-slate-400">
            <Shield className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
            <p>
              Your transactions and settings are stored strictly in your browser
              using local state and storage. No external servers or accounts are
              connected.
            </p>
          </div>
        </GlassCard>
      </section>

      {/* Manage Categories Sheet */}
      <GlassSheetModal
        open={categoriesOpen}
        onOpenChange={setCategoriesOpen}
        title="Manage Categories"
        description="Choose which expense categories appear in your Add Expense sheet."
      >
        <div className="space-y-2">
          {ALL_EXPENSE_CATEGORIES.map((cat) => {
            const meta = CATEGORY_META[cat];
            const Icon = meta.icon;
            const isActive = !settings.hiddenCategories.includes(cat);
            return (
              <div
                key={cat}
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-xl border",
                      meta.badgeBg,
                      meta.badgeText,
                      meta.badgeBorder
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-medium text-slate-100">
                    {cat}
                  </span>
                </div>
                <Switch
                  checked={isActive}
                  onCheckedChange={() => toggleCategoryVisibility(cat)}
                  aria-label={`Toggle ${cat} category`}
                />
              </div>
            );
          })}
        </div>
        <div className="mt-5">
          <Button
            type="button"
            variant="glass"
            className="w-full"
            onClick={() => setCategoriesOpen(false)}
          >
            Done
          </Button>
        </div>
      </GlassSheetModal>
    </PageTransition>
  );
}
