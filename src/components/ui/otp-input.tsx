"use client";

import { useRef } from "react";
import { cn } from "@/lib/cn";

type OtpInputProps = {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  disabled?: boolean;
  invalid?: boolean;
  "aria-describedby"?: string;
};

/** Six single-digit boxes that behave like one field (typing, paste, backspace, arrows). */
export function OtpInput({ value, onChange, length = 6, disabled, invalid, ...aria }: OtpInputProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  function focus(i: number) {
    refs.current[Math.max(0, Math.min(length - 1, i))]?.focus();
  }

  function setAt(i: number, digit: string) {
    const next = digits.slice();
    next[i] = digit;
    onChange(next.join("").slice(0, length));
  }

  return (
    <div role="group" aria-label="6-digit code" className="flex gap-2">
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          aria-label={`Digit ${i + 1}`}
          aria-invalid={invalid}
          aria-describedby={aria["aria-describedby"]}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={1}
          disabled={disabled}
          value={digit}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => {
            const d = e.target.value.replace(/\D/g, "").slice(-1);
            if (!d) return;
            setAt(i, d);
            focus(i + 1);
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace") {
              e.preventDefault();
              if (digit) setAt(i, "");
              else if (i > 0) {
                setAt(i - 1, "");
                focus(i - 1);
              }
            } else if (e.key === "ArrowLeft") focus(i - 1);
            else if (e.key === "ArrowRight") focus(i + 1);
          }}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
            if (!pasted) return;
            e.preventDefault();
            onChange(pasted);
            focus(pasted.length);
          }}
          className={cn(
            "h-14 w-full min-w-0 rounded-pw-md border bg-admin-field text-center font-mono text-[22px] font-medium text-pw-text-primary transition-colors duration-pw-fast focus:border-pw-border-focus focus:outline-none disabled:opacity-60",
            invalid ? "border-pw-danger" : "border-pw-brand-hairline-strong/70",
          )}
        />
      ))}
    </div>
  );
}
