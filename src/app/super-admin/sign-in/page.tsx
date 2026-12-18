import type { Metadata } from "next";
import { SignInScreen } from "@/components/auth/sign-in-screen";

export const metadata: Metadata = { title: "Super admin sign-in" };

export default function SuperAdminSignInPage() {
  return <SignInScreen variant="super" />;
}
