"use client";

import { motion } from "framer-motion";
import { Plus, Minus } from "lucide-react";
import { useVault } from "@/context/vault-context";

export function QuickActions() {
  const { setMoneyModalOpen, setExpenseModalOpen } = useVault();

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
      className="grid grid-cols-2 gap-3"
    >
      <motion.button
        type="button"
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => setMoneyModalOpen(true)}
        className="group relative flex items-center justify-center gap-3 overflow-hidden rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.11] px-4 py-3.5 sm:py-4 backdrop-blur-xl shadow-[0_10px_30px_-14px_rgba(16,185,129,0.45),inset_0_1px_0_0_rgba(255,255,255,0.1)] transition-colors hover:bg-emerald-500/[0.18] hover:border-emerald-400/40 cursor-pointer"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-500/20 text-emerald-300 transition-transform duration-200 group-hover:scale-105">
          <Plus className="h-4 w-4 stroke-[2.5]" />
        </span>
        <div className="text-left">
          <span className="block text-sm font-semibold text-white">
            Add Money
          </span>
          <span className="hidden sm:block text-[11px] text-emerald-200/75">
            Deposit or income
          </span>
        </div>
      </motion.button>

      <motion.button
        type="button"
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => setExpenseModalOpen(true)}
        className="group relative flex items-center justify-center gap-3 overflow-hidden rounded-2xl border border-violet-400/30 bg-violet-500/[0.14] px-4 py-3.5 sm:py-4 backdrop-blur-xl shadow-[0_10px_30px_-14px_rgba(139,92,246,0.5),inset_0_1px_0_0_rgba(255,255,255,0.1)] transition-colors hover:bg-violet-500/[0.22] hover:border-violet-400/45 cursor-pointer"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-400/35 bg-violet-500/25 text-violet-200 transition-transform duration-200 group-hover:scale-105">
          <Minus className="h-4 w-4 stroke-[2.5]" />
        </span>
        <div className="text-left">
          <span className="block text-sm font-semibold text-white">
            Add Expense
          </span>
          <span className="hidden sm:block text-[11px] text-violet-200/75">
            Log a payment
          </span>
        </div>
      </motion.button>
    </motion.div>
  );
}
