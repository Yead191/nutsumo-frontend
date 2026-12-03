"use client";

import * as React from "react";
import Image from "next/image";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Gift,
  Loader2,
  Share2,
  UserPlus,
  Users,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/cn";
import { getImageUrl } from "@/lib/getImageUrl";
import {
  getMyReferralsAction,
  type IReferralSummary,
  type IReferredUser,
} from "@/helpers/next-fetch/apiActions/referralActions";

type Pagination = { page: number; totalPage: number; total: number };

const PAGE_SIZE = 10;

const noopSubscribe = () => () => {};

function roleLabel(role: string) {
  return role === "ARTISAN" ? "Professional" : "Customer";
}

function formatDate(value?: string | null) {
  if (!value) return "";
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function Avatar({ name, image }: { name: string; image?: string }) {
  const initials = name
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
        width={40}
        height={40}
        unoptimized
        className="h-10 w-10 rounded-full object-cover"
      />
    );
  }
  return (
    <span className="grid h-10 w-10 place-items-center rounded-full bg-smoke font-display text-sm font-semibold text-primary">
      {initials || "?"}
    </span>
  );
}

function StatTile({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="rounded-[14px] border border-line/80 bg-white p-4">
      <div className="flex items-center gap-2 text-xs font-medium text-copy">
        <Icon className="h-4 w-4 text-primary" />
        {label}
      </div>
      <p className="mt-1.5 font-display text-2xl font-semibold text-title">{value}</p>
    </div>
  );
}

