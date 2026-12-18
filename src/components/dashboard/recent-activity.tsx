import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { Card, CardHeader } from "@/components/ui/card";
import type { AuditLog } from "@/lib/api/queries";
import { formatTime, logActor, logSummary } from "@/lib/format";

export function RecentActivity({ logs }: { logs: AuditLog[] }) {
  return (
    <Card>
      <CardHeader
        title="Recent admin activity"
        action={
          <Link
            href="/audit-log"
            className="rounded-pw-sm border border-pw-brand-hairline-strong px-3.5 py-2 text-[14px] font-semibold hover:bg-pw-bg-sunken"
          >
            Open audit log
          </Link>
        }
      />
      <ul>
        {logs.map((log) => {
          const actor = logActor(log);
          return (
            <li key={log.id} className="flex items-center gap-3 border-b border-pw-border-subtle px-5 py-3 last:border-0">
              <Avatar name={actor} size={28} />
              <p className="min-w-0 flex-1 truncate text-[14.5px]">
                <span className="font-semibold">{actor}</span>{" "}
                <span className="text-pw-text-secondary">{logSummary(log)}</span>
              </p>
              <span className="hidden font-mono text-[12.5px] text-pw-text-secondary md:inline">{log.action}</span>
              <span className="w-12 text-right font-mono text-[13px]">{formatTime(log.createdAt)}</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
