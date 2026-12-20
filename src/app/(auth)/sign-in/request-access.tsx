"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CheckCircle2, KeyRound } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { ROLE_LABELS, ROLE_SUMMARIES } from "@/config/permissions";
import {
  REQUESTABLE_ROLES,
  requestAccess,
  type RequestableRole,
} from "@/lib/api/access-requests";
import { cn } from "@/lib/cn";

const schema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Enter your full name")
    .max(100, "Names are at most 100 characters"),
  email: z
    .string()
    .trim()
    .min(1, "Enter your email")
    .pipe(z.email("Enter a valid email address")),
  requestedRole: z.enum(REQUESTABLE_ROLES, {
    message: "Choose the access you need",
  }),
  reason: z
    .string()
    .trim()
    .min(10, "Say in a sentence why you need access")
    .max(500, "Keep it under 500 characters"),
});
type Values = z.infer<typeof schema>;

/** "Request access" under the sign-in form: emails every Super admin. */
export function RequestAccess() {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: "",
      email: "",
      requestedRole: undefined,
      reason: "",
    },
  });
  const { errors, isSubmitting } = form.formState;
  const chosen = useWatch({ control: form.control, name: "requestedRole" });

  function close() {
    setOpen(false);
    setSent(false);
    form.reset();
  }

  return (
    <>
      <Button
        variant="secondary"
        className="w-full max-w-105"
        onClick={() => setOpen(true)}
      >
        <KeyRound className="size-4" aria-hidden /> Request access
      </Button>

      <Dialog
        open={open}
        title="Request access"
        description="A Super admin gets an email with your request. If they approve it, you’ll get an email with how to sign in."
        busy={isSubmitting}
        onClose={close}
      >
        {sent ? (
          <div className="flex flex-col gap-4">
            <p
              role="status"
              className="flex gap-2 rounded-pw-md bg-pw-accent-success-soft px-3.5 py-3 text-[14px]"
            >
              <CheckCircle2
                className="mt-0.5 size-4 shrink-0 text-pw-accent-success"
                aria-hidden
              />
              Request sent. If it can be approved, a Super admin will get back
              to you by email.
            </p>
            <div className="flex justify-end">
              <Button onClick={close}>Done</Button>
            </div>
          </div>
        ) : (
          <form
            noValidate
            className="flex flex-col gap-4"
            onSubmit={form.handleSubmit(async (values) => {
              try {
                await requestAccess(values);
                setSent(true);
              } catch (e) {
                form.setError("root", {
                  message:
                    e instanceof Error
                      ? e.message
                      : "Couldn’t send. Try again.",
                });
              }
            })}
          >
            <Field label="Full name" error={errors.fullName?.message}>
              {(a11y) => (
                <Input
                  {...a11y}
                  {...form.register("fullName")}
                  autoComplete="name"
                  className="h-11"
                />
              )}
            </Field>
            <Field
              label="Email"
              error={errors.email?.message}
              hint="Where we’ll reply. It becomes your sign-in."
            >
              {(a11y) => (
                <Input
                  {...a11y}
                  {...form.register("email")}
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="h-11"
                />
              )}
            </Field>

            <fieldset className="flex flex-col gap-2">
              <legend className="eyebrow mb-2">Access you need</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {REQUESTABLE_ROLES.map((r: RequestableRole) => (
                  <label
                    key={r}
                    className={cn(
                      "flex cursor-pointer gap-2.5 rounded-pw-md border px-3 py-2.5",
                      chosen === r
                        ? "border-pw-border-focus bg-admin-field"
                        : "border-pw-border-subtle",
                    )}
                  >
                    <input
                      type="radio"
                      value={r}
                      {...form.register("requestedRole")}
                      className="mt-1 accent-pw-brand-pine"
                    />
                    <span className="leading-tight">
                      <span className="block text-[14px] font-semibold">
                        {ROLE_LABELS[r]}
                      </span>
                      <span className="block text-[12.5px] text-pw-text-secondary">
                        {ROLE_SUMMARIES[r]}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
              {errors.requestedRole && (
                <p className="text-[13px] text-pw-text-danger">
                  {errors.requestedRole.message}
                </p>
              )}
            </fieldset>

            <Field label="Why you need it" error={errors.reason?.message}>
              {(a11y) => (
                <textarea
                  {...a11y}
                  {...form.register("reason")}
                  rows={3}
                  placeholder="e.g. I’m joining the support team and will handle refund tickets."
                  className="w-full rounded-pw-md border border-pw-brand-hairline-strong/70 bg-admin-field px-4 py-3 text-[15px] placeholder:text-pw-brand-stone focus:border-pw-border-focus focus:outline-none aria-invalid:border-pw-danger"
                />
              )}
            </Field>

            {errors.root && (
              <p
                role="alert"
                className="flex gap-2 rounded-pw-md bg-pw-danger-soft px-3.5 py-3 text-[14px] text-pw-text-danger"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                {errors.root.message}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={close}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" loading={isSubmitting}>
                Send request
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </>
  );
}
