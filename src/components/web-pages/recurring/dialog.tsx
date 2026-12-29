"use client";

import { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { AiPolishButton } from "@/components/assistant/AiWriteButton";

/** Same modal shell as the booking modals (backdrop, rounded card, close button). */
export function Dialog({
  open,
  onClose,
  busy,
  title,
  subtitle,
  icon,
  footer,
  children,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  busy?: boolean;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  footer?: React.ReactNode;
  children?: React.ReactNode;
  size?: "md" | "lg";
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={busy ? undefined : onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "relative z-10 flex max-h-[calc(100dvh-1.5rem)] w-full flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-2xl animate-[fadeUp_.25s_ease_both]",
          size === "lg" ? "max-w-xl" : "max-w-lg",
        )}
      >
        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 z-10 grid h-8 w-8 cursor-pointer place-items-center rounded-full text-muted transition-colors hover:bg-smoke hover:text-title"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="overflow-y-auto overscroll-contain p-5 sm:p-7">
          <div className="mb-4 flex items-center gap-3 pr-8">
            {icon ? (
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">{icon}</span>
            ) : null}
            <div className="min-w-0">
              <h3 className="font-display text-lg font-bold text-title">{title}</h3>
              {subtitle ? <p className="text-xs text-muted">{subtitle}</p> : null}
            </div>
          </div>
          {children}
        </div>

        {footer ? <div className="border-t border-line bg-white px-5 py-4 sm:px-7">{footer}</div> : null}
      </div>
    </div>
  );
}

export function DialogButtons({
  onCancel,
  onConfirm,
  busy,
  confirmLabel,
  busyLabel,
  danger,
  icon,
  cancelLabel = "Cancel",
}: {
  onCancel: () => void;
  onConfirm: () => void;
  busy?: boolean;
  confirmLabel: string;
  busyLabel?: string;
  danger?: boolean;
  icon?: React.ReactNode;
  cancelLabel?: string;
}) {
  return (
    <div className="flex flex-col-reverse gap-2.5 *:justify-center sm:flex-row sm:items-center sm:justify-end sm:gap-3">
      <button
        type="button"
        disabled={busy}
        onClick={onCancel}
        className="cursor-pointer rounded-full border border-line bg-white px-5 py-2.5 text-xs font-semibold text-muted transition-colors hover:border-title hover:text-title sm:text-sm"
      >
        {cancelLabel}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={onConfirm}
        className={cn(
          "inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-2.5 text-xs font-semibold text-white shadow-md transition-all hover:scale-[1.02] disabled:opacity-50 sm:text-sm",
          danger ? "bg-rose-600 hover:bg-rose-700" : "bg-primary hover:bg-primary-hover",
        )}
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
        <span>{busy && busyLabel ? busyLabel : confirmLabel}</span>
      </button>
    </div>
  );
}

type ConfirmDialogProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  busy?: boolean;
  /** Show a reason box with this label and placeholder. */
  reason?: { label: string; placeholder: string };
  onConfirm: (reason: string) => void;
  icon?: React.ReactNode;
};

/** Yes / no question, optionally with a free-text reason (cleared each time it opens). */
export function ConfirmDialog(props: ConfirmDialogProps) {
  return props.open ? <ConfirmDialogBody {...props} /> : null;
}

function ConfirmDialogBody({
  open,
  onClose,
  title,
  message,
  confirmLabel,
  danger,
  busy,
  reason,
  onConfirm,
  icon,
}: ConfirmDialogProps) {
  const [text, setText] = useState("");

  return (
    <Dialog
      open={open}
      onClose={onClose}
      busy={busy}
      title={title}
      icon={icon}
      footer={
        <DialogButtons
          onCancel={onClose}
          onConfirm={() => onConfirm(text.trim())}
          busy={busy}
          confirmLabel={confirmLabel}
          danger={danger}
          cancelLabel="Go back"
        />
      }
    >
      <p className="text-sm leading-relaxed text-copy">{message}</p>
      {reason ? (
        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-semibold text-title">{reason.label}</label>
          <textarea
            rows={3}
            maxLength={500}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={reason.placeholder}
            className="w-full resize-none rounded-2xl border border-line bg-smoke/40 p-3 text-base text-title placeholder:text-muted focus:border-primary focus:bg-white focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm"
          />
          <div className="mt-2 flex justify-end">
            <AiPolishButton value={text} onChange={setText} field="short reason for the other person" />
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}
