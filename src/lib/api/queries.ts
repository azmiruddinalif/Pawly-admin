import { queryOptions } from "@tanstack/react-query";
import { api, unwrap, USE_SAMPLE_DATA, type Schemas } from "./client";
import { sampleAuditLogs } from "@/lib/sample-data";

export type AuditLog = Schemas["AuditLogDto"];

export type AuditLogFilters = {
  action?: string;
  entityType?: string;
  from?: string;
  to?: string;
  limit?: number;
};

export const queryKeys = {
  auditLogs: (filters: AuditLogFilters) => ["admin", "audit-logs", filters] as const,
};

export function auditLogsQuery(filters: AuditLogFilters = {}) {
  return queryOptions({
    queryKey: queryKeys.auditLogs(filters),
    queryFn: async (): Promise<AuditLog[]> => {
      if (USE_SAMPLE_DATA) return sampleAuditLogs;
      return unwrap(
        api.GET("/api/v1/admin/audit-logs", {
          params: { query: { limit: 500, ...filters } },
        }),
      );
    },
  });
}
