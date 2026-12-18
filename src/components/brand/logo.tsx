import { cn } from "@/lib/cn";

/** Pawly mark: a paw on a pine tile with the brand's multi-colour toes. */
export function LogoMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden
      className={cn("shrink-0", className)}
    >
      <rect width="32" height="32" rx="8" fill="#2F5A47" />
      <ellipse cx="9.2" cy="14" rx="2.4" ry="3" fill="#F5B53F" transform="rotate(-18 9.2 14)" />
      <ellipse cx="13.6" cy="9.6" rx="2.4" ry="3.1" fill="#A897F7" />
      <ellipse cx="18.6" cy="9.6" rx="2.4" ry="3.1" fill="#F26A44" />
      <ellipse cx="23" cy="14" rx="2.4" ry="3" fill="#48BFE3" transform="rotate(18 23 14)" />
      <path
        d="M16 15.2c-3.4 0-6.6 3.6-6.6 6.4 0 2.2 1.7 3.3 3.6 3.3 1.3 0 2-.6 3-.6s1.7.6 3 .6c1.9 0 3.6-1.1 3.6-3.3 0-2.8-3.2-6.4-6.6-6.4Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

/** Wordmark with the panel tag: "Admin", or "Super admin" in lilac for the console. */
export function AdminLogo({ inverse = true, superAdmin = false }: { inverse?: boolean; superAdmin?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark />
      <span
        className={cn(
          "font-display text-[18px] font-bold tracking-[-0.02em]",
          inverse ? "text-white" : "text-pw-text-primary",
        )}
      >
        Pawly
      </span>
      <span
        className={cn(
          "rounded-pw-xs px-1.5 py-px text-[11px] leading-4 font-semibold",
          superAdmin ? "bg-pw-brand-lilac text-pw-brand-pine-ink" : "bg-pw-brand-marigold text-pw-brand-pine-ink",
        )}
      >
        {superAdmin ? "Super admin" : "Admin"}
      </span>
    </span>
  );
}
