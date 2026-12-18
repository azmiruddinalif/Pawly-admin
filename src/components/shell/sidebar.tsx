"use client";

import { Lock, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { AdminLogo } from "@/components/brand/logo";
import { Avatar } from "@/components/ui/avatar";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { navigation } from "@/config/navigation";
import { cn } from "@/lib/cn";
import { currentAdmin } from "@/lib/sample-data";

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  return (
    <div className="flex h-full flex-col bg-pw-brand-pine-ink text-pw-brand-frost">
      <div className="px-5 pt-5 pb-3">
        <Link href="/dashboard" onClick={onNavigate} aria-label="Pawly Admin dashboard">
          <AdminLogo />
        </Link>
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 pb-3 [scrollbar-width:thin] [scrollbar-color:var(--color-pw-brand-pine-line)_transparent]">
        {navigation.map((section) => (
          <div key={section.label} className="mt-2.5 first:mt-0">
            <p className="px-3 pb-1 font-mono text-[10.5px] tracking-[0.12em] text-pw-brand-mist/80 uppercase">
              {section.label}
            </p>
            <ul className="flex flex-col gap-0.5">
              {section.items.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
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
                      {item.badge !== undefined && (
                        <span
                          className={cn(
                            "inline-flex size-5 items-center justify-center rounded-full text-[11px] font-semibold",
                            item.badgeTone === "care"
                              ? "bg-pw-brand-marigold text-pw-brand-pine-ink"
                              : "bg-pw-brand-moss text-white",
                          )}
                        >
                          <span className="sr-only">, </span>
                          {item.badge}
                          <span className="sr-only"> waiting</span>
                        </span>
                      )}
                      {item.restricted && (
                        <Lock className="size-3.5 text-pw-brand-mist/70" aria-label="Restricted" />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="flex items-center gap-3 border-t border-admin-sidebar-line px-4 py-3.5">
        <Avatar name={currentAdmin.name} size={34} />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[14px] font-semibold text-white">{currentAdmin.name}</p>
          <p className="truncate text-[12px] text-pw-brand-mist">{currentAdmin.role} · 2FA on</p>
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
          title="Sign out of Pawly Admin?"
          description="You’ll need your password and a 6-digit code to sign in again."
          confirmLabel="Sign out"
          onCancel={() => setConfirmSignOut(false)}
          onConfirm={() => {
            setConfirmSignOut(false);
            router.push("/sign-in");
          }}
        />
      </div>
    </div>
  );
}
