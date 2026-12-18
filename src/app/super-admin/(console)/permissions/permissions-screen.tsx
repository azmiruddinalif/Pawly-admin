"use client";

import { useQuery } from "@tanstack/react-query";
import { Check, Info } from "lucide-react";
import { Fragment } from "react";
import { PermissionMatrix } from "@/components/team/permission-matrix";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import {
  PERMISSIONS,
  primaryStaffRole,
  ROLE_LABELS,
  ROLE_PERMISSIONS,
  STAFF_ROLES,
  type Permission,
} from "@/config/permissions";
import { teamQuery } from "@/lib/api/team";

/** What each permission lets someone do, in plain words. */
const DESCRIPTIONS: Record<Permission, string> = {
  "users:read": "See pet parents and their accounts",
  "users:write": "Suspend people and sign them out everywhere",
  "vets:read": "See vets and their documents",
  "vets:review": "Verify or reject vets",
  "clinics:read": "See clinics",
  "clinics:review": "Approve or reject clinics",
  "sellers:read": "See sellers and their shops",
  "sellers:review": "Approve or reject sellers",
  "catalog:write": "Edit and moderate product listings",
  "orders:read": "See orders",
  "orders:write": "Change, cancel and resolve orders",
  "bookings:read": "See bookings and consults",
  "bookings:write": "Change and cancel bookings",
  "payments:read": "See payments",
  "payments:refund": "Issue refunds",
  "payouts:manage": "Run payouts to vets and sellers",
  "subscriptions:manage": "Manage plans and subscriptions",
  "promotions:manage": "Create and change promo codes",
  "content:write": "Publish content and campaigns",
  "support:handle": "Answer and close support tickets",
  "reviews:moderate": "Hide or restore reviews",
  "analytics:read": "See the dashboard numbers and reports",
  "audit:read": "Read the audit log",
  "settings:write": "Change platform settings",
};

const GROUPS: { label: string; prefixes: string[] }[] = [
  { label: "People", prefixes: ["users", "vets", "clinics", "sellers"] },
  { label: "Commerce", prefixes: ["catalog", "orders", "bookings", "reviews"] },
  { label: "Money", prefixes: ["payments", "payouts", "subscriptions", "promotions"] },
  { label: "Engage and support", prefixes: ["content", "support"] },
  { label: "Platform", prefixes: ["analytics", "audit", "settings"] },
];

const grouped = GROUPS.map((g) => ({
  ...g,
  permissions: PERMISSIONS.filter((p) => g.prefixes.includes(p.split(":")[0])),
}));

/** Read-only view of every permission each role holds, as the API enforces it. */
export function PermissionsScreen() {
  const team = useQuery(teamQuery());
  const counts = new Map<string, number>();
  for (const u of team.data ?? []) {
    const role = primaryStaffRole(u.roles);
    if (role && !u.isSuspended) counts.set(role, (counts.get(role) ?? 0) + 1);
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <div>
        <h1 className="font-display text-[30px] leading-9 font-bold tracking-[-0.015em]">Permissions</h1>
        <p className="mt-1 text-[15px] text-pw-text-secondary">
          What each role can do. To change what someone can do, change their role on the Team page.
        </p>
      </div>

      <p
        role="note"
        className="flex gap-2 rounded-pw-md border border-pw-border-subtle bg-pw-accent-ai-soft px-4 py-3 text-[14px]"
      >
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>
          Permissions are built into the Pawly API and checked on every request, so they can&rsquo;t be edited here. The
          panel hides what a role can&rsquo;t use.
        </span>
      </p>

      <PermissionMatrix team={team.data} />

      <Card>
        <CardHeader title="Every permission" meta={`${PERMISSIONS.length} permissions · ${STAFF_ROLES.length} roles`} />
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[14px]">
            <thead>
              <tr className="border-b border-pw-border-subtle bg-pw-bg-sunken/60">
                <th scope="col" className="px-5 py-3 font-semibold">
                  Permission
                </th>
                {STAFF_ROLES.map((role) => (
                  <th key={role} scope="col" className="px-3 py-3 text-center font-semibold whitespace-nowrap">
                    {ROLE_LABELS[role]}
                    <span className="block text-[12px] font-normal text-pw-text-secondary">
                      {team.data ? `${counts.get(role) ?? 0} active` : "\u00a0"}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {grouped.map((group) => (
                <Fragment key={group.label}>
                  <tr className="border-b border-pw-border-subtle">
                    <th colSpan={STAFF_ROLES.length + 1} scope="colgroup" className="eyebrow px-5 pt-4 pb-2">
                      {group.label}
                    </th>
                  </tr>
                  {group.permissions.map((p) => (
                    <tr key={p} className="border-b border-pw-border-subtle last:border-0">
                      <th scope="row" className="px-5 py-2.5 font-normal">
                        <span className="block">{DESCRIPTIONS[p]}</span>
                        <span className="font-mono text-[12px] text-pw-text-secondary">{p}</span>
                      </th>
                      {STAFF_ROLES.map((role) => (
                        <td key={role} className="px-3 py-2.5 text-center">
                          {ROLE_PERMISSIONS[role].includes(p) ? (
                            <Check className="mx-auto size-4 text-pw-accent-success" aria-label="Yes" />
                          ) : (
                            <span className="text-pw-text-secondary" aria-label="No">
                              —
                            </span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </Fragment>
              ))}
              <tr className="bg-pw-bg-sunken/60">
                <th scope="row" className="px-5 py-3 font-semibold">
                  Total
                </th>
                {STAFF_ROLES.map((role) => (
                  <td key={role} className="px-3 py-3 text-center">
                    <Badge tone={role === "SUPER_ADMIN" ? "ai" : "neutral"}>{ROLE_PERMISSIONS[role].length}</Badge>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
