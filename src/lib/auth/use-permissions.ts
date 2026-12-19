"use client";

import { useMemo } from "react";
import { accessTo, customPermissionsOf, effectivePermissions, type Permission } from "@/config/permissions";
import { USE_SAMPLE_DATA } from "@/lib/api/config";
import { useSession } from "./use-session";

/** Sample-data mode shows the whole panel, as a Super admin sees it. */
const SAMPLE_ROLES = ["SUPER_ADMIN"];

/** What the signed-in admin may see and do. Mirrors the API's own checks. */
export function usePermissions() {
  const session = useSession();
  const roles = USE_SAMPLE_DATA ? SAMPLE_ROLES : (session?.user.roles ?? []);
  const key = roles.join(",");
  const custom = session && !USE_SAMPLE_DATA ? customPermissionsOf(session.user) : null;
  const customKey = custom ? custom.join(",") : null;
  const userId = USE_SAMPLE_DATA ? "sample-admin" : session?.user.id;
  return useMemo(() => {
    const list = key ? key.split(",") : [];
    const permissions = effectivePermissions(list, customKey === null ? null : customKey.split(",").filter(Boolean));
    return {
      roles: list,
      userId,
      isSuperAdmin: list.includes("SUPER_ADMIN"),
      can: (p: Permission) => permissions.has(p),
      access: (pathname: string) => accessTo(pathname, permissions),
    };
  }, [key, customKey, userId]);
}
