import { Lock } from "lucide-react";
import Link from "next/link";

/** Shown instead of a page the admin's role can't open. */
export function NoAccess({ label }: { label: string }) {
  return (
    <div className="flex w-full flex-col gap-6">
      <h1 className="font-display text-[30px] leading-9 font-bold tracking-[-0.015em]">{label}</h1>
      <div
        role="alert"
        className="flex flex-col items-center gap-3 rounded-pw-lg border border-pw-border-subtle bg-pw-bg-surface px-6 py-16 text-center"
      >
        <span className="inline-flex size-12 items-center justify-center rounded-pw-md bg-pw-brand-sage">
          <Lock className="size-5" aria-hidden />
        </span>
        <p className="font-display text-[20px] font-semibold">Your role can&rsquo;t open {label}</p>
        <p className="max-w-md text-[14.5px] text-pw-text-secondary">
          Ask a Super admin if you need it for your work. They can change your role in Settings.
        </p>
        <Link
          href="/dashboard"
          className="mt-2 text-[14px] font-semibold text-pw-text-link underline underline-offset-4"
        >
          Back to the dashboard
        </Link>
      </div>
    </div>
  );
}

/** The Super admin console, opened by someone signed in with another role. */
export function NotSuperAdmin() {
  return (
    <div className="flex w-full flex-col gap-6">
      <h1 className="font-display text-[30px] leading-9 font-bold tracking-[-0.015em]">Super admin console</h1>
      <div
        role="alert"
        className="flex flex-col items-center gap-3 rounded-pw-lg border border-pw-border-subtle bg-pw-bg-surface px-6 py-16 text-center"
      >
        <span className="inline-flex size-12 items-center justify-center rounded-pw-md bg-pw-accent-ai-soft">
          <Lock className="size-5" aria-hidden />
        </span>
        <p className="font-display text-[20px] font-semibold">This console is for Super admins only</p>
        <p className="max-w-md text-[14.5px] text-pw-text-secondary">
          Your role doesn&rsquo;t include it. Everything your role can do is in the admin panel.
        </p>
        <Link href="/dashboard" className="mt-2 text-[14px] font-semibold text-pw-text-link underline underline-offset-4">
          Go to the admin panel
        </Link>
      </div>
    </div>
  );
}
