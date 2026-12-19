import { Lock } from "lucide-react";
import { Fragment } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import {
  MATRIX_AREAS,
  matrixLevel,
  primaryStaffRole,
  ROLE_LABELS,
  STAFF_ROLES,
  type MatrixLevel,
} from "@/config/permissions";
import type { AdminUser } from "@/lib/api/team";

function Level({ level }: { level: MatrixLevel }) {
  if (level === "full") return <Badge tone="success">Full</Badge>;
  if (level === "view")
    return (
      <Badge>
        <Lock className="size-3" aria-hidden /> View
      </Badge>
    );
  return (
    <span className="text-pw-text-secondary" aria-label="No access">
      —
    </span>
  );
}

/** What each built-in role can do, worked out from the permissions the API enforces. */
export function PermissionMatrix({ team }: { team: AdminUser[] | undefined }) {
  const counts = new Map<string, number>();
  for (const u of team ?? []) {
    const role = primaryStaffRole(u.roles);
    if (role && !u.isSuspended) counts.set(role, (counts.get(role) ?? 0) + 1);
  }
  const groups = [...new Set(MATRIX_AREAS.map((a) => a.group))];

  return (
    <Card>
      <CardHeader title="Roles and permissions" />
      <div className="flex flex-col gap-4 p-5">
        <p className="text-[14.5px] text-pw-text-secondary">
          Built-in roles, enforced by the Pawly API. Changing someone&rsquo;s role signs them out, and the new
          permissions apply when they sign back in.
        </p>
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-pw-text-secondary" aria-label="Key">
          <li className="flex items-center gap-1.5">
            <Level level="full" /> see and change
          </li>
          <li className="flex items-center gap-1.5">
            <Level level="view" /> read only, a lock in the menu
          </li>
          <li className="flex items-center gap-1.5">
            <Level level="none" /> hidden from the menu
          </li>
        </ul>

        <div className="overflow-x-auto rounded-pw-lg border border-pw-border-subtle">
          <table className="w-full border-collapse text-left text-[14px]">
            <thead className="bg-pw-bg-sunken">
              <tr>
                <th scope="col" className="eyebrow px-4 py-3 font-medium">
                  Area
                </th>
                {STAFF_ROLES.map((r) => (
                  <th key={r} scope="col" className="px-4 py-3 align-bottom font-medium whitespace-nowrap">
                    <span className="eyebrow block">{ROLE_LABELS[r]}</span>
                    {team && (
                      <span className="block text-[12px] text-pw-text-secondary">
                        {counts.get(r) ?? 0} {(counts.get(r) ?? 0) === 1 ? "member" : "members"}
                      </span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {groups.map((group) => (
                <Fragment key={group}>
                  <tr>
                    <th
                      scope="colgroup"
                      colSpan={STAFF_ROLES.length + 1}
                      className="eyebrow border-t border-pw-border-subtle px-4 pt-4 pb-1.5 text-[11px] font-medium"
                    >
                      {group}
                    </th>
                  </tr>
                  {MATRIX_AREAS.filter((a) => a.group === group).map((area) => (
                    <tr key={area.label} className="border-t border-pw-border-subtle/60">
                      <th scope="row" className="px-4 py-2.5 text-left font-normal">
                        <span className="block font-semibold">{area.label}</span>
                        {area.note && <span className="block text-[12.5px] text-pw-text-secondary">{area.note}</span>}
                      </th>
                      {STAFF_ROLES.map((r) => (
                        <td key={r} className="px-4 py-2.5">
                          <Level level={matrixLevel(area, r)} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[13px] text-pw-text-secondary">
          Pawly always keeps at least one Super admin: nobody can remove their own Super admin role. Only a Super admin
          can change roles or reset someone&rsquo;s two-step verification.
        </p>
      </div>
    </Card>
  );
}
