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
        whileTap={{ scale: 0.97 }}
        onClick={() => setMoneyModalOpen(true)}
        className="group flex items-center justify-center gap-3 rounded-2xl border-2 border-ink bg-mint px-3 py-3.5 text-left shadow-brutal transition-all hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#16151c] sm:py-4 cursor-pointer"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-card text-mint-ink shadow-brutal-sm transition-transform duration-200 group-hover:-rotate-6">
          <Plus className="h-4 w-4 stroke-[2.75]" />
        </span>
        <div className="min-w-0">
          <span className="block truncate text-sm font-extrabold text-ink">
            Add Money
          </span>
          <span className="hidden truncate text-[11px] font-medium text-mint-ink sm:block">
            Deposit or income
          </span>
        </div>
      </motion.button>

      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={() => setExpenseModalOpen(true)}
        className="group flex items-center justify-center gap-3 rounded-2xl border-2 border-ink bg-peach px-3 py-3.5 text-left shadow-brutal transition-all hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#16151c] sm:py-4 cursor-pointer"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-card text-peach-ink shadow-brutal-sm transition-transform duration-200 group-hover:rotate-6">
          <Minus className="h-4 w-4 stroke-[2.75]" />
        </span>
        <div className="min-w-0">
          <span className="block truncate text-sm font-extrabold text-ink">
            Add Expense
          </span>
          <span className="hidden truncate text-[11px] font-medium text-peach-ink sm:block">
            Log a payment
          </span>
        </div>
      </motion.button>
    </motion.div>
  );
}
