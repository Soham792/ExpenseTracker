"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  Home,
  ArrowLeftRight,
  PiggyBank,
  Settings,
  Plus,
  Minus,
} from "lucide-react";
import { VaultLogo } from "@/components/vault/vault-logo";
import { AmbientBackground } from "@/components/vault/ambient-background";
import { AddExpenseSheet } from "@/components/vault/add-expense-sheet";
import { AddMoneySheet } from "@/components/vault/add-money-sheet";
import { useVault } from "@/context/vault-context";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { href: "/savings", label: "Savings", icon: PiggyBank },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { setExpenseModalOpen, setMoneyModalOpen } = useVault();

  return (
    <div className="relative min-h-dvh text-slate-100 selection:bg-violet-500/30 selection:text-white">
      <AmbientBackground />

      <div className="mx-auto flex min-h-dvh w-full max-w-6xl">
        {/* Desktop Glass Sidebar */}
        <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:py-6 lg:pl-6 lg:pr-2">
          <div className="sticky top-6 flex h-[calc(100dvh-3rem)] flex-col justify-between rounded-3xl border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-2xl shadow-[0_20px_50px_-20px_rgba(0,0,0,0.75),inset_0_1px_0_0_rgba(255,255,255,0.08)]">
            <div className="space-y-8">
              <Link href="/" className="block focus:outline-none">
                <VaultLogo showSubtitle />
              </Link>

              <nav aria-label="Main navigation" className="space-y-1.5">
                {NAV_ITEMS.map((item) => {
                  const isActive =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "relative flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-medium transition-colors",
                        isActive
                          ? "text-white"
                          : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-200"
                      )}
                    >
                      {isActive ? (
                        <motion.span
                          layoutId="desktop-nav-active"
                          transition={{
                            type: "spring",
                            stiffness: 380,
                            damping: 32,
                          }}
                          className="absolute inset-0 rounded-2xl border border-white/[0.12] bg-white/[0.08] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1)]"
                        />
                      ) : null}
                      <Icon
                        className={cn(
                          "relative z-10 h-[18px] w-[18px]",
                          isActive ? "text-violet-300" : "text-slate-400"
                        )}
                      />
                      <span className="relative z-10">{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="space-y-2.5 pt-4 border-t border-white/[0.07]">
              <button
                type="button"
                onClick={() => setMoneyModalOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-400/25 bg-emerald-500/14 px-3.5 py-2.5 text-xs font-medium text-emerald-200 transition-all hover:bg-emerald-500/22 active:scale-[0.98] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Money
              </button>
              <button
                type="button"
                onClick={() => setExpenseModalOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-violet-400/30 bg-violet-500/18 px-3.5 py-2.5 text-xs font-medium text-violet-100 transition-all hover:bg-violet-500/28 active:scale-[0.98] cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
                Add Expense
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main className="flex-1 min-w-0 px-4 pt-[calc(env(safe-area-inset-top,0px)+1rem)] pb-[calc(env(safe-area-inset-bottom,0px)+7rem)] sm:px-6 sm:pt-6 lg:px-8 lg:pb-10">
          <div className="mx-auto w-full max-w-3xl">{children}</div>
        </main>
      </div>

      {/* Mobile & Tablet Sticky Bottom Navigation */}
      <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] pt-1 lg:hidden pointer-events-none">
        <nav
          aria-label="Mobile navigation"
          className="pointer-events-auto mx-auto flex max-w-md items-center justify-between rounded-3xl border border-white/[0.12] bg-[#0a0f1d]/82 p-1.5 backdrop-blur-2xl shadow-[0_16px_40px_-8px_rgba(0,0,0,0.85),inset_0_1px_0_0_rgba(255,255,255,0.1)]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex flex-1 flex-col items-center justify-center gap-1 rounded-2xl py-2 px-1 text-[11px] font-medium transition-colors",
                  isActive
                    ? "text-white"
                    : "text-slate-400 hover:text-slate-200"
                )}
              >
                {isActive ? (
                  <motion.span
                    layoutId="mobile-nav-active"
                    transition={{
                      type: "spring",
                      stiffness: 400,
                      damping: 34,
                    }}
                    className="absolute inset-0 rounded-2xl border border-white/[0.1] bg-white/[0.09] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1)]"
                  />
                ) : null}
                <Icon
                  className={cn(
                    "relative z-10 h-[18px] w-[18px] transition-colors",
                    isActive ? "text-violet-300" : "text-slate-400"
                  )}
                />
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Global Interactive Sheets */}
      <AddExpenseSheet />
      <AddMoneySheet />
    </div>
  );
}
