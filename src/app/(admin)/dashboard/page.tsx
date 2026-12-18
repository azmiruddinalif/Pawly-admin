import type { Metadata } from "next";
import { BarChart3 } from "lucide-react";
import Link from "next/link";
import { AdminFirstName } from "@/components/dashboard/admin-first-name";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { LiveDashboard } from "@/components/dashboard/live-dashboard";
import { NeedsPeople } from "@/components/dashboard/needs-people";
import { PeriodSwitch } from "@/components/dashboard/period-switch";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { SystemHealth } from "@/components/dashboard/system-health";
import { DhakaTime } from "@/components/dhaka-time";
import { USE_SAMPLE_DATA } from "@/lib/api/config";
import { kpis, queues, sampleAuditLogs, systemHealth } from "@/lib/sample-data";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[30px] leading-9 font-bold tracking-[-0.015em]">
            <DhakaTime kind="greeting" fallback="Hello" />, <AdminFirstName />
          </h1>
          <p className="mt-1 text-[15px] text-pw-text-secondary">
            <DhakaTime kind="date" /> · Dhaka · updated <DhakaTime kind="time" />, every 5 minutes
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* The overview API reports today only; other periods arrive with the reports API. */}
          {USE_SAMPLE_DATA && <PeriodSwitch />}
          <Link
            href="/reports"
            className="inline-flex h-10 items-center gap-2 rounded-pw-sm border border-pw-border-subtle bg-pw-bg-surface px-4 text-[14px] font-semibold hover:bg-pw-bg-sunken"
          >
            <BarChart3 className="size-4" aria-hidden /> Full reports
          </Link>
        </div>
      </div>

      {USE_SAMPLE_DATA ? (
        <>
          <section aria-labelledby="kpi-heading" className="flex flex-col gap-3">
            <h2 id="kpi-heading" className="eyebrow">
              Today so far · compared with last Saturday
            </h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
              {kpis.map((kpi) => (
                <KpiCard key={kpi.label} kpi={kpi} />
              ))}
            </div>
          </section>

          <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
            <NeedsPeople queues={queues} />
            <SystemHealth checks={systemHealth} checkedAt={<DhakaTime kind="time" />} />
          </div>

          <RecentActivity logs={sampleAuditLogs.slice(0, 5)} />
        </>
      ) : (
        <LiveDashboard checkedAt={<DhakaTime kind="time" />} />
      )}
    </div>
  );
}
