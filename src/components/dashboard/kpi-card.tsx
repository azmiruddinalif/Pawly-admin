import { ArrowDown, ArrowUp } from "lucide-react";
import type { Kpi } from "@/lib/sample-data";
import { cn } from "@/lib/cn";

export function KpiCard({ kpi }: { kpi: Kpi }) {
  const bars = kpi.bars ?? [];
  const max = Math.max(...bars, 1);
  return (
    <article className="flex flex-col rounded-pw-lg border border-pw-border-subtle bg-pw-bg-surface p-4 shadow-pw-1">
      <h3 className="eyebrow truncate">{kpi.label}</h3>
      <p className="mt-1.5 font-display text-[28px] leading-8 font-bold tracking-[-0.02em]">{kpi.value}</p>
      {kpi.delta && (
        <p className="mt-2">
          <span className="inline-flex items-center gap-1 rounded-pw-xs bg-pw-accent-success-soft px-2 py-0.5 text-[12.5px] font-medium text-pw-brand-pine">
            {kpi.trend === "up" && <ArrowUp className="size-3.5" aria-hidden />}
            {kpi.trend === "down" && <ArrowDown className="size-3.5" aria-hidden />}
            {kpi.delta}
          </span>
        </p>
      )}
      <p className="mt-2 text-[13px] leading-[18px] text-pw-text-secondary">{kpi.note}</p>

      {bars.length > 0 && (
        <div className="mt-auto pt-4">
          <div className="flex h-[52px] items-end gap-[3px] border-b border-pw-border-subtle" aria-hidden>
            {bars.map((b, i) => (
              <span
                key={i}
                style={{ height: `${(b / max) * 100}%` }}
                className={cn(
                  "flex-1 rounded-t-[2px]",
                  i === bars.length - 1 ? "bg-pw-brand-moss" : "bg-pw-brand-hairline-strong",
                )}
              />
            ))}
          </div>
          <div className="mt-1 flex justify-between font-mono text-[10.5px] text-pw-text-secondary">
            <span>06:00</span>
            <span>17:00</span>
          </div>
        </div>
      )}
    </article>
  );
}
