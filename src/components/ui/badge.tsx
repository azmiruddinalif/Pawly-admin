import { cn } from "@/lib/cn";

export type BadgeTone = "care" | "ai" | "danger" | "success" | "neutral";

const tones: Record<BadgeTone, string> = {
  care: "bg-pw-accent-care-soft text-pw-text-primary",
  ai: "bg-pw-accent-ai-soft text-pw-brand-lilac-ink",
  danger: "bg-pw-danger-soft text-pw-text-danger",
  success: "bg-pw-accent-success-soft text-pw-accent-success",
  neutral: "bg-pw-brand-sage text-pw-text-secondary",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-pw-xs px-2 py-0.5 text-[12px] leading-4 font-medium whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
