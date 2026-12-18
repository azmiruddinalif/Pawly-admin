import type { Metadata } from "next";
import { AuditLogScreen } from "@/components/audit/audit-log-screen";

export const metadata: Metadata = { title: "Audit log · Super admin" };

export default function SuperAdminAuditLogPage() {
  return <AuditLogScreen />;
}
