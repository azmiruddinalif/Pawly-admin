"use client";

import { useQuery } from "@tanstack/react-query";
import { Crown, List, Lock, UserPlus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { teamQuery } from "@/lib/api/team";
import { usePermissions } from "@/lib/auth/use-permissions";
import { AddMemberDialog } from "../settings/add-member-dialog";
import { PermissionMatrix } from "../settings/permission-matrix";
import { SuperAdminCard } from "../settings/super-admin-card";
import { TeamCard } from "../settings/team-card";

/**
 * The Super admin's home: Super admins (3 at most), access requests, the team
 * with each person's role and permissions, and what each role can do.
 */
export function SuperAdminScreen() {
  const { isSuperAdmin } = usePermissions();
  const team = useQuery({ ...teamQuery(), enabled: isSuperAdmin });
  const [adding, setAdding] = useState(false);

  if (!isSuperAdmin) {
    return (
      <div className="flex w-full flex-col gap-6">
        <h1 className="font-display text-[30px] leading-9 font-bold tracking-[-0.015em]">Super admin</h1>
        <div
          role="alert"
          className="flex flex-col items-center gap-3 rounded-pw-lg border border-pw-border-subtle bg-pw-bg-surface px-6 py-16 text-center"
        >
          <span className="inline-flex size-12 items-center justify-center rounded-pw-md bg-pw-brand-sage">
            <Lock className="size-5" aria-hidden />
          </span>
          <p className="font-display text-[20px] font-semibold">Only Super admins can open this</p>
          <p className="max-w-md text-[14.5px] text-pw-text-secondary">
            You&rsquo;re signed in as staff. Sign out and use the Super admin sign-in if you have a Super admin account.
          </p>
          <Link href="/dashboard" className="mt-2 text-[14px] font-semibold text-pw-text-link underline underline-offset-4">
            Back to the dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 font-display text-[30px] leading-9 font-bold tracking-[-0.015em]">
            <Crown className="size-7 text-pw-brand-marigold" aria-hidden /> Super admin
          </h1>
          <p className="mt-1 text-[15px] text-pw-text-secondary">
            Who gets into Pawly Admin, their role, and exactly what they can do. Every change is logged.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/audit-log"
            className="inline-flex h-10 items-center gap-2 rounded-pw-sm border border-pw-brand-hairline-strong bg-pw-bg-surface px-4 text-[14px] font-semibold hover:bg-pw-bg-sunken"
          >
            <List className="size-4" aria-hidden /> Audit trail
          </Link>
          <Button onClick={() => setAdding(true)} disabled={!team.data}>
            <UserPlus className="size-4" aria-hidden /> Add a team member
          </Button>
        </div>
      </div>

      <SuperAdminCard team={team.data} />
      <TeamCard team={team} />
      <PermissionMatrix team={team.data} />

      <AddMemberDialog open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}
