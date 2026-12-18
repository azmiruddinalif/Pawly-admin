"use client";

import { LoaderCircle, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { USE_SAMPLE_DATA } from "@/lib/api/client";
import { getSession } from "@/lib/auth/session";
import { useSession } from "@/lib/auth/use-session";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

/**
 * Admin layout: fixed sidebar on laptops (≥1024px), slide-in drawer below that.
 * Pages render only for a signed-in admin; anyone else is sent to sign in.
 */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const session = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const signedIn = USE_SAMPLE_DATA || session !== null;

  useEffect(() => {
    if (!USE_SAMPLE_DATA && !getSession()) {
      router.replace(`/sign-in?next=${encodeURIComponent(pathname)}`);
    }
  }, [session, pathname, router]);

  if (!signedIn) {
    return (
      <div className="grid min-h-dvh place-items-center bg-admin-canvas">
        <p role="status" className="flex items-center gap-2 text-[14px] text-pw-text-secondary">
          <LoaderCircle className="size-4 animate-spin" aria-hidden /> Checking your session…
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-admin-canvas lg:grid lg:grid-cols-[256px_1fr]">
      <aside className="sticky top-0 hidden h-dvh lg:block">
        <Sidebar />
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
            <Sidebar onNavigate={() => setMenuOpen(false)} />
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
        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
