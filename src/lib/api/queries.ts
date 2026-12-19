import { queryOptions } from "@tanstack/react-query";
import { api, ApiError, unwrap, USE_SAMPLE_DATA, type Schemas } from "./client";
import { sampleAuditLogs } from "@/lib/sample-data";

export type AuditLog = Schemas["AuditLogDto"];
export type Overview = Schemas["OverviewDto"];
export type Readiness = Schemas["ReadinessDto"];

export type AuditLogFilters = {
  action?: string;
  entityType?: string;
  actorUserId?: string;
  from?: string;
  to?: string;
  /** 1–500, the API's maximum. */
  limit?: number;
};

export const queryKeys = {
  auditLogs: (filters: AuditLogFilters) => ["admin", "audit-logs", filters] as const,
  overview: ["admin", "analytics", "overview"] as const,
  readiness: ["health", "ready"] as const,
};

export async function fetchAuditLogs(filters: AuditLogFilters = {}): Promise<AuditLog[]> {
  if (USE_SAMPLE_DATA) return sampleAuditLogs.slice(0, filters.limit ?? 500);
  return unwrap(
    api.GET("/api/v1/admin/audit-logs", {
      params: { query: { limit: 500, ...filters } },
    }),
  );
}

export function auditLogsQuery(filters: AuditLogFilters = {}) {
  return queryOptions({
    queryKey: queryKeys.auditLogs(filters),
    queryFn: () => fetchAuditLogs(filters),
  });
}

/** Live KPIs and queue counts for the dashboard and the sidebar badges. */
export function overviewQuery() {
  return queryOptions({
    queryKey: queryKeys.overview,
    queryFn: () => unwrap(api.GET("/api/v1/admin/analytics/overview")),
    refetchInterval: 5 * 60_000,
    enabled: !USE_SAMPLE_DATA,
  });
}

/**
 * Readiness of the API and its dependencies. A 503 still carries the
 * per-dependency details, so it is returned rather than thrown.
 */
export function readinessQuery() {
  return queryOptions({
    queryKey: queryKeys.readiness,
    queryFn: async (): Promise<{ ok: boolean; data: Readiness | null }> => {
      const { data, error, response } = await api.GET("/api/health/ready");
      if (data) return { ok: true, data: data.data };
      const body = error as { data?: Readiness } | undefined;
      if (response.status === 503) return { ok: false, data: body?.data ?? null };
      throw new ApiError(response.status, error);
    },
    refetchInterval: 5 * 60_000,
    enabled: !USE_SAMPLE_DATA,
  });
}
