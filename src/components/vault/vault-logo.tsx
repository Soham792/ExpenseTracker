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
          "relative flex items-center justify-center rounded-xl border-2 border-ink bg-lavender shadow-[2px_2px_0_0_#16151c]",
          compact ? "h-8 w-8" : "h-10 w-10"
        )}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={cn(compact ? "h-4 w-4" : "h-5 w-5")}
        >
          <path
            d="M4.5 7.5C4.5 5.843 5.843 4.5 7.5 4.5H16.5C18.157 4.5 19.5 5.843 19.5 7.5V16.5C19.5 18.157 18.157 19.5 16.5 19.5H7.5C5.843 19.5 4.5 18.157 4.5 16.5V7.5Z"
            stroke="#16151c"
            strokeWidth="1.9"
          />
          <path
            d="M8.5 9.5L12 15L15.5 9.5"
            stroke="#16151c"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="8.25" r="1.15" fill="#16151c" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={cn(
            "font-extrabold tracking-[0.18em] text-ink",
            compact ? "text-xs" : "text-sm"
          )}
        >
          VAULT
        </span>
        {showSubtitle ? (
          <span className="mt-1 text-[11px] font-medium tracking-normal text-ink-soft">
            Your money. Your control.
          </span>
        ) : null}
      </div>
    </div>
  );
}
