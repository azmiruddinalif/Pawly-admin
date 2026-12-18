import Link from "next/link";
import { Suspense } from "react";
import { KeyRound, List, Lock, ShieldCheck, Users } from "lucide-react";
import { AdminLogo } from "@/components/brand/logo";
import { DhakaTime } from "@/components/dhaka-time";
import type { PanelVariant } from "@/components/shell/sidebar";
import { SignInForm } from "./sign-in-form";

const adminPromises = [
  {
    icon: ShieldCheck,
    title: "Two-step sign-in for everyone",
    body: "A code from your authenticator app, with one-time backup codes.",
  },
  {
    icon: Lock,
    title: "Sessions end on their own",
    body: "After 12 hours, or 30 minutes without activity. No device is remembered.",
  },
  {
    icon: List,
    title: "Everything is in the audit log",
    body: "Sign-ins, views of personal data and every decision, with IP and device.",
  },
];

const superPromises = [
  {
    icon: Users,
    title: "Super admins only",
    body: "Other roles are turned away here and use the admin sign-in.",
  },
  {
    icon: KeyRound,
    title: "Team, roles and permissions",
    body: "Add staff, change roles, reset two-step verification and review who can do what.",
  },
  {
    icon: List,
    title: "Every change is logged",
    body: "Role changes, resets and sign-outs are in the audit log with IP and device.",
  },
];

/** Sign-in page for the admin panel, or (variant `super`) for the Super admin console. */
export function SignInScreen({ variant = "admin" }: { variant?: PanelVariant }) {
  const superOnly = variant === "super";
  const promises = superOnly ? superPromises : adminPromises;
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(420px,39%)_1fr]">
      {/* Brand panel */}
      <aside className="relative hidden flex-col overflow-hidden bg-pw-brand-pine-ink px-10 py-8 text-pw-brand-frost lg:flex">
        <AdminLogo superAdmin={superOnly} />
        <div className="my-auto max-w-[380px]">
          <h1 className="font-display text-[44px] leading-[1.05] font-extrabold tracking-[-0.03em] text-white">
            {superOnly ? (
              <>
                Who can do what,
                <br />
                in one place.
              </>
            ) : (
              <>
                Run Pawly,
                <br />
                carefully.
              </>
            )}
          </h1>
          <p className="mt-4 text-[15px] leading-[22px] text-pw-brand-frost/85">
            {superOnly
              ? "The Super admin console: the team, its roles and permissions, sign-in security and the audit log."
              : "The web panel for Pawly’s operations, finance, support and content teams."}
          </p>
          <ul className="mt-6 flex flex-col gap-4">
            {promises.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex gap-3">
                <span
                  className={
                    superOnly
                      ? "inline-flex size-8 shrink-0 items-center justify-center rounded-pw-sm bg-white/6 text-pw-brand-lilac"
                      : "inline-flex size-8 shrink-0 items-center justify-center rounded-pw-sm bg-white/6 text-pw-brand-marigold"
                  }
                >
                  <Icon className="size-4" aria-hidden />
                </span>
                <span>
                  <span className="block text-[14px] font-semibold text-white">{title}</span>
                  <span className="block text-[13.5px] leading-5 text-pw-brand-frost/75">{body}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative z-10 font-mono text-[11.5px] leading-[18px] text-pw-brand-mist/80">
          {superOnly ? "admin.pawly.app/super-admin · Super admins only." : "admin.pawly.app · For Pawly staff only."}
          <br />
          Access is monitored and logged.
        </p>
        {/* Decorative rings */}
        <svg
          aria-hidden
          className={
            superOnly
              ? "pointer-events-none absolute -right-24 -bottom-28 size-[420px] text-pw-brand-lilac/15"
              : "pointer-events-none absolute -right-24 -bottom-28 size-[420px] text-pw-brand-moss/40"
          }
          viewBox="0 0 420 420"
          fill="none"
          stroke="currentColor"
          strokeWidth="14"
        >
          <circle cx="210" cy="210" r="200" />
          <circle cx="210" cy="210" r="140" />
          <circle cx="210" cy="210" r="80" />
        </svg>
      </aside>

      {/* Form panel */}
      <main className="relative flex flex-col bg-admin-canvas px-4 py-6 sm:px-8">
        <p className="text-right text-[13.5px] text-pw-text-secondary">
          {superOnly ? (
            <>
              Not a Super admin?{" "}
              <Link href="/sign-in" className="font-semibold text-pw-text-link hover:underline">
                Use the admin sign-in
              </Link>
            </>
          ) : (
            <>
              No access?{" "}
              <span className="font-semibold text-pw-text-primary">Ask a Super admin to add you to the team.</span>
            </>
          )}
        </p>
        <div className="flex flex-1 items-center justify-center py-10">
          <Suspense
            fallback={
              <div className="h-[460px] w-full max-w-[420px] animate-pulse rounded-pw-xl border border-pw-border-subtle bg-pw-bg-surface" />
            }
          >
            <SignInForm variant={variant} />
          </Suspense>
        </div>
        <p className="text-center font-mono text-[11.5px] text-pw-text-secondary">
          {superOnly ? "Pawly Super admin" : "Pawly Admin"} · <DhakaTime kind="date" /> · Dhaka (GMT+6)
        </p>
      </main>
    </div>
  );
}
