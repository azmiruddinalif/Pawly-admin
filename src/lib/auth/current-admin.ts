"use client";

import { USE_SAMPLE_DATA } from "@/lib/api/client";
import { primaryStaffRole, ROLE_LABELS } from "@/config/permissions";
import { currentAdmin as sampleAdmin } from "@/lib/sample-data";
import { useSession } from "./use-session";

export type CurrentAdmin = { name: string; firstName: string; role: string };

/** The admin shown in the sidebar and greeting: the signed-in user, or the sample admin. */
export function useCurrentAdmin(): CurrentAdmin | null {
  const session = useSession();
  if (USE_SAMPLE_DATA) return sampleAdmin;
  if (!session) return null;
  const { user } = session;
  const name = user.displayName?.trim() || user.username || user.email || "Admin";
  const role = primaryStaffRole(user.roles);
  return { name, firstName: name.split(/\s+/)[0]!, role: role ? ROLE_LABELS[role] : "Admin" };
}
