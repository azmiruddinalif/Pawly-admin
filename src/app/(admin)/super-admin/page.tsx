import type { Metadata } from "next";
import { SuperAdminScreen } from "./super-admin-screen";

export const metadata: Metadata = { title: "Super admin" };

export default function SuperAdminPage() {
  return <SuperAdminScreen />;
}
