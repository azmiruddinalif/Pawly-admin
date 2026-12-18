import { cn } from "@/lib/cn";

const palette = [
  "bg-pw-brand-lilac text-pw-brand-lilac-ink",
  "bg-pw-brand-moss-20 text-pw-brand-moss",
  "bg-pw-brand-marigold-20 text-pw-brand-pine-ink",
  "bg-pw-brand-persimmon-20 text-pw-brand-persimmon-deep",
];

export function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

export function Avatar({ name, size = 28, className }: { name: string; size?: number; className?: string }) {
  const tone = palette[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % palette.length];
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-semibold", tone, className)}
    >
      {initialsOf(name)}
    </span>
  );
}