export function ReferralsView({
  summary,
  initialReferrals,
  initialPagination,
}: {
  summary: IReferralSummary;
  initialReferrals: IReferredUser[];
  initialPagination?: Pagination;
}) {
  const [copied, setCopied] = React.useState<"link" | "code" | null>(null);
  const [referrals, setReferrals] = React.useState(initialReferrals);
  const [pagination, setPagination] = React.useState<Pagination>(
    initialPagination ?? { page: 1, totalPage: 1, total: initialReferrals.length },
  );
  const [loading, setLoading] = React.useState(false);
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
      toast.success(what === "link" ? "Referral link copied" : "Referral code copied");
      setTimeout(() => setCopied(null), 2000);
    } catch {
      toast.error("Couldn't copy. Please copy it manually.");
    }
  };

  const share = async () => {
    try {
      await navigator.share({
        title: "Join me on Nutsumo",
        text: "Find trusted professionals or get hired on Nutsumo. Sign up with my link:",
        url: summary.referralLink,
      });
    } catch {
      // The person closed the share sheet.
    }
  };

  const goToPage = async (page: number) => {
    setLoading(true);
    const res = await getMyReferralsAction({ page, limit: PAGE_SIZE });
    setLoading(false);
    if (!res.success) {
      toast.error(res.message || "Couldn't load referrals");
      return;
    }
    setReferrals(res.data ?? []);
    if (res.pagination) {
      setPagination({
        page: res.pagination.page,
        totalPage: res.pagination.totalPage,
        total: res.pagination.total,
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-line/70 pb-5">
        <h1 className="flex items-center gap-2.5 font-display text-2xl font-bold tracking-tight text-title sm:text-3xl">
          <Gift className="h-7 w-7 text-primary" />
          Refer &amp; invite
        </h1>
        <p className="mt-1 text-xs text-copy sm:text-sm">
          Invite customers and professionals to Nutsumo with your personal link and see who joined.
        </p>
      </div>

      {/* Link + code */}
      <section className="rounded-[20px] border border-line/80 bg-white p-6">
        <h2 className="font-display text-lg font-semibold text-title">Your referral link</h2>
        <p className="mt-1 text-sm text-copy">
          Anyone who signs up through this link is added to your referrals.
        </p>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            readOnly
            value={summary.referralLink}
            onFocus={(e) => e.currentTarget.select()}
            aria-label="Referral link"
            className="h-[50px] min-w-0 flex-1 rounded-[10px] border border-line bg-smoke px-4 text-sm text-title outline-none"
          />
          <button
            type="button"
            onClick={() => copy(summary.referralLink, "link")}
            className="inline-flex h-[50px] items-center justify-center gap-2 rounded-[10px] bg-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover cursor-pointer"
          >
            {copied === "link" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied === "link" ? "Copied" : "Copy link"}
          </button>
          {canShare && (
            <button
              type="button"
              onClick={share}
              className="inline-flex h-[50px] items-center justify-center gap-2 rounded-[10px] border border-line bg-white px-5 text-sm font-semibold text-title transition-colors hover:border-primary hover:text-primary cursor-pointer"
            >
              <Share2 className="h-4 w-4" />
              Share
            </button>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-copy">
          <span>Or share your code:</span>
          <button
            type="button"
            onClick={() => copy(summary.referralCode, "code")}
            className="inline-flex items-center gap-2 rounded-[10px] border border-dashed border-primary/50 bg-smoke px-3 py-1.5 font-display text-base font-semibold tracking-[0.15em] text-primary cursor-pointer"
            aria-label="Copy referral code"
          >
            {summary.referralCode}
            {copied === "code" ? <Check className="h-4 w-4" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
        </div>

        {summary.referredBy && (
          <p className="mt-4 text-xs text-muted">
            You joined through {summary.referredBy.name}&apos;s invite
            {summary.referredAt ? ` on ${formatDate(summary.referredAt)}` : ""}.
          </p>
        )}
      </section>

      {/* Counts */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile label="Total referred" value={summary.totalReferred} icon={Users} />
        <StatTile label="Customers" value={summary.customersReferred} icon={UserPlus} />
        <StatTile label="Professionals" value={summary.professionalsReferred} icon={Wrench} />
      </section>

      {/* List */}
      <section className="rounded-[20px] border border-line/80 bg-white p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-title">People you referred</h2>
          {loading && <Loader2 className="h-4 w-4 animate-spin text-muted" />}
        </div>

        {referrals.length === 0 ? (
          <div className="py-10 text-center">
            <UserPlus className="mx-auto h-8 w-8 text-muted" />
            <p className="mt-3 text-sm font-medium text-title">No referrals yet</p>
            <p className="mt-1 text-xs text-copy">
              Share your link. People who sign up with it will appear here.
            </p>
          </div>
        ) : (
          <ul className={cn("mt-4 divide-y divide-line/70", loading && "opacity-60")}>
            {referrals.map((person) => (
              <li key={person._id} className="flex items-center gap-3 py-3">
                <Avatar name={person.name} image={person.image} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-title">{person.name}</p>
                  <p className="text-xs text-copy">
                    Joined {formatDate(person.joinedAt)}
                    {!person.verified && " · email not verified yet"}
                  </p>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                    person.role === "ARTISAN"
                      ? "bg-accent/10 text-accent"
                      : "bg-smoke text-primary",
                  )}
                >
                  {roleLabel(person.role)}
                </span>
              </li>
            ))}
          </ul>
        )}

        {pagination.totalPage > 1 && (
          <div className="mt-4 flex items-center justify-between border-t border-line/70 pt-4">
            <p className="text-xs text-muted">
              Page <strong className="text-title">{pagination.page}</strong> of{" "}
              <strong className="text-title">{pagination.totalPage}</strong> ({pagination.total} total)
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={loading || pagination.page <= 1}
                onClick={() => goToPage(pagination.page - 1)}
                className="inline-flex items-center gap-1 rounded-[10px] border border-line bg-white px-3 py-1.5 text-xs font-semibold text-title transition-colors hover:border-primary disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </button>
              <button
                type="button"
                disabled={loading || pagination.page >= pagination.totalPage}
                onClick={() => goToPage(pagination.page + 1)}
                className="inline-flex items-center gap-1 rounded-[10px] border border-line bg-white px-3 py-1.5 text-xs font-semibold text-title transition-colors hover:border-primary disabled:opacity-40 cursor-pointer"
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
