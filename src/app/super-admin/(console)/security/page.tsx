import type { Metadata } from "next";
import { SecurityScreen } from "./security-screen";

export const metadata: Metadata = { title: "Sign-in and security · Super admin" };

export default function SuperAdminSecurityPage() {
  return <SecurityScreen />;
}
