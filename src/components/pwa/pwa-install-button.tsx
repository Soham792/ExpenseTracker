"use client";

import React, { useState } from "react";
import { Download, Share, Smartphone } from "lucide-react";
import { GlassSheetModal } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePwa } from "@/context/pwa-context";
import { toast } from "@/stores/toast-store";

const IOS_STEPS = [
  {
    title: "Open VAULT in Safari",
    detail: "On iPhone or iPad, Add to Home Screen is available in Safari.",
  },
  {
    title: "Tap the Share button",
    detail: "Use the Share icon in the Safari toolbar.",
  },
  {
    title: "Choose Add to Home Screen",
    detail: "Scroll the share sheet and tap Add to Home Screen.",
  },
  {
    title: "Tap Add",
    detail: "VAULT opens in standalone mode and stays available offline.",
  },
];

export function PwaInstallButton() {
  const { isMounted, canInstall, isIOS, isStandalone, promptInstall } = usePwa();
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  if (!isMounted) return null;

  if (isStandalone) {
    return <Badge variant="emerald">Installed</Badge>;
  }

  if (canInstall) {
    return (
      <Button
        type="button"
        size="sm"
        onClick={async () => {
          const outcome = await promptInstall();
          if (outcome === "accepted") {
            toast("VAULT installation started", {
              description: "Your encrypted vault will open in standalone mode.",
              variant: "success",
            });
          }
        }}
      >
        <Download className="h-3.5 w-3.5" />
        Install VAULT
      </Button>
    );
  }

  if (isIOS) {
    return (
      <>
        <Button
          type="button"
          variant="glass"
          size="sm"
          onClick={() => setIosGuideOpen(true)}
        >
          <Smartphone className="h-3.5 w-3.5" />
          How to install
        </Button>

        <GlassSheetModal
          open={iosGuideOpen}
          onOpenChange={setIosGuideOpen}
          title="Install VAULT on iPhone or iPad"
          description="Add VAULT to your Home Screen for a standalone, offline-ready app."
        >
          <div className="space-y-3">
            <div className="flex items-start gap-2.5 rounded-2xl border border-cyan-400/20 bg-cyan-500/[0.07] p-3 text-[11px] leading-relaxed text-cyan-100/90">
              <Share className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" />
              <span>
                On iOS, use Safari to add VAULT to your Home Screen. Other
                browsers may not offer this option.
              </span>
            </div>

            <ol className="space-y-2">
              {IOS_STEPS.map((step, index) => (
                <li
                  key={step.title}
                  className="flex items-start gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-3"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-violet-400/25 bg-violet-500/15 text-[11px] font-semibold text-violet-200">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-white">{step.title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                      {step.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <Button
              type="button"
              variant="glass"
              className="w-full"
              onClick={() => setIosGuideOpen(false)}
            >
              Got it
            </Button>
          </div>
        </GlassSheetModal>
      </>
    );
  }

  return null;
}
