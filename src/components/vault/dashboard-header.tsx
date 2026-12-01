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
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">
            Personal Finance
          </p>
        </div>

        <div className="relative flex items-center gap-2">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Financial insights notification"
            aria-expanded={notifOpen}
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.04] text-slate-300 backdrop-blur-xl transition-colors hover:bg-white/[0.09] hover:text-white cursor-pointer"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute top-2 right-2.5 h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
          </button>

          <Link
            href="/settings"
            aria-label="Profile and settings"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-violet-400/25 bg-gradient-to-br from-violet-500/25 to-cyan-500/20 text-violet-100 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)] transition-transform hover:scale-105"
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
                className="absolute right-0 top-12 z-30 w-72 rounded-2xl border border-white/[0.12] bg-[#0b1120]/95 p-3.5 backdrop-blur-2xl shadow-2xl"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-violet-300">
                    Vault Pulse
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
                <p className="text-xs font-medium text-slate-100">
                  {topInsight
                    ? topInsight.title
                    : "Your vault balance is synced locally."}
                </p>
                {topInsight ? (
                  <p className="mt-1 text-[11px] text-slate-400">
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
        <h1 className="text-2xl sm:text-[1.75rem] font-semibold tracking-tight text-white">
          {greeting}
        </h1>
        <p className="mt-0.5 text-sm text-slate-400">
          Here&apos;s your financial overview.
        </p>
      </div>
    </header>
  );
}
