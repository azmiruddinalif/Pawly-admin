"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { cn } from "@/lib/cn";

type DialogProps = {
  open: boolean;
  title: string;
  description?: React.ReactNode;
  /** While true, Escape and clicking outside don't close it. */
  busy?: boolean;
  onClose: () => void;
  className?: string;
  children: React.ReactNode;
};

/** A modal on the native <dialog> element (focus trap and Escape built in). */
export function Dialog({ open, title, description, busy, onClose, className, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
      className={cn(
        "m-auto w-[min(520px,calc(100vw-32px))] rounded-pw-xl bg-pw-bg-surface p-0 text-pw-text-primary shadow-pw-4 backdrop:bg-pw-overlay",
        className,
      )}
    >
      {open && (
        <div className="flex flex-col gap-4 p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id={titleId} className="font-display text-[22px] leading-7 font-bold tracking-[-0.015em]">
                {title}
              </h2>
              {description && (
                <div className="mt-1 text-[14.5px] leading-[22px] text-pw-text-secondary">{description}</div>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              aria-label="Close"
              className="-mt-1 -mr-2 rounded-pw-xs p-1.5 text-pw-text-secondary hover:bg-pw-bg-sunken hover:text-pw-text-primary disabled:opacity-50"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
