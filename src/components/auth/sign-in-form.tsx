"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Eye, EyeOff, Info, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { api, ApiError, signOut, USE_SAMPLE_DATA } from "@/lib/api/client";
import { enableTwoFactor, getTwoFactorStatus, verifyTwoFactor } from "@/lib/api/two-factor";
import { getSession, isAdminUser, sessionFromTokens, setSession, withAccessToken } from "@/lib/auth/session";
import { useSession } from "@/lib/auth/use-session";
import { credentialsSchema, type Credentials } from "@/lib/validation/auth";
import type { PanelVariant } from "@/components/shell/sidebar";
import { BackupCodesStep, CodeStep, SetupStep, type VerifyInput } from "./two-factor-steps";

const ENDED: Record<string, string> = {
  idle: "You were signed out after 30 minutes without activity. Sign in again to carry on.",
  expired: "Your session reached its 12-hour limit. Sign in again to carry on.",
};

/** Where to go after signing in: the page that sent the admin here, if any. */
function safeNext(next: string | null, fallback: string) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Admin sign-in: email and password (`POST /auth/login`), then two-step
 * verification. Admins without 2FA set it up here on their first sign-in.
 * The `super` variant signs in to the Super admin console and turns away every other role.
 */
export function SignInForm({ variant = "admin" }: { variant?: PanelVariant }) {
  const params = useSearchParams();
  const superOnly = variant === "super";
  const next = safeNext(params.get("next"), superOnly ? "/super-admin" : "/dashboard");
  const ended = ENDED[params.get("reason") ?? ""];
  return (
    <div className="w-full max-w-[420px] rounded-pw-xl border border-pw-border-subtle bg-pw-bg-surface p-7 shadow-pw-2">
      {USE_SAMPLE_DATA ? (
        <SampleFlow next={next} superOnly={superOnly} />
      ) : (
        <LiveFlow next={next} ended={ended} superOnly={superOnly} />
      )}
    </div>
  );
}

function Working({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="flex items-center justify-center gap-2 py-16 text-[14px] text-pw-text-secondary">
      <LoaderCircle className="size-4 animate-spin" aria-hidden /> {children}
    </p>
  );
}

function LiveFlow({ next, ended, superOnly }: { next: string; ended?: string; superOnly: boolean }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const session = useSession();
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const pending = session?.twoFactor === "pending";

  const status = useQuery({
    queryKey: ["auth", "2fa", "status", session?.startedAt],
    queryFn: getTwoFactorStatus,
    enabled: pending,
    retry: false,
    staleTime: 0,
  });

  // An API without 2FA (before the KAN-173 backend is deployed): let the admin in with a password.
  useEffect(() => {
    const current = getSession();
    if (status.data === null && current?.twoFactor === "pending") {
      setSession({ ...current, twoFactor: "unsupported" });
    }
  }, [status.data]);

  // Fully signed in (now, or already when the page opened): go on, unless backup codes are on screen.
  const complete = session !== null && !pending;
  useEffect(() => {
    if (complete && !backupCodes) router.replace(next);
  }, [complete, backupCodes, next, router]);

  async function startOver(message?: string) {
    await signOut();
    queryClient.removeQueries({ queryKey: ["auth", "2fa"] });
    setNotice(message ?? null);
  }

  /** A 401 during step 2 means the password sign-in has ended: start again. */
  async function handleStepError(e: unknown) {
    if (e instanceof ApiError && e.status === 401) {
      await startOver("Your sign-in expired before the code was entered. Sign in again.");
      return;
    }
    throw e;
  }

  async function verify(input: VerifyInput) {
    try {
      const result = await verifyTwoFactor(input);
      const current = getSession();
      if (current) setSession({ ...withAccessToken(current, result), twoFactor: "verified" });
    } catch (e) {
      await handleStepError(e);
    }
  }

  async function enable(code: string) {
    try {
      const result = await enableTwoFactor(code);
      setBackupCodes(result.backupCodes);
      const current = getSession();
      if (current) setSession({ ...withAccessToken(current, result), twoFactor: "verified" });
    } catch (e) {
      await handleStepError(e);
    }
  }

  // Clearing the codes lets the effect above move on. Next keeps this page's state when it's hidden,
  // so leaving them set would show them again after the next sign-out.
  if (backupCodes) return <BackupCodesStep codes={backupCodes} onDone={() => setBackupCodes(null)} />;
  if (complete) return <Working>Signing you in…</Working>;
  if (!session) return <CredentialsStep notice={notice ?? ended} superOnly={superOnly} />;

  const email = session.user.email ?? session.user.username ?? "Your account";
  if (status.isPending || status.data === null) return <Working>Checking two-step verification…</Working>;
  if (status.error) {
    return (
      <div className="flex flex-col gap-4">
        <p role="alert" className="flex gap-2 rounded-pw-md bg-pw-danger-soft px-3.5 py-3 text-[14px] text-pw-text-danger">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          Couldn&rsquo;t check two-step verification: {status.error.message}
        </p>
        <Button onClick={() => status.refetch()}>Try again</Button>
        <Button variant="ghost" onClick={() => startOver()}>
          Back to sign in
        </Button>
      </div>
    );
  }
  return status.data.enabled ? (
    <CodeStep email={email} lockedUntil={status.data.lockedUntil} onNotYou={() => startOver()} verify={verify} />
  ) : (
    <SetupStep email={email} sessionKey={String(session.startedAt)} onNotYou={() => startOver()} enable={enable} />
  );
}

