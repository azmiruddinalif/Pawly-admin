"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Check, Crown, Info, X } from "lucide-react";
import { useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ROLE_LABELS, STAFF_ROLES, type StaffRole } from "@/config/permissions";
import {
  AccessRequestsNotSupportedError,
  accessRequestKeys,
  accessRequestsQuery,
  approveAccessRequest,
  rejectAccessRequest,
  type AccessRequest,
} from "@/lib/api/access-requests";
import { teamKeys, type AdminUser } from "@/lib/api/team";
import { formatLastActive, personName } from "@/lib/format";

/** The most Super admins Pawly allows (the API enforces it too). */
export const SUPER_ADMIN_LIMIT = 3;

type Decision = { kind: "approve"; request: AccessRequest; role: StaffRole } | { kind: "reject"; request: AccessRequest };

/**
 * Only Super admins see this: who the Super admins are (at most 3) and the
 * access requests sent from the sign-in page, to approve or reject.
 */
export function SuperAdminCard({ team }: { team: AdminUser[] | undefined }) {
  const queryClient = useQueryClient();
  const requests = useQuery(accessRequestsQuery("PENDING"));
  const [roles, setRoles] = useState<Record<string, StaffRole>>({});
  const [decision, setDecision] = useState<Decision | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const superAdmins = (team ?? []).filter((u) => u.roles.includes("SUPER_ADMIN") && !u.isSuspended);
  const full = superAdmins.length >= SUPER_ADMIN_LIMIT;

  const decide = useMutation({
    mutationFn: async (d: Decision) => {
      if (d.kind === "approve") {
        await approveAccessRequest(d.request.id, d.role);
        return `${d.request.fullName} was approved as ${ROLE_LABELS[d.role]}. They get an email with how to sign in.`;
      }
      await rejectAccessRequest(d.request.id);
      return `${d.request.fullName}’s request was rejected. They get a short email saying so.`;
    },
    onSuccess: async (message) => {
      setDecision(null);
      setDone(message);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: accessRequestKeys.all }),
        queryClient.invalidateQueries({ queryKey: teamKeys.all }),
      ]);
    },
  });

  const notSupported = requests.error instanceof AccessRequestsNotSupportedError;

  return (
    <Card>
      <CardHeader
        title="Super admin"
        meta={
          <span className={full ? "font-semibold text-pw-text-primary" : undefined}>
            {superAdmins.length} of {SUPER_ADMIN_LIMIT} Super admins
          </span>
        }
      />
      <div className="flex flex-col gap-5 px-5 py-4">
        <p className="flex gap-2 text-[14px] leading-5 text-pw-text-secondary">
          <Crown className="mt-0.5 size-4 shrink-0 text-pw-brand-marigold" aria-hidden />
          A Super admin can do everything: every page, the team, roles, each person&rsquo;s permissions and the audit
          log. Pawly allows {SUPER_ADMIN_LIMIT} at most{full ? ", and that limit is reached" : ""}.
        </p>

        <ul className="flex flex-wrap gap-2">
          {superAdmins.map((u) => (
            <li key={u.id} className="flex items-center gap-2 rounded-pw-md bg-admin-field py-1.5 pr-3 pl-1.5">
              <Avatar name={personName(u)} size={26} />
              <span className="text-[13.5px] font-semibold">{personName(u)}</span>
            </li>
          ))}
          {superAdmins.length === 0 && <li className="text-[14px] text-pw-text-secondary">No Super admins found.</li>}
        </ul>

        <section id="access-requests" aria-labelledby="access-requests-title" className="flex flex-col gap-3">
          <h3 id="access-requests-title" className="flex items-center gap-2 font-semibold">
            Access requests
            {requests.data && requests.data.length > 0 && <Badge tone="care">{requests.data.length} waiting</Badge>}
          </h3>

          {done && (
            <p role="status" className="flex gap-2 rounded-pw-md bg-pw-accent-success-soft px-3.5 py-3 text-[14px]">
              <Check className="mt-0.5 size-4 shrink-0 text-pw-accent-success" aria-hidden />
              {done}
            </p>
          )}

          {requests.isPending ? (
            <p className="text-[14px] text-pw-text-secondary">Loading requests…</p>
          ) : notSupported ? (
            <p className="flex gap-2 rounded-pw-md bg-admin-field px-3.5 py-3 text-[14px] leading-5">
              <Info className="mt-0.5 size-4 shrink-0 text-pw-text-secondary" aria-hidden />
              Requests from the sign-in page&rsquo;s &ldquo;Request access&rdquo; button show here once the backend
              update is live.
            </p>
          ) : requests.error ? (
            <p role="alert" className="flex gap-2 text-[14px] text-pw-text-danger">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
              Couldn&rsquo;t load requests: {requests.error.message}
              <button type="button" className="font-semibold underline" onClick={() => requests.refetch()}>
                Try again
              </button>
            </p>
          ) : requests.data.length === 0 ? (
            <p className="text-[14px] text-pw-text-secondary">No requests waiting.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-pw-border-subtle rounded-pw-md border border-pw-border-subtle">
              {requests.data.map((r) => {
                const role = roles[r.id] ?? r.requestedRole;
                const blocked = role === "SUPER_ADMIN" && full;
                return (
                  <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
                    <div className="flex min-w-0 flex-1 gap-3">
                      <Avatar name={r.fullName} size={32} />
                      <div className="min-w-0 leading-tight">
                        <p className="flex flex-wrap items-center gap-1.5 font-semibold">
                          {r.fullName}
                          <Badge>asks for {ROLE_LABELS[r.requestedRole]}</Badge>
                          {r.accountExists === false && <Badge tone="ai">No Pawly account yet</Badge>}
                        </p>
                        <p className="font-mono text-[12.5px] text-pw-text-secondary">
                          {r.email} · {formatLastActive(r.createdAt)}
                        </p>
                        <p className="mt-1.5 text-[14px] leading-5">{r.reason}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Role for ${r.fullName}`}
                        value={role}
                        onChange={(e) => setRoles((s) => ({ ...s, [r.id]: e.target.value as StaffRole }))}
                        className="h-8 rounded-pw-sm border border-pw-border-subtle bg-pw-bg-surface px-2 text-[13px] focus:border-pw-border-focus focus:outline-none"
                      >
                        {STAFF_ROLES.map((s) => (
                          <option key={s} value={s} disabled={s === "SUPER_ADMIN" && full}>
                            {ROLE_LABELS[s]}
                            {s === "SUPER_ADMIN" && full ? " (limit reached)" : ""}
                          </option>
                        ))}
                      </select>
                      <Button
                        size="sm"
                        disabled={blocked}
                        onClick={() => {
                          setDone(null);
                          setDecision({ kind: "approve", request: r, role });
                        }}
                      >
                        <Check className="size-4" aria-hidden /> Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setDone(null);
                          setDecision({ kind: "reject", request: r });
                        }}
                      >
                        <X className="size-4" aria-hidden /> Reject
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={decision !== null}
        title={
          decision?.kind === "approve"
            ? `Give ${decision.request.fullName} ${ROLE_LABELS[decision.role]} access?`
            : `Reject ${decision?.request.fullName ?? ""}’s request?`
        }
        description={
          <>
            {decision?.kind === "approve"
              ? decision.role === "SUPER_ADMIN"
                ? "A Super admin can do everything, including managing the team. They get an email with how to sign in."
                : "They get the role’s default permissions, which you can change in Manage. They get an email with how to sign in."
              : "They get a short email saying the request wasn’t approved."}
            {decide.error && (
              <span role="alert" className="mt-3 flex gap-2 text-[14px] text-pw-text-danger">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                {decide.error.message}
              </span>
            )}
          </>
        }
        confirmLabel={decision?.kind === "approve" ? "Approve" : "Reject"}
        tone={decision?.kind === "reject" ? "danger" : "primary"}
        loading={decide.isPending}
        onConfirm={() => decision && decide.mutate(decision)}
        onCancel={() => {
          setDecision(null);
          decide.reset();
        }}
      />
    </Card>
  );
}
