"use client";

import { cn } from "@/lib/utils";

interface VaultLogoProps {
  showSubtitle?: boolean;
  compact?: boolean;
  className?: string;
}

export function VaultLogo({
  showSubtitle = false,
  compact = false,
  className,
}: VaultLogoProps) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <div
        className={cn(
          "relative flex items-center justify-center rounded-2xl border border-white/15 bg-gradient-to-br from-violet-500/25 via-slate-900/80 to-cyan-500/20 shadow-[0_6px_20px_-6px_rgba(139,92,246,0.45),inset_0_1px_0_0_rgba(255,255,255,0.2)]",
          compact ? "h-8 w-8 rounded-xl" : "h-9 w-9"
        )}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={cn(compact ? "h-4 w-4" : "h-[18px] w-[18px]")}
        >
          <path
            d="M4.5 7.5C4.5 5.843 5.843 4.5 7.5 4.5H16.5C18.157 4.5 19.5 5.843 19.5 7.5V16.5C19.5 18.157 18.157 19.5 16.5 19.5H7.5C5.843 19.5 4.5 18.157 4.5 16.5V7.5Z"
            stroke="url(#vaultStroke)"
            strokeWidth="1.75"
          />
          <path
            d="M8.5 9.5L12 15L15.5 9.5"
            stroke="white"
            strokeWidth="1.85"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="8.25" r="1" fill="#22d3ee" />
          <defs>
            <linearGradient
              id="vaultStroke"
              x1="4.5"
              y1="4.5"
              x2="19.5"
              y2="19.5"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#c4b5fd" />
              <stop offset="1" stopColor="#67e8f9" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={cn(
            "font-semibold tracking-[0.2em] text-white",
            compact ? "text-xs" : "text-sm"
          )}
        >
          VAULT
        </span>
        {showSubtitle ? (
          <span className="mt-1 text-[11px] font-normal tracking-normal text-slate-400">
            Your money. Your control.
          </span>
        ) : null}
      </div>
    </div>
  );
}