/** The prototype's two steps, with no API: any code works. */
function SampleFlow({ next, superOnly }: { next: string; superOnly: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  if (email === null) return <CredentialsStep onSampleDone={setEmail} superOnly={superOnly} />;
  return (
    <CodeStep
      email={email}
      onNotYou={() => setEmail(null)}
      verify={async () => {
        await wait(700);
        router.push(next);
      }}
    />
  );
}

async function signIn(values: Credentials, superOnly: boolean): Promise<string | null> {
  let result;
  try {
    result = await api.POST("/api/v1/auth/login", {
      body: { identifier: values.email.trim().toLowerCase(), password: values.password },
    });
  } catch {
    return "Couldn’t reach Pawly. Check your connection and try again.";
  }
  const { data, error, response } = result;
  if (!data) {
    if (response.status === 401) return "That email and password don’t match an account.";
    if (response.status === 429) return "Too many attempts. Wait a minute and try again.";
    return (error as { message?: string } | undefined)?.message ?? `Sign-in failed (${response.status}). Try again.`;
  }
  const session = sessionFromTokens(data.data, data.data.user);
  if (!isAdminUser(session.user)) {
    setSession(session);
    await signOut();
    return "This account doesn’t have admin access. Ask a Super admin to add you to the team.";
  }
  if (superOnly && !session.user.roles.includes("SUPER_ADMIN")) {
    setSession(session);
    await signOut();
    return "Only Super admins can sign in here. Use the admin sign-in for your role.";
  }
  setSession(session);
  return null;
}

function CredentialsStep({
  notice,
  onSampleDone,
  superOnly,
}: {
  notice?: string | null;
  onSampleDone?: (email: string) => void;
  superOnly: boolean;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const {
    setError,
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Credentials>({
    resolver: zodResolver(credentialsSchema),
    defaultValues: { email: "", password: "" },
  });
  const [email, password] = useWatch({ control, name: ["email", "password"] });
  const filled = email.trim() !== "" && password !== "";

  return (
    <form
      noValidate
      onSubmit={handleSubmit(async (values) => {
        if (onSampleDone) {
          await wait(600);
          onSampleDone(values.email.trim().toLowerCase());
          return;
        }
        // On success the session appears and the flow moves to step 2 by itself.
        const problem = await signIn(values, superOnly);
        if (problem) setError("root", { message: problem });
      })}
      className="flex flex-col"
    >
      <p className="eyebrow">Step 1 of 2</p>
      <h1 className="mt-1 font-display text-[30px] leading-9 font-bold tracking-[-0.02em]">
        {superOnly ? "Super admin sign-in" : "Sign in"}
      </h1>
      <p className="mt-2 text-[15px] leading-[22px] text-pw-text-secondary">
        {superOnly ? (
          <>
            Only Super admins can sign in here. Other staff use the{" "}
            <Link href="/sign-in" className="font-semibold text-pw-text-link hover:underline">
              admin sign-in
            </Link>
            .
          </>
        ) : (
          "Use your Pawly work email. Admin access is only given by a Super admin."
        )}
      </p>

      {notice && !errors.root && (
        <p
          role="status"
          className="mt-4 flex gap-2 rounded-pw-md bg-pw-accent-care-soft px-3.5 py-3 text-[14px] leading-5 text-pw-text-primary"
        >
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          {notice}
        </p>
      )}

      <div className="mt-5 flex flex-col gap-4">
        <Field label="Work email" error={errors.email?.message}>
          {(a11y) => (
            <Input
              {...a11y}
              {...register("email")}
              type="email"
              autoComplete="username"
              placeholder="name@pawly.app"
            />
          )}
        </Field>
        <Field
          label="Password"
          error={errors.password?.message}
          aside={
            <a href="#forgot" className="text-[13.5px] font-semibold text-pw-text-link hover:underline">
              Forgot password?
            </a>
          }
        >
          {(a11y) => (
            <div className="relative">
              <Input
                {...a11y}
                {...register("password")}
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Your password"
                className="pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-3 -translate-y-1/2 rounded-pw-xs p-1 text-pw-text-secondary hover:text-pw-text-primary"
              >
                {showPassword ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
              </button>
            </div>
          )}
        </Field>
      </div>

      {errors.root && (
        <p
          role="alert"
          className="mt-5 flex gap-2 rounded-pw-md bg-pw-danger-soft px-3.5 py-3 text-[14px] leading-5 text-pw-text-danger"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {errors.root.message}
        </p>
      )}

      <Button type="submit" size="lg" className="mt-6 w-full" disabled={!filled} loading={isSubmitting}>
        Continue
      </Button>
      {!filled && (
        <p className="mt-2.5 text-center text-[13.5px] text-pw-text-secondary">
          Enter your work email and password to continue
        </p>
      )}
    </form>
  );
}
