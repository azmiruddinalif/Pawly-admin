import { Crown, KeyRound, List } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { SignInForm } from "../../sign-in/sign-in-form";
import { SignInLayout, type SignInPromise } from "../../sign-in/sign-in-layout";

export const metadata: Metadata = { title: "Super admin sign-in" };

const superAdminPromises: SignInPromise[] = [
  {
    icon: Crown,
    title: "Full control of Pawly Admin",
    body: "Every page, plus the team, roles and what each person can do.",
  },
  {
    icon: KeyRound,
    title: "Three Super admins at most",
    body: "Approve access requests and add staff. Super admin can’t be requested.",
  },
  {
    icon: List,
    title: "Every change is logged",
    body: "Role and permission changes are in the audit log with your name.",
  },
];

export default function SuperAdminSignInPage() {
  return (
    <SignInLayout
      heading={
        <>
          Super admin,
          <br />
          full control.
        </>
      }
      intro="Manage Pawly’s admin team: who gets in, their role, and exactly what they can do."
      promises={superAdminPromises}
      footnote={
        <>
          admin.pawly.app/super-admin · Super admins only.
          <br />
          Access is monitored and logged.
        </>
      }
    >
      <SignInForm superAdmin />
      <Link
        href="/sign-in"
        className="text-[13.5px] font-semibold text-pw-text-link underline-offset-4 hover:underline"
      >
        Not a Super admin? Staff sign-in
      </Link>
    </SignInLayout>
  );
}
