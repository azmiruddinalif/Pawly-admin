"use client";

import { useCurrentAdmin } from "@/lib/auth/current-admin";

/** First name of the signed-in admin, for the dashboard greeting. */
export function AdminFirstName() {
  return <>{useCurrentAdmin()?.firstName ?? "there"}</>;
}
