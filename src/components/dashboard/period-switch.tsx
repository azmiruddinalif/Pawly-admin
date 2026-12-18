"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

const periods = ["Today", "7 days", "Month"] as const;
export type Period = (typeof periods)[number];

export function PeriodSwitch({ onChange }: { onChange?: (p: Period) => void }) {
  const [period, setPeriod] = useState<Period>("Today");
  return (
    <div role="radiogroup" aria-label="Period" className="inline-flex rounded-pw-sm border border-pw-border-subtle bg-pw-bg-surface p-1">
      {periods.map((p) => (
        <button
          key={p}
          type="button"
          role="radio"
          aria-checked={period === p}
          onClick={() => {
            setPeriod(p);
            onChange?.(p);
          }}
          className={cn(
            "h-8 rounded-pw-xs px-4 text-[14px] font-semibold transition-colors duration-pw-fast",
            period === p ? "bg-pw-action-primary-bg text-white" : "text-pw-text-primary hover:bg-pw-bg-sunken",
          )}
        >
          {p}
        </button>
      ))}
    </div>
  );
}
