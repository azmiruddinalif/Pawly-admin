"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  Download,
  KeyRound,
  Mail,
  ShieldCheck,
} from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { OtpInput } from "@/components/ui/otp-input";
import {
  codeErrorMessage,
  sendEmailCode,
  startTwoFactorSetup,
} from "@/lib/api/two-factor";
import { backupCodeSchema, otpSchema } from "@/lib/validation/auth";

function Alert({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="alert"
      className="flex gap-2 rounded-pw-md bg-pw-danger-soft px-3.5 py-3 text-[14px] leading-5 text-pw-text-danger"
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

function SessionNote() {
  return (
    <div className="flex gap-2.5 rounded-pw-md bg-admin-field px-3.5 py-3 text-[13px] leading-5 text-pw-text-secondary">
      <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p>
        There&rsquo;s no &ldquo;remember this device&rdquo;. Your session ends
        after 12 hours, or after 30 minutes idle, and you&rsquo;ll enter a code
        again.
      </p>
    </div>
  );
}

function WhoCard({
  email,
  onNotYou,
  disabled,
}: {
  email: string;
  onNotYou: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="mt-3 flex items-center gap-3 rounded-pw-md bg-admin-field px-3 py-2.5">
      <Avatar name={email.split("@")[0]!.replace(/[._]/g, " ")} size={30} />
      <div className="min-w-0 flex-1 leading-tight">
        <p className="truncate text-[14px] font-semibold">{email}</p>
        <p className="flex items-center gap-1 text-[12.5px] text-pw-text-secondary">
          <Check className="size-3.5 text-pw-accent-success" aria-hidden />{" "}
          Password checked
        </p>
      </div>
      <button
        type="button"
        onClick={onNotYou}
        disabled={disabled}
        className="text-[13.5px] font-semibold text-pw-text-primary hover:underline disabled:opacity-50"
      >
        Not you?
      </button>
    </div>
  );
}

export type VerifyInput =
  { code: string } | { backupCode: string } | { emailCode: string };

/** Step 2 for an admin who has 2FA: a code from the app, or a backup code. */
export function CodeStep({
  email,
  lockedUntil,
  onNotYou,
  verify,
}: {
  email: string;
  lockedUntil?: string | null;
  onNotYou: () => void;
  /** Resolves when the code is accepted; throws otherwise. */
  verify: (input: VerifyInput) => Promise<void>;
}) {
  const [useBackup, setUseBackup] = useState(false);
  const otp = useForm<{ code: string }>({
    resolver: zodResolver(useBackup ? backupCodeSchema : otpSchema),
    defaultValues: { code: "" },
  });
  const code = useWatch({ control: otp.control, name: "code" });
  const complete = useBackup ? code.trim().length >= 8 : code.length === 6;
  const { isSubmitting, errors } = otp.formState;
  const locked = lockedUntil ? new Date(lockedUntil) : null;

  return (
    <form
      noValidate
      onSubmit={otp.handleSubmit(async ({ code }) => {
        try {
          await verify(
            useBackup ? { backupCode: code.trim().toUpperCase() } : { code },
          );
        } catch (e) {
          otp.reset({ code: "" });
          otp.setError("root", { message: codeErrorMessage(e) });
        }
      })}
      className="flex flex-col"
    >
      <p className="eyebrow">Step 2 of 2</p>
      <h1 className="mt-1 font-display text-[26px] leading-8 font-bold tracking-[-0.02em]">
        Two-step verification
      </h1>

      <WhoCard email={email} onNotYou={onNotYou} disabled={isSubmitting} />

      <p className="mt-4 text-[14.5px] leading-5.5 text-pw-text-secondary">
        {useBackup ? (
          "Enter one of your one-time backup codes. Each code works once."
        ) : (
          <>
            Open your authenticator app and enter the 6-digit code for{" "}
            <strong className="font-semibold text-pw-text-primary">
              Pawly Admin
            </strong>
            .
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
                placeholder="ABCD-2345"
                className="font-mono tracking-widest uppercase"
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
                invalid={Boolean(errors.code || errors.root)}
              />
            )}
          />
        )}
      </div>

      {locked && locked > new Date() && !errors.root && (
        <div className="mt-4">
          <Alert>
            Too many wrong codes. Sign-in is locked until{" "}
            {locked.toLocaleTimeString("en-GB", {
              hour: "2-digit",
              minute: "2-digit",
              timeZone: "Asia/Dhaka",
            })}
            , or until a Super admin resets your 2FA.
          </Alert>
        </div>
      )}
      {errors.root && (
        <div className="mt-4">
          <Alert>{errors.root.message}</Alert>
        </div>
      )}

      <Button
        type="submit"
        size="lg"
        className="mt-4 w-full"
        disabled={!complete}
        loading={isSubmitting}
      >
        Sign in
      </Button>
      {!complete && (
        <p className="mt-2.5 text-center text-[13.5px] text-pw-text-secondary">
          {useBackup
            ? "Enter your backup code to sign in"
            : "Enter all 6 digits to sign in"}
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

      <div className="mt-5">
        <SessionNote />
      </div>
      <p className="mt-4 text-center text-[13.5px] text-pw-text-secondary">
        Lost your phone? A Super admin can reset your 2FA.
      </p>
    </form>
  );
}

/** Step 2 for an admin without 2FA yet: scan a QR code, then confirm with a code. */
export function SetupStep({
  email,
  sessionKey,
  onNotYou,
  enable,
}: {
  email: string;
  /** Changes with each sign-in, so a new secret is made for each. */
  sessionKey: string;
  onNotYou: () => void;
  enable: (code: string) => Promise<void>;
}) {
  const setup = useQuery({
    queryKey: ["auth", "2fa", "setup", sessionKey],
    queryFn: async () => {
      const s = await startTwoFactorSetup();
      const qr = await QRCode.toDataURL(s.otpauthUrl, {
        margin: 1,
        width: 352,
        errorCorrectionLevel: "M",
      });
      return { ...s, qr };
    },
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
  });
  const form = useForm<{ code: string }>({
    resolver: zodResolver(otpSchema),
    defaultValues: { code: "" },
  });
  const code = useWatch({ control: form.control, name: "code" });
  const { isSubmitting, errors } = form.formState;
  const [copied, setCopied] = useState(false);

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(async ({ code }) => {
        try {
          await enable(code);
        } catch (e) {
          form.reset({ code: "" });
          form.setError("root", { message: codeErrorMessage(e) });
        }
      })}
      className="flex flex-col"
    >
      <p className="eyebrow">Step 2 of 2 · first sign-in</p>
      <h1 className="mt-1 font-display text-[26px] leading-8 font-bold tracking-[-0.02em]">
        Set up two-step verification
      </h1>
      <WhoCard email={email} onNotYou={onNotYou} disabled={isSubmitting} />

      <p className="mt-4 text-[14.5px] leading-5.5 text-pw-text-secondary">
        Every Pawly Admin account needs it. Scan this with an authenticator app
        (Google Authenticator, Microsoft Authenticator, 1Password…), then enter
        the 6-digit code it shows.
      </p>

      <div className="mt-4 flex items-center gap-4">
        <div className="grid size-[148px] shrink-0 place-items-center rounded-pw-md border border-pw-border-subtle bg-white p-1.5">
          {setup.data ? (
            // eslint-disable-next-line @next/next/no-img-element -- a generated data URL, nothing to optimise
            <img
              src={setup.data.qr}
              alt="QR code to add Pawly Admin to your authenticator app"
              className="size-full"
            />
          ) : (
            <span className="size-full animate-pulse rounded-pw-sm bg-pw-brand-sage" />
          )}
        </div>
        <div className="min-w-0 text-[13px] leading-5 text-pw-text-secondary">
          <p className="flex items-center gap-1.5 font-semibold text-pw-text-primary">
            <KeyRound className="size-3.5" aria-hidden /> Can&rsquo;t scan it?
          </p>
          <p className="mt-1">Enter this key in the app instead:</p>
          {setup.data && (
            <>
              <code className="mt-1.5 block font-mono text-[12.5px] break-all text-pw-text-primary">
                {setup.data.secret.match(/.{1,4}/g)?.join(" ")}
              </code>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(setup.data.secret);
                  setCopied(true);
                }}
                className="mt-1.5 inline-flex items-center gap-1 font-semibold text-pw-text-link hover:underline"
              >
                <Copy className="size-3.5" aria-hidden />{" "}
                {copied ? "Copied" : "Copy key"}
              </button>
            </>
          )}
        </div>
      </div>

      {setup.error && (
        <div className="mt-4">
          <Alert>
            Couldn&rsquo;t start set-up: {setup.error.message}{" "}
            <button
              type="button"
              className="font-semibold underline"
              onClick={() => setup.refetch()}
            >
              Try again
            </button>
          </Alert>
        </div>
      )}

      <div className="mt-5">
        <Controller
          control={form.control}
          name="code"
          render={({ field }) => (
            <OtpInput
              value={field.value}
              onChange={field.onChange}
              disabled={isSubmitting || !setup.data}
              invalid={Boolean(errors.code || errors.root)}
            />
          )}
        />
      </div>
      {errors.root && (
        <div className="mt-4">
          <Alert>{errors.root.message}</Alert>
        </div>
      )}

      <Button
        type="submit"
        size="lg"
        className="mt-4 w-full"
        disabled={code.length !== 6 || !setup.data}
        loading={isSubmitting}
      >
        Turn on and sign in
      </Button>
      <div className="mt-5">
        <SessionNote />
      </div>
    </form>
  );
}

