"use client";

import Image from "next/image";
import { cn } from "@/lib/cn";
import { getImageUrl } from "@/lib/getImageUrl";
import type {
  ReferralEarningKind,
  ReferralEarningStatus,
  ReferralRole,
  ReferralStatus,
  ReferralWithdrawalMethod,
  ReferralWithdrawalStatus,
} from "@/helpers/next-fetch/apiActions/referralActions";

export const ghs = (n: number | null | undefined) => {
  const value = Number(n || 0);
  const formatted = Math.abs(value).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${value < 0 ? "−" : ""}GH₵ ${formatted}`;
};

export const pct = (n: number | null | undefined) =>
  `${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}%`;

export function formatDate(value?: string | null) {
  if (!value) return "";
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function roleLabel(role: ReferralRole | string) {
  return role === "ARTISAN" ? "Job seeker / professional" : "Customer";
}

type Tone = "slate" | "sky" | "emerald" | "amber" | "rose" | "indigo";

const TONES: Record<Tone, string> = {
  slate: "bg-slate-100 text-slate-700",
  sky: "bg-sky-100 text-sky-800",
  emerald: "bg-emerald-100 text-emerald-800",
  amber: "bg-amber-100 text-amber-800",
  rose: "bg-rose-100 text-rose-700",
  indigo: "bg-indigo-100 text-indigo-800",
};

export function Chip({
  tone = "slate",
  children,
  className,
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-semibold",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export const REFERRAL_STATUS: Record<ReferralStatus, { label: string; tone: Tone }> = {
  REGISTERED: { label: "Signed up", tone: "slate" },
  QUALIFIED: { label: "First job done", tone: "emerald" },
  REJECTED: { label: "Not eligible", tone: "rose" },
};

export const EARNING_STATUS: Record<ReferralEarningStatus, { label: string; tone: Tone }> = {
  PENDING: { label: "Pending", tone: "amber" },
  UNDER_REVIEW: { label: "Under review", tone: "sky" },
  AVAILABLE: { label: "Available", tone: "emerald" },
  REJECTED: { label: "Rejected", tone: "rose" },
  REVERSED: { label: "Reversed", tone: "rose" },
};

export const EARNING_KIND: Record<ReferralEarningKind, { label: string; tone: Tone }> = {
  REFERRER_REWARD: { label: "Referral reward", tone: "indigo" },
  WELCOME_REWARD: { label: "Welcome reward", tone: "sky" },
  MILESTONE_BONUS: { label: "Milestone bonus", tone: "amber" },
  CAMPAIGN_BONUS: { label: "Campaign bonus", tone: "amber" },
};

export const WITHDRAWAL_STATUS: Record<ReferralWithdrawalStatus, { label: string; tone: Tone }> = {
  REQUESTED: { label: "Requested", tone: "amber" },
  PAID: { label: "Paid", tone: "emerald" },
  REJECTED: { label: "Rejected", tone: "rose" },
};

export const WITHDRAWAL_METHOD: Record<ReferralWithdrawalMethod, string> = {
  MOMO: "Mobile Money",
  BANK: "Bank transfer",
  NUTSUMO_BALANCE: "Nutsumo balance",
};

export function Avatar({ name, image, size = 40 }: { name: string; image?: string; size?: number }) {
  const initials = (name || "")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const src = image && !image.includes("profile.png") ? getImageUrl(image) : undefined;
  if (src) {
    return (
      <Image
        src={src}
        alt=""
        width={size}
        height={size}
        unoptimized
        style={{ width: size, height: size }}
        className="shrink-0 rounded-full object-cover"
      />
    );
  }
  return (
    <span
      style={{ width: size, height: size }}
      className="grid shrink-0 place-items-center rounded-full bg-smoke font-display text-sm font-semibold text-primary"
    >
      {initials || "?"}
    </span>
  );
}

export function EmptyRow({
  icon: Icon,
  title,
  text,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  text: string;
}) {
  return (
    <div className="py-10 text-center">
      <Icon className="mx-auto h-8 w-8 text-muted" />
      <p className="mt-3 text-sm font-medium text-title">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-xs text-copy">{text}</p>
    </div>
  );
}
