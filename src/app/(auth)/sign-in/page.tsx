import type { Metadata } from "next";
import { Suspense } from "react";
import { List, Lock, ShieldCheck } from "lucide-react";
import { AdminLogo } from "@/components/brand/logo";
import { DhakaTime } from "@/components/dhaka-time";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

const promises = [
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

export default function SignInPage() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(420px,39%)_1fr]">
      {/* Brand panel */}
      <aside className="relative hidden flex-col overflow-hidden bg-pw-brand-pine-ink px-10 py-8 text-pw-brand-frost lg:flex">
        <AdminLogo />
        <div className="my-auto max-w-[380px]">
          <h1 className="font-display text-[44px] leading-[1.05] font-extrabold tracking-[-0.03em] text-white">
            Run Pawly,
            <br />
            carefully.
          </h1>
          <p className="mt-4 text-[15px] leading-[22px] text-pw-brand-frost/85">
            The web panel for Pawly&rsquo;s operations, finance, support and content teams.
          </p>
          <ul className="mt-6 flex flex-col gap-4">
            {promises.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex gap-3">
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-pw-sm bg-white/6 text-pw-brand-marigold">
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
          admin.pawly.app · For Pawly staff only.
          <br />
          Access is monitored and logged.
        </p>
        {/* Decorative rings */}
        <svg
          aria-hidden
          className="pointer-events-none absolute -right-24 -bottom-28 size-[420px] text-pw-brand-moss/40"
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
          No access? <span className="font-semibold text-pw-text-primary">Ask a Super admin to add you to the team.</span>
        </p>
        <div className="flex flex-1 items-center justify-center py-10">
          <Suspense
            fallback={
              <div className="h-[460px] w-full max-w-[420px] animate-pulse rounded-pw-xl border border-pw-border-subtle bg-pw-bg-surface" />
            }
          >
            <SignInForm />
          </Suspense>
        </div>
        <p className="text-center font-mono text-[11.5px] text-pw-text-secondary">
          Pawly Admin · <DhakaTime kind="date" /> · Dhaka (GMT+6)
        </p>
      </main>
    </div>
  );
}
