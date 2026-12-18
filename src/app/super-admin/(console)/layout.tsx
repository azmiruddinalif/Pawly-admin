import { AdminShell } from "@/components/shell/admin-shell";

/** The Super admin console: its own menu and sign-in, for Super admins only. */
export default function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell variant="super">{children}</AdminShell>;
}
