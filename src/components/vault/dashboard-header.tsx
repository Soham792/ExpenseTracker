"use client";

import React, { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, User } from "lucide-react";
import { VaultLogo } from "@/components/vault/vault-logo";
import { useVault } from "@/context/vault-context";

function getGreetingForHour(hour: number): string {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  return "Good evening";
}

const emptySubscribe = () => () => {};

export function DashboardHeader() {
  const { metrics } = useVault();
  const [notifOpen, setNotifOpen] = useState(false);

  const greeting = useSyncExternalStore(
    emptySubscribe,
    () => getGreetingForHour(new Date().getHours()),
    () => "Good evening"
  );

  const topInsight = metrics.insights[0];

  return (
    <header className="space-y-4">
      {/* Top Bar on Mobile (Logo + Action Icons); on Desktop logo is in sidebar */}
      <div className="flex items-center justify-between gap-3">
        <div className="lg:hidden">
          <VaultLogo compact />
        </div>

        <div className="hidden lg:block">
          <p className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-ink/20 bg-card px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-ink-soft">
            <span className="h-1.5 w-1.5 rounded-full bg-mint-ink" />
            Personal Finance
          </p>
        </div>

        <div className="relative flex items-center gap-2">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Financial insights notification"
            aria-expanded={notifOpen}
            className="relative flex h-10 w-10 items-center justify-center rounded-xl border-2 border-ink bg-card text-ink shadow-brutal-sm transition-all hover:-translate-y-px hover:shadow-brutal active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-blush-ink" />
          </button>

          <Link
            href="/settings"
            aria-label="Profile and settings"
            className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-ink bg-lavender text-ink shadow-brutal-sm transition-all hover:-translate-y-px hover:shadow-brutal active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          >
            <User className="h-4 w-4" />
          </Link>

          <AnimatePresence>
            {notifOpen ? (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className="absolute right-0 top-12 z-30 w-72 rounded-2xl border-2 border-ink bg-card p-3.5 shadow-brutal"
              >
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-lavender-ink">
                    Vault Pulse
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-[11px] font-semibold text-ink-soft transition-colors hover:text-ink cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
                <p className="text-xs font-bold text-ink">
                  {topInsight
                    ? topInsight.title
                    : "Your vault balance is synced locally."}
                </p>
                {topInsight ? (
                  <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">
                    {topInsight.detail}
                  </p>
                ) : null}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>

      {/* Greeting & Subtitle */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-[1.9rem]">
          {greeting}
        </h1>
        <p className="mt-0.5 text-sm font-medium text-ink-soft">
          Here&apos;s your financial overview.
        </p>
      </div>
    </header>
  );
}
