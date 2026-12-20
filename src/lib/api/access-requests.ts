import { queryOptions } from "@tanstack/react-query";
import type { StaffRole } from "@/config/permissions";
import { api, ApiError, unwrap, USE_SAMPLE_DATA } from "./client";

/**
 * "Request access" on the sign-in page, and the Super admin's list of requests.
 * These endpoints come with the Super admin backend work, so they aren't in the
 * generated API types yet. Until it's deployed they answer 404 and the panel
 * says so instead of failing.
 */

/** Roles someone can ask for. Super admin is never requestable. */
export const REQUESTABLE_ROLES = ["OPS", "SUPPORT", "FINANCE", "CONTENT"] as const satisfies StaffRole[];
export type RequestableRole = (typeof REQUESTABLE_ROLES)[number];

export type AccessRequestStatus = "PENDING" | "APPROVED" | "REJECTED";

export type AccessRequest = {
  id: string;
  email: string;
  fullName: string;
  requestedRole: RequestableRole;
  reason: string;
  status: AccessRequestStatus;
  /** True when a Pawly account with this email already exists. */
  accountExists?: boolean;
  createdAt: string;
  reviewedAt?: string | null;
};

export type NewAccessRequest = {
  email: string;
  fullName: string;
  requestedRole: RequestableRole;
  reason: string;
};

export class AccessRequestsNotSupportedError extends Error {
  constructor() {
    super("Access requests need the backend update. Until it's live, ask a Super admin directly.");
    this.name = "AccessRequestsNotSupportedError";
  }
}

export const accessRequestKeys = {
  all: ["admin", "access-requests"] as const,
  list: (status: AccessRequestStatus) => ["admin", "access-requests", status] as const,
};

type Untyped = {
  GET(path: string, init?: object): Promise<{ data?: { data: unknown }; error?: unknown; response: Response }>;
  POST(path: string, init?: object): Promise<{ data?: { data: unknown }; error?: unknown; response: Response }>;
};
const untyped = api as unknown as Untyped;

async function call<T>(request: Promise<{ data?: { data: unknown }; error?: unknown; response: Response }>) {
  try {
    return (await unwrap(request)) as T;
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 405)) throw new AccessRequestsNotSupportedError();
    throw e;
  }
}

/* Sample-data mode keeps requests in memory so the screens behave. */
const sampleRequests: AccessRequest[] = [
  {
    id: "ar_sample_1",
    email: "nusrat@example.com",
    fullName: "Nusrat Jahan",
    requestedRole: "SUPPORT",
    reason: "Joining the support team on Sunday, will handle refund tickets.",
    status: "PENDING",
    accountExists: true,
    createdAt: new Date(Date.now() - 3 * 3600_000).toISOString(),
  },
];
const pause = () => new Promise((r) => setTimeout(r, 500));

/** Public: anyone on the sign-in page can ask. The API answers the same way whoever asks. */
export async function requestAccess(input: NewAccessRequest): Promise<void> {
  if (USE_SAMPLE_DATA) {
    await pause();
    sampleRequests.unshift({
      ...input,
      id: `ar_sample_${Date.now()}`,
      status: "PENDING",
      accountExists: false,
      createdAt: new Date().toISOString(),
    });
    return;
  }
  let response: Response;
  try {
    response = await fetch("/api/v1/access-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...input, email: input.email.trim().toLowerCase() }),
    });
  } catch {
    throw new ApiError(0, undefined);
  }
  if (response.status === 404 || response.status === 405) throw new AccessRequestsNotSupportedError();
  if (!response.ok) {
    const body = await response.json().catch(() => undefined);
    if (response.status === 429) throw new Error("Too many requests. Wait an hour and try again.");
    throw new ApiError(response.status, body);
  }
}

/** Super admin only. */
export function accessRequestsQuery(status: AccessRequestStatus = "PENDING") {
  return queryOptions({
    queryKey: accessRequestKeys.list(status),
    retry: (count, e) => !(e instanceof AccessRequestsNotSupportedError) && count < 2,
    queryFn: async (): Promise<AccessRequest[]> => {
      if (USE_SAMPLE_DATA) return structuredClone(sampleRequests.filter((r) => r.status === status));
      const page = await call<{ items: AccessRequest[] } | AccessRequest[]>(
        untyped.GET("/api/v1/admin/access-requests", { params: { query: { status, limit: 100 } } }),
      );
      return Array.isArray(page) ? page : page.items;
    },
  });
}

export async function approveAccessRequest(id: string, role: StaffRole) {
  if (USE_SAMPLE_DATA) {
    await pause();
    const r = sampleRequests.find((x) => x.id === id);
    if (r) Object.assign(r, { status: "APPROVED", reviewedAt: new Date().toISOString() });
    return;
  }
  await call(untyped.POST(`/api/v1/admin/access-requests/${encodeURIComponent(id)}/approve`, { body: { role } }));
}

export async function rejectAccessRequest(id: string, reason?: string) {
  if (USE_SAMPLE_DATA) {
    await pause();
    const r = sampleRequests.find((x) => x.id === id);
    if (r) Object.assign(r, { status: "REJECTED", reviewedAt: new Date().toISOString() });
    return;
  }
  await call(
    untyped.POST(`/api/v1/admin/access-requests/${encodeURIComponent(id)}/reject`, {
      body: reason ? { reason } : {},
    }),
  );
}
