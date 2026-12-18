import { Loader2 } from "lucide-react";
import { forwardRef } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "accent" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary:
    "bg-pw-action-primary-bg text-pw-action-primary-fg hover:bg-pw-brand-pine disabled:bg-pw-action-disabled-bg disabled:text-pw-action-disabled-fg",
  accent:
    "bg-pw-action-accent-bg text-pw-action-accent-fg hover:brightness-95 disabled:bg-pw-action-disabled-bg disabled:text-pw-action-disabled-fg",
  secondary:
    "bg-pw-bg-surface text-pw-text-primary border border-pw-brand-hairline-strong hover:bg-pw-bg-sunken disabled:text-pw-action-disabled-fg",
  ghost: "text-pw-text-primary hover:bg-pw-bg-sunken disabled:text-pw-action-disabled-fg",
  danger:
    "bg-pw-danger text-white hover:bg-pw-brand-persimmon-deep disabled:bg-pw-action-disabled-bg disabled:text-pw-action-disabled-fg",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px] rounded-pw-sm",
  md: "h-10 px-4 text-[14px] rounded-pw-sm",
  lg: "h-12 px-5 text-[15px] rounded-pw-md",
};

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading, className, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap transition-colors duration-pw-fast disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
});
