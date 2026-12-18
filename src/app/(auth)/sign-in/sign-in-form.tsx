"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Check, Clock, Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { OtpInput } from "@/components/ui/otp-input";
import { api, signOut, USE_SAMPLE_DATA } from "@/lib/api/client";
import { isAdminUser, sessionFromTokens, setSession } from "@/lib/auth/session";
import {
  backupCodeSchema,
  credentialsSchema,
  otpSchema,
  type Credentials,
} from "@/lib/validation/auth";

/**
 * Admin sign-in against `POST /api/v1/auth/login`. Only accounts with an
 * admin role get in.
 *
 * The prototype's second step (authenticator code) has no backend endpoint
 * yet, so it is only shown in sample-data mode; it lands with KAN-173.
 */
export function SignInForm() {
  const [email, setEmail] = useState<string | null>(null);
  return (
    <div className="w-full max-w-[400px] rounded-pw-xl border border-pw-border-subtle bg-pw-bg-surface p-7 shadow-pw-2">
      {email === null ? (
        <CredentialsStep onDone={setEmail} />
      ) : (
        <CodeStep email={email} onNotYou={() => setEmail(null)} />
      )}
    </div>
  );
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Where to go after signing in: the page that sent the admin here, if any. */
function nextPath() {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

async function signIn(values: Credentials): Promise<string | null> {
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
    return "This account doesn’t have admin access. Ask a Super admin to invite you.";
  }
  setSession(session);
  return null;
}

function CredentialsStep({ onDone }: { onDone: (email: string) => void }) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [leaving, setLeaving] = useState(false);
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
        if (USE_SAMPLE_DATA) {
          await wait(600);
          onDone(values.email.trim().toLowerCase());
          return;
        }
        const problem = await signIn(values);
        if (problem) {
          setError("root", { message: problem });
          return;
        }
        setLeaving(true);
        router.replace(nextPath());
      })}
      className="flex flex-col"
    >
      <p className="eyebrow">{USE_SAMPLE_DATA ? "Step 1 of 2" : "Admin sign in"}</p>
      <h1 className="mt-1 font-display text-[30px] leading-9 font-bold tracking-[-0.02em]">Sign in</h1>
      <p className="mt-2 text-[15px] leading-[22px] text-pw-text-secondary">
        Use your Pawly work email. Admin accounts are only created by invitation.
      </p>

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

      <Button
        type="submit"
        size="lg"
        className="mt-6 w-full"
        disabled={!filled}
        loading={isSubmitting || leaving}
      >
        {USE_SAMPLE_DATA ? "Continue" : "Sign in"}
      </Button>
      {!filled && (
        <p className="mt-2.5 text-center text-[13.5px] text-pw-text-secondary">
          Enter your work email and password to continue
        </p>
      )}
    </form>
  );
}

function CodeStep({ email, onNotYou }: { email: string; onNotYou: () => void }) {
  const router = useRouter();
  const [useBackup, setUseBackup] = useState(false);
  const otp = useForm<{ code: string }>({
    resolver: zodResolver(useBackup ? backupCodeSchema : otpSchema),
    defaultValues: { code: "" },
  });
  const code = useWatch({ control: otp.control, name: "code" });
  const complete = useBackup ? code.trim().length >= 8 : code.length === 6;
  const { isSubmitting, errors } = otp.formState;

  return (
    <form
      noValidate
      onSubmit={otp.handleSubmit(async () => {
        await wait(700);
        router.push("/dashboard");
      })}
      className="flex flex-col"
    >
      <p className="eyebrow">Step 2 of 2</p>
      <h1 className="mt-1 font-display text-[26px] leading-8 font-bold tracking-[-0.02em]">
        Two-step verification
      </h1>

      <div className="mt-3 flex items-center gap-3 rounded-pw-md bg-admin-field px-3 py-2.5">
        <Avatar name={email.split("@")[0]!.replace(/[._]/g, " ")} size={30} />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[14px] font-semibold">{email}</p>
          <p className="flex items-center gap-1 text-[12.5px] text-pw-text-secondary">
            <Check className="size-3.5 text-pw-accent-success" aria-hidden /> Password checked
          </p>
        </div>
        <button
          type="button"
          onClick={onNotYou}
          disabled={isSubmitting}
          className="text-[13.5px] font-semibold text-pw-text-primary hover:underline disabled:opacity-50"
        >
          Not you?
        </button>
      </div>

      <p className="mt-4 text-[14.5px] leading-[22px] text-pw-text-secondary">
        {useBackup ? (
          "Enter one of your one-time backup codes. Each code works once."
        ) : (
          <>
            Open your authenticator app and enter the 6-digit code for{" "}
            <strong className="font-semibold text-pw-text-primary">Pawly Admin</strong>.
          </>
        )}
      </p>

      <div className="mt-3">
        {useBackup ? (
          <Field label="Backup code" error={errors.code?.message}>
            {(a11y) => (
              <Input
                {...a11y}
                {...otp.register("code")}
                autoComplete="one-time-code"
                placeholder="ABCD-1234"
                className="font-mono tracking-[0.1em] uppercase"
              />
            )}
          </Field>
        ) : (
          <Controller
            control={otp.control}
            name="code"
            render={({ field }) => (
              <OtpInput
                value={field.value}
                onChange={field.onChange}
                disabled={isSubmitting}
                invalid={Boolean(errors.code)}
              />
            )}
          />
        )}
      </div>

      <Button type="submit" size="lg" className="mt-4 w-full" disabled={!complete} loading={isSubmitting}>
        Sign in
      </Button>
      {!complete && (
        <p className="mt-2.5 text-center text-[13.5px] text-pw-text-secondary">
          {useBackup ? "Enter your backup code to sign in" : "Enter all 6 digits to sign in"}
        </p>
      )}

      <button
        type="button"
        onClick={() => {
          setUseBackup((v) => !v);
          otp.reset({ code: "" });
        }}
        className="mx-auto mt-4 text-[14px] font-semibold text-pw-text-link underline underline-offset-4"
      >
        {useBackup ? "Use your authenticator app" : "Use a backup code"}
      </button>

      <div className="mt-5 flex gap-2.5 rounded-pw-md bg-admin-field px-3.5 py-3 text-[13px] leading-5 text-pw-text-secondary">
        <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p>
          There&rsquo;s no &ldquo;remember this device&rdquo;. Your session ends after 12 hours, or after 30
          minutes idle, and you&rsquo;ll enter a code again.
        </p>
      </div>
      <p className="mt-4 text-center text-[13.5px] text-pw-text-secondary">
        Lost your phone? A Super admin can reset your 2FA.
      </p>
    </form>
  );
}
