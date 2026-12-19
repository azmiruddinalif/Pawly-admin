"use client";

import { useQuery } from "@tanstack/react-query";
import { AlertCircle, Link2, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { DataTable, type DataTableColumn, type DataTableFilter } from "@/components/data-table/data-table";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { primaryStaffRole, ROLE_LABELS } from "@/config/permissions";
import { USE_SAMPLE_DATA } from "@/lib/api/client";
import { fetchAuditLogs, type AuditLog } from "@/lib/api/queries";
import { teamQuery } from "@/lib/api/team";
import {
  actionLabel,
  AUDIT_CATEGORIES,
  AUDIT_PERIODS,
  objectLabel,
  periodStart,
  type AuditCategory,
  type AuditPeriod,
} from "@/lib/audit";
import { usePermissions } from "@/lib/auth/use-permissions";
import { cn } from "@/lib/cn";
import { formatTime, logActor, personName, roleLabel } from "@/lib/format";
import { AuditEntryDrawer } from "./audit-entry-drawer";

export type AuditRow = {
  id: string;
  when: string;
  person: string;
  role: string;
  action: string;
  what: string;
  object: string;
  objectType: string;
  ip: string;
  log: AuditLog;
};

const dayLabel = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", weekday: "short", day: "numeric", month: "short" }).format(
    new Date(iso),
  );

const columns: DataTableColumn<AuditRow>[] = [
  {
    accessorKey: "when",
    header: "Time",
    sortFn: "datetime",
    cell: ({ getValue }) => (
      <span className="block leading-tight whitespace-nowrap">
        <span className="block font-mono text-[13px]">{formatTime(getValue())}</span>
        <span className="block text-[12px] text-pw-text-secondary">{dayLabel(getValue())}</span>
      </span>
    ),
  },
  {
    accessorKey: "person",
    header: "Person",
    filterFn: "equalsString",
    cell: ({ row }) => (
      <span className="flex items-center gap-2.5 whitespace-nowrap">
        <Avatar name={row.original.person} size={28} />
        <span className="leading-tight">
          <span className="block font-semibold">{row.original.person}</span>
          <span className="block text-[12px] text-pw-text-secondary">{row.original.role}</span>
        </span>
      </span>
    ),
  },
  {
    accessorKey: "action",
    header: "Action",
    filterFn: "equalsString",
    enableSorting: false,
    cell: ({ row }) => (
      <span className="block leading-tight">
        <span className="block">{row.original.what}</span>
        <span className="block font-mono text-[12px] text-pw-text-secondary">{row.original.action}</span>
      </span>
    ),
  },
  {
    accessorKey: "objectType",
    header: "Object",
    filterFn: "equalsString",
    enableSorting: false,
    cell: ({ row }) => <span className="font-mono text-[12.5px] whitespace-nowrap">{row.original.object}</span>,
  },
  {
    accessorKey: "ip",
    header: "IP address",
    enableSorting: false,
    cell: ({ getValue }) =>
      getValue() ? (
        <span className="font-mono text-[12.5px]">{getValue()}</span>
      ) : (
        <span className="text-[12.5px] text-pw-text-secondary">Pawly server</span>
      ),
  },
];

const optionsFor = (rows: AuditRow[], key: "person" | "action" | "objectType") =>
  [...new Set(rows.map((r) => r[key]).filter(Boolean))].sort().map((v) => ({ value: v, label: v }));

