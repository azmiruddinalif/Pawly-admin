"use client";

import { USE_SAMPLE_DATA } from "@/lib/api/client";
import { roleLabel } from "@/lib/format";
import { currentAdmin as sampleAdmin } from "@/lib/sample-data";
import { ADMIN_ROLES } from "./session";
import { useSession } from "./use-session";

export type CurrentAdmin = { name: string; firstName: string; role: string };

/** The admin shown in the sidebar and greeting: the signed-in user, or the sample admin. */
export function useCurrentAdmin(): CurrentAdmin | null {
  const session = useSession();
  if (USE_SAMPLE_DATA) return sampleAdmin;
  if (!session) return null;
  const { user } = session;
  const name = user.displayName?.trim() || user.username || user.email || "Admin";
  const role = ADMIN_ROLES.find((r) => user.roles.includes(r));
  return { name, firstName: name.split(/\s+/)[0]!, role: role ? roleLabel(role) : "Admin" };
}
