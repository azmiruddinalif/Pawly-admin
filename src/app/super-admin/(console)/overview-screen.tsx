"use client";

import { useQuery } from "@tanstack/react-query";
import { AlertCircle, AlertTriangle, ChevronRight, Info, List, Settings, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { toHealth } from "@/components/dashboard/live-dashboard";
import { SystemHealth } from "@/components/dashboard/system-health";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { primaryStaffRole, ROLE_LABELS, STAFF_ROLES, type StaffRole } from "@/config/permissions";
import { USE_SAMPLE_DATA } from "@/lib/api/config";
import { fetchAuditLogs, readinessQuery, type AuditLog } from "@/lib/api/queries";
import { teamQuery, type AdminUser } from "@/lib/api/team";
import { AUDIT_CATEGORIES, actionLabel, objectLabel, periodStart } from "@/lib/audit";
import { formatDateTime, logActor, personName } from "@/lib/format";
import { systemHealth } from "@/lib/sample-data";

const DAY = 86_400_000;
const STALE_DAYS = 30;

const isSettings = AUDIT_CATEGORIES.find((c) => c.id === "settings")!.match;
const isMoney = AUDIT_CATEGORIES.find((c) => c.id === "money")!.match;
const isView = AUDIT_CATEGORIES.find((c) => c.id === "views")!.match;
/** Actions a Super admin should see at a glance: access, money and lockouts. */
const isSensitive = (a: string) =>
  !isView(a) &&
  (isSettings(a) || isMoney(a) || a === "user.suspend" || a === "user.unsuspend" || a === "auth.2fa.locked");

type Tone = "danger" | "care" | "info";
type Finding = { id: string; tone: Tone; title: string; detail: string; people?: string[] };

/** What on the team needs a Super admin's attention, most serious first. */
function findingsFor(team: AdminUser[], now: number, lockouts: number): Finding[] {
  const active = team.filter((u) => !u.isSuspended);
  const supers = active.filter((u) => u.roles.includes("SUPER_ADMIN"));
  const known2fa = active.some((u) => u.twoFactorEnabled !== undefined);
  const out: Finding[] = [];

  if (supers.length === 0) {
    out.push({
      id: "no-super",
      tone: "danger",
      title: "No active Super admin",
      detail:
        "Nobody can change roles or reset two-step verification. Reactivate one or grant the role in the database.",
    });
  } else if (supers.length === 1) {
    out.push({
      id: "one-super",
      tone: "care",
      title: "Only one Super admin",
      detail: "If they lose their phone and backup codes, nobody can reset their two-step verification. Add a second.",
      people: supers.map(personName),
    });
  } else if (supers.length > 3) {
    out.push({
      id: "many-supers",
      tone: "care",
      title: `${supers.length} Super admins`,
      detail: "Super admins can change anyone's access. Keep this group small.",
      people: supers.map(personName),
    });
  }

  if (known2fa) {
    const off = active.filter((u) => !u.twoFactorEnabled);
    if (off.length)
      out.push({
        id: "no-2fa",
        tone: "danger",
        title: `${off.length} without two-step verification`,
        detail: "They set it up at their next sign-in and can't open any page until they do.",
        people: off.map(personName),
      });
    const low = active.filter((u) => u.twoFactorEnabled && (u.twoFactorBackupCodesLeft ?? 0) <= 2);
    if (low.length)
      out.push({
        id: "low-codes",
        tone: "care",
        title: `${low.length} running out of backup codes`,
        detail: "Two or fewer left. They can make new ones under Sign-in and security.",
        people: low.map(personName),
      });
  }

  if (lockouts)
    out.push({
      id: "lockouts",
      tone: "care",
      title: `${lockouts} lockout${lockouts === 1 ? "" : "s"} in the last 7 days`,
      detail: "Someone entered five wrong codes in a row. Check the audit log if it wasn't expected.",
    });

  const never = active.filter((u) => !u.lastSeenAt);
  if (never.length)
    out.push({
      id: "never",
      tone: "info",
      title: `${never.length} never signed in`,
      detail: "Remove the role if they no longer need access.",
      people: never.map(personName),
    });
  const stale = active.filter((u) => u.lastSeenAt && now - new Date(u.lastSeenAt).getTime() > STALE_DAYS * DAY);
  if (stale.length)
    out.push({
      id: "stale",
      tone: "info",
      title: `${stale.length} inactive for ${STALE_DAYS}+ days`,
      detail: "Staff who don't use the panel shouldn't keep access to it.",
      people: stale.map(personName),
    });

  return out;
}

function Stat({ label, value, note, tone }: { label: string; value: React.ReactNode; note: string; tone?: Tone }) {
  return (
    <div className="rounded-pw-lg border border-pw-border-subtle bg-pw-bg-surface px-5 py-4 shadow-pw-1">
      <p className="eyebrow">{label}</p>
      <p
        className={
          tone === "danger"
            ? "mt-2 font-display text-[30px] leading-9 font-bold text-pw-text-danger"
            : "mt-2 font-display text-[30px] leading-9 font-bold"
        }
      >
        {value}
      </p>
      <p className="mt-1 text-[13.5px] text-pw-text-secondary">{note}</p>
    </div>
  );
}

function CardLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-1 px-5 py-3.5 text-[14px] font-semibold text-pw-text-link hover:underline"
    >
      {children} <ChevronRight className="size-4" aria-hidden />
    </Link>
  );
}

