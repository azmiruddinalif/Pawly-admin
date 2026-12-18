"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { DataTable, type DataTableColumn, type DataTableFilter } from "@/components/data-table/data-table";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { auditLogsQuery, type AuditLog } from "@/lib/api/queries";
import { formatDateTime, logActor, logSummary, roleLabel } from "@/lib/format";

type Row = {
  id: string;
  when: string;
  actor: string;
  actorId: string;
  role: string;
  summary: string;
  action: string;
  entityType: string;
  ip: string;
};

const toRow = (log: AuditLog): Row => ({
  id: log.id,
  when: log.createdAt,
  actor: logActor(log),
  actorId: log.actorUserId ?? "",
  role: log.actorRoles[0] ?? "",
  summary: logSummary(log),
  action: log.action,
  entityType: log.entityType ?? "",
  ip: log.ipAddress ?? "",
});


const columns: DataTableColumn<Row>[] = [
  {
    accessorKey: "when",
    header: "When",
    sortFn: "datetime",
    cell: ({ getValue }) => <span className="font-mono text-[13px] whitespace-nowrap">{formatDateTime(getValue())}</span>,
  },
  {
    accessorKey: "actor",
    header: "Who",
    cell: ({ row }) => (
      <span className="flex items-center gap-2.5 whitespace-nowrap">
        <Avatar name={row.original.actor} size={26} />
        <span className="font-semibold" title={row.original.actorId || undefined}>
          {row.original.actor}
        </span>
      </span>
    ),
  },
  {
    accessorKey: "role",
    header: "Role",
    filterFn: "equalsString",
    cell: ({ getValue }) => <Badge>{roleLabel(getValue())}</Badge>,
  },
  { accessorKey: "summary", header: "What", enableSorting: false },
  {
    accessorKey: "action",
    header: "Action",
    cell: ({ getValue }) => <span className="font-mono text-[12.5px] text-pw-text-secondary">{getValue()}</span>,
  },
  { accessorKey: "entityType", header: "Entity", filterFn: "equalsString" },
  {
    accessorKey: "ip",
    header: "IP",
    enableSorting: false,
    cell: ({ getValue }) => <span className="font-mono text-[12.5px]">{getValue()}</span>,
  },
];

function optionsFor(rows: Row[], key: keyof Row, label: (v: string) => string = (v) => v) {
  return [...new Set(rows.map((r) => r[key]).filter(Boolean))].sort().map((v) => ({ value: v, label: label(v) }));
}

export function AuditLogTable() {
  const { data: logs, isLoading, error } = useQuery(auditLogsQuery());
  const rows = useMemo(() => (logs ?? []).map(toRow), [logs]);
  const filters = useMemo<DataTableFilter[]>(
    () => [
      { columnId: "role", label: "Roles", options: optionsFor(rows, "role", roleLabel) },
      { columnId: "entityType", label: "Entities", options: optionsFor(rows, "entityType") },
    ],
    [rows],
  );

  if (error) {
    return (
      <p role="alert" className="rounded-pw-md bg-pw-danger-soft px-4 py-3 text-[14px] text-pw-text-danger">
        Couldn&rsquo;t load the audit log: {error.message}
      </p>
    );
  }

  return (
    <DataTable
      data={rows}
      columns={columns}
      filters={filters}
      isLoading={isLoading}
      searchPlaceholder="Search people, actions or IDs"
      exportFileName="pawly-audit-log"
      getRowId={(r) => r.id}
    />
  );
}
