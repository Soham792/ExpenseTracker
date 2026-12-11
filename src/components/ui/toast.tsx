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
      className="pointer-events-none fixed top-[calc(env(safe-area-inset-top,0px)+0.75rem)] right-3 left-3 sm:left-auto sm:right-4 sm:w-88 z-[100] flex flex-col gap-2.5"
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
                "pointer-events-auto flex items-start gap-3 rounded-2xl border-2 border-ink p-3.5 shadow-brutal-sm",
                item.variant === "success" && "bg-mint",
                item.variant === "error" && "bg-blush",
                item.variant === "info" && "bg-lavender"
              )}
            >
              <Icon
                className={cn(
                  "mt-0.5 h-4 w-4 shrink-0",
                  item.variant === "success" && "text-mint-ink",
                  item.variant === "error" && "text-blush-ink",
                  item.variant === "info" && "text-lavender-ink"
                )}
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold tracking-tight text-ink">
                  {item.title}
                </p>
                {item.description ? (
                  <p className="mt-0.5 text-[11px] leading-relaxed text-ink-soft">
                    {item.description}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(item.id)}
                aria-label="Dismiss notification"
                className="text-ink/50 transition-colors hover:text-ink cursor-pointer"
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
