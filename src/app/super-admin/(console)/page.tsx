import type { Metadata } from "next";
import { DhakaTime } from "@/components/dhaka-time";
import { OverviewScreen } from "./overview-screen";

export const metadata: Metadata = { title: "Super admin" };

export default function SuperAdminOverviewPage() {
  return <OverviewScreen checkedAt={<DhakaTime kind="time" />} />;
}
