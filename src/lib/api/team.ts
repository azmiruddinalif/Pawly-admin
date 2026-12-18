import { queryOptions } from "@tanstack/react-query";
import { isStaffRole, type Role, type StaffRole } from "@/config/permissions";
import { samplePetParents, sampleStaff } from "@/lib/sample-data";
import { api, unwrap, USE_SAMPLE_DATA, type Schemas } from "./client";

export type AdminUser = Schemas["AdminUserDto"];

export const teamKeys = {
  all: ["admin", "team"] as const,
  list: ["admin", "team", "list"] as const,
  search: (q: string) => ["admin", "team", "search", q] as const,
};

/** Everyone with a staff role, suspended or not. */
export function teamQuery() {
  return queryOptions({
    queryKey: teamKeys.list,
    queryFn: async (): Promise<AdminUser[]> => {
      if (USE_SAMPLE_DATA) return structuredClone(sampleStaff);
      const page = await unwrap(api.GET("/api/v1/admin/users", { params: { query: { staff: "true", limit: 200 } } }));
      return page.items;
    },
  });
}

/** Accounts whose email, name or username matches `q`. */
export async function findAccounts(q: string): Promise<AdminUser[]> {
  if (USE_SAMPLE_DATA) {
    const needle = q.toLowerCase();
    return structuredClone(
      [...sampleStaff, ...samplePetParents].filter((u) =>
        [u.email, u.displayName, u.username].some((v) => v?.toLowerCase().includes(needle)),
      ),
    );
  }
  const page = await unwrap(api.GET("/api/v1/admin/users", { params: { query: { q, limit: 10 } } }));
  return page.items;
}

/** The person's roles with their staff role swapped for `role` (or removed, for null). */
export function rolesWith(user: Pick<AdminUser, "roles">, role: StaffRole | null): Role[] {
  const keep = user.roles.filter((r) => !isStaffRole(r));
  return role ? [...keep, role] : keep.length ? keep : ["PET_PARENT"];
}

/* Sample-data mode changes the in-memory team so the screens behave. */
function sampleUpdate(userId: string, change: (u: AdminUser) => void) {
  let user = sampleStaff.find((u) => u.id === userId);
  if (!user) {
    const i = samplePetParents.findIndex((u) => u.id === userId);
    if (i < 0) throw new Error("User not found");
    user = samplePetParents.splice(i, 1)[0]!;
    sampleStaff.push(user);
  }
  change(user);
}

const pause = () => new Promise((r) => setTimeout(r, 500));

export async function setRoles(userId: string, roles: Role[]) {
  if (USE_SAMPLE_DATA) {
    await pause();
    return sampleUpdate(userId, (u) => (u.roles = roles));
  }
  await unwrap(api.PUT("/api/v1/admin/users/{userId}/roles", { params: { path: { userId } }, body: { roles } }));
}

export async function suspendUser(userId: string, reason: string) {
  if (USE_SAMPLE_DATA) {
    await pause();
    return sampleUpdate(userId, (u) => (u.isSuspended = true));
  }
  await unwrap(api.POST("/api/v1/admin/users/{userId}/suspend", { params: { path: { userId } }, body: { reason } }));
}

export async function unsuspendUser(userId: string) {
  if (USE_SAMPLE_DATA) {
    await pause();
    return sampleUpdate(userId, (u) => (u.isSuspended = false));
  }
  await unwrap(api.POST("/api/v1/admin/users/{userId}/unsuspend", { params: { path: { userId } } }));
}

export async function revokeSessions(userId: string) {
  if (USE_SAMPLE_DATA) return pause();
  await unwrap(api.POST("/api/v1/admin/users/{userId}/sessions/revoke", { params: { path: { userId } } }));
}

export async function resetTwoFactor(userId: string) {
  if (USE_SAMPLE_DATA) {
    await pause();
    return sampleUpdate(userId, (u) => {
      u.twoFactorEnabled = false;
      u.twoFactorBackupCodesLeft = 0;
    });
  }
  await unwrap(api.POST("/api/v1/admin/users/{userId}/two-factor/reset", { params: { path: { userId } } }));
}
