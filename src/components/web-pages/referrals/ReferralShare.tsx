"use client";

import * as React from "react";
import { Check, Copy, Gift, Mail, MessageSquareText, Share2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/cn";
import {
  logReferralInviteAction,
  type ReferralInviteChannel,
} from "@/helpers/next-fetch/apiActions/referralActions";

const noopSubscribe = () => () => {};

type IconProps = { className?: string };

function WhatsAppIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 21.5h-.01a9.42 9.42 0 0 1-4.8-1.32l-.35-.2-3.57.93.95-3.48-.22-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.24-9.44 9.45-9.44a9.4 9.4 0 0 1 9.44 9.45c0 5.2-4.24 9.44-9.45 9.44zm8.04-17.48A11.3 11.3 0 0 0 12.05.7C5.78.7.68 5.8.68 12.06c0 2 .52 3.96 1.52 5.68L.58 23.7l6.1-1.6a11.33 11.33 0 0 0 5.37 1.37h.01c6.26 0 11.36-5.1 11.37-11.37 0-3.03-1.18-5.89-3.34-8.04z" />
    </svg>
  );
}

function FacebookIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.95.93-1.95 1.89v2.25h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z" />
    </svg>
  );
}

function XIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64z" />
    </svg>
  );
}

function TelegramIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M11.94 0A12 12 0 1 0 24 12 12 12 0 0 0 11.94 0zm5.89 8.18-1.97 9.29c-.15.66-.54.82-1.09.51l-3-2.21-1.45 1.4c-.16.16-.3.3-.61.3l.21-3.05 5.56-5.02c.24-.21-.05-.33-.38-.12l-6.87 4.33-2.96-.92c-.64-.2-.66-.64.14-.95l11.57-4.46c.54-.2 1.01.13.85.9z" />
    </svg>
  );
}

type Channel = {
  key: ReferralInviteChannel;
  label: string;
  icon: React.ComponentType<IconProps>;
  className: string;
  href: (link: string, message: string, messageNoLink: string) => string;
};

const CHANNELS: Channel[] = [
  {
    key: "WHATSAPP",
    label: "WhatsApp",
    icon: WhatsAppIcon,
    className: "bg-[#25D366] text-white hover:bg-[#1ebe5b]",
    href: (_l, m) => `https://wa.me/?text=${encodeURIComponent(m)}`,
  },
  {
    key: "SMS",
    label: "SMS",
    icon: MessageSquareText,
    className: "bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/20",
    href: (_l, m) => `sms:?&body=${encodeURIComponent(m)}`,
  },
  {
    key: "FACEBOOK",
    label: "Facebook",
    icon: FacebookIcon,
    className: "bg-[#1877F2] text-white hover:bg-[#0f66d8]",
    href: (l) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(l)}`,
  },
  {
    key: "X",
    label: "X",
    icon: XIcon,
    className: "bg-black text-white hover:bg-neutral-800",
    href: (_l, m) => `https://x.com/intent/post?text=${encodeURIComponent(m)}`,
  },
  {
    key: "TELEGRAM",
    label: "Telegram",
    icon: TelegramIcon,
    className: "bg-[#229ED9] text-white hover:bg-[#1a8bc0]",
    href: (l, _m, t) =>
      `https://t.me/share/url?url=${encodeURIComponent(l)}&text=${encodeURIComponent(t)}`,
  },
  {
    key: "EMAIL",
    label: "Email",
    icon: Mail,
    className: "bg-white text-title ring-1 ring-line hover:ring-primary hover:text-primary",
    href: (_l, m) =>
      `mailto:?subject=${encodeURIComponent("Join me on Nutsumo")}&body=${encodeURIComponent(m)}`,
  },
];

/** Counts a share/copy for "invitations sent". Never blocks or surfaces errors. */
function logInvite(channel: ReferralInviteChannel) {
  logReferralInviteAction(channel).catch(() => {});
}

