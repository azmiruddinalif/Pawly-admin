"use client";

import { useQuery } from "@tanstack/react-query";
import { Crown, List, UserPlus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { teamQuery } from "@/lib/api/team";
import { usePermissions } from "@/lib/auth/use-permissions";
import { AddMemberDialog } from "./add-member-dialog";
import { PermissionMatrix } from "./permission-matrix";
import { SessionsCard } from "./sessions-card";
import { TeamCard } from "./team-card";

/** Roles and settings: the team, what each role can do, and sign-in rules. */
export function SettingsScreen() {
  const { can, isSuperAdmin } = usePermissions();
  const team = useQuery(teamQuery());
  const [adding, setAdding] = useState(false);

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[30px] leading-9 font-bold tracking-[-0.015em]">Roles and settings</h1>
          <p className="mt-1 text-[15px] text-pw-text-secondary">
            Who can do what in Pawly Admin, and how people sign in. Every change is logged.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {can("audit:read") && (
            <Link
              href="/audit-log"
              className="inline-flex h-10 items-center gap-2 rounded-pw-sm border border-pw-brand-hairline-strong bg-pw-bg-surface px-4 text-[14px] font-semibold hover:bg-pw-bg-sunken"
            >
              <List className="size-4" aria-hidden /> Audit trail
            </Link>
          )}
          {isSuperAdmin && (
            <Link
              href="/super-admin"
              className="inline-flex h-10 items-center gap-2 rounded-pw-sm border border-pw-brand-hairline-strong bg-pw-bg-surface px-4 text-[14px] font-semibold hover:bg-pw-bg-sunken"
            >
              <Crown className="size-4 text-pw-brand-marigold" aria-hidden /> Super admin
            </Link>
          )}
          {isSuperAdmin && (
            <Button onClick={() => setAdding(true)} disabled={!team.data}>
              <UserPlus className="size-4" aria-hidden /> Add a team member
            </Button>
          )}
        </div>
      </div>

      <TeamCard team={team} />
      <PermissionMatrix team={team.data} />
      <SessionsCard />

      <AddMemberDialog open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}