function Problem({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="flex gap-2 px-5 py-4 text-[14px] text-pw-text-danger">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

function Skeleton({ rows }: { rows: number }) {
  return (
    <ul aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="border-b border-pw-border-subtle px-5 py-4 last:border-0">
          <div className="h-4 w-2/3 animate-pulse rounded bg-pw-bg-sunken" />
        </li>
      ))}
    </ul>
  );
}

const findingIcon = (tone: Tone) =>
  tone === "info" ? (
    <Info className="mt-0.5 size-[18px] shrink-0 text-pw-text-secondary" aria-hidden />
  ) : (
    <AlertTriangle
      className={
        tone === "danger"
          ? "mt-0.5 size-[18px] shrink-0 text-pw-text-danger"
          : "mt-0.5 size-[18px] shrink-0 text-pw-brand-marigold"
      }
      aria-hidden
    />
  );

/** Super admin control centre: the team's access, what needs attention, and recent sensitive actions. */
export function OverviewScreen({ checkedAt }: { checkedAt: React.ReactNode }) {
  const team = useQuery(teamQuery());
  const audit = useQuery({
    queryKey: ["admin", "super-admin", "audit-7d"],
    // The start is worked out here, not during render, so the page can be prerendered.
    queryFn: () => fetchAuditLogs({ from: periodStart("7d") }),
  });
  const readiness = useQuery(readinessQuery());

  const sensitive = useMemo(() => (audit.data ?? []).filter((l) => isSensitive(l.action)), [audit.data]);
  const lockouts = sensitive.filter((l) => l.action === "auth.2fa.locked").length;

  const summary = useMemo(() => {
    if (!team.data) return null;
    const active = team.data.filter((u) => !u.isSuspended);
    const byRole = new Map<StaffRole, number>(STAFF_ROLES.map((r) => [r, 0]));
    for (const u of active) {
      const role = primaryStaffRole(u.roles);
      if (role) byRole.set(role, byRole.get(role)! + 1);
    }
    const known2fa = active.some((u) => u.twoFactorEnabled !== undefined);
    return {
      active: active.length,
      deactivated: team.data.length - active.length,
      supers: byRole.get("SUPER_ADMIN")!,
      byRole,
      without2fa: known2fa ? active.filter((u) => !u.twoFactorEnabled).length : null,
    };
  }, [team.data]);

  // Measured from when the team was loaded, so render stays pure.
  const findings = useMemo(
    () => (team.data ? findingsFor(team.data, team.dataUpdatedAt, lockouts) : []),
    [team.data, team.dataUpdatedAt, lockouts],
  );

  const maxRole = summary ? Math.max(1, ...summary.byRole.values()) : 1;

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 font-display text-[30px] leading-9 font-bold tracking-[-0.015em]">
            Overview
            <Badge tone="ai">Super admins only</Badge>
          </h1>
          <p className="mt-1 text-[15px] text-pw-text-secondary">
            Who has access to Pawly Admin, what needs your attention, and the last 7 days of sensitive changes.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/super-admin/audit-log"
            className="inline-flex h-10 items-center gap-2 rounded-pw-sm border border-pw-brand-hairline-strong bg-pw-bg-surface px-4 text-[14px] font-semibold hover:bg-pw-bg-sunken"
          >
            <List className="size-4" aria-hidden /> Audit log
          </Link>
          <Link
            href="/super-admin/team"
            className="inline-flex h-10 items-center gap-2 rounded-pw-sm bg-pw-action-primary-bg px-4 text-[14px] font-semibold text-pw-action-primary-fg hover:bg-pw-brand-pine"
          >
            <Settings className="size-4" aria-hidden /> Manage team
          </Link>
        </div>
      </div>

      <section aria-label="Team at a glance" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat
          label="Active staff"
          value={summary?.active ?? "–"}
          note={summary ? `${summary.deactivated} deactivated` : "Loading"}
        />
        <Stat
          label="Super admins"
          value={summary?.supers ?? "–"}
          note="Can change anyone's access"
          tone={summary && summary.supers === 0 ? "danger" : undefined}
        />
        <Stat
          label="Without 2FA"
          value={summary ? (summary.without2fa ?? "n/a") : "–"}
          note={summary?.without2fa === null ? "Not available on this API yet" : "Active staff only"}
          tone={summary?.without2fa ? "danger" : undefined}
        />
        <Stat
          label="Sensitive actions"
          value={audit.data ? sensitive.length : "–"}
          note="Roles, money and lockouts · 7 days"
        />
      </section>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Card className="flex flex-col">
          <CardHeader
            title="Needs your attention"
            meta={team.data && (findings.length ? `${findings.length} to review` : "All clear")}
          />
          {team.isPending ? (
            <Skeleton rows={3} />
          ) : team.error ? (
            <Problem>Couldn&rsquo;t load the team: {team.error.message}</Problem>
          ) : findings.length === 0 ? (
            <p className="flex flex-1 items-center gap-3 px-5 py-6 text-[15px]">
              <ShieldCheck className="size-5 text-pw-accent-success" aria-hidden />
              Nothing to review. Everyone active is set up and signing in.
            </p>
          ) : (
            <ul className="flex-1">
              {findings.map((f) => (
                <li key={f.id} className="flex gap-3 border-b border-pw-border-subtle px-5 py-3.5 last:border-0">
                  {findingIcon(f.tone)}
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold">{f.title}</p>
                    <p className="mt-0.5 text-[13.5px] text-pw-text-secondary">{f.detail}</p>
                    {f.people && (
                      <p className="mt-1.5 flex flex-wrap gap-1.5">
                        {f.people.map((name) => (
                          <Badge key={name}>{name}</Badge>
                        ))}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <CardLink href="/super-admin/team">Open the team</CardLink>
        </Card>

        <Card className="flex flex-col">
          <CardHeader title="Team by role" meta={summary && `${summary.active} active`} />
          {team.isPending ? (
            <Skeleton rows={5} />
          ) : team.error ? (
            <Problem>Couldn&rsquo;t load the team.</Problem>
          ) : (
            <ul className="flex-1 px-5 py-3">
              {STAFF_ROLES.map((role) => {
                const count = summary?.byRole.get(role) ?? 0;
                return (
                  <li key={role} className="flex items-center gap-3 py-2">
                    <span className="w-28 shrink-0 text-[14.5px] font-semibold">{ROLE_LABELS[role]}</span>
                    <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-pw-bg-sunken">
                      <span
                        className={
                          role === "SUPER_ADMIN"
                            ? "block h-full rounded-full bg-pw-accent-ai"
                            : "block h-full rounded-full bg-pw-action-primary-bg"
                        }
                        style={{ width: `${(count / maxRole) * 100}%` }}
                      />
                    </span>
                    <span className="w-6 text-right font-mono text-[14px]">{count}</span>
                  </li>
                );
              })}
            </ul>
          )}
          <CardLink href="/super-admin/permissions">Roles and permissions</CardLink>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Card className="flex flex-col">
          <CardHeader title="Sensitive actions" meta="Last 7 days" />
          {audit.isPending ? (
            <Skeleton rows={5} />
          ) : audit.error ? (
            <Problem>Couldn&rsquo;t load the audit log: {audit.error.message}</Problem>
          ) : sensitive.length === 0 ? (
            <p className="flex-1 px-5 py-6 text-[15px] text-pw-text-secondary">
              No role, money or lockout changes in the last 7 days.
            </p>
          ) : (
            <ul className="flex-1">
              {sensitive.slice(0, 8).map((log: AuditLog) => {
                const actor = logActor(log);
                return (
                  <li
                    key={log.id}
                    className="flex items-center gap-3 border-b border-pw-border-subtle px-5 py-3 last:border-0"
                  >
                    <Avatar name={actor} size={28} />
                    <p className="min-w-0 flex-1 truncate text-[14.5px]">
                      <span className="font-semibold">{actor}</span>{" "}
                      <span className="text-pw-text-secondary">
                        {actionLabel(log.action)} {objectLabel(log) !== "—" && objectLabel(log)}
                      </span>
                    </p>
                    <span className="hidden font-mono text-[12.5px] text-pw-text-secondary md:inline">
                      {log.action}
                    </span>
                    <span className="text-right font-mono text-[12.5px] whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          <CardLink href="/super-admin/audit-log">Open the audit log</CardLink>
        </Card>

        {USE_SAMPLE_DATA ? (
          <SystemHealth checks={systemHealth} checkedAt={checkedAt} />
        ) : readiness.isPending ? (
          <div className="h-[320px] animate-pulse rounded-pw-lg border border-pw-border-subtle bg-pw-bg-surface" />
        ) : (
          <SystemHealth checks={toHealth(readiness.data, readiness.isError)} checkedAt={checkedAt} />
        )}
      </div>
    </div>
  );
}
