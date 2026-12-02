"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useToastStore } from "@/stores/toast-store";
import { cn } from "@/lib/utils";

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  const dismissToast = useToastStore((s) => s.dismissToast);

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed top-4 right-4 left-4 sm:left-auto sm:w-88 z-[100] flex flex-col gap-2"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((item) => {
          const Icon =
            item.variant === "success"
              ? CheckCircle2
              : item.variant === "error"
                ? AlertCircle
                : Info;

          return (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                "pointer-events-auto flex items-start gap-3 rounded-2xl border p-3.5 backdrop-blur-2xl shadow-2xl",
                item.variant === "success" &&
                  "border-emerald-400/25 bg-[#091518]/92 text-emerald-50",
                item.variant === "error" &&
                  "border-rose-400/30 bg-[#180b12]/92 text-rose-50",
                item.variant === "info" &&
                  "border-violet-400/25 bg-[#0b1120]/92 text-slate-100"
              )}
            >
              <Icon
                className={cn(
                  "mt-0.5 h-4 w-4 shrink-0",
                  item.variant === "success" && "text-emerald-300",
                  item.variant === "error" && "text-rose-300",
                  item.variant === "info" && "text-violet-300"
                )}
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold tracking-tight">
                  {item.title}
                </p>
                {item.description ? (
                  <p className="mt-0.5 text-[11px] text-slate-300/85">
                    {item.description}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(item.id)}
                aria-label="Dismiss notification"
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
