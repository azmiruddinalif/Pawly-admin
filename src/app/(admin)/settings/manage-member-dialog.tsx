"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import {
  customPermissionsOf,
  effectivePermissions,
  primaryStaffRole,
  ROLE_LABELS,
  ROLE_PERMISSIONS,
  samePermissions,
  STAFF_ROLES,
  type Permission,
  type StaffRole,
} from "@/config/permissions";
import {
  resetTwoFactor,
  revokeSessions,
  rolesWith,
  setPermissions,
  setRoles,
  suspendUser,
  teamKeys,
  unsuspendUser,
  type AdminUser,
} from "@/lib/api/team";
import { usePermissions } from "@/lib/auth/use-permissions";
import { personName } from "@/lib/format";
import { PermissionChecklist } from "./permission-checklist";

type Pending =
  | { kind: "role"; role: StaffRole }
  | { kind: "permissions"; permissions: Permission[] }
  | { kind: "reset2fa" }
  | { kind: "signout" }
  | { kind: "deactivate" }
  | { kind: "reactivate" }
  | { kind: "remove" };

const reasonSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Write at least a few words, so the audit log explains why")
    .max(500, "Keep it under 500 characters"),
});

function Section({ title, body, children }: { title: string; body: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-pw-border-subtle pt-4">
      <div className="min-w-[220px] flex-1">
        <p className="font-semibold">{title}</p>
        <p className="text-[13.5px] leading-5 text-pw-text-secondary">{body}</p>
      </div>
      {children}
    </div>
  );
}

