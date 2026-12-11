"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface GlassSheetModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

export function GlassSheetModal({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
}: GlassSheetModalProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open ? (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="fixed inset-0 z-50 bg-ink/30 backdrop-blur-[3px]"
              />
            </DialogPrimitive.Overlay>

            <DialogPrimitive.Content asChild>
              <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4 pointer-events-none">
                <motion.div
                  initial={{ opacity: 0, y: 36, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 28, scale: 0.985 }}
                  transition={{
                    duration: 0.28,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={cn(
                    "pointer-events-auto relative w-full sm:max-w-md max-h-[90dvh] overflow-y-auto",
                    "rounded-t-[1.75rem] sm:rounded-[1.75rem] border-2 border-ink bg-card",
                    "p-5 pb-[calc(env(safe-area-inset-bottom,0px)+1.75rem)] sm:p-6",
                    "shadow-[0_-4px_0_0_#16151c,0_24px_50px_-24px_rgba(22,21,28,0.55)] sm:shadow-brutal-lg",
                    className
                  )}
                >
                  {/* Subtle top drag handle for mobile bottom sheet feel */}
                  <div className="mx-auto mb-4 h-1.5 w-11 rounded-full bg-ink/15 sm:hidden" />

                  <div className="flex items-start justify-between gap-4 mb-5">
                    <div>
                      <DialogPrimitive.Title className="text-lg font-extrabold tracking-tight text-ink">
                        {title}
                      </DialogPrimitive.Title>
                      {description ? (
                        <DialogPrimitive.Description className="mt-1 text-xs leading-relaxed text-ink-soft">
                          {description}
                        </DialogPrimitive.Description>
                      ) : null}
                    </div>
                    <DialogPrimitive.Close
                      aria-label="Close modal"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-card text-ink shadow-brutal-sm transition-all hover:-translate-y-px hover:shadow-brutal active:translate-x-[2px] active:translate-y-[2px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </DialogPrimitive.Close>
                  </div>

                  {children}
                </motion.div>
              </div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        ) : null}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}
