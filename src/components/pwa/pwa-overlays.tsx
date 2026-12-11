"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Plus, RefreshCw, Share, ShieldCheck, Smartphone, WifiOff, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassSheetModal } from "@/components/ui/dialog";
import { usePwa } from "@/context/pwa-context";

export function OfflineIndicator() {
  const { isMounted, isOnline } = usePwa();
  const visible = isMounted && !isOnline;

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          initial={{ opacity: 0, y: -10, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.97 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed left-1/2 top-[calc(env(safe-area-inset-top,0px)+0.75rem)] z-[70] flex -translate-x-1/2 items-center gap-2 rounded-full border-2 border-ink bg-butter px-3.5 py-2 text-[11px] font-bold text-ink shadow-brutal-sm"
        >
          <WifiOff className="h-3.5 w-3.5" />
          <span>Offline</span>
          <span className="hidden text-ink-soft sm:inline">
            Encrypted data stays on this device
          </span>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export function PwaOverlays() {
  const {
    isMounted,
    canInstall,
    isIOSSafari,
    isStandalone,
    installBannerDismissed,
    updateAvailable,
    updateDismissed,
    isApplyingUpdate,
    promptInstall,
    dismissInstallBanner,
    applyUpdate,
    dismissUpdate,
  } = usePwa();
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  const showInstall = isMounted && canInstall && !installBannerDismissed;
  const showIOSInstall =
    isMounted && isIOSSafari && !isStandalone && !installBannerDismissed;
  const showUpdate = isMounted && updateAvailable && !updateDismissed;

  return (
    <>
      <OfflineIndicator />

      {showIOSInstall ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+5.5rem)] z-[44] flex justify-center px-3 sm:px-4">
          <div className="pointer-events-auto w-full max-w-md rounded-[1.5rem] border-2 border-ink bg-card p-4 shadow-brutal">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-ink bg-sky text-sky-ink shadow-[1.5px_1.5px_0_0_#16151c]">
                <Smartphone className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-extrabold text-ink">Keep VAULT close</p>
                <p className="mt-0.5 text-[11px] font-medium leading-relaxed text-ink-soft">
                  Add this app to your Home Screen for a standalone launch and offline access.
                </p>
              </div>
              <button type="button" onClick={dismissInstallBanner} aria-label="Dismiss install prompt" className="-mr-1 -mt-1 rounded-lg p-1 text-ink-muted transition-colors hover:text-ink cursor-pointer">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <Button type="button" size="sm" className="mt-3 w-full" onClick={() => setIosGuideOpen(true)}>
              <Share className="h-3.5 w-3.5" />
              Show installation steps
            </Button>
          </div>
        </div>
      ) : null}

      <GlassSheetModal
        open={iosGuideOpen}
        onOpenChange={setIosGuideOpen}
        title="Install VAULT on iPhone or iPad"
        description="Use Safari’s Share menu to add a private, offline-ready app to your Home Screen."
      >
        <ol className="space-y-2.5">
          {[
            { icon: Share, title: "Tap Share", detail: "Open the Share button in Safari’s toolbar." },
            { icon: Plus, title: "Choose Add to Home Screen", detail: "Scroll the share sheet if the option is not immediately visible." },
            { icon: Smartphone, title: "Confirm Add", detail: "VAULT will appear with its branded icon on your Home Screen." },
            { icon: Download, title: "Open VAULT from Home Screen", detail: "Launch the new icon to use VAULT in standalone mode." },
          ].map(({ icon: Icon, title, detail }, index) => (
            <li key={title} className="flex items-start gap-3 rounded-xl border-[1.5px] border-ink/15 bg-cream px-3.5 py-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-[1.5px] border-ink bg-lavender text-lavender-ink shadow-[1.5px_1.5px_0_0_#16151c]">
                <Icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-bold text-ink">{index + 1}. {title}</p>
                <p className="mt-0.5 text-[11px] font-medium leading-relaxed text-ink-soft">{detail}</p>
              </div>
            </li>
          ))}
        </ol>
        <Button type="button" variant="glass" className="mt-4 w-full" onClick={() => setIosGuideOpen(false)}>Got it</Button>
      </GlassSheetModal>

      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+5.5rem)] z-[45] flex flex-col items-center gap-2.5 px-3 sm:px-4 lg:inset-x-auto lg:bottom-6 lg:right-6 lg:items-end lg:px-0">
        <AnimatePresence mode="popLayout">
          {showUpdate ? (
            <motion.div
              key="pwa-update"
              layout
              initial={{ opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              role="status"
              aria-label="VAULT update available"
              className="pointer-events-auto w-full max-w-md rounded-[1.5rem] border-2 border-ink bg-card p-4 shadow-brutal lg:max-w-sm"
            >
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-ink bg-lavender text-lavender-ink shadow-[1.5px_1.5px_0_0_#16151c]">
                  <RefreshCw
                    className={`h-4 w-4 ${isApplyingUpdate ? "animate-spin" : ""}`}
                  />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-ink">
                    New VAULT version ready
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium leading-relaxed text-ink-soft">
                    Refresh when convenient. Your encrypted records stay untouched.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={dismissUpdate}
                  aria-label="Dismiss update notification"
                  className="-mr-1 -mt-1 rounded-lg p-1 text-ink-muted transition-colors hover:text-ink cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <Button
                type="button"
                size="sm"
                className="mt-3 w-full"
                onClick={applyUpdate}
                disabled={isApplyingUpdate}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isApplyingUpdate ? "animate-spin" : ""}`} />
                {isApplyingUpdate ? "Applying update..." : "Refresh & update"}
              </Button>
            </motion.div>
          ) : null}

          {showInstall ? (
            <motion.div
              key="pwa-install"
              layout
              initial={{ opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              role="region"
              aria-label="Install VAULT"
              className="pointer-events-auto w-full max-w-md rounded-[1.5rem] border-2 border-ink bg-card p-4 shadow-brutal lg:max-w-sm"
            >
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-ink bg-mint text-mint-ink shadow-[1.5px_1.5px_0_0_#16151c]">
                  <Download className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-ink">Install VAULT</p>
                  <p className="mt-0.5 text-[11px] font-medium leading-relaxed text-ink-soft">
                    Launch faster and keep your encrypted vault available offline.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={dismissInstallBanner}
                  aria-label="Dismiss install prompt"
                  className="-mr-1 -mt-1 rounded-lg p-1 text-ink-muted transition-colors hover:text-ink cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  className="flex-1"
                  onClick={() => void promptInstall()}
                >
                  <Download className="h-3.5 w-3.5" />
                  Install app
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="shrink-0"
                  onClick={dismissInstallBanner}
                >
                  Not now
                </Button>
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-[10px] font-medium text-ink-muted">
                <ShieldCheck className="h-3 w-3 text-mint-ink" />
                Installation never changes your local encryption.
              </p>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </>
  );
}
