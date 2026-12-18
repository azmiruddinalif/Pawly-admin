"use client";

import { Bell, Menu, Search } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { breadcrumbsFor } from "@/config/navigation";

export function Topbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const pathname = usePathname();
  const crumbs = breadcrumbsFor(pathname);
  const searchRef = useRef<HTMLInputElement>(null);

  // Ctrl/Cmd + K focuses global search.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-20 flex h-[60px] items-center gap-4 border-b border-pw-border-subtle bg-pw-bg-surface/95 px-4 backdrop-blur lg:px-8">
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label="Open navigation"
        className="-ml-1 rounded-pw-xs p-2 text-pw-text-primary hover:bg-pw-bg-sunken lg:hidden"
      >
        <Menu className="size-5" aria-hidden />
      </button>

      <nav aria-label="Breadcrumb" className="min-w-0">
        <ol className="flex items-center gap-2 font-mono text-[12.5px] text-pw-text-secondary">
          {crumbs.map((crumb, i) => (
            <li key={crumb} className="flex items-center gap-2 truncate">
              {i > 0 && <span aria-hidden>/</span>}
              <span aria-current={i === crumbs.length - 1 ? "page" : undefined} className={i === crumbs.length - 1 ? "text-pw-text-primary" : undefined}>
                {crumb}
              </span>
            </li>
          ))}
        </ol>
      </nav>

      <div className="ml-auto flex items-center gap-3">
        <label className="relative hidden w-[min(466px,36vw)] items-center md:flex">
          <span className="sr-only">Search people, orders, bookings or IDs</span>
          <Search className="pointer-events-none absolute left-3.5 size-4 text-pw-text-secondary" aria-hidden />
          <input
            ref={searchRef}
            type="search"
            placeholder="Search people, orders, bookings or IDs"
            className="h-10 w-full rounded-pw-sm border border-transparent bg-admin-field pr-20 pl-10 text-[14px] placeholder:text-pw-text-secondary focus:border-pw-border-focus focus:outline-none"
          />
          <kbd className="pointer-events-none absolute right-2.5 rounded-pw-xs border border-pw-border-subtle bg-pw-bg-surface px-1.5 py-0.5 font-mono text-[11px] text-pw-text-secondary">
            Ctrl K
          </kbd>
        </label>

        <span className="inline-flex items-center gap-1.5 rounded-pw-pill bg-pw-accent-success-soft px-3 py-1 text-[12.5px] font-semibold text-pw-brand-pine">
          <span className="size-1.5 rounded-full bg-pw-accent-success" aria-hidden />
          Live
        </span>

        <button
          type="button"
          aria-label="Notifications, 1 unread"
          className="relative inline-flex size-10 items-center justify-center rounded-pw-sm border border-pw-border-subtle bg-pw-bg-surface hover:bg-pw-bg-sunken"
        >
          <Bell className="size-[18px]" aria-hidden />
          <span className="absolute top-2 right-2.5 size-2 rounded-full bg-pw-brand-coral ring-2 ring-pw-bg-surface" />
        </button>
      </div>
    </header>
  );
}
