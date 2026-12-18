import type { AuditLog } from "@/lib/api/queries";

const TZ = "Asia/Dhaka";

export function formatTime(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

export function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function dataString(log: AuditLog, key: string): string | undefined {
  const data = log.data as Record<string, unknown> | undefined;
  const value = data?.[key];
  return typeof value === "string" ? value : undefined;
}

export function logActor(log: AuditLog) {
  return (
    dataString(log, "actorName") ??
    dataString(log, "actorEmail") ??
    (log.actorUserId ? `User ${log.actorUserId.slice(0, 8)}` : "System")
  );
}

export function logSummary(log: AuditLog) {
  return dataString(log, "summary") ?? [log.entityType, log.entityId].filter(Boolean).join(" ");
}

/** "SUPER_ADMIN" → "Super admin". */
export function roleLabel(role: string) {
  return role.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
}

export function greeting(date = new Date()) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "numeric", hourCycle: "h23" }).format(date));
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}
