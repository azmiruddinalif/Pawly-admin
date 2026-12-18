import type { Metadata } from "next";
import { AuditLogTable } from "./audit-log-table";

export const metadata: Metadata = { title: "Audit log" };

export default function AuditLogPage() {
  return (
    <div className="flex w-full flex-col gap-6">
      <div>
        <h1 className="font-display text-[30px] leading-9 font-bold tracking-[-0.015em]">Audit log</h1>
        <p className="mt-1 text-[15px] text-pw-text-secondary">
          Sign-ins, views of personal data and every decision, with IP and device. Entries can&rsquo;t be edited or
          deleted.
        </p>
      </div>
      <AuditLogTable />
    </div>
  );
}
