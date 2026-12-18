"use client";

import { useQuery } from "@tanstack/react-query";
import { AlertCircle, ChevronRight, ShieldAlert, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { SessionsCard } from "@/components/team/sessions-card";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { primaryStaffRole, ROLE_LABELS, STAFF_ROLES } from "@/config/permissions";
import { fetchAuditLogs } from "@/lib/api/queries";
import { teamQuery } from "@/lib/api/team";
import { actionLabel, periodStart } from "@/lib/audit";
import { formatDateTime, formatLastActive, logActor, personName } from "@/lib/format";

/** Sign-ins, lockouts, 2FA resets and forced sign-outs. */
const isSecurityEvent = (a: string) => a.startsWith("auth.") || /^user\.(2fa|sessions)\./.test(a);

function Problem({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="flex gap-2 px-5 py-4 text-[14px] text-pw-text-danger">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

/** Sign-in rules, each person's two-step verification, and recent security events. */
export function SecurityScreen() {
  const team = useQuery(teamQuery());
  const events = useQuery({
    queryKey: ["admin", "super-admin", "security-7d"],
    // The start is worked out here, not during render, so the page can be prerendered.
    queryFn: () => fetchAuditLogs({ from: periodStart("7d") }),
    select: (logs) => logs.filter((l) => isSecurityEvent(l.action)),
  });

  const people = useMemo(() => {
    const active = (team.data ?? []).filter((u) => !u.isSuspended);
    const order = (roles: string[]) => STAFF_ROLES.indexOf(primaryStaffRole(roles) ?? "CONTENT");
    return active.sort((a, b) => order(a.roles) - order(b.roles));
  }, [team.data]);
  const known2fa = people.some((u) => u.twoFactorEnabled !== undefined);

  return (
    <div className="flex w-full flex-col gap-6">
      <div>
        <h1 className="font-display text-[30px] leading-9 font-bold tracking-[-0.015em]">Sign-in and security</h1>
        <p className="mt-1 text-[15px] text-pw-text-secondary">
          How staff sign in, who has two-step verification, and the last 7 days of sign-in events.
        </p>
      </div>

      <SessionsCard />

      <Card>
        <CardHeader
          title="Two-step verification by person"
          meta={team.data && `${people.length} active`}
          action={
            <Link
              href="/super-admin/team"
              className="flex items-center gap-1 text-[14px] font-semibold text-pw-text-link hover:underline"
            >
              Reset on the Team page <ChevronRight className="size-4" aria-hidden />
            </Link>
          }
        />
        {team.isPending ? (
          <p className="px-5 py-6 text-[14px] text-pw-text-secondary">Loading the team…</p>
        ) : team.error ? (
          <Problem>Couldn&rsquo;t load the team: {team.error.message}</Problem>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[14px]">
              <thead>
                <tr className="border-b border-pw-border-subtle bg-pw-bg-sunken/60">
                  <th scope="col" className="px-5 py-3 font-semibold">
                    Member
                  </th>
                  <th scope="col" className="px-3 py-3 font-semibold">
                    Role
                  </th>
                  <th scope="col" className="px-3 py-3 font-semibold">
                    Two-step verification
                  </th>
                  <th scope="col" className="px-3 py-3 font-semibold">
                    Backup codes
                  </th>
                  <th scope="col" className="px-5 py-3 font-semibold">
                    Last active
                  </th>
                </tr>
              </thead>
              <tbody>
                {people.map((u) => {
                  const role = primaryStaffRole(u.roles);
                  const left = u.twoFactorBackupCodesLeft ?? 0;
                  return (
                    <tr key={u.id} className="border-b border-pw-border-subtle last:border-0">
                      <td className="px-5 py-3">
                        <span className="flex items-center gap-3">
                          <Avatar name={personName(u)} size={28} />
                          <span className="font-semibold">{personName(u)}</span>
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <Badge tone={role === "SUPER_ADMIN" ? "ai" : "neutral"}>{role ? ROLE_LABELS[role] : "—"}</Badge>
                      </td>
                      <td className="px-3 py-3">
                        {!known2fa ? (
                          <span className="text-pw-text-secondary">Not available yet</span>
                        ) : u.twoFactorEnabled ? (
                          <span className="flex items-center gap-1.5">
                            <ShieldCheck className="size-4 text-pw-accent-success" aria-hidden /> On
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5 text-pw-text-danger">
                            <ShieldAlert className="size-4" aria-hidden /> Not set up
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 font-mono">
                        {known2fa && u.twoFactorEnabled ? (
                          <span className={left <= 2 ? "font-semibold text-pw-text-danger" : undefined}>
                            {left} left
                          </span>
                        ) : (
                          <span className="text-pw-text-secondary">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">{formatLastActive(u.lastSeenAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card>
        <CardHeader
          title="Sign-in events"
          meta="Last 7 days"
          action={
            <Link
              href="/super-admin/audit-log"
              className="flex items-center gap-1 text-[14px] font-semibold text-pw-text-link hover:underline"
            >
              Audit log <ChevronRight className="size-4" aria-hidden />
            </Link>
          }
        />
        {events.isPending ? (
          <p className="px-5 py-6 text-[14px] text-pw-text-secondary">Loading events…</p>
        ) : events.error ? (
          <Problem>Couldn&rsquo;t load the audit log: {events.error.message}</Problem>
        ) : events.data.length === 0 ? (
          <p className="px-5 py-6 text-[15px] text-pw-text-secondary">No sign-in events in the last 7 days.</p>
        ) : (
          <ul>
            {events.data.slice(0, 12).map((log) => {
              const actor = logActor(log);
              const bad = log.action === "auth.2fa.locked" || log.action === "auth.2fa.failed";
              return (
                <li
                  key={log.id}
                  className="flex items-center gap-3 border-b border-pw-border-subtle px-5 py-3 last:border-0"
                >
                  <Avatar name={actor} size={28} />
                  <p className="min-w-0 flex-1 truncate text-[14.5px]">
                    <span className="font-semibold">{actor}</span>{" "}
                    <span className={bad ? "text-pw-text-danger" : "text-pw-text-secondary"}>
                      {actionLabel(log.action)}
                    </span>
                  </p>
                  <span className="hidden font-mono text-[12.5px] text-pw-text-secondary md:inline">{log.action}</span>
                  <span className="font-mono text-[12.5px] whitespace-nowrap">{formatDateTime(log.createdAt)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
