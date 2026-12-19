import { queryOptions } from "@tanstack/react-query";
import { isStaffRole, STAFF_ROLES, type Permission, type Role, type StaffRole } from "@/config/permissions";
import { samplePetParents, sampleStaff } from "@/lib/sample-data";
import { api, ApiError, unwrap, USE_SAMPLE_DATA, type Schemas } from "./client";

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
      try {
        const page = await unwrap(api.GET("/api/v1/admin/users", { params: { query: { staff: "true", limit: 200 } } }));
        return page.items;
      } catch (e) {
        // An API without the staff filter (before KAN-173) rejects it: ask for each staff role instead.
        if (!(e instanceof ApiError) || e.status !== 400) throw e;
        const pages = await Promise.all(
          STAFF_ROLES.map((role) => unwrap(api.GET("/api/v1/admin/users", { params: { query: { role, limit: 200 } } }))),
        );
        const byId = new Map(pages.flatMap((p) => p.items).map((u) => [u.id, u] as const));
        return [...byId.values()];
      }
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

/** Thrown when the API has no per-person permissions yet (before the Super admin backend work ships). */
export class PermissionsNotSupportedError extends Error {
  constructor() {
    super("Saving custom permissions needs the backend update. Until then they follow their role.");
    this.name = "PermissionsNotSupportedError";
  }
}

/**
 * Saves exactly what someone can do (`PUT /admin/users/{userId}/permissions`).
 * Not in the generated API types yet: the endpoint comes with the Super admin backend work.
 */
export async function setPermissions(userId: string, permissions: Permission[]) {
  if (USE_SAMPLE_DATA) {
    await pause();
    return sampleUpdate(userId, (u) => Object.assign(u, { permissions }));
  }
  const untyped = api as unknown as {
    PUT(
      path: string,
      init: { params: { path: { userId: string } }; body: { permissions: Permission[] } },
    ): Promise<{ data?: { data: unknown }; error?: unknown; response: Response }>;
  };
  try {
    await unwrap(
      untyped.PUT("/api/v1/admin/users/{userId}/permissions", {
        params: { path: { userId } },
        body: { permissions },
      }),
    );
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 405)) throw new PermissionsNotSupportedError();
    throw e;
  }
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
