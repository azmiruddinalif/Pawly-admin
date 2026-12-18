import { AlertTriangle, Check, CheckCircle2, ChevronRight, Clock } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import type { HealthCheck } from "@/lib/sample-data";

export function SystemHealth({ checks, checkedAt }: { checks: HealthCheck[]; checkedAt: React.ReactNode }) {
  return (
    <Card className="flex flex-col">
      <CardHeader title="System health" meta={<span className="font-mono text-[12px]">Checked {checkedAt}</span>} />
      <ul className="flex-1">
        {checks.map((c) => (
          <li key={c.name} className="flex gap-3 border-b border-pw-border-subtle px-5 py-3.5">
            {c.status === "working" ? (
              <CheckCircle2 className="mt-0.5 size-[18px] shrink-0 text-pw-accent-success" aria-label="Working" />
            ) : (
              <AlertTriangle
                className={
                  c.status === "down"
                    ? "mt-0.5 size-[18px] shrink-0 text-pw-text-danger"
                    : "mt-0.5 size-[18px] shrink-0 text-pw-brand-marigold"
                }
                aria-label={c.status === "down" ? "Down" : "Delayed"}
              />
            )}
            <div className="min-w-0">
              <p className="flex items-center gap-2">
                <span className="text-[15px] font-semibold">{c.name}</span>
                <Badge tone={c.status === "working" ? "success" : c.status === "down" ? "danger" : "care"}>
                  {c.statusLabel}
                </Badge>
              </p>
              {c.providers && (
                <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[13px]">
                  {c.providers.map((p) => (
                    <span key={p.name} className="inline-flex items-center gap-1">
                      {p.ok ? (
                        <Check className="size-3.5 text-pw-accent-success" aria-hidden />
                      ) : (
                        <Clock className="size-3.5 text-pw-brand-marigold" aria-hidden />
                      )}
                      {p.name} {p.note && `${p.note} `}
                      <span className="font-mono">{p.time}</span>
                    </span>
                  ))}
                </p>
              )}
              <p className="mt-0.5 text-[13.5px] text-pw-text-secondary">{c.detail}</p>
            </div>
          </li>
        ))}
      </ul>
      <Link
        href="/payments"
        className="flex items-center gap-1 px-5 py-3.5 text-[14px] font-semibold text-pw-text-link hover:underline"
      >
        Payments and webhooks <ChevronRight className="size-4" aria-hidden />
      </Link>
    </Card>
  );
}
