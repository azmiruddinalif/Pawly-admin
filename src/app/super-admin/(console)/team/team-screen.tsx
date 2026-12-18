"use client";

import { useQuery } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import { useState } from "react";
import { AddMemberDialog } from "@/components/team/add-member-dialog";
import { TeamCard } from "@/components/team/team-card";
import { Button } from "@/components/ui/button";
import { teamQuery } from "@/lib/api/team";

/** Everyone with a staff role: add people, change roles, reset 2FA, deactivate. */
export function TeamScreen() {
  const team = useQuery(teamQuery());
  const [adding, setAdding] = useState(false);

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[30px] leading-9 font-bold tracking-[-0.015em]">Team</h1>
          <p className="mt-1 text-[15px] text-pw-text-secondary">
            Everyone with access to Pawly Admin. Changing a role signs the person out; every change is logged.
          </p>
        </div>
        <Button onClick={() => setAdding(true)} disabled={!team.data}>
          <UserPlus className="size-4" aria-hidden /> Add a team member
        </Button>
      </div>

      <TeamCard team={team} />
      <AddMemberDialog open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}
