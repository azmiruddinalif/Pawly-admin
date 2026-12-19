"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { AlertCircle, Copy } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { USE_SAMPLE_DATA } from "@/lib/api/client";
import { getTwoFactorStatus, regenerateBackupCodes } from "@/lib/api/two-factor";

function Rule({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-pw-border-subtle py-3.5 first:border-0 first:pt-0">
      <div className="min-w-[240px] flex-1">
        <p className="font-semibold">{title}</p>
        <p className="text-[13.5px] text-pw-text-secondary">{body}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-[14px]">{children}</div>
    </div>
  );
}

/** The sign-in rules (fixed by the API) and the admin's own backup codes. */
export function SessionsCard() {
  const status = useQuery({
    queryKey: ["auth", "2fa", "mine"],
    queryFn: getTwoFactorStatus,
    enabled: !USE_SAMPLE_DATA,
    retry: false,
  });
  const [confirming, setConfirming] = useState(false);
  const [copied, setCopied] = useState(false);
  const regenerate = useMutation({
    mutationFn: regenerateBackupCodes,
    onSuccess: () => {
      setConfirming(false);
      void status.refetch();
    },
  });
  const left = USE_SAMPLE_DATA ? 9 : status.data?.backupCodesLeft;

  return (
    <Card>
      <CardHeader title="Sign-in and sessions" meta="Applies to every Pawly Admin account" />
      <div className="flex flex-col p-5">
        <Rule title="Two-step verification" body="Required for everyone, and can’t be turned off.">
          <Badge tone="success">Required</Badge>
        </Rule>
        <Rule title="Methods" body="SMS codes aren’t allowed: SIM swaps make them unsafe for admins.">
          <Badge tone="success">Authenticator app</Badge>
          <Badge tone="success">Backup codes · 10 each</Badge>
          <Badge tone="danger">SMS</Badge>
        </Rule>
        <Rule title="Sign out when idle" body="After this long with no activity.">
          <span className="font-semibold">30 minutes</span>
        </Rule>
        <Rule title="Longest session" body="Then everyone signs in with a code again. No “remember this device”.">
          <span className="font-semibold">12 hours</span>
        </Rule>
        <Rule
          title="Lock after wrong codes"
          body="5 wrong codes lock two-step sign-in for 30 minutes. A Super admin can reset it."
        >
          <span className="font-semibold">5 tries · 30 min</span>
        </Rule>
        <Rule
          title="Your backup codes"
          body={
            left === undefined
              ? status.data === null
                ? "Two-step verification isn’t available on this server yet."
                : "Checking…"
              : `${left} of 10 left. Make new ones if you’ve used most of them or think they’ve been seen.`
          }
        >
          <Button
            variant="secondary"
            disabled={USE_SAMPLE_DATA || !status.data?.enabled}
            onClick={() => setConfirming(true)}
          >
            Make new backup codes
          </Button>
        </Rule>
        <p className="mt-2 text-[13px] text-pw-text-secondary">
          These rules are set by the Pawly API and can&rsquo;t be changed here.
        </p>
      </div>

      <ConfirmDialog
        open={confirming}
        title="Make new backup codes?"
        description={
          <>
            Your current backup codes stop working straight away.
            {regenerate.error && (
              <span role="alert" className="mt-3 flex gap-2 text-pw-text-danger">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden /> {regenerate.error.message}
              </span>
            )}
          </>
        }
        confirmLabel="Make new codes"
        loading={regenerate.isPending}
        onCancel={() => setConfirming(false)}
        onConfirm={() => regenerate.mutate()}
      />
      <Dialog
        open={Boolean(regenerate.data)}
        title="Your new backup codes"
        description="Each code signs you in once. This is the only time they’re shown."
        onClose={() => {
          regenerate.reset();
          setCopied(false);
        }}
      >
        <ul className="grid grid-cols-2 gap-x-6 gap-y-1.5 rounded-pw-md bg-admin-field px-5 py-4 font-mono text-[15px] tracking-[0.08em]">
          {regenerate.data?.backupCodes.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <div className="flex justify-end gap-2">
          <Button
            variant="secondary"
            onClick={async () => {
              await navigator.clipboard.writeText(regenerate.data?.backupCodes.join("\n") ?? "");
              setCopied(true);
            }}
          >
            <Copy className="size-4" aria-hidden /> {copied ? "Copied" : "Copy"}
          </Button>
          <Button
            onClick={() => {
              regenerate.reset();
              setCopied(false);
            }}
          >
            I&rsquo;ve saved them
          </Button>
        </div>
      </Dialog>
    </Card>
  );
}
