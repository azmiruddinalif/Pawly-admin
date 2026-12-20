import type { Metadata } from "next";
import { SignInForm } from "./sign-in-form";
import { SignInLayout, staffPromises } from "./sign-in-layout";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <SignInLayout
      heading={
        <>
          Run Pawly,
          <br />
          carefully.
        </>
      }
      intro="The web panel for Pawly’s operations, finance, support and content teams."
      promises={staffPromises}
      footnote={
        <>
          admin.pawly.app · For Pawly staff only.
          <br />
          Access is monitored and logged.
        </>
      }
    >
      <SignInForm />
    </SignInLayout>
  );
}
