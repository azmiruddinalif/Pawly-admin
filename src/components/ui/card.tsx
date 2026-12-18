import { cn } from "@/lib/cn";

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <section
      className={cn(
        "rounded-pw-lg border border-pw-border-subtle bg-pw-bg-surface shadow-pw-1",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function CardHeader({
  title,
  meta,
  action,
}: {
  title: string;
  meta?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-pw-border-subtle px-5 py-4">
      <h2 className="font-display text-[20px] leading-7 font-semibold tracking-[-0.01em]">{title}</h2>
      {meta && <div className="text-[13px] text-pw-text-secondary">{meta}</div>}
      {action}
    </header>
  );
}
