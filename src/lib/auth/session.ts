import type { components } from "@/lib/api/schema";

type UserProfile = components["schemas"]["UserProfileDto"];
type Role = UserProfile["roles"][number];

/** Roles that may use the admin panel. What each one can do is in `config/permissions.ts`. */
export const ADMIN_ROLES = ["SUPER_ADMIN", "OPS", "SUPPORT", "FINANCE", "CONTENT"] as const satisfies Role[];

export type AdminSession = {
  accessToken: string;
  refreshToken: string;
  /** Epoch milliseconds when the access token stops working. */
  expiresAt: number;
  user: UserProfile;
  /**
   * Two-step verification for this session: `pending` until the admin enters
   * a code, `verified` after, and `unsupported` when the API has no 2FA yet.
   */
  twoFactor: "pending" | "verified" | "unsupported";
  /** Epoch milliseconds when the admin signed in with their password. */
  startedAt: number;
};

export type AuthTokens = { accessToken: string; refreshToken: string; expiresIn: number };

/** Sign out after this long without activity. */
export const IDLE_TIMEOUT_MS = 30 * 60_000;
/** Sign out this long after signing in, however active. */
export const MAX_SESSION_MS = 12 * 60 * 60_000;

const STORAGE_KEY = "pawly.admin.session";
const ACTIVITY_KEY = "pawly.admin.activity";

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
      // Sessions saved before KAN-173 have no 2FA state or start time: sign in again.
      if (value && (!value.twoFactor || !value.startedAt)) value = null;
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
  const now = Date.now();
  markActive(now);
  return {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresAt: now + tokens.expiresIn * 1000,
    user,
    twoFactor: "pending",
    startedAt: now,
  };
}

/** The session with a new access token (after a refresh or a 2FA check). */
export function withAccessToken(
  session: AdminSession,
  token: { accessToken: string; expiresIn: number; refreshToken?: string },
): AdminSession {
  return {
    ...session,
    accessToken: token.accessToken,
    refreshToken: token.refreshToken ?? session.refreshToken,
    expiresAt: Date.now() + token.expiresIn * 1000,
  };
}

/** Records activity for the idle timeout. Doesn't notify listeners, so it's cheap. */
export function markActive(at = Date.now()) {
  if (typeof window !== "undefined") window.sessionStorage.setItem(ACTIVITY_KEY, String(at));
}

/** Why the session has ended, or null while it's still good. */
export function sessionEndReason(session: AdminSession, now = Date.now()): "idle" | "expired" | null {
  if (now - session.startedAt >= MAX_SESSION_MS) return "expired";
  const last = Number(window.sessionStorage.getItem(ACTIVITY_KEY)) || session.startedAt;
  return now - last >= IDLE_TIMEOUT_MS ? "idle" : null;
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
