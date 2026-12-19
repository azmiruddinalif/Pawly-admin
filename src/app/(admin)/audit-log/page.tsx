import type { Metadata } from "next";
import { AuditLogScreen } from "./audit-log-screen";

export const metadata: Metadata = { title: "Audit log" };

export default function AuditLogPage() {
  return <AuditLogScreen />;
}
