import type { Metadata } from "next";
import { PermissionsScreen } from "./permissions-screen";

export const metadata: Metadata = { title: "Permissions · Super admin" };

export default function SuperAdminPermissionsPage() {
  return <PermissionsScreen />;
}
