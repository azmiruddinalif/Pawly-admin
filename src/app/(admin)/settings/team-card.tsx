"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import { AlertCircle, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import {
  DataTable,
  type DataTableColumn,
  type DataTableFilter,
} from "@/components/data-table/data-table";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import {
  customPermissionsOf,
  effectivePermissions,
  primaryStaffRole,
  ROLE_LABELS,
  ROLE_PERMISSIONS,
  samePermissions,
  STAFF_ROLES,
} from "@/config/permissions";
import type { AdminUser } from "@/lib/api/team";
import { usePermissions } from "@/lib/auth/use-permissions";
import { formatLastActive, personName } from "@/lib/format";
import { ManageMemberDialog } from "./manage-member-dialog";

type Row = {
  id: string;
  name: string;
  email: string;
  isYou: boolean;
  role: string;
  /** A Super admin ticked different permissions from the role's defaults. */
  customPermissions: boolean;
  twoFactor: string;
  backupCodesLeft: number;
  lastActive: string;
  lastSeenAt: string;
  status: "Active" | "Deactivated";
};

const roleOrder = (label: string) =>
  STAFF_ROLES.findIndex((r) => ROLE_LABELS[r] === label);

function toRow(user: AdminUser, myId: string | undefined): Row {
  const role = primaryStaffRole(user.roles);
  return {
    id: user.id,
    name: personName(user),
    email: user.email ?? user.username,
    isYou: user.id === myId,
    role: role ? ROLE_LABELS[role] : "—",
    customPermissions:
      !!role &&
      role !== "SUPER_ADMIN" &&
      customPermissionsOf(user) !== null &&
      !samePermissions(
        effectivePermissions(user.roles, customPermissionsOf(user)),
        ROLE_PERMISSIONS[role],
      ),
    // An API from before KAN-173 has no 2FA fields.
    twoFactor:
      user.twoFactorEnabled === undefined
        ? "Not available"
        : user.twoFactorEnabled
          ? "On"
          : "Email",
    backupCodesLeft: user.twoFactorBackupCodesLeft ?? 0,
    lastActive: user.id === myId ? "Now" : formatLastActive(user.lastSeenAt),
    lastSeenAt: user.lastSeenAt ?? "",
    status: user.isSuspended ? "Deactivated" : "Active",
  };
}

export function TeamCard({ team }: { team: UseQueryResult<AdminUser[]> }) {
  const { userId } = usePermissions();
  const [managing, setManaging] = useState<string | null>(null);
  const rows = useMemo(
    () =>
      (team.data ?? [])
        .map((u) => toRow(u, userId))
        .sort(
          (a, b) =>
            Number(b.isYou) - Number(a.isYou) ||
            roleOrder(a.role) - roleOrder(b.role),
        ),
    [team.data, userId],
  );
  const active = rows.filter((r) => r.status === "Active").length;

  const columns = useMemo<DataTableColumn<Row>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Member",
        cell: ({ row }) => (
          <span className="flex items-center gap-3">
            <Avatar name={row.original.name} size={32} />
            <span className="min-w-0 leading-tight">
              <span className="flex items-center gap-1.5 font-semibold whitespace-nowrap">
                {row.original.name}
                {row.original.isYou && <Badge tone="care">You</Badge>}
              </span>
              <span className="block font-mono text-[12px] text-pw-text-secondary">
                {row.original.email}
              </span>
            </span>
          </span>
        ),
      },
      { accessorKey: "email", header: "Email" },
      {
        accessorKey: "role",
        header: "Role",
        filterFn: "equalsString",
        sortFn: (a, b) =>
          roleOrder(a.original.role) - roleOrder(b.original.role),
        cell: ({ row, getValue }) => (
          <span className="flex flex-wrap items-center gap-1.5">
            <Badge tone={getValue() === "Super admin" ? "ai" : "neutral"}>
              {getValue()}
            </Badge>
            {row.original.customPermissions && (
              <Badge tone="care">Custom permissions</Badge>
            )}
          </span>
        ),
      },
      {
        accessorKey: "twoFactor",
        header: "Two-step verification",
        enableSorting: false,
        cell: ({ row }) =>
          row.original.twoFactor === "On" ? (
            <span className="leading-tight">
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <ShieldCheck
                  className="size-4 text-pw-accent-success"
                  aria-hidden
                />{" "}
                On · authenticator
              </span>
              <span
                className={
                  row.original.backupCodesLeft <= 2
                    ? "block text-[12.5px] font-semibold text-pw-text-danger"
                    : "block text-[12.5px] text-pw-text-secondary"
                }
              >
                {row.original.backupCodesLeft} backup{" "}
                {row.original.backupCodesLeft === 1 ? "code" : "codes"} left
              </span>
            </span>
          ) : row.original.twoFactor === "Not available" ? (
            <span className="whitespace-nowrap text-pw-text-secondary">
              Not available yet
            </span>
          ) : (
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <ShieldCheck
                className="size-4 text-pw-accent-success"
                aria-hidden
              />{" "}
              On · code by email
            </span>
          ),
      },
      {
        accessorKey: "lastActive",
        header: "Last active",
        sortFn: (a, b) =>
          a.original.lastSeenAt.localeCompare(b.original.lastSeenAt),
        cell: ({ getValue }) => (
          <span className="whitespace-nowrap">{getValue()}</span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        filterFn: "equalsString",
        cell: ({ getValue }) => (
          <Badge tone={getValue() === "Active" ? "success" : "danger"}>
            <span className="size-1.5 rounded-full bg-current" aria-hidden />
            {getValue()}
          </Badge>
        ),
      },
      {
        id: "manage",
        header: "",
        enableSorting: false,
        cell: ({ row }) =>
          row.original.isYou ? null : (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setManaging(row.original.id)}
              aria-label={`Manage ${row.original.name}`}
            >
              Manage
            </Button>
          ),
      },
    ],
    [],
  );

  const filters: DataTableFilter[] = [
    {
      columnId: "role",
      label: "Roles",
      options: STAFF_ROLES.map((r) => ({
        value: ROLE_LABELS[r],
        label: ROLE_LABELS[r],
      })),
    },
    {
      columnId: "status",
      label: "Statuses",
      options: [
        { value: "Active", label: "Active" },
        { value: "Deactivated", label: "Deactivated" },
      ],
    },
  ];

  return (
    <Card>
      <CardHeader
        title="Team"
        meta={
          team.data
            ? `${active} active ${active === 1 ? "member" : "members"}`
            : undefined
        }
      />
      <div className="p-5">
        {team.error ? (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-3 rounded-pw-md bg-pw-danger-soft px-4 py-3 text-[14px] text-pw-text-danger"
          >
            <AlertCircle className="size-4 shrink-0" aria-hidden />
            <span className="flex-1">
              Couldn&rsquo;t load the team: {team.error.message}
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => team.refetch()}
              loading={team.isRefetching}
            >
              Retry
            </Button>
          </div>
        ) : (
          <DataTable
            data={rows}
            columns={columns}
            filters={filters}
            isLoading={team.isPending}
            searchPlaceholder="Name or email"
            exportFileName="pawly-admin-team"
            emptyMessage="Nobody matches these filters."
            getRowId={(r) => r.id}
            hiddenColumns={["email"]}
          />
        )}
      </div>
      <ManageMemberDialog
        member={team.data?.find((u) => u.id === managing) ?? null}
        onClose={() => setManaging(null)}
      />
    </Card>
  );
}
