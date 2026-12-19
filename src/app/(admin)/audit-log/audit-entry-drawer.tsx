"use client";

import { Dialog } from "@/components/ui/dialog";
import type { AuditRow } from "./audit-log-screen";

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[120px_1fr] gap-3 border-t border-pw-border-subtle py-2.5 text-[14px]">
      <dt className="text-pw-text-secondary">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

/** One entry in full, including the data the API saved with it. */
export function AuditEntryDrawer({ row, onClose }: { row: AuditRow | null; onClose: () => void }) {
  const log = row?.log;
  const data = log?.data && Object.keys(log.data).length > 0 ? JSON.stringify(log.data, null, 2) : null;
  return (
    <Dialog
      open={row !== null}
      title={row ? `${row.person} ${row.what}` : ""}
      description="Entries can’t be edited or deleted."
      onClose={onClose}
      className="mt-0 mr-0 mb-0 h-dvh max-h-dvh w-[min(480px,100vw)] rounded-none"
    >
      {row && log && (
        <dl className="flex flex-col">
          <Item label="When">
            {new Intl.DateTimeFormat("en-GB", {
              timeZone: "Asia/Dhaka",
              dateStyle: "full",
              timeStyle: "medium",
            }).format(new Date(log.createdAt))}{" "}
            <span className="text-pw-text-secondary">(Dhaka)</span>
          </Item>
          <Item label="Person">
            {row.person} · {row.role}
            {log.actorUserId && (
              <span className="block font-mono text-[12px] text-pw-text-secondary">{log.actorUserId}</span>
            )}
          </Item>
          <Item label="Action">
            <span className="font-mono text-[13px]">{log.action}</span>
          </Item>
          <Item label="Object">
            {log.entityType ?? "—"}
            {log.entityId && <span className="block font-mono text-[12px] text-pw-text-secondary">{log.entityId}</span>}
          </Item>
          <Item label="IP address">
            <span className="font-mono text-[13px]">{log.ipAddress ?? "Pawly server"}</span>
          </Item>
          <Item label="Entry ID">
            <span className="font-mono text-[12px]">{log.id}</span>
          </Item>
          {data && (
            <div className="border-t border-pw-border-subtle pt-2.5">
              <p className="mb-2 text-[14px] text-pw-text-secondary">Details</p>
              <pre className="overflow-x-auto rounded-pw-md bg-admin-field p-3 font-mono text-[12.5px] leading-5">
                {data}
              </pre>
            </div>
          )}
        </dl>
      )}
    </Dialog>
  );
}
