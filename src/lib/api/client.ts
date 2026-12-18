import createClient, { type Middleware } from "openapi-fetch";
import { getSession, setSession, withAccessToken, type AuthTokens } from "@/lib/auth/session";
import type { components, paths } from "./schema";

/**
 * Typed client for the Pawly backend. Types come from the backend's OpenAPI
 * spec (`openapi.json`): refresh both with `npm run api:pull`.
 *
 * Requests go to this app's own `/api/*` path; `next.config.ts` forwards them
 * to `PAWLY_API_URL`.
 */
export { USE_SAMPLE_DATA } from "./config";

export type Schemas = components["schemas"];

export type ApiErrorBody = Schemas["ErrorResponseDto"];

export class ApiError extends Error {
  readonly code: string | undefined;
  /** Structured details some errors carry, e.g. `{ triesLeft }`. */
  readonly details: Record<string, unknown> | undefined;
  constructor(
    readonly status: number,
    readonly body: unknown,
  ) {
    const b = typeof body === "object" && body !== null ? (body as Partial<ApiErrorBody>) : {};
    super(
      b.message ??
        (status === 0
          ? "Couldn’t reach the Pawly API. Check your connection and try again."
          : `Request failed with ${status}`),
    );
    this.name = "ApiError";
    this.code = b.error;
    this.details = (b.data ?? undefined) as Record<string, unknown> | undefined;
  }
}

let refreshing: Promise<string | null> | null = null;

/** Swaps the refresh token for a new access token. Concurrent callers share one request. */
export function refreshAccessToken(): Promise<string | null> {
  refreshing ??= (async () => {
    const session = getSession();
    if (!session) return null;
    try {
      const res = await fetch("/api/v1/auth/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: session.refreshToken }),
      });
      if (!res.ok) {
        setSession(null);
        return null;
      }
      const { data } = (await res.json()) as { data: AuthTokens };
      // Re-read: the session may have changed (e.g. 2FA verified) while this was in flight.
      const current = getSession();
      if (current) setSession(withAccessToken(current, data));
      return data.accessToken;
    } catch {
      return null;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

/** Auth calls that carry their own credentials (or none): no Bearer token, no refresh-and-retry. */
const isAuthCall = (url: string) => {
  const path = new URL(url, "http://x").pathname;
  return (
    path.startsWith("/api/v1/auth/") &&
    !path.startsWith("/api/v1/auth/2fa") &&
    !path.startsWith("/api/v1/auth/sessions") &&
    path !== "/api/v1/auth/me"
  );
};

const authMiddleware: Middleware = {
  async onRequest({ request }) {
    if (typeof window === "undefined" || isAuthCall(request.url)) return request;
    let session = getSession();
    if (session && session.expiresAt - Date.now() < 30_000) {
      await refreshAccessToken();
      session = getSession();
    }
    if (session) request.headers.set("Authorization", `Bearer ${session.accessToken}`);
    return request;
  },
  async onResponse({ request, response }) {
    if (typeof window === "undefined") return response;
    // The API wants an authenticator code again: send the admin back to the code step.
    if (response.status === 403) {
      const body = (await response
        .clone()
        .json()
        .catch(() => null)) as Partial<ApiErrorBody> | null;
      const session = getSession();
      if (body?.error === "TWO_FACTOR_REQUIRED" && session?.twoFactor === "verified") {
        setSession({ ...session, twoFactor: "pending" });
      }
      return response;
    }
    if (response.status !== 401 || isAuthCall(request.url)) return response;
    const token = await refreshAccessToken();
    // Only reads are retried: a request body can't be sent twice.
    if (!token || request.method !== "GET") return response;
    const retry = new Request(request);
    retry.headers.set("Authorization", `Bearer ${token}`);
    return fetch(retry);
  },
};

export const api = createClient<paths>({ baseUrl: "" });
api.use(authMiddleware);

/**
 * Unwraps the backend's `{ success, message, data }` envelope and throws an
 * `ApiError` for non-2xx responses, so it can be used directly as a queryFn.
 */
export async function unwrap<T>(
  request: Promise<{ data?: { data: T }; error?: unknown; response: Response }>,
): Promise<T> {
  let result: Awaited<typeof request>;
  try {
    result = await request;
  } catch (cause) {
    throw new ApiError(0, { message: undefined, cause });
  }
  const { data, error, response } = result;
  if (error !== undefined || !data) throw new ApiError(response.status, error);
  return data.data;
}

/** Signs out on the server (best effort) and clears the local session. */
export async function signOut() {
  const session = getSession();
  setSession(null);
  if (!session) return;
  try {
    await fetch("/api/v1/auth/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.accessToken}` },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    });
  } catch {
    // The tokens are already gone from this browser; the server will expire them.
  }
}