/** Change someone's role, reset their 2FA, sign them out, deactivate or remove them. */
export function ManageMemberDialog({ member, onClose }: { member: AdminUser | null; onClose: () => void }) {
  const { can, isSuperAdmin, userId } = usePermissions();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<Pending | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const currentRole = member ? primaryStaffRole(member.roles) : undefined;
  const [role, setRole] = useState<StaffRole | undefined>(currentRole);
  /** Unsaved ticks; null shows what they can do now. */
  const [permissions, setPermissionsState] = useState<Set<Permission> | null>(null);
  const reasonForm = useForm<{ reason: string }>({
    resolver: zodResolver(reasonSchema),
    defaultValues: { reason: "" },
  });

  const mutation = useMutation({
    mutationFn: async (action: Pending & { reason?: string }) => {
      if (!member) return "";
      const name = personName(member);
      switch (action.kind) {
        case "role":
          await setRoles(member.id, rolesWith(member, action.role));
          return `${name} is now ${ROLE_LABELS[action.role]}. They were signed out, and get the new permissions when they sign back in.`;
        case "permissions":
          // Before the backend update this throws PermissionsNotSupportedError, whose message says so.
          await setPermissions(member.id, action.permissions);
          return `${name}’s permissions were saved. They get them at their next sign-in.`;
        case "reset2fa":
          await resetTwoFactor(member.id);
          return `${name}’s two-step verification was reset. They set it up again at their next sign-in.`;
        case "signout":
          await revokeSessions(member.id);
          return `${name} was signed out everywhere.`;
        case "deactivate":
          await suspendUser(member.id, action.reason ?? "");
          return `${name} was deactivated and signed out everywhere.`;
        case "reactivate":
          await unsuspendUser(member.id);
          return `${name} can sign in again.`;
        case "remove":
          await setRoles(member.id, rolesWith(member, null));
          return `${name} was removed from the team. Their Pawly app account is unchanged.`;
      }
    },
    onSuccess: async (message, action) => {
      setPending(null);
      setDone(message);
      setPermissionsState(null);
      reasonForm.reset({ reason: "" });
      await queryClient.invalidateQueries({ queryKey: teamKeys.all });
      if (action.kind === "remove") onClose();
    },
  });

  function close() {
    setPending(null);
    setDone(null);
    setRole(undefined);
    setPermissionsState(null);
    mutation.reset();
    reasonForm.reset({ reason: "" });
    onClose();
  }

  if (!member)
    return (
      <Dialog open={false} title="" onClose={close}>
        {null}
      </Dialog>
    );

  const name = personName(member);
  const isSelf = member.id === userId;
  const targetIsSuperAdmin = member.roles.includes("SUPER_ADMIN");
  const canChangeRoles = isSuperAdmin && !isSelf;
  const canWriteUsers = can("users:write") && !isSelf;
  const canSuspend = canWriteUsers && (isSuperAdmin || !targetIsSuperAdmin);
  const shownRole = role ?? currentRole;
  const savedPermissions = effectivePermissions(member.roles, customPermissionsOf(member));
  const shownPermissions = permissions ?? savedPermissions;
  const canChangePermissions = canChangeRoles && !targetIsSuperAdmin && !!currentRole;

  const confirmText: Record<Pending["kind"], { title: string; body: string; label: string; danger?: boolean }> = {
    role: {
      title: `Make ${name} ${pending?.kind === "role" ? ROLE_LABELS[pending.role] : ""}?`,
      body: "They’re signed out everywhere now, and get the new role’s permissions when they sign back in.",
      label: "Change role",
    },
    permissions: {
      title: `Change what ${name} can do?`,
      body: "They’re signed out everywhere now, and get the new permissions when they sign back in.",
      label: "Save permissions",
    },
    reset2fa: {
      title: `Reset ${name}’s two-step verification?`,
      body: "Their authenticator app and backup codes stop working, and they’re signed out. They set it up again at their next sign-in. Check it’s really them first.",
      label: "Reset 2FA",
      danger: true,
    },
    signout: {
      title: `Sign ${name} out everywhere?`,
      body: "Every session on every device ends. They can sign straight back in.",
      label: "Sign out everywhere",
    },
    deactivate: {
      title: `Deactivate ${name}?`,
      body: "They’re signed out everywhere and can’t sign in to Pawly Admin or the apps until reactivated.",
      label: "Deactivate",
      danger: true,
    },
    reactivate: {
      title: `Reactivate ${name}?`,
      body: "They can sign in again with their password and authenticator app.",
      label: "Reactivate",
    },
    remove: {
      title: `Remove ${name} from the team?`,
      body: "They lose admin access and are signed out. Their Pawly app account, pets and orders stay as they are.",
      label: "Remove from team",
      danger: true,
    },
  };

  const confirm = pending ? confirmText[pending.kind] : null;
  const errorMessage = mutation.error?.message;

  return (
    <Dialog
      open
      title={confirm ? confirm.title : `Manage ${name}`}
      busy={mutation.isPending}
      onClose={close}
      className="w-[min(640px,calc(100vw-32px))]"
    >
      {!confirm && (
        <div className="flex items-center gap-3 rounded-pw-md bg-admin-field px-3 py-2.5">
          <Avatar name={name} size={34} />
          <div className="min-w-0 leading-tight">
            <p className="truncate font-semibold">{name}</p>
            <p className="truncate font-mono text-[12.5px] text-pw-text-secondary">{member.email ?? member.username}</p>
          </div>
        </div>
      )}

      {done && !confirm && (
        <p role="status" className="flex gap-2 rounded-pw-md bg-pw-accent-success-soft px-3.5 py-3 text-[14px]">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-pw-accent-success" aria-hidden />
          {done}
        </p>
      )}
      {errorMessage && (
        <p
          role="alert"
          className="flex gap-2 rounded-pw-md bg-pw-danger-soft px-3.5 py-3 text-[14px] text-pw-text-danger"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {errorMessage}
        </p>
      )}

      {confirm && pending ? (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (pending.kind === "deactivate") {
              void reasonForm.handleSubmit(({ reason }) => mutation.mutate({ ...pending, reason }))(e);
            } else {
              mutation.mutate(pending);
            }
          }}
          className="flex flex-col gap-4"
        >
          <p className="text-[15px] leading-[22px] text-pw-text-secondary">{confirm.body}</p>
          {pending.kind === "deactivate" && (
            <Field
              label="Reason"
              error={reasonForm.formState.errors.reason?.message}
              hint="Saved in the audit log with your name."
            >
              {(a11y) => (
                <textarea
                  {...a11y}
                  {...reasonForm.register("reason")}
                  rows={3}
                  placeholder="e.g. Left Pawly on 18 December"
                  className="w-full rounded-pw-md border border-pw-brand-hairline-strong/70 bg-admin-field px-4 py-3 text-[15px] placeholder:text-pw-brand-stone focus:border-pw-border-focus focus:outline-none aria-[invalid=true]:border-pw-danger"
                />
              )}
            </Field>
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={mutation.isPending}
              onClick={() => {
                setPending(null);
                mutation.reset();
              }}
            >
              Back
            </Button>
            <Button type="submit" variant={confirm.danger ? "danger" : "primary"} loading={mutation.isPending}>
              {confirm.label}
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-4">
          <Section
            title="Role"
            body={canChangeRoles ? "What they can see and do." : "Only a Super admin can change roles."}
          >
            {canChangeRoles ? (
              <div className="flex items-center gap-2">
                <select
                  aria-label="Role"
                  value={shownRole}
                  onChange={(e) => setRole(e.target.value as StaffRole)}
                  className="h-10 rounded-pw-sm border border-pw-border-subtle bg-pw-bg-surface px-3 text-[14px] focus:border-pw-border-focus focus:outline-none"
                >
                  {STAFF_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
                <Button
                  variant="secondary"
                  disabled={!shownRole || shownRole === currentRole}
                  onClick={() => shownRole && setPending({ kind: "role", role: shownRole })}
                >
                  Save
                </Button>
              </div>
            ) : (
              <span className="font-semibold">{currentRole ? ROLE_LABELS[currentRole] : "—"}</span>
            )}
          </Section>

          {currentRole && (
            <div className="flex flex-col gap-3 border-t border-pw-border-subtle pt-4">
              <PermissionChecklist
                value={shownPermissions}
                onChange={setPermissionsState}
                superAdmin={targetIsSuperAdmin}
                readOnly={!canChangePermissions}
                isRoleDefault={samePermissions(shownPermissions, ROLE_PERMISSIONS[currentRole])}
                onResetToRole={() => setPermissionsState(new Set(ROLE_PERMISSIONS[currentRole]))}
              />
              {canChangePermissions && (
                <div className="flex justify-end gap-2">
                  {permissions && (
                    <Button variant="ghost" onClick={() => setPermissionsState(null)}>
                      Undo changes
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    disabled={!permissions || permissions.size === 0 || samePermissions(permissions, savedPermissions)}
                    onClick={() => permissions && setPending({ kind: "permissions", permissions: [...permissions] })}
                  >
                    Save permissions
                  </Button>
                </div>
              )}
            </div>
          )}

          {isSuperAdmin && !isSelf && member.twoFactorEnabled && (
            <Section title="Two-step verification" body="For a lost or replaced phone.">
              <Button variant="secondary" onClick={() => setPending({ kind: "reset2fa" })}>
                Reset 2FA
              </Button>
            </Section>
          )}

          {canWriteUsers && (
            <Section title="Sessions" body="End every session on every device.">
              <Button variant="secondary" onClick={() => setPending({ kind: "signout" })}>
                Sign out everywhere
              </Button>
            </Section>
          )}

          {canSuspend && (
            <Section
              title={member.isSuspended ? "Deactivated" : "Access"}
              body={
                member.isSuspended
                  ? "They can’t sign in until reactivated."
                  : "Stop them signing in, without deleting anything."
              }
            >
              {member.isSuspended ? (
                <Button variant="secondary" onClick={() => setPending({ kind: "reactivate" })}>
                  Reactivate
                </Button>
              ) : (
                <Button variant="secondary" onClick={() => setPending({ kind: "deactivate" })}>
                  Deactivate
                </Button>
              )}
            </Section>
          )}

          {canChangeRoles && (
            <Section title="Remove from the team" body="They keep their Pawly app account.">
              <Button variant="danger" onClick={() => setPending({ kind: "remove" })}>
                Remove
              </Button>
            </Section>
          )}

          {!canWriteUsers && !canChangeRoles && (
            <p className="text-[14px] text-pw-text-secondary">Your role can view the team but not change it.</p>
          )}
        </div>
      )}
    </Dialog>
  );
}
