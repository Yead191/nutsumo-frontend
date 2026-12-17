"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronRight,
  Headphones,
  ReceiptText,
  RotateCcw,
  Scale,
  ShieldCheck,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";

export const SAFETY_TAGLINE = "Your Work. Your Payment. Your Protection. All on Nutsumo.";

export type SafetyAudience = "customer" | "pro";

const ACK_KEY = (who: SafetyAudience) => `nutsumo.safetyNotice.v1.${who}`;
/** Closed without "Don't show this again": stay quiet until the next visit. */
const SESSION_KEY = (who: SafetyAudience) => `nutsumo.safetyNotice.v1.${who}.session`;

export const PROTECTIONS: Record<
  SafetyAudience,
  { icon: LucideIcon; title: string; text: string }[]
> = {
  customer: [
    { icon: Headphones, title: "Customer support", text: "Our team helps you before, during and after every job." },
    { icon: ShieldCheck, title: "Payment protection", text: "Your money is held in escrow until you approve the work." },
    { icon: RotateCcw, title: "Cancellations & refunds", text: "Cancellations and refunds are handled for you." },
    { icon: Scale, title: "Dispute resolution", text: "If something goes wrong, Nutsumo reviews it fairly." },
    { icon: ReceiptText, title: "Secure payment records", text: "Every payment has a receipt and a record you can check." },
  ],
  pro: [
    { icon: Wallet, title: "Guaranteed payment", text: "Customers pay into escrow before you start: no chasing money." },
    { icon: Headphones, title: "Pro support", text: "Our team backs you up when a job gets difficult." },
    { icon: RotateCcw, title: "Cancellation protection", text: "Late cancellations and no-shows are handled by Nutsumo." },
    { icon: Scale, title: "Dispute resolution", text: "Disagreements are reviewed fairly, with your evidence." },
    { icon: ReceiptText, title: "Payment records", text: "Every payout is recorded for your earnings and taxes." },
  ],
};

const COPY: Record<SafetyAudience, { title: string; intro: string; warning: string }> = {
  customer: {
    title: "Important Safety Notice",
    intro: "For your protection, always book and pay your professional through Nutsumo.",
    warning: "Bookings and payments made outside Nutsumo are not covered by:",
  },
  pro: {
    title: "Important Safety Notice",
    intro: "Keep every customer and every payment on Nutsumo. It's how we protect your work and your earnings.",
    warning: "Jobs or payments taken outside Nutsumo are not covered by:",
  },
};

function readStorage(store: "local" | "session", key: string) {
  try {
    return (store === "local" ? window.localStorage : window.sessionStorage).getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(store: "local" | "session", key: string, value: string) {
  try {
    (store === "local" ? window.localStorage : window.sessionStorage).setItem(key, value);
  } catch {
    // Private mode or storage disabled: the notice simply shows again next time.
  }
}

/**
 * Shows the first-time safety notice once. "Don't show this again" (default)
 * saves it in localStorage; unchecked, it stays hidden for this visit only.
 */
export function SafetyNoticeGate({ audience }: { audience: SafetyAudience }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (readStorage("local", ACK_KEY(audience)) || readStorage("session", SESSION_KEY(audience))) {
      return;
    }
    const timer = window.setTimeout(() => setVisible(true), 900);
    return () => window.clearTimeout(timer);
  }, [audience]);

  return (
    <SafetyNoticeModal
      audience={audience}
      open={visible}
      onClose={(remember) => {
        setVisible(false);
        if (remember) writeStorage("local", ACK_KEY(audience), new Date().toISOString());
        else writeStorage("session", SESSION_KEY(audience), "1");
      }}
    />
  );
}

export function SafetyNoticeModal({
  audience,
  open,
  onClose,
}: {
  audience: SafetyAudience;
  open: boolean;
  onClose: (remember: boolean) => void;
}) {
  const [remember, setRemember] = useState(true);
  const copy = COPY[audience];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose(remember);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, remember, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-xs"
        onClick={() => onClose(remember)}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="safety-notice-title"
        className="relative z-10 flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[460px] flex-col overflow-hidden rounded-[28px] bg-white shadow-2xl animate-[fadeUp_.35s_ease_both]"
      >
        <div className="overflow-y-auto overscroll-contain">
          <div className="relative bg-linear-to-br from-[#FF5A78] via-primary to-[#E0284E] px-5 pb-5 pt-5 sm:px-6">
            <button
              type="button"
              onClick={() => onClose(remember)}
              aria-label="Close"
              className="absolute right-3.5 top-3.5 grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-3 pr-9">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/20 text-white">
                <ShieldCheck className="h-6 w-6" strokeWidth={2.2} />
              </span>
              <h2 id="safety-notice-title" className="font-display text-xl font-bold leading-tight text-white!">
                {copy.title}
              </h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-white/90">{copy.intro}</p>
          </div>

          <div className="px-5 pb-4 pt-4 sm:px-6">
            <p className="text-sm font-semibold text-title">{copy.warning}</p>
            <ul className="mt-3 space-y-2">
              {PROTECTIONS[audience].map((p, i) => (
                <li
                  key={p.title}
                  className="flex items-center gap-3 rounded-2xl bg-surface/70 px-3 py-2 animate-[fadeUp_.35s_ease_both]"
                  style={{ animationDelay: `${120 + i * 60}ms` }}
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-primary">
                    <p.icon className="h-[18px] w-[18px]" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-semibold leading-snug text-title">{p.title}</span>
                    <span className="block text-xs leading-snug text-copy">{p.text}</span>
                  </span>
                </li>
              ))}
            </ul>

            {audience === "pro" ? (
              <p className="mt-3 text-xs leading-relaxed text-copy">
                Asking customers to pay you directly or moving them off Nutsumo can lead to account restrictions.
              </p>
            ) : null}

            <p className="mt-4 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3 text-center text-[13px] font-bold leading-snug text-primary">
              {SAFETY_TAGLINE}
            </p>
          </div>
        </div>

        <div className="border-t border-line bg-white px-5 pb-4 pt-3 sm:px-6">
          <label className="inline-flex cursor-pointer select-none items-center gap-2.5">
            <input
              type="checkbox"
              className="peer sr-only"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            <span
              className={cn(
                "grid h-5 w-5 place-items-center rounded-md border-[1.5px] transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40",
                remember ? "border-primary bg-primary text-white" : "border-line bg-white",
              )}
            >
              {remember ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : null}
            </span>
            <span className="text-[13px] text-title">Don&apos;t show this again</span>
          </label>

          <button
            type="button"
            onClick={() => onClose(remember)}
            className="mt-3 inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-white shadow-md transition-all hover:bg-primary-hover active:scale-[0.99]"
          >
            <ShieldCheck className="h-4 w-4" />
            I Understand – Continue Safely
          </button>
          <Link
            href="/safety"
            onClick={() => onClose(remember)}
            className="mt-1 block py-1.5 text-center text-[13px] font-semibold text-copy transition-colors hover:text-primary"
          >
            Visit the Safety Centre
          </Link>
        </div>
      </div>
    </div>
  );
}

/** Small green reminder shown right before a payment or booking is confirmed. */
export function SafetyReminder({ text, className }: { text?: string; className?: string }) {
  return (
    <Link
      href="/safety"
      target="_blank"
      className={cn(
        "group flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-left transition-colors hover:bg-emerald-100/70",
        className,
      )}
    >
      <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
      <span className="min-w-0 flex-1 text-xs leading-snug text-copy">
        {text ?? "Pay only through Nutsumo. Off-platform payments aren't covered by escrow, refunds or dispute help."}
      </span>
      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
