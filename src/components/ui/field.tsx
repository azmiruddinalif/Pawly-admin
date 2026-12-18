import { forwardRef, useId } from "react";
import { cn } from "@/lib/cn";

export const inputClass =
  "h-12 w-full rounded-pw-md border border-pw-brand-hairline-strong/70 bg-admin-field px-4 text-[15px] text-pw-text-primary placeholder:text-pw-brand-stone transition-colors duration-pw-fast hover:border-pw-border-strong focus:border-pw-border-focus focus:outline-none aria-[invalid=true]:border-pw-danger";

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn(inputClass, className)} {...props} />;
  },
);

type FieldProps = {
  label: string;
  error?: string;
  hint?: string;
  /** Extra control on the label row, e.g. "Forgot password?". */
  aside?: React.ReactNode;
  children: (props: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => React.ReactNode;
};

/** Label + control + error message, wired up for screen readers. */
export function Field({ label, error, hint, aside, children }: FieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error ?? hint;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="eyebrow">
          {label}
        </label>
        {aside}
      </div>
      {children({
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": message ? messageId : undefined,
      })}
      {message && (
        <p
          id={messageId}
          className={cn("text-[13px]", error ? "text-pw-text-danger" : "text-pw-text-secondary")}
        >
          {message}
        </p>
      )}
    </div>
  );
}
