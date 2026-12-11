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
  Lock,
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
    <div className="relative min-h-dvh text-ink selection:bg-lavender-strong/60 selection:text-ink">
      <AmbientBackground />

      <div className="mx-auto flex min-h-dvh w-full max-w-6xl">
        {/* Desktop Pastel Sidebar */}
        <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:py-6 lg:pl-6 lg:pr-2">
          <div className="sticky top-6 flex h-[calc(100dvh-3rem)] flex-col justify-between rounded-[1.75rem] border-2 border-ink bg-card p-5 shadow-brutal">
            <div className="space-y-8">
              <Link
                href="/"
                className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40 focus-visible:ring-offset-2"
              >
                <VaultLogo showSubtitle />
              </Link>

              <nav aria-label="Main navigation" className="space-y-2">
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
                        "relative flex items-center gap-3 rounded-xl border-2 px-3.5 py-2.5 text-sm font-bold transition-all",
                        isActive
                          ? "border-ink bg-lavender text-ink shadow-brutal-sm"
                          : "border-transparent text-ink-soft hover:border-ink/15 hover:bg-cream hover:text-ink"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-[18px] w-[18px]",
                          isActive ? "text-ink" : "text-ink-soft"
                        )}
                      />
                      <span>{item.label}</span>
                      {isActive ? (
                        <motion.span
                          layoutId="desktop-nav-dot"
                          transition={{
                            type: "spring",
                            stiffness: 380,
                            damping: 32,
                          }}
                          className="ml-auto h-1.5 w-1.5 rounded-full bg-ink"
                        />
                      ) : null}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 rounded-xl border-[1.5px] border-ink/15 bg-cream px-3 py-2 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-soft">
                <Lock className="h-3 w-3 shrink-0" />
                Local &amp; encrypted
              </div>
              <div className="space-y-2 border-t-[1.5px] border-ink/10 pt-3">
                <button
                  type="button"
                  onClick={() => setMoneyModalOpen(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-ink bg-mint px-3.5 py-2.5 text-xs font-bold text-mint-ink shadow-brutal-sm transition-all hover:-translate-y-px hover:shadow-brutal active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Money
                </button>
                <button
                  type="button"
                  onClick={() => setExpenseModalOpen(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-ink bg-lavender px-3.5 py-2.5 text-xs font-bold text-lavender-ink shadow-brutal-sm transition-all hover:-translate-y-px hover:shadow-brutal active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                  Add Expense
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main className="flex-1 min-w-0 px-4 pt-[calc(env(safe-area-inset-top,0px)+1rem)] pb-[calc(env(safe-area-inset-bottom,0px)+7.5rem)] sm:px-6 sm:pt-6 lg:px-8 lg:pb-10">
          <div className="mx-auto w-full max-w-3xl">{children}</div>
        </main>
      </div>

      {/* Mobile & Tablet Sticky Bottom Navigation */}
      <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] pt-1 lg:hidden pointer-events-none">
        <nav
          aria-label="Mobile navigation"
          className="pointer-events-auto mx-auto flex max-w-md items-center justify-between gap-1 rounded-[1.4rem] border-2 border-ink bg-card p-1.5 shadow-[0_5px_0_0_#16151c]"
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
                  "relative flex min-h-[50px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-1 py-2 text-[10px] font-bold transition-all",
                  isActive
                    ? "border-ink bg-lavender text-ink shadow-brutal-sm"
                    : "border-transparent text-ink-soft hover:bg-cream hover:text-ink"
                )}
              >
                <Icon
                  className={cn(
                    "h-[18px] w-[18px] transition-colors",
                    isActive ? "text-ink" : "text-ink-soft"
                  )}
                />
                <span>{item.label}</span>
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