export function ReferralShare({
  referralCode,
  referralLink,
  shareMessage,
  headline,
}: {
  referralCode: string;
  referralLink: string;
  shareMessage: string;
  headline: string;
}) {
  const [copied, setCopied] = React.useState<"link" | "code" | null>(null);
  const message = shareMessage || `Join me on Nutsumo. Sign up with my link: ${referralLink}`;
  const messageNoLink = message.replace(referralLink, "").replace(/[\s:]+$/, "").trim();
  // Native share sheet exists only in some browsers (false during SSR).
  const canShare = React.useSyncExternalStore(
    noopSubscribe,
    () => typeof navigator.share === "function",
    () => false,
  );

  const copy = async (value: string, what: "link" | "code") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(what);
      logInvite("COPY");
      toast.success(what === "link" ? "Referral link copied" : "Referral code copied");
      setTimeout(() => setCopied(null), 2000);
    } catch {
      toast.error("Couldn't copy. Please copy it manually.");
    }
  };

  const nativeShare = async () => {
    try {
      await navigator.share({ title: "Join me on Nutsumo", text: messageNoLink, url: referralLink });
      logInvite("SHARE");
    } catch {
      // The person closed the share sheet.
    }
  };

  return (
    <section className="relative overflow-hidden rounded-[20px] bg-ink p-5 text-white sm:p-7">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/40 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-accent/20 blur-3xl"
      />

      <div className="relative">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/70">
          <Gift className="h-4 w-4 text-accent" /> Your invite
        </p>
        <h2 className="mt-2 max-w-2xl font-display text-xl font-bold leading-snug text-white sm:text-2xl">{headline}</h2>

        <div className="mt-5 grid gap-3 xl:grid-cols-[minmax(0,1fr)_auto]">
          <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
            <input
              readOnly
              value={referralLink}
              onFocus={(e) => e.currentTarget.select()}
              aria-label="Referral link"
              className="h-[50px] min-w-0 flex-1 rounded-[10px] border border-white/15 bg-white/10 px-4 text-sm text-white outline-none placeholder:text-white/50"
            />
            <button
              type="button"
              onClick={() => copy(referralLink, "link")}
              className="inline-flex h-[50px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
            >
              {copied === "link" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied === "link" ? "Copied" : "Copy link"}
            </button>
          </div>

          <button
            type="button"
            onClick={() => copy(referralCode, "code")}
            aria-label="Copy referral code"
            className="inline-flex h-[50px] min-w-0 cursor-pointer items-center justify-center gap-3 rounded-[10px] border border-dashed border-white/40 bg-white/5 px-4 transition-colors hover:bg-white/10"
          >
            <span className="text-[11px] font-medium uppercase tracking-wide text-white/60">Code</span>
            <span className="min-w-0 truncate font-display text-lg font-semibold tracking-[0.12em] sm:tracking-[0.18em]">{referralCode}</span>
            {copied === "code" ? <Check className="h-4 w-4 shrink-0" /> : <Copy className="h-4 w-4 shrink-0 text-white/70" />}
          </button>
        </div>

        <div className="mt-5">
          <p className="mb-2 text-xs font-medium text-white/70">Share with</p>
          <div className="flex flex-wrap gap-2">
            {CHANNELS.map((c) => {
              const Icon = c.icon;
              return (
                <a
                  key={c.key}
                  href={c.href(referralLink, message, messageNoLink)}
                  target={c.key === "SMS" || c.key === "EMAIL" ? undefined : "_blank"}
                  rel="noopener noreferrer"
                  onClick={() => logInvite(c.key)}
                  className={cn(
                    "inline-flex h-10 items-center gap-2 rounded-[10px] px-3.5 text-xs font-semibold transition-colors",
                    c.className,
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {c.label}
                </a>
              );
            })}
            {canShare && (
              <button
                type="button"
                onClick={nativeShare}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] bg-white/10 px-3.5 text-xs font-semibold text-white ring-1 ring-white/20 transition-colors hover:bg-white/20"
              >
                <Share2 className="h-4 w-4" />
                More
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
