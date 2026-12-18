import type { components } from "@/lib/api/schema";

type UserProfile = components["schemas"]["UserProfileDto"];
type Role = UserProfile["roles"][number];

/** Roles that may use the admin panel. Per-screen permissions arrive with KAN-173. */
export const ADMIN_ROLES = ["SUPER_ADMIN", "OPS", "SUPPORT", "FINANCE", "CONTENT"] as const satisfies Role[];

export type AdminSession = {
  accessToken: string;
  refreshToken: string;
  /** Epoch milliseconds when the access token stops working. */
  expiresAt: number;
  user: UserProfile;
};

export type AuthTokens = { accessToken: string; refreshToken: string; expiresIn: number };

const STORAGE_KEY = "pawly.admin.session";

export function isAdminUser(user: Pick<UserProfile, "roles">) {
  return user.roles.some((r) => (ADMIN_ROLES as readonly string[]).includes(r));
}

/** Stored per browser tab, so closing the tab signs the admin out. */
let cached: { raw: string | null; value: AdminSession | null } = { raw: null, value: null };
const listeners = new Set<() => void>();

export function getSession(): AdminSession | null {
  if (typeof window === "undefined") return null;
  const raw = window.sessionStorage.getItem(STORAGE_KEY);
  if (raw !== cached.raw) {
    let value: AdminSession | null = null;
    try {
      value = raw ? (JSON.parse(raw) as AdminSession) : null;
    } catch {
      value = null;
    }
    cached = { raw, value };
  }
  return cached.value;
}

export function setSession(session: AdminSession | null) {
  if (session) window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  else window.sessionStorage.removeItem(STORAGE_KEY);
  listeners.forEach((l) => l());
}

export function sessionFromTokens(tokens: AuthTokens, user: UserProfile): AdminSession {
  return {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresAt: Date.now() + tokens.expiresIn * 1000,
    user,
  };
}

/** Notifies `listener` when the session changes in this tab or another. */
export function subscribeSession(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => e.key === STORAGE_KEY && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
