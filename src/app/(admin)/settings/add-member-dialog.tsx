"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, Info, Search } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import {
  primaryStaffRole,
  ROLE_LABELS,
  ROLE_PERMISSIONS,
  ROLE_SUMMARIES,
  samePermissions,
  STAFF_ROLES,
  type Permission,
  type StaffRole,
} from "@/config/permissions";
import {
  findAccounts,
  PermissionsNotSupportedError,
  rolesWith,
  setPermissions,
  setRoles,
  teamKeys,
  type AdminUser,
} from "@/lib/api/team";
import { cn } from "@/lib/cn";
import { personName } from "@/lib/format";
import { PermissionChecklist } from "./permission-checklist";

const emailSchema = z.object({
  email: z.string().trim().min(1, "Enter their email").pipe(z.email("Enter a valid email address")),
});

type Found = { kind: "found"; user: AdminUser } | { kind: "missing"; email: string };

/**
 * Adds someone to the team: find their Pawly account by email, choose a role.
 * Accounts are made by signing up in the app, so there's no email invite.
 */
export function AddMemberDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [found, setFound] = useState<Found | null>(null);
  const [role, setRole] = useState<StaffRole | null>(null);
  const [permissions, setPermissionsState] = useState<Set<Permission>>(new Set());
  const [added, setAdded] = useState<string | null>(null);
  const form = useForm<{ email: string }>({ resolver: zodResolver(emailSchema), defaultValues: { email: "" } });

  const add = useMutation({
    mutationFn: async ({ user, role, permissions }: { user: AdminUser; role: StaffRole; permissions: Permission[] }) => {
      await setRoles(user.id, rolesWith(user, role));
      let message = `${personName(user)} joined the team as ${ROLE_LABELS[role]}. They set up two-step verification the first time they sign in to Pawly Admin.`;
      if (role !== "SUPER_ADMIN" && !samePermissions(permissions, ROLE_PERMISSIONS[role])) {
        try {
          await setPermissions(user.id, permissions);
        } catch (e) {
          if (!(e instanceof PermissionsNotSupportedError)) throw e;
          message += ` ${e.message}`;
        }
      }
      return message;
    },
    onSuccess: async (message) => {
      setAdded(message);
      await queryClient.invalidateQueries({ queryKey: teamKeys.all });
    },
  });

  function close() {
    setFound(null);
    setRole(null);
    setPermissionsState(new Set());
    setAdded(null);
    add.reset();
    form.reset({ email: "" });
    onClose();
  }

  const user = found?.kind === "found" ? found.user : null;
  const existingRole = user ? primaryStaffRole(user.roles) : undefined;

  return (
    <Dialog
      open={open}
      title="Add a team member"
      description="They need a Pawly account first: anyone can make one in the Pawly app. Find it by email, then choose their role."
      busy={add.isPending}
      onClose={close}
      className="w-[min(640px,calc(100vw-32px))]"
    >
      {added ? (
        <div className="flex flex-col gap-4">
          <p role="status" className="flex gap-2 rounded-pw-md bg-pw-accent-success-soft px-3.5 py-3 text-[14px]">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-pw-accent-success" aria-hidden />
            {added}
          </p>
          <div className="flex justify-end">
            <Button onClick={close}>Done</Button>
          </div>
        </div>
      ) : (
        <>
          <form
            noValidate
            onSubmit={form.handleSubmit(async ({ email }) => {
              setRole(null);
              add.reset();
              try {
                const matches = await findAccounts(email);
                const match = matches.find((u) => u.email?.toLowerCase() === email.toLowerCase());
                setFound(match ? { kind: "found", user: match } : { kind: "missing", email });
              } catch (e) {
                form.setError("root", { message: e instanceof Error ? e.message : "Search failed. Try again." });
              }
            })}
            className="flex items-end gap-2"
          >
            <div className="flex-1">
              <Field
                label="Their email"
                error={form.formState.errors.email?.message ?? form.formState.errors.root?.message}
              >
                {(a11y) => (
                  <Input
                    {...a11y}
                    {...form.register("email")}
                    type="email"
                    autoComplete="off"
                    placeholder="you@example.com"
                    className="h-10"
                  />
                )}
              </Field>
            </div>
            <Button type="submit" variant="secondary" loading={form.formState.isSubmitting}>
              <Search className="size-4" aria-hidden /> Find
            </Button>
          </form>

          {found?.kind === "missing" && (
            <p role="status" className="flex gap-2 rounded-pw-md bg-admin-field px-3.5 py-3 text-[14px] leading-5">
              <Info className="mt-0.5 size-4 shrink-0 text-pw-text-secondary" aria-hidden />
              <span>
                No Pawly account uses <strong className="font-semibold">{found.email}</strong>. Ask them to sign up in
                the Pawly app with this email, then add them here.
              </span>
            </p>
          )}

          {user && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3 rounded-pw-md bg-admin-field px-3 py-2.5">
                <Avatar name={personName(user)} size={34} />
                <div className="min-w-0 leading-tight">
                  <p className="truncate font-semibold">{personName(user)}</p>
                  <p className="truncate font-mono text-[12.5px] text-pw-text-secondary">{user.email}</p>
                </div>
              </div>

              {existingRole ? (
                <p role="status" className="text-[14px] text-pw-text-secondary">
                  {personName(user)} is already on the team as {ROLE_LABELS[existingRole]}. Use Manage in the team list
                  to change their role.
                </p>
              ) : user.isSuspended ? (
                <p role="status" className="text-[14px] text-pw-text-danger">
                  This account is deactivated. Reactivate it before adding them to the team.
                </p>
              ) : (
                <fieldset className="flex flex-col gap-2">
                  <legend className="eyebrow mb-2">Role</legend>
                  {STAFF_ROLES.map((r) => (
                    <label
                      key={r}
                      className={cn(
                        "flex cursor-pointer gap-3 rounded-pw-md border px-3.5 py-2.5",
                        role === r ? "border-pw-border-focus bg-admin-field" : "border-pw-border-subtle",
                      )}
                    >
                      <input
                        type="radio"
                        name="role"
                        value={r}
                        checked={role === r}
                        onChange={() => {
                          setRole(r);
                          setPermissionsState(new Set(ROLE_PERMISSIONS[r]));
                        }}
                        className="mt-1 accent-pw-brand-pine"
                      />
                      <span className="leading-tight">
                        <span className="block font-semibold">{ROLE_LABELS[r]}</span>
                        <span className="block text-[13px] text-pw-text-secondary">{ROLE_SUMMARIES[r]}</span>
                      </span>
                    </label>
                  ))}
                </fieldset>
              )}

              {!existingRole && !user.isSuspended && role && (
                <PermissionChecklist
                  value={permissions}
                  onChange={setPermissionsState}
                  superAdmin={role === "SUPER_ADMIN"}
                  isRoleDefault={samePermissions(permissions, ROLE_PERMISSIONS[role])}
                  onResetToRole={() => setPermissionsState(new Set(ROLE_PERMISSIONS[role]))}
                />
              )}

              {add.error && (
                <p
                  role="alert"
                  className="flex gap-2 rounded-pw-md bg-pw-danger-soft px-3.5 py-3 text-[14px] text-pw-text-danger"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                  {add.error.message}
                </p>
              )}

              {!existingRole && !user.isSuspended && (
                <div className="flex justify-end gap-2">
                  <Button variant="secondary" onClick={close} disabled={add.isPending}>
                    Cancel
                  </Button>
                  <Button
                    disabled={!role || (role !== "SUPER_ADMIN" && permissions.size === 0)}
                    loading={add.isPending} onClick={() => role && add.mutate({ user, role, permissions: [...permissions] })}>
                    Add to team
                  </Button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </Dialog>
  );
}
