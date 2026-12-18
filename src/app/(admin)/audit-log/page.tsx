import type { Metadata } from "next";
import { AuditLogScreen } from "@/components/audit/audit-log-screen";

export const metadata: Metadata = { title: "Audit log" };

export default function AuditLogPage() {
  return <AuditLogScreen />;
}
