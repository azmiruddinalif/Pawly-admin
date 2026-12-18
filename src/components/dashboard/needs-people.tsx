import {
  Building2,
  ChevronRight,
  Clock,
  Lock,
  LifeBuoy,
  Package,
  ShoppingBag,
  Stethoscope,
  Tag,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import type { Queue } from "@/lib/sample-data";

const icons = {
  vet: {
    Icon: Stethoscope,
    tone: "bg-pw-accent-care-soft text-pw-brand-pine-ink",
  },
  clinic: {
    Icon: Building2,
    tone: "bg-pw-accent-care-soft text-pw-brand-pine-ink",
  },
  seller: {
    Icon: ShoppingBag,
    tone: "bg-pw-accent-care-soft text-pw-brand-pine-ink",
  },
  support: { Icon: LifeBuoy, tone: "bg-pw-danger-soft text-pw-text-danger" },
  listing: { Icon: Tag, tone: "bg-pw-brand-sage text-pw-text-primary" },
  order: { Icon: Package, tone: "bg-pw-brand-sage text-pw-text-primary" },
  payout: { Icon: Wallet, tone: "bg-pw-brand-sage text-pw-text-primary" },
} as const;

export function NeedsPeople({ queues, meta }: { queues: Queue[]; meta?: string }) {
  const total = queues.reduce((n, q) => n + q.count, 0);
  return (
    <Card>
      <CardHeader title="Needs people" meta={meta ?? `${queues.length} queues · ${total} items · oldest first`} />
      <ul>
        {queues.map((q) => {
          const { Icon, tone } = icons[q.icon];
          return (
            <li key={q.title} className="border-b border-pw-border-subtle last:border-0">
              <Link href={q.href} className="flex items-center gap-4 px-5 py-3.5 hover:bg-admin-canvas">
                <span className={cn("inline-flex size-10 shrink-0 items-center justify-center rounded-pw-sm", tone)}>
                  <Icon className="size-[18px]" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-[15px] font-semibold">{q.title}</span>
                    {q.tag && (
                      <Badge tone={q.tagTone}>
                        {q.tagIcon === "clock" && <Clock className="size-3" aria-hidden />}
                        {q.tagIcon === "lock" && <Lock className="size-3" aria-hidden />}
                        {q.tag}
                      </Badge>
                    )}
                  </span>
                  <span className="mt-0.5 block truncate text-[13.5px] text-pw-text-secondary">{q.detail}</span>
                </span>
                <span className="text-right">
                  <span className="block font-display text-[22px] leading-6 font-bold">{q.count}</span>
                  <span className="block text-[12px] text-pw-text-secondary">{q.unit}</span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-pw-text-secondary" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
