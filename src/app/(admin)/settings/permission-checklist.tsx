"use client";

import { Lock } from "lucide-react";
import { PERMISSION_GROUPS, PERMISSIONS, type Permission } from "@/config/permissions";
import { cn } from "@/lib/cn";

type Props = {
  value: ReadonlySet<Permission>;
  onChange: (next: Set<Permission>) => void;
  /** A Super admin can do everything: every box is ticked and locked. */
  superAdmin?: boolean;
  /** Shown read-only, e.g. for someone who can't change permissions. */
  readOnly?: boolean;
  /** Shows "Use role defaults" when the ticks differ from the role's. */
  onResetToRole?: () => void;
  isRoleDefault?: boolean;
};

/** Grouped checkboxes for what a team member can do. */
export function PermissionChecklist({ value, onChange, superAdmin, readOnly, onResetToRole, isRoleDefault }: Props) {
  const locked = superAdmin || readOnly;
  const has = (p: Permission) => superAdmin || value.has(p);
  const count = superAdmin ? PERMISSIONS.length : value.size;

  function toggle(permissions: Permission[], on: boolean) {
    const next = new Set(value);
    for (const p of permissions) {
      if (on) next.add(p);
      else next.delete(p);
    }
    onChange(next);
  }

  return (
    <fieldset className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <legend className="eyebrow">Permissions</legend>
        <span className="text-[13px] text-pw-text-secondary">
          {count} of {PERMISSIONS.length}
          {!superAdmin && onResetToRole && !isRoleDefault && !readOnly && (
            <>
              {" · "}
              <button
                type="button"
                onClick={onResetToRole}
                className="font-semibold text-pw-text-link hover:underline"
              >
                Use role defaults
              </button>
            </>
          )}
        </span>
      </div>

      {superAdmin && (
        <p className="flex gap-2 rounded-pw-md bg-admin-field px-3.5 py-2.5 text-[13.5px] leading-5">
          <Lock className="mt-0.5 size-4 shrink-0 text-pw-text-secondary" aria-hidden />A Super admin can do
          everything, including managing the team.
        </p>
      )}

      <div className="flex max-h-[340px] flex-col gap-3 overflow-y-auto rounded-pw-md border border-pw-border-subtle p-3">
        {PERMISSION_GROUPS.map(({ group, items }) => {
          const all = items.map((i) => i.permission);
          const ticked = all.filter(has).length;
          return (
            <div key={group} className="flex flex-col gap-1.5">
              <label className={cn("flex items-center gap-2 font-semibold", !locked && "cursor-pointer")}>
                <input
                  type="checkbox"
                  checked={ticked === all.length}
                  ref={(el) => {
                    if (el) el.indeterminate = ticked > 0 && ticked < all.length;
                  }}
                  disabled={locked}
                  onChange={(e) => toggle(all, e.target.checked)}
                  className="size-4 accent-pw-brand-pine"
                />
                {group}
              </label>
              <div className="grid gap-x-4 gap-y-1 pl-6 sm:grid-cols-2">
                {items.map(({ permission, label }) => (
                  <label
                    key={permission}
                    className={cn(
                      "flex items-start gap-2 text-[13.5px] leading-5",
                      !locked && "cursor-pointer",
                      locked && !has(permission) && "text-pw-text-secondary",
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={has(permission)}
                      disabled={locked}
                      onChange={(e) => toggle([permission], e.target.checked)}
                      className="mt-0.5 size-4 shrink-0 accent-pw-brand-pine"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