/** Shown once, right after 2FA is turned on. */
export function BackupCodesStep({
  codes,
  onDone,
}: {
  codes: string[];
  onDone: () => void;
}) {
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const text = `Pawly Admin backup codes\nEach code works once. Keep them somewhere safe.\n\n${codes.join("\n")}\n`;

  return (
    <div className="flex flex-col">
      <p className="eyebrow flex items-center gap-1.5">
        <ShieldCheck className="size-3.5 text-pw-accent-success" aria-hidden />{" "}
        Two-step verification is on
      </p>
      <h1 className="mt-1 font-display text-[26px] leading-8 font-bold tracking-[-0.02em]">
        Save your backup codes
      </h1>
      <p className="mt-2 text-[14.5px] leading-5.5 text-pw-text-secondary">
        If you lose your phone, each of these codes signs you in once. This is
        the only time they&rsquo;re shown.
      </p>

      <ul
        aria-label="Backup codes"
        className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1.5 rounded-pw-md bg-admin-field px-5 py-4 font-mono text-[15px] tracking-[0.08em]"
      >
        {codes.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>

      <div className="mt-3 flex gap-2">
        <Button
          variant="secondary"
          className="flex-1"
          onClick={async () => {
            await navigator.clipboard.writeText(codes.join("\n"));
            setCopied(true);
          }}
        >
          <Copy className="size-4" aria-hidden /> {copied ? "Copied" : "Copy"}
        </Button>
        <Button
          variant="secondary"
          className="flex-1"
          onClick={() => {
            const url = URL.createObjectURL(
              new Blob([text], { type: "text/plain" }),
            );
            const a = Object.assign(document.createElement("a"), {
              href: url,
              download: "pawly-admin-backup-codes.txt",
            });
            a.click();
            URL.revokeObjectURL(url);
          }}
        >
          <Download className="size-4" aria-hidden /> Download
        </Button>
      </div>

      <label className="mt-5 flex items-start gap-2.5 text-[14px]">
        <input
          type="checkbox"
          checked={saved}
          onChange={(e) => setSaved(e.target.checked)}
          className="mt-0.5 size-4 accent-pw-brand-pine"
        />
        I&rsquo;ve saved these codes somewhere safe
      </label>

      <Button
        size="lg"
        className="mt-5 w-full"
        disabled={!saved}
        onClick={onDone}
      >
        Continue to Pawly Admin
      </Button>
    </div>
  );
}

/**
 * Step 2 by email: the API emails a 6-digit code to the admin's own address, with nothing to set
 * up. A new code can be sent after the API's cooldown.
 */
export function EmailCodeStep({
  email,
  sessionKey,
  onNotYou,
  verify,
}: {
  email: string;
  /** Changes with each sign-in, so each one sends a fresh code. */
  sessionKey: string;
  onNotYou: () => void;
  /** Resolves when the code is accepted; throws otherwise. */
  verify: (emailCode: string) => Promise<void>;
}) {
  const queryClient = useQueryClient();
  const sent = useQuery({
    queryKey: ["auth", "2fa", "email", sessionKey],
    queryFn: sendEmailCode,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
  });
  // Seconds until another code can be sent, counted from when the last one was sent.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const wait = sent.data
    ? Math.max(0, Math.ceil(sent.data.resendAvailableInSeconds - (now - sent.dataUpdatedAt) / 1000))
    : 0;

  const form = useForm<{ code: string }>({
    resolver: zodResolver(otpSchema),
    defaultValues: { code: "" },
  });
  const code = useWatch({ control: form.control, name: "code" });
  const { isSubmitting, errors } = form.formState;
  const [resending, setResending] = useState(false);

  async function resend() {
    setResending(true);
    form.clearErrors("root");
    try {
      const data = await sendEmailCode();
      queryClient.setQueryData(["auth", "2fa", "email", sessionKey], data);
      form.reset({ code: "" });
    } catch (e) {
      form.setError("root", { message: codeErrorMessage(e) });
    } finally {
      setResending(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(async ({ code }) => {
        try {
          await verify(code);
        } catch (e) {
          form.reset({ code: "" });
          form.setError("root", { message: codeErrorMessage(e) });
        }
      })}
      className="flex flex-col"
    >
      <p className="eyebrow">Step 2 of 2</p>
      <h1 className="mt-1 font-display text-[26px] leading-8 font-bold tracking-[-0.02em]">
        Check your email
      </h1>

      <WhoCard email={email} onNotYou={onNotYou} disabled={isSubmitting} />

      <p className="mt-4 flex gap-2 text-[14.5px] leading-5.5 text-pw-text-secondary">
        <Mail className="mt-0.5 size-4 shrink-0" aria-hidden />
        {sent.isPending ? (
          <span>Sending a 6-digit code to your email…</span>
        ) : sent.data ? (
          <span>
            We emailed a 6-digit code to{" "}
            <strong className="font-semibold text-pw-text-primary">
              {sent.data.email}
            </strong>
            . It works for {Math.round(sent.data.expiresInSeconds / 60)}{" "}
            minutes. Check spam if you don&rsquo;t see it.
          </span>
        ) : (
          <span>We couldn&rsquo;t send the code.</span>
        )}
      </p>

      <div className="mt-3">
        <Controller
          control={form.control}
          name="code"
          render={({ field }) => (
            <OtpInput
              value={field.value}
              onChange={field.onChange}
              disabled={isSubmitting || !sent.data}
              invalid={Boolean(errors.code || errors.root)}
            />
          )}
        />
      </div>

      {sent.error && !errors.root && (
        <div className="mt-4">
          <Alert>{codeErrorMessage(sent.error)}</Alert>
        </div>
      )}
      {errors.root && (
        <div className="mt-4">
          <Alert>{errors.root.message}</Alert>
        </div>
      )}

      <Button
        type="submit"
        size="lg"
        className="mt-4 w-full"
        disabled={code.length !== 6 || !sent.data}
        loading={isSubmitting}
      >
        Sign in
      </Button>

      <button
        type="button"
        onClick={resend}
        disabled={wait > 0 || resending || sent.isPending}
        className="mx-auto mt-4 text-[14px] font-semibold text-pw-text-link underline underline-offset-4 disabled:text-pw-text-secondary disabled:no-underline"
      >
        {resending
          ? "Sending…"
          : wait > 0
            ? `Send a new code in ${wait}s`
            : "Send a new code"}
      </button>

      <div className="mt-5">
        <SessionNote />
      </div>
    </form>
  );
}
