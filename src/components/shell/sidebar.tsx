"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeftRight, Lock, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { AdminLogo } from "@/components/brand/logo";
import { Avatar } from "@/components/ui/avatar";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { isActive, navigation, superNavigation, type NavItem } from "@/config/navigation";
import { signOut, USE_SAMPLE_DATA } from "@/lib/api/client";
import { overviewQuery, type Overview } from "@/lib/api/queries";
import { useCurrentAdmin } from "@/lib/auth/current-admin";
import { usePermissions } from "@/lib/auth/use-permissions";
import { useSession } from "@/lib/auth/use-session";
import { cn } from "@/lib/cn";

/** Live queue counts for the nav badges; sample mode keeps the prototype's numbers. */
function badgeFor(item: NavItem, overview: Overview | undefined) {
  if (USE_SAMPLE_DATA) return item.badge;
  if (!overview) return undefined;
  const counts: Record<string, number> = {
    "/vets": overview.vets.pending,
    "/clinics": overview.clinics.pending,
    "/sellers": overview.sellers.pending,
    "/orders": overview.orders.awaitingAction,
    "/support": overview.openTickets,
  };
  const count = counts[item.href];
  return count ? count : undefined;
}

export type PanelVariant = "admin" | "super";

export function Sidebar({ onNavigate, variant = "admin" }: { onNavigate?: () => void; variant?: PanelVariant }) {
  const inConsole = variant === "super";
  const pathname = usePathname();
  const router = useRouter();
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const admin = useCurrentAdmin();
  const { access, can, isSuperAdmin } = usePermissions();
  const session = useSession();
  // Queue counts come from analytics; roles without it just don't get badges.
  const { data: overview } = useQuery({ ...overviewQuery(), enabled: !inConsole && !USE_SAMPLE_DATA && can("analytics:read") });
  const sections = (inConsole ? superNavigation : navigation)
    .map((section) => ({ ...section, items: section.items.filter((item) => access(item.href) !== "none") }))
    .filter((section) => section.items.length > 0);
  const twoFactorNote = USE_SAMPLE_DATA
    ? " · 2FA on"
    : session?.twoFactor === "verified"
      ? " · 2FA on"
      : session?.twoFactor === "unsupported"
        ? " · 2FA not available"
        : "";

  return (
    <div className="flex h-full flex-col bg-pw-brand-pine-ink text-pw-brand-frost">
      <div className="px-5 pt-5 pb-3">
        <Link
          href={inConsole ? "/super-admin" : "/dashboard"}
          onClick={onNavigate}
          aria-label={inConsole ? "Super admin overview" : "Pawly Admin dashboard"}
        >
          <AdminLogo superAdmin={inConsole} />
        </Link>
      </div>

      <nav aria-label={inConsole ? "Super admin" : "Main"} className="flex-1 overflow-y-auto px-3 pb-3 [scrollbar-width:thin] [scrollbar-color:var(--color-pw-brand-pine-line)_transparent]">
        {sections.map((section) => (
          <div key={section.label} className="mt-2.5 first:mt-0">
            <p className="px-3 pb-1 font-mono text-[10.5px] tracking-[0.12em] text-pw-brand-mist/80 uppercase">
              {section.label}
            </p>
            <ul className="flex flex-col gap-0.5">
              {section.items.map((item) => {
                const active = isActive(item, pathname);
                const Icon = item.icon;
                const badge = inConsole ? undefined : badgeFor(item, overview);
                const readOnly = access(item.href) === "view";
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex h-8 items-center gap-3 rounded-pw-sm px-3 text-[14.5px] transition-colors duration-pw-fast",
                        active
                          ? "bg-pw-brand-marigold font-semibold text-pw-brand-pine-ink"
                          : "text-pw-brand-frost/90 hover:bg-white/5 hover:text-white",
                      )}
                    >
                      <Icon className="size-4 shrink-0" aria-hidden strokeWidth={1.8} />
                      <span className="flex-1 truncate">{item.label}</span>
                      {badge !== undefined && (
                        <span
                          className={cn(
                            "inline-flex h-5 min-w-5 items-center px-1 justify-center rounded-full text-[11px] font-semibold",
                            item.badgeTone === "care"
                              ? "bg-pw-brand-marigold text-pw-brand-pine-ink"
                              : "bg-pw-brand-moss text-white",
                          )}
                        >
                          <span className="sr-only">, </span>
                          {badge > 99 ? "99+" : badge}
                          <span className="sr-only"> waiting</span>
                        </span>
                      )}
                      {readOnly && <Lock className="size-3.5 text-pw-brand-mist/70" aria-label="View only" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {(inConsole || isSuperAdmin) && (
        <div className="border-t border-admin-sidebar-line px-3 py-2.5">
          <Link
            href={inConsole ? "/dashboard" : "/super-admin"}
            onClick={onNavigate}
            className="flex h-8 items-center gap-3 rounded-pw-sm px-3 text-[14px] text-pw-brand-frost/90 hover:bg-white/5 hover:text-white"
          >
            <ArrowLeftRight className="size-4 shrink-0" aria-hidden strokeWidth={1.8} />
            {inConsole ? "Back to the admin panel" : "Super admin console"}
          </Link>
        </div>
      )}

      <div className="flex items-center gap-3 border-t border-admin-sidebar-line px-4 py-3.5">
        <Avatar name={admin?.name ?? "Admin"} size={34} />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[14px] font-semibold text-white">{admin?.name ?? "\u00a0"}</p>
          <p className="truncate text-[12px] text-pw-brand-mist">
            {admin ? `${admin.role}${twoFactorNote}` : "\u00a0"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmSignOut(true)}
          aria-label="Sign out"
          className="rounded-pw-xs p-1.5 text-pw-brand-mist hover:bg-white/5 hover:text-white"
        >
          <LogOut className="size-4" aria-hidden />
        </button>
        <ConfirmDialog
          open={confirmSignOut}
          title={inConsole ? "Sign out of the Super admin console?" : "Sign out of Pawly Admin?"}
          description={
            USE_SAMPLE_DATA
              ? "You’ll need your password and a 6-digit code to sign in again."
              : "You’ll need your password and a code from your authenticator app to sign in again."
          }
          confirmLabel="Sign out"
          onCancel={() => setConfirmSignOut(false)}
          onConfirm={async () => {
            setConfirmSignOut(false);
            await signOut();
            router.replace(inConsole ? "/super-admin/sign-in" : "/sign-in");
          }}
        />
      </div>
    </div>
  );
}
