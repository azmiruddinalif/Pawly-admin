"use client";

import { useQuery } from "@tanstack/react-query";
import { AlertCircle, Compass } from "lucide-react";
import { usePermissions } from "@/lib/auth/use-permissions";
import { overviewQuery, readinessQuery, auditLogsQuery, type Overview, type Readiness } from "@/lib/api/queries";
import type { HealthCheck, Kpi, Queue } from "@/lib/sample-data";
import { KpiCard } from "./kpi-card";
import { NeedsPeople } from "./needs-people";
import { RecentActivity } from "./recent-activity";
import { SystemHealth } from "./system-health";

const count = (n: number) => n.toLocaleString("en-US");
const taka = (minor: number) => `৳${(minor / 100).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

function toKpis(o: Overview): Kpi[] {
  return [
    {
      label: "Accounts",
      value: count(o.users.total),
      delta: `${count(o.users.newToday)} new today`,
      trend: "up",
      note: `${count(o.users.activeToday)} active today`,
    },
    {
      label: "Pets",
      value: count(o.pets),
      note: "Pet profiles across all households",
    },
    {
      label: "Paid plans",
      value: count(o.subscriptions.active),
      delta: `${count(o.subscriptions.trialing)} on trial`,
      note: `${count(o.subscriptions.pastDue)} past due`,
    },
    {
      label: "Bookings today",
      value: count(o.bookings.today),
      note: `${count(o.bookings.upcoming)} upcoming`,
    },
    {
      label: "Orders today",
      value: count(o.orders.today),
      note: `${count(o.orders.awaitingAction)} waiting for action`,
    },
    {
      label: "Revenue today",
      value: taka(o.revenueTodayMinor),
      note: "Payments captured since midnight",
    },
  ];
}

function toQueues(o: Overview): Queue[] {
  const queue = (q: Omit<Queue, "tag" | "tagTone">): Queue => ({
    tag: "",
    tagTone: "neutral",
    ...q,
  });
  return [
    queue({
      title: "Vet verification",
      detail: "Applications waiting for a BVC and document check",
      count: o.vets.pending,
      unit: "waiting",
      icon: "vet",
      href: "/vets",
    }),
    queue({
      title: "Clinic approval",
      detail: "Clinics waiting for review",
      count: o.clinics.pending,
      unit: "waiting",
      icon: "clinic",
      href: "/clinics",
    }),
    queue({
      title: "Seller approval",
      detail: "Shops waiting for licence and document checks",
      count: o.sellers.pending,
      unit: "waiting",
      icon: "seller",
      href: "/sellers",
    }),
    queue({
      title: "Support tickets",
      detail: "Open tickets across all channels",
      count: o.openTickets,
      unit: "open",
      icon: "support",
      href: "/support",
    }),
    queue({
      title: "Orders needing action",
      detail: "Orders waiting for a seller or an admin",
      count: o.orders.awaitingAction,
      unit: "waiting",
      icon: "order",
      href: "/orders",
    }),
    queue({
      title: "Flagged reviews",
      detail: "Reviews reported by users, most reported first",
      count: o.flaggedReviews,
      unit: "flagged",
      icon: "listing",
      href: "/catalogue",
    }),
  ];
}

function dependency(name: string, report: Readiness | null, key: string): HealthCheck {
  const entry = (report?.details as Record<string, { status?: string; message?: string }> | undefined)?.[key];
  const up = entry?.status === "up";
  return {
    name,
    status: up ? "working" : "down",
    statusLabel: up ? "Working" : entry ? "Down" : "Unknown",
    detail: up ? "Reachable from the API" : (entry?.message ?? "No report from the API"),
  };
}

export function toHealth(result: { ok: boolean; data: Readiness | null } | undefined, failed: boolean): HealthCheck[] {
  if (failed || !result) {
    return [
      {
        name: "Pawly API",
        status: "down",
        statusLabel: "Unreachable",
        detail: "The readiness check did not answer.",
      },
    ];
  }
  return [
    {
      name: "Pawly API",
      status: result.ok ? "working" : "delayed",
      statusLabel: result.ok ? "Working" : "Degraded",
      detail: result.ok ? "All dependencies are reachable" : "One or more dependencies are unavailable",
    },
    dependency("Database", result.data, "database"),
    dependency("Cache and queues (Redis)", result.data, "redis"),
  ];
}

function Problem({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="flex gap-2 rounded-pw-md bg-pw-danger-soft px-4 py-3 text-[14px] text-pw-text-danger">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

function SkeletonCard({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-pw-lg border border-pw-border-subtle bg-pw-bg-surface ${className}`} />;
}

/** Dashboard body backed by the Pawly API. */
export function LiveDashboard({ checkedAt }: { checkedAt: React.ReactNode }) {
  const { can } = usePermissions();
  const showNumbers = can("analytics:read");
  const showActivity = can("audit:read");
  const overview = useQuery({ ...overviewQuery(), enabled: showNumbers });
  const readiness = useQuery(readinessQuery());
  const activity = useQuery({ ...auditLogsQuery({ limit: 5 }), enabled: showActivity });

  if (!showNumbers) {
    return (
      <>
        <section className="flex gap-3 rounded-pw-lg border border-pw-border-subtle bg-pw-bg-surface px-5 py-4 shadow-pw-1">
          <Compass className="mt-0.5 size-5 shrink-0 text-pw-text-secondary" aria-hidden />
          <div>
            <h2 className="font-semibold">Your work is in the menu</h2>
            <p className="mt-1 text-[14.5px] text-pw-text-secondary">
              The menu shows the sections your role can use. Today&rsquo;s numbers are shown to roles with access to
              reports.
            </p>
          </div>
        </section>
        {readiness.isPending ? (
          <SkeletonCard className="h-[320px]" />
        ) : (
          <SystemHealth checks={toHealth(readiness.data, readiness.isError)} checkedAt={checkedAt} />
        )}
      </>
    );
  }

  return (
    <>
      <section aria-labelledby="kpi-heading" className="flex flex-col gap-3">
        <h2 id="kpi-heading" className="eyebrow">
          Today so far
        </h2>
        {overview.error ? (
          <Problem>Couldn&rsquo;t load today&rsquo;s numbers: {overview.error.message}</Problem>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
            {overview.data
              ? toKpis(overview.data).map((kpi) => <KpiCard key={kpi.label} kpi={kpi} />)
              : Array.from({ length: 6 }, (_, i) => <SkeletonCard key={i} className="h-[150px]" />)}
          </div>
        )}
      </section>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        {overview.data ? (
          <NeedsPeople
            queues={toQueues(overview.data).filter((q) => q.count > 0)}
            meta={`${toQueues(overview.data).reduce((n, q) => n + q.count, 0)} items waiting`}
          />
        ) : overview.error ? (
          <Problem>Couldn&rsquo;t load the queues.</Problem>
        ) : (
          <SkeletonCard className="h-[320px]" />
        )}
        {readiness.isPending ? (
          <SkeletonCard className="h-[320px]" />
        ) : (
          <SystemHealth checks={toHealth(readiness.data, readiness.isError)} checkedAt={checkedAt} />
        )}
      </div>

      {!showActivity ? null : activity.error ? (
        <Problem>Couldn&rsquo;t load recent activity: {activity.error.message}</Problem>
      ) : activity.data ? (
        <RecentActivity logs={activity.data} />
      ) : (
        <SkeletonCard className="h-[260px]" />
      )}
    </>
  );
}
