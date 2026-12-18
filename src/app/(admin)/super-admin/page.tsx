import type { Metadata } from "next";
import { DhakaTime } from "@/components/dhaka-time";
import { SuperAdminScreen } from "./super-admin-screen";

export const metadata: Metadata = { title: "Super admin" };

export default function SuperAdminPage() {
  return <SuperAdminScreen checkedAt={<DhakaTime kind="time" />} />;
}
