"use client";

import { LoaderCircle, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { breadcrumbsFor } from "@/config/navigation";
import { USE_SAMPLE_DATA } from "@/lib/api/client";
import { getSession, type AdminSession } from "@/lib/auth/session";
import { usePermissions } from "@/lib/auth/use-permissions";
import { useSession } from "@/lib/auth/use-session";
import { useSessionTimeout } from "@/lib/auth/use-session-timeout";
import { NoAccess, NotSuperAdmin } from "./no-access";
import { Sidebar, type PanelVariant } from "./sidebar";
import { Topbar } from "./topbar";

/** Signed in with a password and, where the API supports it, an authenticator code. */
const isComplete = (s: AdminSession | null) => s !== null && s.twoFactor !== "pending";

/**
 * Admin layout: fixed sidebar on laptops (≥1024px), slide-in drawer below that.
 * Pages render only for a fully signed-in admin whose role can open them.
 * The `super` variant is the Super admin console: its own menu and sign-in, Super admins only.
 */
export function AdminShell({ children, variant = "admin" }: { children: React.ReactNode; variant?: PanelVariant }) {
  const inConsole = variant === "super";
  const signInPath = inConsole ? "/super-admin/sign-in" : "/sign-in";
  const [menuOpen, setMenuOpen] = useState(false);
  const session = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const { access, isSuperAdmin } = usePermissions();
  const signedIn = USE_SAMPLE_DATA || isComplete(session);

  useSessionTimeout(!USE_SAMPLE_DATA && signedIn, signInPath);

  useEffect(() => {
    if (!USE_SAMPLE_DATA && !isComplete(getSession())) {
      router.replace(`${signInPath}?next=${encodeURIComponent(pathname)}`);
    }
  }, [session, pathname, router, signInPath]);

  if (!signedIn) {
    return (
      <div className="grid min-h-dvh place-items-center bg-admin-canvas">
        <p role="status" className="flex items-center gap-2 text-[14px] text-pw-text-secondary">
          <LoaderCircle className="size-4 animate-spin" aria-hidden /> Checking your session…
        </p>
      </div>
    );
  }

  const blocked = inConsole ? !isSuperAdmin : access(pathname) === "none";

  return (
    <div className="min-h-dvh bg-admin-canvas lg:grid lg:grid-cols-[256px_1fr]">
      <aside className="sticky top-0 hidden h-dvh lg:block">
        <Sidebar variant={variant} />
      </aside>

      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-pw-overlay"
            onClick={() => setMenuOpen(false)}
          />
          <div className="relative h-full w-[272px] shadow-pw-4">
            <Sidebar variant={variant} onNavigate={() => setMenuOpen(false)} />
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMenuOpen(false)}
              className="absolute top-4 right-3 rounded-pw-xs p-1.5 text-pw-brand-mist hover:text-white"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-col">
        <Topbar onOpenMenu={() => setMenuOpen(true)} />
        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-8">
          {blocked ? (
            inConsole ? (
              <NotSuperAdmin />
            ) : (
              <NoAccess label={breadcrumbsFor(pathname).at(-1) ?? "this page"} />
            )
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
