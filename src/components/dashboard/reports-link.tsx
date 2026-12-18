"use client";

import { BarChart3 } from "lucide-react";
import Link from "next/link";
import { usePermissions } from "@/lib/auth/use-permissions";

/** "Full reports", for roles that can read analytics. */
export function ReportsLink() {
  const { can } = usePermissions();
  if (!can("analytics:read")) return null;
  return (
    <Link
      href="/reports"
      className="inline-flex h-10 items-center gap-2 rounded-pw-sm border border-pw-border-subtle bg-pw-bg-surface px-4 text-[14px] font-semibold hover:bg-pw-bg-sunken"
    >
      <BarChart3 className="size-4" aria-hidden /> Full reports
    </Link>
  );
}