/** The audit log: append-only, filterable by who, what and when. */
export function AuditLogScreen() {
  const { can } = usePermissions();
  const [period, setPeriod] = useState<AuditPeriod>("7d");
  const [category, setCategory] = useState<AuditCategory>("all");
  const [open, setOpen] = useState<AuditRow | null>(null);
  // The start time is worked out when fetching, not while rendering (pages are prerendered).
  const logs = useQuery({
    queryKey: ["admin", "audit-logs", { period }],
    queryFn: () => fetchAuditLogs(USE_SAMPLE_DATA ? {} : { from: periodStart(period) }),
  });
  // Names for the people in the log. The log itself stores only user ids.
  const team = useQuery({ ...teamQuery(), enabled: can("users:read") });

  const people = useMemo(() => new Map((team.data ?? []).map((u) => [u.id, u])), [team.data]);

  const rows = useMemo<AuditRow[]>(
    () =>
      (logs.data ?? []).map((log) => {
        const person = log.actorUserId ? people.get(log.actorUserId) : undefined;
        const role = primaryStaffRole(log.actorRoles);
        return {
          id: log.id,
          when: log.createdAt,
          person: person ? personName(person) : log.actorUserId ? logActor(log) : "System",
          role: role ? ROLE_LABELS[role] : log.actorUserId ? roleLabel(log.actorRoles[0] ?? "user") : "Automatic",
          action: log.action,
          what: actionLabel(log.action),
          object: objectLabel(log),
          objectType: log.entityType ?? "",
          ip: log.ipAddress ?? "",
          log,
        };
      }),
    [logs.data, people],
  );

  const counts = useMemo(
    () => Object.fromEntries(AUDIT_CATEGORIES.map((c) => [c.id, rows.filter((r) => c.match(r.action)).length])),
    [rows],
  );
  const shown = useMemo(() => {
    const match = AUDIT_CATEGORIES.find((c) => c.id === category)!.match;
    return rows.filter((r) => match(r.action));
  }, [rows, category]);

  const filters = useMemo<DataTableFilter[]>(
    () => [
      { columnId: "person", label: "People", options: optionsFor(shown, "person") },
      { columnId: "action", label: "Actions", options: optionsFor(shown, "action") },
      { columnId: "objectType", label: "Objects", options: optionsFor(shown, "objectType") },
    ],
    [shown],
  );

  const truncated = (logs.data?.length ?? 0) >= 500;

  return (
    <div className="flex w-full flex-col gap-5">
      <div>
        <h1 className="font-display text-[30px] leading-9 font-bold tracking-[-0.015em]">Audit log</h1>
        <p className="mt-1 text-[15px] text-pw-text-secondary">
          Every admin action, sign-in and view of personal data
          {logs.data && (
            <>
              {" "}
              · {logs.data.length.toLocaleString("en-US")} {truncated ? "most recent " : ""}
              {logs.data.length === 1 ? "entry" : "entries"}
              {!USE_SAMPLE_DATA && period !== "any" && ` ${AUDIT_PERIODS.find((p) => p.id === period)!.label.toLowerCase()}`}
            </>
          )}
        </p>
      </div>

      <p className="flex gap-2.5 rounded-pw-md border border-pw-border-subtle bg-pw-bg-surface px-4 py-3 text-[14px] leading-5 text-pw-text-secondary">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-pw-accent-success" aria-hidden />
        Append-only. Nobody can edit or delete an entry, not even a Super admin.
      </p>

      <div role="tablist" aria-label="Kinds of entry" className="flex flex-wrap gap-1.5">
        {AUDIT_CATEGORIES.map((c) => (
          <button
            key={c.id}
            role="tab"
            type="button"
            aria-selected={category === c.id}
            onClick={() => setCategory(c.id)}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-pw-pill border px-3.5 text-[14px] font-semibold transition-colors",
              category === c.id
                ? "border-pw-brand-pine-ink bg-pw-brand-pine-ink text-white"
                : "border-pw-border-subtle bg-pw-bg-surface hover:bg-pw-bg-sunken",
            )}
          >
            {c.label}
            <span
              className={cn(
                "text-[12.5px] font-medium",
                category === c.id ? "text-white/75" : "text-pw-text-secondary",
              )}
            >
              {logs.data ? counts[c.id]!.toLocaleString("en-US") : "…"}
            </span>
          </button>
        ))}
      </div>

      {logs.error && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-pw-md bg-pw-danger-soft px-4 py-3 text-[14px] text-pw-text-danger"
        >
          <AlertCircle className="size-4 shrink-0" aria-hidden />
          <span className="flex-1">
            Couldn&rsquo;t load {logs.data ? "new " : ""}entries: {logs.error.message}
            {logs.data && " You’re seeing the entries loaded before. Nothing is lost."}
          </span>
          <Button variant="secondary" size="sm" onClick={() => logs.refetch()} loading={logs.isRefetching}>
            Retry
          </Button>
        </div>
      )}

      <DataTable
        // A new tab starts with fresh filters, so options never point at rows that aren't there.
        key={category}
        data={shown}
        columns={columns}
        filters={filters}
        isLoading={logs.isPending && !logs.error}
        searchPlaceholder="Search people, actions, objects or IPs"
        exportFileName="pawly-audit-log"
        getRowId={(r) => r.id}
        onRowClick={setOpen}
        toolbar={
          !USE_SAMPLE_DATA && (
            <select
              aria-label="Date"
              value={period}
              onChange={(e) => {
                setPeriod(e.target.value as AuditPeriod);
              }}
              className="h-10 rounded-pw-sm border border-pw-border-subtle bg-pw-bg-surface px-3 text-[14px] focus:border-pw-border-focus focus:outline-none"
            >
              {AUDIT_PERIODS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          )
        }
        emptyState={
          <span className="flex flex-col items-center gap-1.5">
            <span className="font-semibold text-pw-text-primary">No entries match these filters</span>
            <span>
              {period === "any"
                ? "Try another person or action."
                : "Try a longer date range, or another person or action."}
            </span>
          </span>
        }
      />
      {truncated && (
        <p className="flex items-center gap-1.5 text-[13px] text-pw-text-secondary">
          <Link2 className="size-3.5" aria-hidden /> Showing the newest 500 entries. Choose a shorter date range to see
          older ones in full.
        </p>
      )}

      <AuditEntryDrawer row={open} onClose={() => setOpen(null)} />
    </div>
  );
}
