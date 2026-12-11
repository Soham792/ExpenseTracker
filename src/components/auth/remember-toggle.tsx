"use client";

import { Check } from "lucide-react";

interface RememberToggleProps {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function RememberToggle({
  id,
  checked,
  onChange,
}: RememberToggleProps) {
  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer select-none items-start gap-2.5"
    >
      <span
        className={`relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 border-ink transition-all ${
          checked
            ? "translate-x-[2px] translate-y-[2px] bg-lavender shadow-none"
            : "bg-card shadow-brutal-sm"
        }`}
      >
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className="absolute inset-0 h-full w-full cursor-pointer appearance-none rounded-[4px] outline-none focus-visible:ring-2 focus-visible:ring-ink/40 focus-visible:ring-offset-1"
        />
        <Check
          className={`pointer-events-none h-3.5 w-3.5 text-ink transition-opacity ${
            checked ? "opacity-100" : "opacity-0"
          }`}
          strokeWidth={3}
        />
      </span>
      <span className="text-xs leading-snug">
        <span className="block font-bold text-ink">Keep me signed in</span>
        <span className="block text-[11px] font-medium text-ink-soft">
          Stay unlocked on this device until you log out.
        </span>
      </span>
    </label>
  );
}
