import type { Metadata } from "next";
import { TeamScreen } from "./team-screen";

export const metadata: Metadata = { title: "Team · Super admin" };

export default function SuperAdminTeamPage() {
  return <TeamScreen />;
}
